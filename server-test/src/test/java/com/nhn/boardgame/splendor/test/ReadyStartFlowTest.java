package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStartedNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.TestUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * TC4/TC5 — 메시지·핸들러 계약 + 서버 push. 준비 토글→RoomInfoNoti(ready 반영),
 * 호스트 시작(정상)→GameStartedNoti(seatOrder) 브로드캐스트.
 * 근거: contract/handlers.md(EnterRoom/PlayerReady/StartGame), state-sync.md(브로드캐스트),
 * server SplendorRoom.onPlayerReady/onStartGame.
 */
class ReadyStartFlowTest extends HammerTestBase {

    @Test
    @DisplayName("PlayerReadyReq → RoomInfoNoti 에 ready 반영")
    void playerReady_reflectedInRoomInfoNoti() throws Exception {
        String code = uniqueRoomCode();
        joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");

        var f = guest.expect(RoomInfoNoti.getDescriptor());
        guest.sendReady(true);
        RoomInfoNoti noti = Notis.roomInfo(guest.awaitNoti(f));

        PlayerPublic me = noti.getPlayersList().stream()
                .filter(p -> p.getUserId() == guest.userId())
                .findFirst().orElseThrow(() -> new AssertionError("게스트가 스냅샷에 없음"));
        assertTrue(me.getIsReady(), "준비 상태 반영");
    }

    @Test
    @DisplayName("호스트 시작(호스트+2인+전원준비) → GameStartedNoti 브로드캐스트")
    void hostStart_whenAllReady_broadcastsGameStartedNoti() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");

        // 비호스트(게스트) 준비. (호스트는 준비 불필요 — allNonHostReady)
        ready(guest, true);

        // 호스트 시작 → GameStartedNoti 브로드캐스트(호스트·게스트 모두 수신).
        var onHostF = host.expect(GameStartedNoti.getDescriptor());
        var onGuestF = guest.expect(GameStartedNoti.getDescriptor());
        host.sendStartGame();

        GameStartedNoti onHost = Notis.gameStarted(host.awaitNoti(onHostF));
        GameStartedNoti onGuest = Notis.gameStarted(guest.awaitNoti(onGuestF));

        assertEquals(2, onHost.getPlayerCount(), "플레이어 2명");
        assertEquals(2, onHost.getSeatOrderCount(), "좌석순 2명");
        assertEquals(host.userId(), onHost.getSeatOrder(0), "좌석0 = 호스트");
        assertEquals(onHost.getRoomId(), onGuest.getRoomId(), "동일 방 브로드캐스트");
        assertEquals(onHost.getPlayerCount(), onGuest.getPlayerCount(), "동일 내용 브로드캐스트");
    }
}
