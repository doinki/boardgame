package com.nhn.boardgame.splendor.game;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * 정본(official) 스플렌더 개발 카드 90장 + 귀족 10장 데이터.
 *
 * <p><b>출처·검증</b>: 아래 값은 실제 스플렌더 게임의 정본 카드 목록을 하드코딩한 것이다.
 * 2026-07-30 전수 검수에서, 편향을 막기 위해 서로 독립적으로 수집한 두 공식 참조본
 * (A: 룰북/BGG 중심, B: 독립 오픈소스 데이터·위키 교차)과 8-튜플
 * {@code (tier, bonus, prestige, 색별 비용 5)} 멀티셋으로 기계 비교했다.
 * 결과는 개발 카드 <b>89/90</b>·귀족 10/10 일치였고, 유일한 불일치였던 <b>카드 305</b>
 * (티어3 blue 3점)의 white/black 비용이 서로 뒤바뀌어 있던 것을 정정했다
 * (white 5·black 3 → white 3·black 5). 검수 경위·근거는 {@code .gameanvil/docs/audit/verdict.md}.
 * 정본이므로 카드는 자기 보너스 색을 비용으로 요구할 수 있다(예: 카드 222 = 녹색 보너스, emerald 3 요구).
 *
 * <p>불변식(CardDataTest·SplendorEngineTest 로 기계 검증): 장수 티어1=40·티어2=30·티어3=20·귀족=10,
 * 색당 티어1 8·티어2 6·티어3 4, 명성 범위 티어1 0~1·티어2 1~3·티어3 3~5, 귀족 각 3점.
 * 티어별 명성 총합 5 / 55 / 80.
 *
 * <p><b>대칭 불변식</b>(위 집계 불변식만으로는 부족해서 추가): 색별 총 비용 합이 5색 모두 동일(각 117),
 * 티어3은 (명성, 비용 형태) 묶음마다 "가장 많이 요구하는 색"이 5색을 정확히 한 바퀴 돈다.
 * 두 색의 비용을 맞바꾸는 오류는 장수·색분포·명성 총합 같은 <b>집계량을 전부 보존</b>하므로
 * 집계 검증으로는 원리적으로 잡히지 않는다 — 카드 305 오류가 실제 사례였다.
 *
 * <p>색 매핑(정본 표기 → 엔진 Gem): White=DIAMOND, Blue=SAPPHIRE, Green=EMERALD, Red=RUBY, Black=ONYX.
 * 카드 id: 티어1=101~140, 티어2=201~230, 티어3=301~320 (귀족 id 1~10 과 별도 공간).
 */
public final class CardData {

    private CardData() {
    }

    // 원본 CSV 컬럼 순서에 맞춘 비용 인자 순서: (onyx=Black, sapphire=Blue, emerald=Green, ruby=Red, diamond=White)
    private static Card card(int id, int tier, Gem bonus, int pv,
                             int onyx, int sapphire, int emerald, int ruby, int diamond) {
        Map<Gem, Integer> cost = new EnumMap<>(Gem.class);
        if (onyx > 0) {
            cost.put(Gem.ONYX, onyx);
        }
        if (sapphire > 0) {
            cost.put(Gem.SAPPHIRE, sapphire);
        }
        if (emerald > 0) {
            cost.put(Gem.EMERALD, emerald);
        }
        if (ruby > 0) {
            cost.put(Gem.RUBY, ruby);
        }
        if (diamond > 0) {
            cost.put(Gem.DIAMOND, diamond);
        }
        return new Card(id, tier, bonus, pv, cost);
    }

