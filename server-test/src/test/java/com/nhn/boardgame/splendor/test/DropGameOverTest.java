package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameOverNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConn;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConnectionNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ResultRow;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomState;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 3 — 드롭/게임 종료. 인게임 중 한 유저 이탈 → PlayerConnectionNoti(DROPPED),
 * 1명 잔류 → GameOverNoti(OPPONENTS_LEFT), 잔존자 승.
 * 근거: game-flow.md(Reconnecting/Dropped), state-sync.md, server SplendorRoom.handleInGameDrop.
 */
class DropGameOverTest extends HammerTestBase {

    @Test
    @DisplayName("게스트 인게임 이탈 → DROPPED 통지 + GameOver(OPPONENTS_LEFT), 호스트 승(rank1)")
    void guestLeave_gameOver_opponentsLeft_hostWins() throws Exception {
        Started s = startGame2p();
        s.host().subscribe(PlayerConnectionNoti.getDescriptor());
        s.host().subscribe(GameOverNoti.getDescriptor());

        assertTrue(s.guest().leaveRoom().isSuccess(), "게스트 leaveRoom 성공");

        // 드롭 통지
        PlayerConnectionNoti pc = Notis.playerConnection(s.host().next(PlayerConnectionNoti.getDescriptor()));
        assertEquals(PlayerConn.CONN_DROPPED, pc.getConn(), "드롭 상태");
        assertEquals(s.guest().userId(), pc.getUserId(), "드롭된 게스트");

        // 결과 상태 스냅샷
        GameStateNoti gs = Notis.gameState(s.host().next(GameStateNoti.getDescriptor()));
        assertEquals(RoomState.ROOM_RESULT, gs.getState(), "RESULT 로 전이");

        // 게임 종료
        GameOverNoti go = Notis.gameOver(s.host().next(GameOverNoti.getDescriptor()));
        assertEquals("OPPONENTS_LEFT", go.getReason(), "상대 이탈 종료");

        ResultRow host = Snap.row(go, s.host().userId());
        assertEquals(1, host.getRank(), "잔존 호스트 1위");
        assertTrue(host.getIsWinner(), "호스트 승");

        ResultRow guest = Snap.row(go, s.guest().userId());
        assertFalse(guest.getIsWinner(), "드롭 게스트 비승");
    }
}
