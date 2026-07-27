package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameOverNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomState;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * 회차 3 — 다시하기(RematchReq). 결과 상태에서만 대기실 초기화(준비 리셋), 진행 중이면 거부.
 * 근거: game-flow.md(Result→RoomWaiting), server SplendorRoom.onRematch.
 */
class RematchTest extends HammerTestBase {

    private static final int ERR_INVALID_STATE = 4001;

    @Test
    @DisplayName("결과 상태에서 RematchReq → RoomInfoNoti(ROOM_WAITING, 준비 리셋)")
    void rematch_afterResult_resetsToWaiting() throws Exception {
        Started s = startGame2p();
        // 게스트 이탈로 결과 상태 진입(빠른 종료 경로).
        s.host().subscribe(GameOverNoti.getDescriptor());
        s.guest().leaveRoom();
        Notis.gameOver(s.host().next(GameOverNoti.getDescriptor())); // RESULT 도달 확인

        // 호스트 다시하기 → 대기실 초기화.
        s.host().subscribe(RoomInfoNoti.getDescriptor());
        s.host().send(Msgs.rematch());
        RoomInfoNoti ri = Notis.roomInfo(s.host().next(RoomInfoNoti.getDescriptor()));

        assertEquals(RoomState.ROOM_WAITING, ri.getState(), "대기실로 초기화");
        assertEquals(1, ri.getPlayersCount(), "게스트 이탈 후 호스트만 잔류");
        assertFalse(Snap.playerInRoom(ri, s.host().userId()).getIsReady(), "준비 리셋");
    }

    @Test
    @DisplayName("진행 중 RematchReq → 4001 ERR_INVALID_STATE")
    void rematch_duringPlaying_rejected() throws Exception {
        Started s = startGame2p();
        var rej = actReject(s.host(), Msgs.rematch());
        assertEquals(ERR_INVALID_STATE, rej.getErrorCode());
        assertEquals("RematchReq", rej.getReqName());
    }
}
