package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.CardView;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 2 — PurchaseCardReq. 비용 부족 거부 / 대상 없음 / 보너스·황금 반영 구매 성공.
 * 근거: game-rules.md(카드 구매 세부), contract/error-codes.md(3006/3007), server SplendorEngine.purchaseCard.
 */
class PurchaseCardTest extends HammerTestBase {

    private static final int ERR_CARD_NOT_FOUND = 3006;
    private static final int ERR_CANNOT_AFFORD = 3007;

    @Test
    @DisplayName("자원 0으로 구매 시도 → 3007 ERR_CANNOT_AFFORD")
    void purchase_insufficient_rejected() throws Exception {
        Started s = startGame2p();
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);

        var rej = actReject(s.host(), Msgs.purchaseBoard(target.getCardId()));
        assertEquals(ERR_CANNOT_AFFORD, rej.getErrorCode());
        assertEquals("PurchaseCardReq", rej.getReqName());
    }

    @Test
    @DisplayName("존재하지 않는 카드 구매 → 3006 ERR_CARD_NOT_FOUND")
    void purchase_notFound_rejected() throws Exception {
        Started s = startGame2p();
        var rej = actReject(s.host(), Msgs.purchaseBoard(999_999));
        assertEquals(ERR_CARD_NOT_FOUND, rej.getErrorCode());
    }

    @Test
    @DisplayName("비용만큼 모아 공개 카드 구매 성공 → 소유·명성·보너스 반영, 지불로 토큰 소진, 턴 진행")
    void purchase_afford_success() throws Exception {
        Started s = startGame2p();
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);
        Map<GemColor, Integer> cost = Snap.cost(target);

        // 대상 비용만큼 정확히 수집(host 보너스 0) → 지불 시 0 토큰.
        gatherTokens(s.host(), s.guest(), s.initial(), cost);

        GameStateNoti gs = actState(s.host(), Msgs.purchaseBoard(target.getCardId()));
        PlayerPublic host = Snap.player(gs, s.host().userId());

        assertTrue(host.getOwnedCardIdsList().contains(target.getCardId()), "구매 카드 소유");
        assertEquals(target.getPrestige(), host.getPrestige(), "카드 명성 반영");
        assertEquals(1, Snap.bonus(host, target.getBonus()), "카드 색 보너스 +1");
        assertEquals(0, Snap.totalTokens(host), "정확히 비용만큼 지불 → 잔여 0");
        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId(), "턴 진행");
    }
}
