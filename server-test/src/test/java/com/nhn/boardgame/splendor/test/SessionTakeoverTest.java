package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.CardView;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConn;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConnectionNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomState;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TurnChangedNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.Snap;
import com.nhn.boardgame.splendor.test.support.TestUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * <b>세션 승계(브라우저 F5 / 같은 브라우저 두 번째 탭) 경로</b> 회귀 가드.
 *
 * <p>{@link ReconnectTest} 와 이 테스트는 <b>서로 다른 타이밍</b>을 지킨다. 둘 다 유지해야 한다.
 * <ul>
 *   <li>{@code ReconnectTest}: 소켓을 닫고 {@code Thread.sleep(700)} 후 재로그인 —
 *       서버가 연결 해제를 <b>이미 처리한 뒤</b>의 재접속.</li>
 *   <li><b>이 테스트</b>: 옛 커넥션을 <b>닫지 않은 채</b> 같은 계정의 새 로그인이 도착 —
 *       서버가 옛 세션을 강제 종료하며 새 커넥션으로 세션을 승계하는 경로.
 *       브라우저 F5 와 "같은 브라우저의 두 번째 탭"이 이 경로를 탄다.</li>
 * </ul>
 *
 * <p><b>왜 필요한가</b>: 기존 스위트는 700ms 를 재운 경로만 덮고 있었다. 그 sleep 이 다른 타이밍을
 * 가리고 있는지 아무도 확인한 적이 없어서, F5 결함의 원인을 서버로 오인할 여지를 남겼다.
 * 이 테스트는 "sleep 없는 세션 승계 경로에서도 서버가 스냅샷을 재전송한다"를 실행 가능한 형태로
 * 못박아, 이후 {@code onRejoinRoom} 이나 재접속 경로를 손댈 때 조용히 깨지지 않게 한다.
 *
 * <p>단정: 승계된 커넥션에 현재 스냅샷이 재전송되고(진행 중 = GameStateNoti + TurnChangedNoti,
 * 대기실 = RoomInfoNoti), 상대 예약 카드 ID 마스킹이 유지되며, 남아 있던 상대에게 복귀가 통지된다.
 *
 * <p><b>주의</b>: 세션이 승계되면 <b>옛 {@code TestUser} 핸들은 무효</b>가 된다(서버가 옛 세션을
 * {@code FORCE_CLOSE_BY_NEW_CONNECTION} 으로 닫아 커넥터가 로그인 상태를 해제하므로
 * {@code userId()} 가 예외를 던진다). 그래서 비교에 쓸 userId 는 승계 <b>이전</b>에 캡처한다.
 */
class SessionTakeoverTest extends HammerTestBase {

    @Test
    @DisplayName("인게임 세션 승계(옛 커넥션 생존 중 재로그인) → 승계 커넥션에 스냅샷 재전송(상대 예약 마스킹) + 상대에 CONNECTED 통지")
    void inGame_reloginWhileOldConnectionAlive_resendsSnapshot() throws Exception {
        Started s = startGame2p();

        // 호스트가 공개 카드를 예약 → 스냅샷의 "상대 예약 마스킹"을 검증할 대상이 생기고, 턴은 게스트로 넘어간다.
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);
        actState(s.host(), Msgs.reserveBoard(target.getCardId()));

        s.host().subscribe(PlayerConnectionNoti.getDescriptor());

        // 승계되면 옛 핸들의 userId() 가 무효가 되므로 미리 캡처한다.
        final int guestUserId = s.guest().userId();
        final int hostUserId = s.host().userId();

        // ★ 세션 승계: 게스트의 옛 소켓을 닫지 않는다. 살아 있는 채로 같은 계정의 새 커넥션이 로그인한다.
        TestUser guest2 = hammer.reloginOnNewConnection(
                s.guest(), GameStateNoti.getDescriptor(), TurnChangedNoti.getDescriptor());

        assertEquals(guestUserId, guest2.userId(), "같은 계정이므로 userId 승계(새 유저 아님)");

        // 승계된 커넥션에 현재 스냅샷이 재전송되어야 한다.
        GameStateNoti snap = Notis.gameState(guest2.next(GameStateNoti.getDescriptor()));
        assertEquals(RoomState.ROOM_PLAYING, snap.getState(), "진행 중 상태 복원");
        assertEquals(s.initial().getRoomId(), snap.getRoomId(), "같은 방 복원");

        // 상대(host) 예약 카드 ID 는 마스킹(0), 개수는 유지.
        PlayerPublic hostView = Snap.player(snap, hostUserId);
        assertEquals(1, hostView.getReservedCardIdsCount(), "예약 개수는 유지");
        assertEquals(0, hostView.getReservedCardIds(0), "상대 예약 카드 ID 마스킹=0");

        // 내 예약은 마스킹되지 않아야 한다(마스킹이 viewer 기준인지 확인).
        PlayerPublic myView = Snap.player(snap, guestUserId);
        assertFalse(myView.getReservedCardIdsList().contains(0), "내 예약은 마스킹 대상이 아님");

        // 턴 정보도 함께 재전송되어야 "누구 턴인지"가 복원된다.
        TurnChangedNoti turn = Notis.turnChanged(guest2.next(TurnChangedNoti.getDescriptor()));
        assertEquals(snap.getCurrentTurnUserId(), turn.getCurrentTurnUserId(), "스냅샷과 턴 주체 일치");

