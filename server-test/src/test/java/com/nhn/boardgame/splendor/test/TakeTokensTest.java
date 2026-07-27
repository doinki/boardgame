package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TakeMode;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * 회차 2 — TakeTokensReq. 서로다른 3색 성공 / 같은색 2개 성공 / 잘못된 선택 거부 / 턴 소유권.
 * 근거: game-rules.md(토큰 획득 세부), contract/error-codes.md, server SplendorEngine.takeTokens.
 * 검증은 서버 push GameStateNoti/ActionRejectedNoti 리스너 기반.
 */
class TakeTokensTest extends HammerTestBase {

    // error-codes.md
    private static final int ERR_NOT_YOUR_TURN = 3001;
    private static final int ERR_INVALID_TOKEN_SELECTION = 3002;
    private static final int ERR_TWO_SAME_NOT_ALLOWED = 3003;

    @Test
    @DisplayName("THREE_DIFFERENT 3색 획득 성공 → 보유+1/더미-1/턴 진행")
    void threeDifferent_success() throws Exception {
        Started s = startGame2p();
        GameStateNoti gs = actState(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));

        PlayerPublic host = Snap.player(gs, s.host().userId());
        assertEquals(1, Snap.token(host, GemColor.EMERALD));
        assertEquals(1, Snap.token(host, GemColor.SAPPHIRE));
        assertEquals(1, Snap.token(host, GemColor.RUBY));
        assertEquals(3, Snap.bank(gs, GemColor.EMERALD), "더미 4→3");
        assertEquals(3, Snap.bank(gs, GemColor.SAPPHIRE));
        assertEquals(3, Snap.bank(gs, GemColor.RUBY));
        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId(), "턴이 다음 좌석으로");
        assertEquals(2, gs.getTurnNumber());
    }

    @Test
    @DisplayName("TWO_SAME 같은색 2개(더미≥4) 획득 성공 → 보유+2/더미-2/턴 진행")
    void twoSame_success() throws Exception {
        Started s = startGame2p();
        GameStateNoti gs = actState(s.host(), Msgs.takeTwoSame(GemColor.ONYX));

        PlayerPublic host = Snap.player(gs, s.host().userId());
        assertEquals(2, Snap.token(host, GemColor.ONYX));
        assertEquals(2, Snap.bank(gs, GemColor.ONYX), "더미 4→2");
        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId());
        assertEquals(2, gs.getTurnNumber());
    }

    @Test
    @DisplayName("THREE_DIFFERENT 중복 색 → 3002 ERR_INVALID_TOKEN_SELECTION")
    void threeDifferent_duplicate_rejected() throws Exception {
        Started s = startGame2p();
        var rej = actReject(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.EMERALD, GemColor.RUBY));
        assertEquals(ERR_INVALID_TOKEN_SELECTION, rej.getErrorCode());
        assertEquals("TakeTokensReq", rej.getReqName());
    }

    @Test
    @DisplayName("THREE_DIFFERENT 에 황금 포함 → 3002 ERR_INVALID_TOKEN_SELECTION")
    void threeDifferent_gold_rejected() throws Exception {
        Started s = startGame2p();
        var rej = actReject(s.host(),
                Msgs.takeThreeDifferent(GemColor.GOLD, GemColor.EMERALD, GemColor.RUBY));
        assertEquals(ERR_INVALID_TOKEN_SELECTION, rej.getErrorCode());
    }

    @Test
    @DisplayName("TWO_SAME 인데 다색 지정 → 3003 ERR_TWO_SAME_NOT_ALLOWED")
    void twoSame_multiColor_rejected() throws Exception {
        Started s = startGame2p();
        var rej = actReject(s.host(),
                Msgs.take(TakeMode.TWO_SAME, GemColor.EMERALD, GemColor.SAPPHIRE));
        assertEquals(ERR_TWO_SAME_NOT_ALLOWED, rej.getErrorCode());
    }

    @Test
    @DisplayName("내 턴이 아닌 유저의 획득 → 3001 ERR_NOT_YOUR_TURN")
    void notYourTurn_rejected() throws Exception {
        Started s = startGame2p();
        // 시작 시 선턴은 host(seat0). guest 가 액션 → 거부.
        var rej = actReject(s.guest(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
        assertEquals(ERR_NOT_YOUR_TURN, rej.getErrorCode());
    }
}
