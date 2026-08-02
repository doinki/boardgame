package com.nhn.boardgame.splendor.game;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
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

    // ------------------------------------------------------------------
    // 대칭 불변식 (2026-07-30 카드 데이터 전수 검수 후 추가된 회귀 가드)
    //
    // 위의 집계 검증(장수·색분포·명성 범위/총합·id 대역)은 개별 비용을 보지 않는다.
    // 더 중요한 건, 두 색의 비용을 맞바꾸는 오류는 그 집계량을 전부 보존하므로
    // 집계 검증으로는 원리적으로 잡을 수 없다는 점이다. 아래 불변식이 그 부류를 잡는다.
    // ------------------------------------------------------------------

    /**
     * 색별 총 비용 합이 5색 모두 동일해야 한다(정본 = 색당 117, 총 585).
     *
     * <p>카드 305 의 white/black 뒤바뀜은 white 119 / black 115 의 ±2 비대칭으로 드러났다.
     */
    @Test
    void perColorTotalCostIsSymmetric() {
        Map<Gem, Integer> total = new EnumMap<>(Gem.class);
        for (Gem g : Gem.GEMS) {
            total.put(g, 0);
        }
        int grandTotal = 0;
        for (int tier = 1; tier <= 3; tier++) {
            for (Card c : CardData.tier(tier)) {
                for (Map.Entry<Gem, Integer> e : c.cost().entrySet()) {
                    assertFalse(e.getKey().isGold(), "카드 비용에 황금은 없다: card " + c.cardId());
                    total.merge(e.getKey(), e.getValue(), Integer::sum);
                    grandTotal += e.getValue();
                }
            }
        }

        // 구조적 성질: 어떤 색도 다른 색보다 더/덜 요구되지 않는다(기대값을 실측 총합에서 도출).
        assertEquals(0, grandTotal % Gem.GEMS.length,
                "총 비용이 5색으로 균등 분할 가능해야 한다: " + grandTotal);
        int expectedPerColor = grandTotal / Gem.GEMS.length;
        for (Gem g : Gem.GEMS) {
            assertEquals(expectedPerColor, total.get(g),
                    "색별 총 비용 합 대칭 붕괴 (실측 " + total + ")");
        }
        // 명확성을 위해 정본 기대값도 함께 단정.
        assertEquals(117, expectedPerColor, "정본 색별 총 비용 합");
        assertEquals(585, grandTotal, "정본 총 비용 합");
    }

    /**
     * 티어3 3점 카드군(5장)은 "자기 보너스 색 0 + 한 색 5 + 나머지 세 색 각 3" 형태이며,
     * "5를 요구하는 색"이 5색을 정확히 한 바퀴 돈다.
     */
    @Test
    void tier3ThreePointCardsDemandFiveOfEachColorExactlyOnce() {
        List<Card> group = tier3WithPrestige(3);
        assertEquals(5, group.size(), "티어3 3점 카드 5장");

        Set<Gem> bonuses = EnumSet.noneOf(Gem.class);
        Set<Gem> demandingFive = EnumSet.noneOf(Gem.class);
        for (Card c : group) {
            assertTrue(bonuses.add(c.bonus()), "티어3 3점은 색당 1장: " + c.bonus());
            assertEquals(0, c.cost().getOrDefault(c.bonus(), 0),
                    "티어3 3점은 자기 보너스 색을 요구하지 않는다: card " + c.cardId());
            assertEquals(List.of(5, 3, 3, 3), costValuesDesc(c),
                    "티어3 3점 비용 형태(5+3+3+3): card " + c.cardId());
            Gem five = onlyColorWithCost(c, 5);
            assertTrue(demandingFive.add(five),
                    "'5를 요구하는 색'은 5색 각 1회 — 중복 " + five + " (card " + c.cardId() + ")");
        }
        assertEquals(Gem.GEMS.length, demandingFive.size(),
                "5를 요구하는 색이 5색 전부: " + demandingFive);
    }

    /**
     * 위 3점 전용 불변식을 티어3 전체로 일반화. (명성, 비용 형태) 로 묶으면 4개 묶음
     * (3점 5+3+3+3 / 4점 7 / 4점 6+3+3 / 5점 7+3)이 각각 5장이고, 묶음마다 보너스 색 5색이
     * 한 번씩 등장하며 "가장 많이 요구하는 색"도 5색을 정확히 한 바퀴 돈다.
     */
    @Test
    void tier3GroupsRotatePeakDemandThroughAllFiveColors() {
        Map<String, List<Card>> groups = new LinkedHashMap<>();
        for (Card c : CardData.tier(3)) {
            groups.computeIfAbsent(c.prestige() + " " + costValuesDesc(c), k -> new ArrayList<>()).add(c);
        }
        assertEquals(4, groups.size(), "티어3 (명성, 비용형태) 묶음 4개: " + groups.keySet());

        for (Map.Entry<String, List<Card>> entry : groups.entrySet()) {
            String shape = entry.getKey();
            List<Card> group = entry.getValue();
            assertEquals(5, group.size(), "묶음 [" + shape + "] 은 5장");

            Set<Gem> bonuses = EnumSet.noneOf(Gem.class);
            Set<Gem> peaks = EnumSet.noneOf(Gem.class);
            for (Card c : group) {
                assertTrue(bonuses.add(c.bonus()), "묶음 [" + shape + "] 보너스 색 중복: " + c.bonus());
                Gem peak = peakDemandColor(c);
                assertTrue(peaks.add(peak),
                        "묶음 [" + shape + "] 최대 요구 색 중복 " + peak + " (card " + c.cardId() + ")");
            }
            assertEquals(Gem.GEMS.length, peaks.size(),
                    "묶음 [" + shape + "] 최대 요구 색이 5색 전부: " + peaks);
        }
    }

    private List<Card> tier3WithPrestige(int prestige) {
        List<Card> out = new ArrayList<>();
        for (Card c : CardData.tier(3)) {
            if (c.prestige() == prestige) {
                out.add(c);
            }
        }
        return out;
    }

    /** 0 을 뺀 비용 값을 내림차순으로 — 카드의 비용 "형태" 지문. */
    private List<Integer> costValuesDesc(Card card) {
        List<Integer> values = new ArrayList<>();
        for (Gem g : Gem.GEMS) {
            int v = card.cost().getOrDefault(g, 0);
            if (v > 0) {
                values.add(v);
            }
        }
        values.sort(Comparator.reverseOrder());
        return values;
    }

    /** 정확히 {@code cost} 만큼 요구하는 유일한 색(없거나 둘 이상이면 실패). */
    private Gem onlyColorWithCost(Card card, int cost) {
        Gem found = null;
        for (Gem g : Gem.GEMS) {
            if (card.cost().getOrDefault(g, 0) == cost) {
                assertNull(found, "비용 " + cost + " 인 색이 둘 이상: card " + card.cardId());
                found = g;
            }
        }
        assertNotNull(found, "비용 " + cost + " 인 색이 없다: card " + card.cardId());
        return found;
    }

    /** 가장 많이 요구하는 색. 티어3 카드는 항상 유일한 최대를 가진다(동률이면 실패). */
    private Gem peakDemandColor(Card card) {
        int max = 0;
        for (Gem g : Gem.GEMS) {
            max = Math.max(max, card.cost().getOrDefault(g, 0));
        }
        return onlyColorWithCost(card, max);
    }
}