    private static final List<Card> TIER1 = List.of(
            // 흑(ONYX) 보너스
            card(101, 1, Gem.ONYX, 0, 0, 1, 1, 1, 1),
            card(102, 1, Gem.ONYX, 0, 0, 2, 1, 1, 1),
            card(103, 1, Gem.ONYX, 0, 0, 2, 0, 1, 2),
            card(104, 1, Gem.ONYX, 0, 1, 0, 1, 3, 0),
            card(105, 1, Gem.ONYX, 0, 0, 0, 2, 1, 0),
            card(106, 1, Gem.ONYX, 0, 0, 0, 2, 0, 2),
            card(107, 1, Gem.ONYX, 0, 0, 0, 3, 0, 0),
            card(108, 1, Gem.ONYX, 1, 0, 4, 0, 0, 0),
            // 청(SAPPHIRE) 보너스
            card(109, 1, Gem.SAPPHIRE, 0, 1, 0, 1, 1, 1),
            card(110, 1, Gem.SAPPHIRE, 0, 1, 0, 1, 2, 1),
            card(111, 1, Gem.SAPPHIRE, 0, 0, 0, 2, 2, 1),
            card(112, 1, Gem.SAPPHIRE, 0, 0, 1, 3, 1, 0),
            card(113, 1, Gem.SAPPHIRE, 0, 2, 0, 0, 0, 1),
            card(114, 1, Gem.SAPPHIRE, 0, 2, 0, 2, 0, 0),
            card(115, 1, Gem.SAPPHIRE, 0, 3, 0, 0, 0, 0),
            card(116, 1, Gem.SAPPHIRE, 1, 0, 0, 0, 4, 0),
            // 백(DIAMOND) 보너스
            card(117, 1, Gem.DIAMOND, 0, 1, 1, 1, 1, 0),
            card(118, 1, Gem.DIAMOND, 0, 1, 1, 2, 1, 0),
            card(119, 1, Gem.DIAMOND, 0, 1, 2, 2, 0, 0),
            card(120, 1, Gem.DIAMOND, 0, 1, 1, 0, 0, 3),
            card(121, 1, Gem.DIAMOND, 0, 1, 0, 0, 2, 0),
            card(122, 1, Gem.DIAMOND, 0, 2, 2, 0, 0, 0),
            card(123, 1, Gem.DIAMOND, 0, 0, 3, 0, 0, 0),
            card(124, 1, Gem.DIAMOND, 1, 0, 0, 4, 0, 0),
            // 녹(EMERALD) 보너스
            card(125, 1, Gem.EMERALD, 0, 1, 1, 0, 1, 1),
            card(126, 1, Gem.EMERALD, 0, 2, 1, 0, 1, 1),
            card(127, 1, Gem.EMERALD, 0, 2, 1, 0, 2, 0),
            card(128, 1, Gem.EMERALD, 0, 0, 3, 1, 0, 1),
            card(129, 1, Gem.EMERALD, 0, 0, 1, 0, 0, 2),
            card(130, 1, Gem.EMERALD, 0, 0, 2, 0, 2, 0),
            card(131, 1, Gem.EMERALD, 0, 0, 0, 0, 3, 0),
            card(132, 1, Gem.EMERALD, 1, 4, 0, 0, 0, 0),
            // 적(RUBY) 보너스
            card(133, 1, Gem.RUBY, 0, 1, 1, 1, 0, 1),
            card(134, 1, Gem.RUBY, 0, 1, 1, 1, 0, 2),
            card(135, 1, Gem.RUBY, 0, 2, 0, 1, 0, 2),
            card(136, 1, Gem.RUBY, 0, 3, 0, 0, 1, 1),
            card(137, 1, Gem.RUBY, 0, 0, 2, 1, 0, 0),
            card(138, 1, Gem.RUBY, 0, 0, 0, 0, 2, 2),
            card(139, 1, Gem.RUBY, 0, 0, 0, 0, 0, 3),
            card(140, 1, Gem.RUBY, 1, 0, 0, 0, 0, 4)
    );

    private static final List<Card> TIER2 = List.of(
            // 흑(ONYX)
            card(201, 2, Gem.ONYX, 1, 0, 2, 2, 0, 3),
            card(202, 2, Gem.ONYX, 1, 2, 0, 3, 0, 3),
            card(203, 2, Gem.ONYX, 2, 0, 1, 4, 2, 0),
            card(204, 2, Gem.ONYX, 2, 0, 0, 5, 3, 0),
            card(205, 2, Gem.ONYX, 2, 0, 0, 0, 0, 5),
            card(206, 2, Gem.ONYX, 3, 6, 0, 0, 0, 0),
            // 청(SAPPHIRE)
            card(207, 2, Gem.SAPPHIRE, 1, 0, 2, 2, 3, 0),
            card(208, 2, Gem.SAPPHIRE, 1, 3, 2, 3, 0, 0),
            card(209, 2, Gem.SAPPHIRE, 2, 0, 3, 0, 0, 5),
            card(210, 2, Gem.SAPPHIRE, 2, 4, 0, 0, 1, 2),
            card(211, 2, Gem.SAPPHIRE, 2, 0, 5, 0, 0, 0),
            card(212, 2, Gem.SAPPHIRE, 3, 0, 6, 0, 0, 0),
            // 백(DIAMOND)
            card(213, 2, Gem.DIAMOND, 1, 2, 0, 3, 2, 0),
            card(214, 2, Gem.DIAMOND, 1, 0, 3, 0, 3, 2),
            card(215, 2, Gem.DIAMOND, 2, 2, 0, 1, 4, 0),
            card(216, 2, Gem.DIAMOND, 2, 3, 0, 0, 5, 0),
            card(217, 2, Gem.DIAMOND, 2, 0, 0, 0, 5, 0),
            card(218, 2, Gem.DIAMOND, 3, 0, 0, 0, 0, 6),
            // 녹(EMERALD)
            card(219, 2, Gem.EMERALD, 1, 0, 0, 2, 3, 3),
            card(220, 2, Gem.EMERALD, 1, 2, 3, 0, 0, 2),
            card(221, 2, Gem.EMERALD, 2, 1, 2, 0, 0, 4),
            card(222, 2, Gem.EMERALD, 2, 0, 5, 3, 0, 0),
            card(223, 2, Gem.EMERALD, 2, 0, 0, 5, 0, 0),
            card(224, 2, Gem.EMERALD, 3, 0, 0, 6, 0, 0),
            // 적(RUBY)
            card(225, 2, Gem.RUBY, 1, 3, 0, 0, 2, 2),
            card(226, 2, Gem.RUBY, 1, 3, 3, 0, 2, 0),
            card(227, 2, Gem.RUBY, 2, 0, 4, 2, 0, 1),
            card(228, 2, Gem.RUBY, 2, 5, 0, 0, 0, 3),
            card(229, 2, Gem.RUBY, 2, 5, 0, 0, 0, 0),
            card(230, 2, Gem.RUBY, 3, 0, 0, 0, 6, 0)
    );