        // 남아 있던 상대에게 복귀 통지(연결 배지 정상화).
        PlayerConnectionNoti pc = Notis.playerConnection(s.host().next(PlayerConnectionNoti.getDescriptor()));
        assertEquals(PlayerConn.CONN_CONNECTED, pc.getConn(), "복귀 통지");
        assertEquals(guestUserId, pc.getUserId(), "복귀한 게스트");
    }

    @Test
    @DisplayName("인게임 재로그인 → LoginRes.roomRejoinPayload 에 GameStateNoti+TurnChangedNoti 가 실려 온다(정본 경로)")
    void inGame_relogin_carriesSnapshotInLoginResponsePayload() throws Exception {
        Started s = startGame2p();
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);
        actState(s.host(), Msgs.reserveBoard(target.getCardId()));

        final int guestUserId = s.guest().userId();
        final int hostUserId = s.host().userId();

        TestUser guest2 = hammer.reloginOnNewConnection(s.guest(), GameStateNoti.getDescriptor());

        // ★ 정본 경로: onRejoinRoom 의 outPayload → LoginRes.roomRejoinPayload → LoginResult.roomPayload.
        //   클라(TS 커넥터)는 리스너 큐가 아니라 이 로그인 응답에서 파싱한다
        //   (KB recipe.server.out-payload-vs-broadcast-reach step4).
        var login = guest2.lastLoginResult();
        assertTrue(login.isRelogined(), "재로그인으로 인식");
        assertTrue(login.isJoinedRoom(), "룸 소속 유지");

        var roomPayload = login.getRoomPayload();
        assertTrue(roomPayload.contains(GameStateNoti.getDescriptor()),
                "로그인 응답 payload 에 GameStateNoti 가 실려야 한다");
        assertTrue(roomPayload.contains(TurnChangedNoti.getDescriptor()),
                "로그인 응답 payload 에 TurnChangedNoti 가 실려야 한다");

        GameStateNoti snap = roomPayload.getFirstPacket(GameStateNoti.getDescriptor())
                .toProtoBufferMessage(GameStateNoti.parser());
        assertEquals(RoomState.ROOM_PLAYING, snap.getState(), "진행 중 상태");
        assertEquals(s.initial().getRoomId(), snap.getRoomId(), "같은 방");

        // payload 경로에서도 상대 예약 마스킹이 유지되어야 한다(리스너 경로와 동일 인스턴스).
        PlayerPublic hostView = Snap.player(snap, hostUserId);
        assertEquals(1, hostView.getReservedCardIdsCount(), "예약 개수 유지");
        assertEquals(0, hostView.getReservedCardIds(0), "상대 예약 ID 마스킹=0");
        assertFalse(Snap.player(snap, guestUserId).getReservedCardIdsList().contains(0),
                "내 예약은 마스킹 대상 아님");
    }

    @Test
    @DisplayName("대기실 재로그인 → LoginRes.roomRejoinPayload 에 RoomInfoNoti 가 실려 온다(정본 경로)")
    void waitingRoom_relogin_carriesRoomInfoInLoginResponsePayload() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");
        final int hostUserId = host.userId();

        TestUser guest2 = hammer.reloginOnNewConnection(guest, RoomInfoNoti.getDescriptor());

        var login = guest2.lastLoginResult();
        assertTrue(login.isJoinedRoom(), "룸 소속 유지");
        var roomPayload = login.getRoomPayload();
        assertTrue(roomPayload.contains(RoomInfoNoti.getDescriptor()),
                "로그인 응답 payload 에 RoomInfoNoti 가 실려야 한다");

        RoomInfoNoti info = roomPayload.getFirstPacket(RoomInfoNoti.getDescriptor())
                .toProtoBufferMessage(RoomInfoNoti.parser());
        assertEquals(RoomState.ROOM_WAITING, info.getState(), "대기실 상태");
        assertEquals(2, info.getPlayersCount(), "좌석 2인 유지");
        assertEquals(hostUserId, info.getHostUserId(), "호스트 유지");
    }

    @Test
    @DisplayName("대기실 세션 승계(옛 커넥션 생존 중 재로그인) → 승계 커넥션에 RoomInfoNoti 재전송")
    void waitingRoom_reloginWhileOldConnectionAlive_resendsRoomInfo() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");

        final int guestUserId = guest.userId();
        final int hostUserId = host.userId();

        // ★ 세션 승계: 게스트의 옛 소켓을 닫지 않은 채 같은 계정으로 재로그인.
        TestUser guest2 = hammer.reloginOnNewConnection(guest, RoomInfoNoti.getDescriptor());

        assertEquals(guestUserId, guest2.userId(), "같은 계정이므로 userId 승계(새 유저 아님)");

        RoomInfoNoti info = Notis.roomInfo(guest2.next(RoomInfoNoti.getDescriptor()));
        assertEquals(RoomState.ROOM_WAITING, info.getState(), "대기실 상태 복원");
        assertEquals(2, info.getPlayersCount(), "좌석 2인 유지(승계는 새 좌석을 만들지 않는다)");
        assertEquals(hostUserId, info.getHostUserId(), "호스트 유지");
        assertEquals("Guest", Snap.playerInRoom(info, guestUserId).getNickname(), "닉네임 유지");
    }
}
