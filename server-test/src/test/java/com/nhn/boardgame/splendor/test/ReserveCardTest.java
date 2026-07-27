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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 2 — ReserveCardReq. 공개/덱top 예약 + 황금 1 획득, 예약 3장 초과 거부.
 * 근거: game-rules.md(예약 세부), contract/error-codes.md(3005), server SplendorEngine.reserveCard.
 */
class ReserveCardTest extends HammerTestBase {

    private static final int ERR_RESERVE_LIMIT = 3005;

    @Test
    @DisplayName("공개 카드 예약 → 예약 슬롯에 반영 + 황금 1 획득, 보드 리필")
    void reserveBoard_gainsGold() throws Exception {
        Started s = startGame2p();
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);

        GameStateNoti gs = actState(s.host(), Msgs.reserveBoard(target.getCardId()));

        PlayerPublic host = Snap.player(gs, s.host().userId());
        assertTrue(host.getReservedCardIdsList().contains(target.getCardId()), "예약 목록에 대상 카드");
        assertEquals(1, host.getReservedCardIdsCount());
        assertEquals(1, Snap.token(host, GemColor.GOLD), "황금 1 획득");
        assertEquals(4, Snap.bank(gs, GemColor.GOLD), "황금 더미 5→4");
        assertEquals(12, gs.getBoardCardsCount(), "보드는 리필되어 12장 유지");
        assertEquals(s.guest().userId(), gs.getCurrentTurnUserId(), "턴 진행");
    }

    @Test
    @DisplayName("덱 상단 예약 → 예약 슬롯 +1, 황금 1, 해당 티어 덱 -1")
    void reserveDeckTop_gainsGold() throws Exception {
        Started s = startGame2p();

        GameStateNoti gs = actState(s.host(), Msgs.reserveDeck(Tier.TIER_1));

        PlayerPublic host = Snap.player(gs, s.host().userId());
        assertEquals(1, host.getReservedCardIdsCount(), "예약 1장");
        assertEquals(1, Snap.token(host, GemColor.GOLD), "황금 1 획득");
        assertEquals(35, gs.getDeckCounts(0), "티어1 덱 36→35");
    }

    @Test
    @DisplayName("예약 3장 초과(4번째) → 3005 ERR_RESERVE_LIMIT")
    void reserveLimit_rejected() throws Exception {
        Started s = startGame2p();

        // host 가 3장 예약(자기 턴 3회), 사이에 guest 필러로 턴 소비.
        for (int i = 0; i < 3; i++) {
            actState(s.host(), Msgs.reserveDeck(Tier.TIER_1));
            guestFiller(s.guest());
        }
        // 4번째 예약 시도 → 거부.
        var rej = actReject(s.host(), Msgs.reserveDeck(Tier.TIER_1));
        assertEquals(ERR_RESERVE_LIMIT, rej.getErrorCode());
        assertEquals("ReserveCardReq", rej.getReqName());
    }
}