    private static final List<Card> TIER3 = List.of(
            // 흑(ONYX)
            card(301, 3, Gem.ONYX, 3, 0, 3, 5, 3, 3),
            card(302, 3, Gem.ONYX, 4, 0, 0, 0, 7, 0),
            card(303, 3, Gem.ONYX, 4, 3, 0, 3, 6, 0),
            card(304, 3, Gem.ONYX, 5, 3, 0, 0, 7, 0),
            // 청(SAPPHIRE)
            card(305, 3, Gem.SAPPHIRE, 3, 5, 0, 3, 3, 3),
            card(306, 3, Gem.SAPPHIRE, 4, 0, 0, 0, 0, 7),
            card(307, 3, Gem.SAPPHIRE, 4, 3, 3, 0, 0, 6),
            card(308, 3, Gem.SAPPHIRE, 5, 0, 3, 0, 0, 7),
            // 백(DIAMOND)
            card(309, 3, Gem.DIAMOND, 3, 3, 3, 3, 5, 0),
            card(310, 3, Gem.DIAMOND, 4, 7, 0, 0, 0, 0),
            card(311, 3, Gem.DIAMOND, 4, 6, 0, 0, 3, 3),
            card(312, 3, Gem.DIAMOND, 5, 7, 0, 0, 0, 3),
            // 녹(EMERALD)
            card(313, 3, Gem.EMERALD, 3, 3, 3, 0, 3, 5),
            card(314, 3, Gem.EMERALD, 4, 0, 7, 0, 0, 0),
            card(315, 3, Gem.EMERALD, 4, 0, 6, 3, 0, 3),
            card(316, 3, Gem.EMERALD, 5, 0, 7, 3, 0, 0),
            // 적(RUBY)
            card(317, 3, Gem.RUBY, 3, 3, 5, 3, 0, 3),
            card(318, 3, Gem.RUBY, 4, 0, 0, 7, 0, 0),
            card(319, 3, Gem.RUBY, 4, 0, 3, 6, 3, 0),
            card(320, 3, Gem.RUBY, 5, 0, 0, 7, 3, 0)
    );

    /** 티어별 카드 목록(새 리스트 — 호출자가 셔플해도 원본 불변). */
    public static List<Card> tier(int t) {
        return switch (t) {
            case 1 -> new ArrayList<>(TIER1);
            case 2 -> new ArrayList<>(TIER2);
            case 3 -> new ArrayList<>(TIER3);
            default -> throw new IllegalArgumentException("invalid tier: " + t);
        };
    }

    /** 전체 귀족 10장(새 리스트). 각 3점. 요건: 2색 각 4 (5장) 또는 3색 각 3 (5장). */
    public static List<Noble> allNobles() {
        List<Noble> nobles = new ArrayList<>();
        nobles.add(noble(1, Gem.RUBY, 4, Gem.EMERALD, 4));
        nobles.add(noble(2, Gem.EMERALD, 4, Gem.SAPPHIRE, 4));
        nobles.add(noble(3, Gem.SAPPHIRE, 4, Gem.DIAMOND, 4));
        nobles.add(noble(4, Gem.DIAMOND, 4, Gem.ONYX, 4));
        nobles.add(noble(5, Gem.ONYX, 4, Gem.RUBY, 4));
        nobles.add(noble(6, Gem.RUBY, 3, Gem.EMERALD, 3, Gem.SAPPHIRE, 3));
        nobles.add(noble(7, Gem.SAPPHIRE, 3, Gem.EMERALD, 3, Gem.DIAMOND, 3));
        nobles.add(noble(8, Gem.SAPPHIRE, 3, Gem.DIAMOND, 3, Gem.ONYX, 3));
        nobles.add(noble(9, Gem.DIAMOND, 3, Gem.ONYX, 3, Gem.RUBY, 3));
        nobles.add(noble(10, Gem.ONYX, 3, Gem.RUBY, 3, Gem.EMERALD, 3));
        return nobles;
    }

    /** req 는 (Gem, count) 쌍의 나열. */
    private static Noble noble(int id, Object... req) {
        Map<Gem, Integer> requirement = new EnumMap<>(Gem.class);
        for (int i = 0; i < req.length; i += 2) {
            requirement.put((Gem) req[i], (Integer) req[i + 1]);
        }
        return new Noble(id, 3, requirement);
    }
}
