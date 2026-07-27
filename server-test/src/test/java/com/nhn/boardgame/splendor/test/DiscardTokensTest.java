package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 2 — DiscardTokensReq / MUST_DISCARD. 보유>10 진입, 반환 전 다른 액션 거부, 반환 후 턴 진행.
 * 근거: game-rules.md(10개 초과 반환), contract/error-codes.md(3009/4001),
 * server SplendorEngine.discardTokens / SplendorRoom.gateInGameAction.
 */
class DiscardTokensTest extends HammerTestBase {

    private static final int ERR_INVALID_STATE = 4001;
    private static final int ERR_INVALID_DISCARD = 3009;

    @Test
    @DisplayName("보유>10 → MUST_DISCARD, 반환 전 액션 거부(4001)·잘못된 반환(3009), 정확 반환 후 턴 진행")
    void mustDiscard_flow() throws Exception {
        Started s = startGame2p();

        // host 가 [E,S,R] 를 4회 획득해 12개 → MUST_DISCARD. 사이에 guest 필러.
        for (int i = 0; i < 3; i++) {
            actState(s.host(), Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
            guestFiller(s.guest());
        }
        GameStateNoti mustState = actState(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));

        PlayerPublic host = Snap.player(mustState, s.host().userId());
        assertTrue(host.getMustDiscard(), "12개 → MUST_DISCARD");
        assertEquals(12, Snap.totalTokens(host), "보유 12");
        assertEquals(s.host().userId(), mustState.getCurrentTurnUserId(), "턴은 넘어가지 않음");

        // (a) 반환 전 다른 액션 → 4001 ERR_INVALID_STATE (먼저 반환하라)
        var rejOther = actReject(s.host(),
                Msgs.takeThreeDifferent(GemColor.DIAMOND, GemColor.ONYX, GemColor.SAPPHIRE));
        assertEquals(ERR_INVALID_STATE, rejOther.getErrorCode());

        // (b) 잘못된 반환(1개만 → 11개, 10 아님) → 3009
        var rejBad = actReject(s.host(), Msgs.discard(GemColor.EMERALD, 1));
        assertEquals(ERR_INVALID_DISCARD, rejBad.getErrorCode());

        // (c) 정확히 2개 반환 → 10개 → 성공, 턴 진행
        GameStateNoti after = actState(s.host(), Msgs.discard(GemColor.EMERALD, 2));
        PlayerPublic host2 = Snap.player(after, s.host().userId());
        assertFalse(host2.getMustDiscard(), "반환 후 해제");
        assertEquals(10, Snap.totalTokens(host2), "정확히 10개");
        assertEquals(s.guest().userId(), after.getCurrentTurnUserId(), "반환 후 턴 진행");
    }
}
