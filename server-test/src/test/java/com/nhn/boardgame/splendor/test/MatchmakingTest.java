package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.TestUser;
import com.nhn.gamehammer.common.Result;
import com.nhn.gamehammer.defines.MatchRoomResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * TC3 — 매치메이킹(빠른 매칭, matchRoom, matchingGroup=SplendorPublic). 2인 매칭 성립.
 * 근거: game-flow.md(Lobby→Matchmaking→RoomWaiting), contract/constants.md(매칭 모드 매핑),
 * server SplendorRoomMatchMaker.onMatch(WAITING·빈 슬롯).
 */
class MatchmakingTest extends HammerTestBase {

    @Test
    @DisplayName("빠른매칭 2인 → 같은 공개 방으로 매칭")
    void quickMatch_twoUsers_joinSamePublicRoom() throws Exception {
        // 유저1: 공개 방 없음 → 신규 생성(onCreateRoom, registerRoomMatch).
        TestUser u1 = hammer.newLoggedInUser();
        Result<MatchRoomResult> m1 = u1.matchRoom();
        assertTrue(m1.isSuccess(), "매칭 성공: " + m1);
        assertTrue(m1.value().isCreated(), "첫 유저는 공개 방 생성");
        int roomId = m1.value().getRoomId();
        assertTrue(roomId > 0);
        u1.sendEnterRoom("P1");

        // 매칭풀 등록 전파를 위한 짧은 대기(비동기 registerRoomMatch). tester 환경에 맞춰 조정 가능.
        Thread.sleep(500);

        // 유저2: WAITING·빈 슬롯 공개 방 매칭 → 동일 방 입장.
        TestUser u2 = hammer.newLoggedInUser();
        Result<MatchRoomResult> m2 = u2.matchRoom();
        assertTrue(m2.isSuccess(), "매칭 성공: " + m2);
        assertFalse(m2.value().isCreated(), "두번째 유저는 기존 공개 방 매칭 입장");
        assertEquals(roomId, m2.value().getRoomId(), "같은 방으로 매칭");

        // 대기실 스냅샷: 2명·공개.
        var f = u2.expect(RoomInfoNoti.getDescriptor());
        u2.sendEnterRoom("P2");
        RoomInfoNoti noti = Notis.roomInfo(u2.awaitNoti(f));
        assertEquals(2, noti.getPlayersCount(), "매칭 방 2명");
        assertTrue(noti.getIsPublic(), "빠른매칭 방은 공개");
    }
}
