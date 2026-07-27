package com.nhn.boardgame.splendor.game;

import org.junit.jupiter.api.Test;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SplendorEngine 규칙 self-check(회차 2). 순수 로직이라 서버 없이 실행된다.
 * {@code ./gradlew test} 로 실행. (통합/클라 연동 테스트는 server-test 프로젝트가 담당)
 */
class SplendorEngineTest {

    private GameState twoPlayers() {
        GameState gs = new GameState();
        gs.players.add(new Player(1, "A", 0, true));
        gs.players.add(new Player(2, "B", 1, false));
        return gs;
    }

    @Test
    void dealSetsUpBoardAndBank() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(42));
        for (Gem g : Gem.GEMS) {
            assertEquals(4, gs.bank(g), "2인 각 색 토큰 4");
        }
        assertEquals(5, gs.bank(Gem.GOLD), "황금 5");
        for (int t : GameState.TIERS) {
            assertEquals(4, gs.faceUp.get(t).size(), "티어별 공개 4장");
        }
        assertEquals(3, gs.nobles.size(), "귀족 인원+1");
        assertEquals(1, gs.turnNumber);
        assertEquals(0, gs.currentSeat);
    }

    @Test
    void threeDifferentTakesAndAdvancesTurn() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        int r = SplendorEngine.takeTokens(gs, a, true, List.of(Gem.EMERALD, Gem.RUBY, Gem.ONYX));
        assertEquals(SplendorEngine.OK, r);
        assertEquals(1, a.token(Gem.EMERALD));
        assertEquals(3, a.totalTokens());
        assertEquals(3, gs.bank(Gem.EMERALD));
        assertEquals(2, gs.turnNumber, "성공 시 턴 이동");
        assertEquals(1, gs.currentSeat);
    }

    @Test
    void threeDifferentRejectsDuplicateAndGold() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        assertEquals(SplendorEngine.ERR_INVALID_TOKEN_SELECTION,
                SplendorEngine.takeTokens(gs, a, true, List.of(Gem.EMERALD, Gem.EMERALD)));
        assertEquals(SplendorEngine.ERR_INVALID_TOKEN_SELECTION,
                SplendorEngine.takeTokens(gs, a, true, List.of(Gem.GOLD)));
        assertEquals(1, gs.turnNumber, "거부 시 턴 불변");
        assertEquals(0, a.totalTokens(), "거부 시 상태 불변");
    }

    @Test
    void twoSameNeedsBankFour() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1)); // bank 각 색 4
        Player a = gs.players.get(0);
        assertEquals(SplendorEngine.OK, SplendorEngine.takeTokens(gs, a, false, List.of(Gem.RUBY)));
        assertEquals(2, a.token(Gem.RUBY));
        assertEquals(2, gs.bank(Gem.RUBY));
        Player b = gs.players.get(1);
        assertEquals(SplendorEngine.ERR_TWO_SAME_NOT_ALLOWED,
                SplendorEngine.takeTokens(gs, b, false, List.of(Gem.RUBY)), "더미<4면 거부");
    }

    @Test
    void reserveGainsGoldAndEnforcesLimit() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        int boardCard = gs.faceUp.get(1).get(0).cardId();
        assertEquals(SplendorEngine.OK, SplendorEngine.reserveCard(gs, a, true, boardCard, 0));
        assertEquals(1, a.reservedCards.size());
        assertEquals(1, a.token(Gem.GOLD), "예약 시 황금 1 획득");
        assertEquals(4, gs.bank(Gem.GOLD));
        SplendorEngine.reserveCard(gs, a, false, 0, 1); // 덱 top
        SplendorEngine.reserveCard(gs, a, false, 0, 1);
        assertEquals(3, a.reservedCards.size());
        assertEquals(SplendorEngine.ERR_RESERVE_LIMIT, SplendorEngine.reserveCard(gs, a, false, 0, 1));
    }

    @Test
    void purchaseAppliesDiscountAndGoldSubstitution() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Map<Gem, Integer> cost = new EnumMap<>(Gem.class);
        cost.put(Gem.RUBY, 3);
        cost.put(Gem.EMERALD, 1);
        Card card = new Card(9001, 1, Gem.DIAMOND, 2, cost);
        gs.faceUp.get(1).add(card);
        a.bonuses.put(Gem.RUBY, 1);               // 할인: RUBY 3→2
        a.tokens.put(Gem.RUBY, 1);
        a.tokens.put(Gem.EMERALD, 1);
        a.tokens.put(Gem.GOLD, 1);                // RUBY 부족분 1을 황금으로 대체
        gs.turnNumber = 1;
        gs.currentSeat = 0;
        assertEquals(SplendorEngine.OK, SplendorEngine.purchaseCard(gs, a, false, 9001, null));
        assertEquals(2, a.prestige);
        assertEquals(1, a.bonus(Gem.DIAMOND), "구매 카드 보너스 획득");
        assertEquals(0, a.token(Gem.RUBY));
        assertEquals(0, a.token(Gem.EMERALD));
        assertEquals(0, a.token(Gem.GOLD));
        assertTrue(a.ownedCards.contains(card));
        assertEquals(2, gs.turnNumber);
    }

    @Test
    void purchaseRejectsWhenUnaffordable() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Map<Gem, Integer> cost = new EnumMap<>(Gem.class);
        cost.put(Gem.RUBY, 3);
        Card card = new Card(9002, 1, Gem.DIAMOND, 1, cost);
        gs.faceUp.get(1).add(card);
        a.tokens.put(Gem.RUBY, 1); // 부족, 황금 없음
        assertEquals(SplendorEngine.ERR_CANNOT_AFFORD, SplendorEngine.purchaseCard(gs, a, false, 9002, null));
    }

    @Test
    void overflowTriggersMustDiscardAndHoldsTurn() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        a.tokens.put(Gem.EMERALD, 9);
        assertEquals(SplendorEngine.OK, SplendorEngine.takeTokens(gs, a, false, List.of(Gem.RUBY)));
        assertEquals(11, a.totalTokens());
        assertTrue(a.mustDiscard, "10 초과 시 MUST_DISCARD");
        assertEquals(1, gs.turnNumber, "반환 전까지 턴 유지");

        Map<Gem, Integer> discard = new EnumMap<>(Gem.class);
        discard.put(Gem.EMERALD, 1);
        assertEquals(SplendorEngine.OK, SplendorEngine.discardTokens(gs, a, discard));
        assertFalse(a.mustDiscard);
        assertEquals(10, a.totalTokens());
        assertEquals(2, gs.turnNumber, "반환 후 턴 진행");
    }

    @Test
    void discardRejectsWrongCount() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        a.tokens.put(Gem.EMERALD, 9);
        SplendorEngine.takeTokens(gs, a, false, List.of(Gem.RUBY)); // 11개, mustDiscard
        Map<Gem, Integer> tooFew = new EnumMap<>(Gem.class);
        tooFew.put(Gem.EMERALD, 0); // 반환 0 → 11 유지 ≠ 10
        assertEquals(SplendorEngine.ERR_INVALID_DISCARD, SplendorEngine.discardTokens(gs, a, tooFew));
        assertTrue(a.mustDiscard, "잘못된 반환은 상태 불변");
    }

    // ── 회차 3: 귀족·마감·순위·타이머 ──

    @Test
    void nobleAutoGrantedOnPurchase() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Map<Gem, Integer> req = new EnumMap<>(Gem.class);
        req.put(Gem.DIAMOND, 1);
        gs.nobles.add(new Noble(50, 3, req));           // 다이아 보너스 1 요구
        Card free = new Card(8001, 1, Gem.DIAMOND, 0, new EnumMap<>(Gem.class)); // 무료·다이아 보너스
        gs.faceUp.get(1).add(free);
        gs.turnNumber = 1;
        gs.currentSeat = 0;
        assertEquals(SplendorEngine.OK, SplendorEngine.purchaseCard(gs, a, false, 8001, null));
        assertEquals(1, a.bonus(Gem.DIAMOND));
        assertTrue(a.nobleIds.contains(50));
        assertEquals(3, a.prestige, "카드 0 + 귀족 3");
        assertNotNull(gs.pendingNobleVisit);
        assertEquals(50, gs.pendingNobleVisit.nobleId());
        assertTrue(gs.nobles.isEmpty(), "부여된 귀족은 공개 목록에서 제거");
    }

    @Test
    void winSetsFinalRoundThenEndsAtSeatZero() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Player b = gs.players.get(1);
        gs.turnNumber = 1;
        gs.currentSeat = 0;
        a.prestige = 15;
        gs.faceUp.get(1).add(new Card(8100, 1, Gem.EMERALD, 0, new EnumMap<>(Gem.class)));
        assertEquals(SplendorEngine.OK, SplendorEngine.purchaseCard(gs, a, false, 8100, null));
        assertTrue(gs.finalRound, "15점 도달 → 최종 라운드");
        assertFalse(gs.gameOver, "아직 좌석0 복귀 전");
        assertEquals(1, gs.currentSeat);
        gs.faceUp.get(1).add(new Card(8101, 1, Gem.EMERALD, 0, new EnumMap<>(Gem.class)));
        assertEquals(SplendorEngine.OK, SplendorEngine.purchaseCard(gs, b, false, 8101, null));
        assertTrue(gs.gameOver, "좌석0 복귀 → 종료");
        assertEquals(SplendorEngine.REASON_PRESTIGE, gs.reason);
    }

    @Test
    void rankingTiebreakByFewerCards() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Player b = gs.players.get(1);
        a.prestige = 15;
        b.prestige = 15;
        for (int i = 0; i < 5; i++) {
            a.ownedCards.add(new Card(7000 + i, 1, Gem.EMERALD, 3, new EnumMap<>(Gem.class)));
        }
        for (int i = 0; i < 3; i++) {
            b.ownedCards.add(new Card(7100 + i, 1, Gem.EMERALD, 5, new EnumMap<>(Gem.class)));
        }
        SplendorEngine.RankEntry ae = null;
        SplendorEngine.RankEntry be = null;
        for (SplendorEngine.RankEntry e : SplendorEngine.ranking(gs)) {
            if (e.player() == a) {
                ae = e;
            } else if (e.player() == b) {
                be = e;
            }
        }
        assertNotNull(ae);
        assertNotNull(be);
        assertEquals(1, be.rank(), "동점 시 카드 적은 쪽 1위");
        assertTrue(be.winner());
        assertEquals(2, ae.rank());
        assertFalse(ae.winner());
    }

    @Test
    void droppedPlayerNeverWins() {
        GameState gs = twoPlayers();
        Player a = gs.players.get(0);
        Player b = gs.players.get(1);
        a.prestige = 20;   // 최고 점수지만
        a.dropped = true;  // 드롭 → 패배
        b.prestige = 5;
        SplendorEngine.RankEntry ae = null;
        SplendorEngine.RankEntry be = null;
        for (SplendorEngine.RankEntry e : SplendorEngine.ranking(gs)) {
            if (e.player() == a) {
                ae = e;
            } else if (e.player() == b) {
                be = e;
            }
        }
        assertEquals(1, be.rank(), "잔존자 승");
        assertTrue(be.winner());
        assertFalse(ae.winner(), "드롭 플레이어는 승자 아님");
    }

    @Test
    void timeoutDefaultTakesAndAdvances() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        int prevTurn = gs.turnNumber;
        SplendorEngine.timeoutDefault(gs, a);
        assertEquals(3, a.totalTokens(), "기본 행동: 서로 다른 3색 획득");
        assertEquals(prevTurn + 1, gs.turnNumber, "턴 진행");
    }

    @Test
    void timeoutDefaultAutoDiscardsWhenOver() {
        GameState gs = twoPlayers();
        SplendorEngine.deal(gs, new Random(1));
        Player a = gs.players.get(0);
        a.tokens.put(Gem.EMERALD, 11);
        a.mustDiscard = true;
        int prevTurn = gs.turnNumber;
        SplendorEngine.timeoutDefault(gs, a);
        assertEquals(10, a.totalTokens(), "초과분 자동 반환");
        assertFalse(a.mustDiscard);
        assertEquals(prevTurn + 1, gs.turnNumber);
    }
}
