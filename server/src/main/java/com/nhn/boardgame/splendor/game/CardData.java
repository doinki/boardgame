package com.nhn.boardgame.splendor.game;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * 정적 개발 카드/귀족 세트(game-content 데이터).
 *
 * <p><b>주의</b>: 이 세트는 스플렌더 표준 규칙에 부합하는 <b>결정론적 대표 데이터</b>다
 * (장수: 티어1 40·티어2 30·티어3 20, 귀족 10; 티어별로 비용·명성이 상승).
 * 공식 스플렌더 카드의 정확한 비용/보너스 수치와 1:1 일치하지는 않으며, 필요 시
 * 이 클래스만 교체하면 된다(엔진 규칙은 카드 수치와 독립적으로 동작).
 *
 * <p>카드 id: 티어1=101~140, 티어2=201~230, 티어3=301~320 (귀족 id 1~10 과 별도 공간).
 * 비용은 카드 자신의 bonus 색을 포함하지 않는다.
 */
public final class CardData {

    private static final Gem[] G = Gem.GEMS; // 5색(황금 제외)

    private CardData() {
    }

    /** 티어별 카드 목록(새 리스트). */
    public static List<Card> tier(int t) {
        return switch (t) {
            case 1 -> build(1, 40);
            case 2 -> build(2, 30);
            case 3 -> build(3, 20);
            default -> throw new IllegalArgumentException("invalid tier: " + t);
        };
    }

    /** 전체 귀족 10장(새 리스트). */
    public static List<Noble> allNobles() {
        List<Noble> nobles = new ArrayList<>();
        // 5장: 서로 다른 3색 각 3개 요구
        for (int i = 0; i < 5; i++) {
            Map<Gem, Integer> req = new EnumMap<>(Gem.class);
            req.put(G[i % 5], 3);
            req.put(G[(i + 1) % 5], 3);
            req.put(G[(i + 2) % 5], 3);
            nobles.add(new Noble(i + 1, 3, req));
        }
        // 5장: 서로 다른 2색 각 4개 요구
        for (int i = 0; i < 5; i++) {
            Map<Gem, Integer> req = new EnumMap<>(Gem.class);
            req.put(G[i % 5], 4);
            req.put(G[(i + 1) % 5], 4);
            nobles.add(new Noble(6 + i, 3, req));
        }
        return nobles;
    }

    private static List<Card> build(int tier, int count) {
        List<Card> cards = new ArrayList<>(count);
        int idBase = tier * 100;
        for (int i = 0; i < count; i++) {
            Gem bonus = G[i % 5];
            cards.add(new Card(idBase + i + 1, tier, bonus, prestigeFor(tier, i), costFor(tier, i)));
        }
        return cards;
    }

    private static int prestigeFor(int tier, int i) {
        return switch (tier) {
            case 1 -> (i % 8 == 7) ? 1 : 0;   // 대부분 0, 일부 1
            case 2 -> 1 + (i % 3);            // 1~3
            case 3 -> 3 + (i % 3);            // 3~5
            default -> 0;
        };
    }

    private static Map<Gem, Integer> costFor(int tier, int i) {
        Map<Gem, Integer> cost = new EnumMap<>(Gem.class);
        int v = i % 3; // 0,1,2 변주
        switch (tier) {
            case 1 -> {
                put(cost, G[(i + 1) % 5], 2 + (v == 0 ? 1 : 0)); // 2~3
                put(cost, G[(i + 2) % 5], 1 + (v == 2 ? 1 : 0)); // 1~2
                if (v == 1) {
                    put(cost, G[(i + 3) % 5], 1);
                }
            }
            case 2 -> {
                put(cost, G[(i + 1) % 5], 3);
                put(cost, G[(i + 2) % 5], 2 + (v == 0 ? 1 : 0));
                put(cost, G[(i + 3) % 5], 2);
            }
            case 3 -> {
                put(cost, G[(i + 1) % 5], 3 + v);
                put(cost, G[(i + 2) % 5], 3);
                put(cost, G[(i + 3) % 5], 3);
                put(cost, G[(i + 4) % 5], 3 - (v == 2 ? 1 : 0));
            }
            default -> {
            }
        }
        return cost;
    }

    private static void put(Map<Gem, Integer> m, Gem g, int n) {
        if (n > 0) {
            m.merge(g, n, Integer::sum);
        }
    }
}
