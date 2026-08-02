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
 *
 * <p><b>재실행 특성 — 같은 서버 인스턴스에 연속 실행해도 안전하다.</b> 서버가 {@code userTimeout}(60s)
 * 동안 유저를 잔류시키기 때문에 예전에는 fresh 서버가 사실상 필수였고, 두 갈래로 오염이 났다.
 * 둘 다 해소했으므로 <b>되돌리지 말 것</b>:
 * <ul>
 *   <li><b>방 코드 충돌</b> → {@link #uniqueRoomCode()} 에 JVM-run salt. 이전에는 {@code T00001…}
 *       카운터라 run 사이에 겹쳐, 잔류 방에 합류하거나(좌석 인원 오염) 그 방이 진행 중이면
 *       {@code NAMED_ROOM_FAIL_CONTENT} 로 setup 이 깨졌다.</li>
 *   <li><b>매칭 풀 잔류</b> → {@code Hammer.close()} 가 소켓을 닫기 전에 명시적으로
 *       {@code leaveRoom()} → {@code logout()} 을 호출한다. 소켓만 닫으면 이전 run 의 공개 방이
 *       매칭 풀에 WAITING 으로 남아 {@code MatchmakingTest} 의 {@code isCreated()==true} 가 깨진다.</li>
 * </ul>
 * 실측·대조 실험은 {@code .gameanvil/docs/audit/session-takeover-measurement.md} §8 참조.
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

    /**
     * JVM 실행별 고유 salt(base36 4자). {@link TestUser} 의 계정 salt 와 같은 이유로 필요하다.
     *
     * <p>서버 {@code userTimeout}=60s 동안 유저 객체가 노드에 잔류하므로, 방 코드가 <b>run 사이에</b>
     * 겹치면 이전 run 이 남긴 방에 이번 run 이 합류해 버린다. 그러면 (a) 대기실이면 좌석 인원이
     * 4명으로 불어나 스냅샷 단정이 깨지고, (b) 그 방이 이미 ROOM_PLAYING 이면
     * {@code onJoinRoom} 이 false 를 반환해 {@code NAMED_ROOM_FAIL_CONTENT} 로 <b>setup 자체가</b>
     * 실패한다. 실제로 2026-08-02 재접속 조사 중 이 충돌로 측정이 두 번 오염됐다.
     *
     * <p>salt 를 붙이면 스위트를 <b>같은 서버 인스턴스에 연속 실행</b>해도 안전해져,
     * "fresh 서버 1회 실행 권장" 제약이 사라진다.
     */
    private static final String ROOM_RUN = pad(Math.floorMod(System.nanoTime(), 1679616L), 4); // 36^4

    /** 6자 대문자+숫자 방 코드 = run salt 4자 + 시퀀스 2자(run 당 1296개). */
    protected static String uniqueRoomCode() {
        return ROOM_RUN + pad(ROOM_SEQ.incrementAndGet() % 1296, 2); // 36^2
    }

    /** value 를 base36 대문자로 바꾸고 width 자리까지 '0' 으로 좌측 채움. */
    private static String pad(long value, int width) {
        String s = Long.toString(value, 36).toUpperCase();
        return "0".repeat(Math.max(0, width - s.length())) + s;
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
