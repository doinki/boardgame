package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomState;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Snap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 2 — 게임 시작 딜. StartGame 후 GameStateNoti 초기 스냅샷 검증.
 * 근거: game-rules.md(인원별 토큰·티어별 4장·귀족 인원+1), contract/messages.md(GameStateNoti),
 * server SplendorEngine.deal / SplendorRoom.onStartGame.
 */
class GameDealTest extends HammerTestBase {

    private static final GemColor[] FIVE = {
            GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY, GemColor.DIAMOND, GemColor.ONYX
    };

    @Test
    @DisplayName("StartGame 딜 → GameStateNoti: 상태·턴·토큰더미·보드12장·덱카운트·귀족·플레이어")
    void deal_initialSnapshot_broadcast() throws Exception {
        Started s = startGame2p();
        GameStateNoti gs = s.initial();

        // 상태/턴
        assertEquals(RoomState.ROOM_PLAYING, gs.getState(), "딜 후 PLAYING");
        assertEquals(1, gs.getTurnNumber(), "턴 1");
        assertEquals(s.host().userId(), gs.getCurrentTurnUserId(), "선턴 = seat0 = host");
        assertFalse(gs.getFinalRound(), "딜 직후 finalRound false");
        // 회차3: 턴 타이머 적용 → turnDeadlineEpochMs 가 절대시각(now+60s)으로 설정됨.
        assertTrue(gs.getTurnDeadlineEpochMs() > 0, "턴 타이머 적용(회차3): turnDeadline > 0");

        // 토큰 더미(2인): 5색 각 4, 황금 5
        Map<GemColor, Integer> bank = Snap.bank(gs);
        for (GemColor c : FIVE) {
            assertEquals(4, bank.getOrDefault(c, 0), "bank " + c);
        }
        assertEquals(5, bank.getOrDefault(GemColor.GOLD, 0), "gold 5");

        // 공개 카드: 총 12, 티어별 4
        assertEquals(12, gs.getBoardCardsCount(), "공개 카드 12장");
        assertEquals(4, Snap.boardTier(gs, Tier.TIER_1).size(), "티어1 4장");
        assertEquals(4, Snap.boardTier(gs, Tier.TIER_2).size(), "티어2 4장");
        assertEquals(4, Snap.boardTier(gs, Tier.TIER_3).size(), "티어3 4장");

        // 덱 잔여: [40-4, 30-4, 20-4]
        assertEquals(3, gs.getDeckCountsCount());
        assertEquals(36, gs.getDeckCounts(0), "티어1 덱 잔여");
        assertEquals(26, gs.getDeckCounts(1), "티어2 덱 잔여");
        assertEquals(16, gs.getDeckCounts(2), "티어3 덱 잔여");

        // 귀족: 인원+1 = 3
        assertEquals(3, gs.getNoblesCount(), "귀족 인원+1");

        // 플레이어: 2, 초기값
        assertEquals(2, gs.getPlayersCount());
        for (PlayerPublic p : gs.getPlayersList()) {
            assertEquals(0, p.getPrestige(), "명성 0");
            assertEquals(0, Snap.totalTokens(p), "보유 토큰 0");
            assertEquals(0, p.getOwnedCardIdsCount(), "구매 카드 0");
            assertFalse(p.getMustDiscard(), "must-discard 아님");
        }
    }
}
