package com.nhn.boardgame.splendor.game;

import org.junit.jupiter.api.Test;

import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 정본 스플렌더 카드/귀족 데이터 불변식 검증(팀리드 지정 자가 검증 항목).
 */
class CardDataTest {

    @Test
    void tierCardCounts() {
        assertEquals(40, CardData.tier(1).size(), "티어1 40장");
        assertEquals(30, CardData.tier(2).size(), "티어2 30장");
        assertEquals(20, CardData.tier(3).size(), "티어3 20장");
        assertEquals(10, CardData.allNobles().size(), "귀족 10장");
    }

    @Test
    void bonusColorDistribution() {
        assertColorDistribution(CardData.tier(1), 8);
        assertColorDistribution(CardData.tier(2), 6);
        assertColorDistribution(CardData.tier(3), 4);
    }

    private void assertColorDistribution(List<Card> cards, int expectedPerColor) {
        Map<Gem, Integer> count = new EnumMap<>(Gem.class);
        for (Card c : cards) {
            count.merge(c.bonus(), 1, Integer::sum);
        }
        for (Gem g : Gem.GEMS) { // 황금 제외 5색
            assertEquals(expectedPerColor, count.getOrDefault(g, 0), "색당 카드 수: " + g);
        }
    }

    @Test
    void prestigeRangesAndSums() {
        assertRangeAndSum(CardData.tier(1), 0, 1, 5);
        assertRangeAndSum(CardData.tier(2), 1, 3, 55);
        assertRangeAndSum(CardData.tier(3), 3, 5, 80);
    }

    private void assertRangeAndSum(List<Card> cards, int min, int max, int expectedSum) {
        int sum = 0;
        for (Card c : cards) {
            assertTrue(c.prestige() >= min && c.prestige() <= max,
                    "명성 범위 [" + min + "," + max + "]: card " + c.cardId() + " = " + c.prestige());
            sum += c.prestige();
        }
        assertEquals(expectedSum, sum, "티어 명성 총합");
    }

    @Test
    void uniqueCardIdsInExpectedBands() {
        Set<Integer> ids = new HashSet<>();
        for (Card c : CardData.tier(1)) {
            assertTrue(c.cardId() >= 101 && c.cardId() <= 140, "티어1 id 101~140: " + c.cardId());
            assertTrue(ids.add(c.cardId()), "고유 id: " + c.cardId());
        }
        for (Card c : CardData.tier(2)) {
            assertTrue(c.cardId() >= 201 && c.cardId() <= 230, "티어2 id 201~230: " + c.cardId());
            assertTrue(ids.add(c.cardId()), "고유 id: " + c.cardId());
        }
        for (Card c : CardData.tier(3)) {
            assertTrue(c.cardId() >= 301 && c.cardId() <= 320, "티어3 id 301~320: " + c.cardId());
            assertTrue(ids.add(c.cardId()), "고유 id: " + c.cardId());
        }
        assertEquals(90, ids.size(), "총 90장 고유 id");
    }

    @Test
    void nobleRequirementsAreValidForms() {
        Set<Integer> ids = new HashSet<>();
        for (Noble n : CardData.allNobles()) {
            assertEquals(3, n.prestige(), "귀족 명성 3");
            assertTrue(ids.add(n.nobleId()), "고유 귀족 id: " + n.nobleId());
            int colors = n.requirement().size();
            int total = 0;
            for (int v : n.requirement().values()) {
                total += v;
            }
            // 2색 각 4(합 8) 또는 3색 각 3(합 9)
            boolean twoByFour = colors == 2 && total == 8 && allEqual(n.requirement(), 4);
            boolean threeByThree = colors == 3 && total == 9 && allEqual(n.requirement(), 3);
            assertTrue(twoByFour || threeByThree,
                    "귀족 요건 형태(2색×4 또는 3색×3): noble " + n.nobleId() + " = " + n.requirement());
        }
        assertEquals(10, ids.size());
    }

    private boolean allEqual(Map<Gem, Integer> req, int value) {
        for (int v : req.values()) {
            if (v != value) {
                return false;
            }
        }
        return true;
    }
}
