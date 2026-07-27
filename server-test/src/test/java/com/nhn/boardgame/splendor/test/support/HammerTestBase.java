package com.nhn.boardgame.splendor.test.support;

import com.google.protobuf.GeneratedMessage;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ActionRejectedNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TurnChangedNoti;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * 각 테스트마다 GameHammer V2 {@link Hammer}(커넥터 팩토리) 를 세우고 정리하는 베이스.
 * 자주 쓰는 대기실 진입/준비 헬퍼를 제공한다.
 *
 * <p><b>전제</b>: 서버(SplendorGame, 127.0.0.1:18200)가 기동되어 있어야 실제 통과한다.
 * 미기동 시 connect/login 단계에서 실패한다(작성 단계에서는 컴파일만 보장).
 */
public abstract class HammerTestBase {

    private static final AtomicInteger ROOM_SEQ = new AtomicInteger();

    protected TestConfig cfg;
    protected Hammer hammer;

    @BeforeEach
    void setUpHammer() {
        cfg = TestConfig.load();
        hammer = Hammer.create(cfg);
    }

    @AfterEach
    void tearDownHammer() {
        if (hammer != null) {
            hammer.close();
        }
    }

    /** 6자 표시용 방 코드(테스트 간 충돌 방지). */
    protected static String uniqueRoomCode() {
        return String.format("T%05d", ROOM_SEQ.incrementAndGet() % 100000);
    }

    /**
     * 로그인된 유저가 코드로 방에 들어가 닉네임을 등록(EnterRoomReq)하고
     * 자신의 RoomInfoNoti 를 소비한다. 첫 호출자=호스트, 이후=게스트.
     */
    protected TestUser joinNamed(String roomCode, String nickname) throws Exception {
        TestUser u = hammer.newLoggedInUser();
        u.namedRoom(roomCode, false);
        var f = u.expect(RoomInfoNoti.getDescriptor());
        u.sendEnterRoom(nickname);
        u.awaitNoti(f);
        return u;
    }

    /** 준비 토글 후 자신의 RoomInfoNoti 를 소비. */
    protected void ready(TestUser u, boolean ready) throws Exception {
        var f = u.expect(RoomInfoNoti.getDescriptor());
        u.sendReady(ready);
        u.awaitNoti(f);
    }

    // ── 회차 2: 인게임 헬퍼 ─────────────────────────────────────

    /**
     * GameStateNoti/TurnChangedNoti 관측 커넥션(=host). GameStateNoti 는 방 전체 브로드캐스트라
     * 상대 액션의 스냅샷도 여기로 온다 → 단일 관측자 큐에서 <b>액션당 1건씩 순서대로</b> 소비해
     * 상대 브로드캐스트와 내 액션 결과가 섞이는 레이스를 제거한다.
     */
    protected TestUser observer;

    /** 2인 게임 시작 결과: host(seat0=선턴)/guest + 초기 GameStateNoti 스냅샷. */
    protected record Started(TestUser host, TestUser guest, GameStateNoti initial) {
    }

    /** 방코드 2인 → 게스트 준비 → 호스트 시작. 초기 GameStateNoti 를 캡처해 반환. */
    protected Started startGame2p() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");
        ready(guest, true);
        // 시작 전에 관측자(host)를 GameStateNoti/TurnChangedNoti 지속 구독.
        host.subscribe(GameStateNoti.getDescriptor());
        host.subscribe(TurnChangedNoti.getDescriptor());
        this.observer = host;
        // onStartGame 은 GameStartedNoti → GameStateNoti → TurnChangedNoti 순서로 브로드캐스트.
        host.sendStartGame();
        GameStateNoti initial = Notis.gameState(host.next(GameStateNoti.getDescriptor()));
        host.next(TurnChangedNoti.getDescriptor()); // 시작 시 turn1 TurnChangedNoti 소비(큐 정렬 유지)
        return new Started(host, guest, initial);
    }

    /** 액션 송신 후 결과 GameStateNoti 를 관측자 큐에서 수신(성공 경로). */
    protected GameStateNoti actState(TestUser actor, GeneratedMessage action) throws Exception {
        actor.send(action);
        return Notis.gameState(observer.next(GameStateNoti.getDescriptor()));
    }

    /** 액션 송신 후 거부 통보(ActionRejectedNoti, 요청자에게만)를 수신(거부 경로, GameStateNoti 미발생). */
    protected ActionRejectedNoti actReject(TestUser actor, GeneratedMessage action) throws Exception {
        actor.subscribe(ActionRejectedNoti.getDescriptor());
        actor.send(action);
        return Notis.actionRejected(actor.next(ActionRejectedNoti.getDescriptor()));
    }

    /**
     * 상대 턴 소비용 필러: 덱(티어1) 예약. 색 더미를 건드리지 않아 반복 안전(예약 상한 3회 내).
     * 성공 액션이므로 관측자 큐에 GameStateNoti 1건이 쌓여 소비된다(큐 정렬 유지).
     */
    protected GameStateNoti guestFiller(TestUser guest) throws Exception {
        return actState(guest, Msgs.reserveDeck(Tier.TIER_1));
    }

    /**
     * host 가 cost(색→개수)를 지불할 수 있을 때까지 토큰 수집(host 보너스 0 가정). 각 host 턴은:
     *  - 단일색 2 이상 부족 & 더미≥4 → TWO_SAME, 아니면 부족한 색들 THREE_DIFFERENT(≤3).
     * host 턴 사이 guestFiller 로 상대 턴 소비. 수집 완료 후(호스트 턴) 최신 스냅샷 반환.
     * (tier1 카드는 총비용 4·단일색 최대 3이라 최대 2~3 host 턴이면 충족.)
     */
    protected GameStateNoti gatherTokens(TestUser host, TestUser guest, GameStateNoti snap,
                                         Map<GemColor, Integer> cost) throws Exception {
        for (int guard = 0; guard < 8; guard++) {
            PlayerPublic hp = Snap.player(snap, host.userId());
            Map<GemColor, Integer> need = new EnumMap<>(GemColor.class);
            for (Map.Entry<GemColor, Integer> e : cost.entrySet()) {
                int shortfall = e.getValue() - Snap.token(hp, e.getKey());
                if (shortfall > 0) {
                    need.put(e.getKey(), shortfall);
                }
            }
            if (need.isEmpty()) {
                return snap; // 충족(host 턴)
            }
            GemColor twoSame = null;
            for (Map.Entry<GemColor, Integer> e : need.entrySet()) {
                if (e.getValue() >= 2 && Snap.bank(snap, e.getKey()) >= 4) {
                    twoSame = e.getKey();
                    break;
                }
            }
            if (twoSame != null) {
                actState(host, Msgs.takeTwoSame(twoSame));
            } else {
                List<GemColor> pick = new ArrayList<>();
                for (GemColor c : need.keySet()) {
                    if (pick.size() < 3 && Snap.bank(snap, c) >= 1) {
                        pick.add(c);
                    }
                }
                actState(host, Msgs.takeThreeDifferent(pick.toArray(new GemColor[0])));
            }
            snap = guestFiller(guest); // 턴 다시 host 로
        }
        throw new AssertionError("토큰 수집 실패(예상 밖 비용): " + cost);
    }
}
