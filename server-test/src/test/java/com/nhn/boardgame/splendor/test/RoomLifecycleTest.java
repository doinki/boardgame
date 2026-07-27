package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.TestUser;
import com.nhn.gamehammer.common.Result;
import com.nhn.gamehammer.defines.NamedRoomResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * TC2 — 방 라이프사이클(방 코드/namedRoom). 호스트 생성 + 다른 유저 코드 입장 →
 * RoomInfoNoti 에 플레이어가 반영되는지.
 * 근거: game-flow.md(Lobby→RoomWaiting), contract/state-sync.md(룸 입장 snapshot),
 * server SplendorRoom.onCreateRoom/onJoinRoom.
 */
class RoomLifecycleTest extends HammerTestBase {

    @Test
    @DisplayName("호스트가 코드 방 생성 → 게스트가 코드로 입장 → RoomInfoNoti 에 2명 반영")
    void namedRoom_hostCreates_guestJoinsByCode_reflectedInRoomInfoNoti() throws Exception {
        String code = uniqueRoomCode();

        // 호스트: 코드 방 생성.
        TestUser host = hammer.newLoggedInUser();
        Result<NamedRoomResult> hc = host.namedRoom(code, false);
        assertTrue(hc.isSuccess(), "namedRoom 성공: " + hc);
        assertTrue(hc.value().isCreated(), "첫 입장자는 방 생성(host)");
        int roomId = hc.value().getRoomId();
        assertTrue(roomId > 0);

        // 호스트 EnterRoomReq → 본인 RoomInfoNoti(1명).
        var hostFirst = host.expect(RoomInfoNoti.getDescriptor());
        host.sendEnterRoom("Host");
        RoomInfoNoti afterHost = Notis.roomInfo(host.awaitNoti(hostFirst));
        assertEquals(1, afterHost.getPlayersCount(), "호스트 단독");
        assertEquals(host.userId(), afterHost.getHostUserId(), "호스트 반영");
        assertEquals(4, afterHost.getMaxPlayers(), "정원 4");
        assertFalse(afterHost.getIsPublic(), "namedRoom 은 비공개");

        // 게스트: 같은 코드로 입장.
        TestUser guest = hammer.newLoggedInUser();
        Result<NamedRoomResult> gj = guest.namedRoom(code, false);
        assertTrue(gj.isSuccess(), "코드 입장 성공: " + gj);
        assertFalse(gj.value().isCreated(), "두번째 입장자는 기존 방 입장");
        assertEquals(roomId, gj.value().getRoomId(), "같은 방");

        // 게스트 EnterRoomReq → 브로드캐스트 RoomInfoNoti(호스트·게스트 모두 수신).
        var onGuestF = guest.expect(RoomInfoNoti.getDescriptor());
        var onHostF = host.expect(RoomInfoNoti.getDescriptor());
        guest.sendEnterRoom("Guest");

        RoomInfoNoti onGuest = Notis.roomInfo(guest.awaitNoti(onGuestF));
        RoomInfoNoti onHost = Notis.roomInfo(host.awaitNoti(onHostF));

        assertEquals(2, onGuest.getPlayersCount(), "게스트 스냅샷에 2명");
        assertEquals(2, onHost.getPlayersCount(), "호스트도 브로드캐스트로 2명");
        assertEquals(host.userId(), onHost.getHostUserId(), "호스트 유지");
        assertTrue(onGuest.getPlayersList().stream().anyMatch(p -> "Host".equals(p.getNickname())),
                "Host 닉네임 반영");
        assertTrue(onGuest.getPlayersList().stream().anyMatch(p -> "Guest".equals(p.getNickname())),
                "Guest 닉네임 반영");
        // 좌석: 입장 순 = 좌석 순.
        onGuest.getPlayersList().forEach(p -> {
            if (p.getUserId() == host.userId()) {
                assertEquals(0, p.getSeat(), "호스트 좌석0");
            }
        });
    }
}
