package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TurnChangedNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Notis;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * 회차 2 — 턴 진행. 액션 후 TurnChangedNoti(다음 좌석), 내 턴 아닐 때 거부.
 * 근거: game-rules.md(충돌 해결·턴 소유권), server SplendorRoom.finishAction / GameState.advanceTurn.
 */
class TurnProgressionTest extends HammerTestBase {

    private static final int ERR_NOT_YOUR_TURN = 3001;

    @Test
    @DisplayName("액션 성공 시 GameStateNoti + TurnChangedNoti(다음 좌석) 브로드캐스트")
    void action_broadcasts_turnChanged_toNextSeat() throws Exception {
        Started s = startGame2p();

        // 성공 액션 → GameStateNoti(관측자 큐) + 뒤이어 TurnChangedNoti(관측자 큐).
        GameStateNoti gs = actState(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
        TurnChangedNoti tc = Notis.turnChanged(s.host().next(TurnChangedNoti.getDescriptor()));

        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId(), "스냅샷 현재 턴 = 다음 좌석");
        assertEquals(s.guest().userId(), tc.getCurrentTurnUserId(), "TurnChangedNoti 다음 좌석");
        assertEquals(2, tc.getTurnNumber());
    }

    @Test
    @DisplayName("상대 턴에 액션하면 양방향 모두 3001 ERR_NOT_YOUR_TURN")
    void outOfTurn_rejected_bothDirections() throws Exception {
        Started s = startGame2p();

        // 선턴은 host. guest 가 액션 → 거부.
        var rej1 = actReject(s.guest(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
        assertEquals(ERR_NOT_YOUR_TURN, rej1.getErrorCode());

        // host 가 정상 액션 → 턴이 guest 로.
        GameStateNoti gs = actState(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId());

        // 이제 host 가 액션 → 거부(내 턴 아님).
        var rej2 = actReject(s.host(),
                Msgs.takeThreeDifferent(GemColor.DIAMOND, GemColor.ONYX, GemColor.SAPPHIRE));
        assertEquals(ERR_NOT_YOUR_TURN, rej2.getErrorCode());
    }
}
