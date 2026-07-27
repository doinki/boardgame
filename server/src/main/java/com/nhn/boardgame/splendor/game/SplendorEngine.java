package com.nhn.boardgame.splendor.game;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * 스플렌더 규칙 엔진(순수 로직, 서버 권위). {@link GameState} 를 대상으로 딜/턴 액션을 판정·정산한다.
 *
 * <p>각 액션 메서드는 에러 코드(int)를 반환한다: {@link #OK}(0)=성공, 그 외=거부 사유(error-codes.md).
 * 성공 시 상태를 변경하고, 보유 토큰이 10 초과가 되면 {@code player.mustDiscard=true} 로 표시하고 턴을
 * 넘기지 않는다(그 외에는 다음 좌석으로 턴 이동). 거부 시 상태를 변경하지 않는다.
 *
 * <p>회차 2 범위: 딜·4액션·초과 반환·턴 진행까지. 귀족 자동 방문·15점 마감·최종 라운드·동점은 회차 3.
 */
public final class SplendorEngine {

    public static final int OK = 0;
    // error-codes.md (3xxx 인게임 액션)
    public static final int ERR_NOT_YOUR_TURN = 3001;
    public static final int ERR_INVALID_TOKEN_SELECTION = 3002;
    public static final int ERR_TWO_SAME_NOT_ALLOWED = 3003;
    public static final int ERR_BANK_INSUFFICIENT = 3004;
    public static final int ERR_RESERVE_LIMIT = 3005;
    public static final int ERR_CARD_NOT_FOUND = 3006;
    public static final int ERR_CANNOT_AFFORD = 3007;
    public static final int ERR_INVALID_PAYMENT = 3008;
    public static final int ERR_INVALID_DISCARD = 3009;
    public static final int ERR_INVALID_STATE = 4001;

    public static final int MAX_TOKENS = 10;
    public static final int RESERVE_LIMIT = 3;
    public static final int TWO_SAME_MIN_BANK = 4;
    public static final int BOARD_SLOTS = 4;
    public static final int GOLD_TOTAL = 5;
    public static final int WIN_PRESTIGE = 15;
    public static final String REASON_PRESTIGE = "PRESTIGE_15";
    public static final String REASON_OPPONENTS_LEFT = "OPPONENTS_LEFT";

    private SplendorEngine() {
    }

    /** 초기 딜: 인원별 토큰·덱 셔플·티어별 4장 공개·귀족(인원+1) 공개·시작 플레이어 지정. */
    public static void deal(GameState gs, Random rnd) {
        int pc = gs.players.size();
        int gemCount = (pc <= 2) ? 4 : (pc == 3 ? 5 : 7);
        for (Gem g : Gem.GEMS) {
            gs.bank.put(g, gemCount);
        }
        gs.bank.put(Gem.GOLD, GOLD_TOTAL);

        for (int t : GameState.TIERS) {
            List<Card> cards = CardData.tier(t);
            Collections.shuffle(cards, rnd);
            Deque<Card> pile = gs.drawPiles.get(t);
            pile.addAll(cards);
            List<Card> up = gs.faceUp.get(t);
            for (int k = 0; k < BOARD_SLOTS && !pile.isEmpty(); k++) {
                up.add(pile.pollFirst());
            }
        }

        List<Noble> nobles = new ArrayList<>(CardData.allNobles());
        Collections.shuffle(nobles, rnd);
        int nobleCount = Math.min(pc + 1, nobles.size());
        gs.nobles.addAll(nobles.subList(0, nobleCount));

        gs.turnNumber = 1;
        gs.currentSeat = 0;
        gs.finalRound = false;
        gs.turnDeadlineEpochMs = 0;
    }

    /** 토큰 획득. threeDifferent=true 면 THREE_DIFFERENT, false 면 TWO_SAME. */
    public static int takeTokens(GameState gs, Player p, boolean threeDifferent, List<Gem> colors) {
        if (colors == null || colors.isEmpty()) {
            return ERR_INVALID_TOKEN_SELECTION;
        }
        if (threeDifferent) {
            Set<Gem> set = EnumSet.noneOf(Gem.class);
            for (Gem g : colors) {
                if (g == null || g.isGold()) {
                    return ERR_INVALID_TOKEN_SELECTION;
                }
                if (!set.add(g)) {
                    return ERR_INVALID_TOKEN_SELECTION; // 중복
                }
            }
            if (set.size() > 3) {
                return ERR_INVALID_TOKEN_SELECTION;
            }
            for (Gem g : set) {
                if (gs.bank(g) < 1) {
                    return ERR_BANK_INSUFFICIENT;
                }
            }
            for (Gem g : set) {
                gs.bank.merge(g, -1, Integer::sum);
                p.tokens.merge(g, 1, Integer::sum);
            }
        } else {
            if (colors.size() != 1) {
                return ERR_TWO_SAME_NOT_ALLOWED;
            }
            Gem g = colors.get(0);
            if (g == null || g.isGold()) {
                return ERR_TWO_SAME_NOT_ALLOWED;
            }
            if (gs.bank(g) < TWO_SAME_MIN_BANK) {
                return ERR_TWO_SAME_NOT_ALLOWED;
            }
            gs.bank.merge(g, -2, Integer::sum);
            p.tokens.merge(g, 2, Integer::sum);
        }
        postAction(gs, p);
        return OK;
    }

    /** 카드 예약(+황금 1). fromBoard=true 면 공개 카드(cardId), false 면 덱 상단(deckTier). */
    public static int reserveCard(GameState gs, Player p, boolean fromBoard, int cardId, int deckTier) {
        if (p.reservedCards.size() >= RESERVE_LIMIT) {
            return ERR_RESERVE_LIMIT;
        }
        Card card;
        if (fromBoard) {
            card = gs.findBoardCard(cardId);
            if (card == null) {
                return ERR_CARD_NOT_FOUND;
            }
            gs.removeBoardCardAndRefill(card);
        } else {
            if (deckTier < 1 || deckTier > 3) {
                return ERR_CARD_NOT_FOUND;
            }
            Deque<Card> pile = gs.drawPiles.get(deckTier);
            if (pile == null || pile.isEmpty()) {
                return ERR_CARD_NOT_FOUND;
            }
            card = pile.pollFirst();
        }
        p.reservedCards.add(card);
        if (gs.bank(Gem.GOLD) > 0) {
            gs.bank.merge(Gem.GOLD, -1, Integer::sum);
            p.tokens.merge(Gem.GOLD, 1, Integer::sum);
        }
        postAction(gs, p);
        return OK;
    }

    /**
     * 카드 구매(보너스 상시 할인·황금 1:1 대체). fromReserved=true 면 예약 카드, false 면 공개 카드.
     * payment 가 null/빈 맵이면 서버 표준 지불(황금 최소)로 산정, 아니면 명시 지불을 검증한다.
     */
    public static int purchaseCard(GameState gs, Player p, boolean fromReserved, int cardId, Map<Gem, Integer> payment) {
        Card card = fromReserved ? findReserved(p, cardId) : gs.findBoardCard(cardId);
        if (card == null) {
            return ERR_CARD_NOT_FOUND;
        }
        Map<Gem, Integer> eff = effectiveCost(card, p);
        Map<Gem, Integer> pay;
        if (payment == null || payment.isEmpty()) {
            pay = standardPayment(eff, p);
            if (pay == null) {
                return ERR_CANNOT_AFFORD;
            }
        } else {
            int v = validatePayment(eff, p, payment);
            if (v != OK) {
                return v;
            }
            pay = payment;
        }
        // 지불: 토큰 → 더미 반환
        for (Gem g : Gem.values()) {
            int amt = pay.getOrDefault(g, 0);
            if (amt > 0) {
                p.tokens.merge(g, -amt, Integer::sum);
                gs.bank.merge(g, amt, Integer::sum);
            }
        }
        // 카드 획득
        if (fromReserved) {
            p.reservedCards.remove(card);
        } else {
            gs.removeBoardCardAndRefill(card);
        }
        p.ownedCards.add(card);
        p.prestige += card.prestige();
        p.bonuses.merge(card.bonus(), 1, Integer::sum);
        // 회차 3: 보너스 갱신 직후 귀족 방문 판정(턴당 1명). 귀족 명성이 승리선 판정에 반영된다.
        grantNobleIfEligible(gs, p);
        // 구매는 토큰이 줄어 MUST_DISCARD 발생 안 함 → postAction 은 항상 턴 종료.
        postAction(gs, p);
        return OK;
    }

    /** 초과 토큰 반환. 반환 후 정확히 10개가 되어야 하며, 보유한 토큰만 반환 가능. 성공 시 보류된 턴을 진행. */
    public static int discardTokens(GameState gs, Player p, Map<Gem, Integer> discard) {
        if (!p.mustDiscard) {
            return ERR_INVALID_STATE;
        }
        if (discard == null) {
            return ERR_INVALID_DISCARD;
        }
        int discardTotal = 0;
        for (Gem g : Gem.values()) {
            int amt = discard.getOrDefault(g, 0);
            if (amt < 0 || amt > p.token(g)) {
                return ERR_INVALID_DISCARD;
            }
            discardTotal += amt;
        }
        if (p.totalTokens() - discardTotal != MAX_TOKENS) {
            return ERR_INVALID_DISCARD;
        }
        for (Gem g : Gem.values()) {
            int amt = discard.getOrDefault(g, 0);
            if (amt > 0) {
                p.tokens.merge(g, -amt, Integer::sum);
                gs.bank.merge(g, amt, Integer::sum);
            }
        }
        p.mustDiscard = false;
        endTurn(gs);
        return OK;
    }

    // ── 내부 ──

    /** 액션 성공 후 공통: 10 초과면 MUST_DISCARD(턴 유지), 아니면 턴 종료. */
    private static void postAction(GameState gs, Player p) {
        if (p.totalTokens() > MAX_TOKENS) {
            p.mustDiscard = true;
        } else {
            endTurn(gs);
        }
    }

    /**
     * 한 플레이어의 턴 종료 처리: 종료 시점 15점 도달 시 finalRound 설정 → 턴 이동 →
     * 최종 라운드에서 좌석0 으로 복귀(모두 같은 턴 수)하면 게임 종료 판정.
     */
    private static void endTurn(GameState gs) {
        Player acting = gs.currentPlayer();
        if (!gs.finalRound && acting.prestige >= WIN_PRESTIGE) {
            gs.finalRound = true;
        }
        gs.advanceTurn();
        if (gs.finalRound && gs.currentSeat == 0) {
            gs.gameOver = true;
            if (gs.reason == null) {
                gs.reason = REASON_PRESTIGE;
            }
        }
    }

    /** 보너스 갱신 후 귀족 방문 판정: 공개 순서상 첫 충족 귀족 1명 부여(턴당 최대 1명). */
    private static void grantNobleIfEligible(GameState gs, Player p) {
        for (Noble n : gs.nobles) {
            boolean eligible = true;
            for (Map.Entry<Gem, Integer> e : n.requirement().entrySet()) {
                if (p.bonus(e.getKey()) < e.getValue()) {
                    eligible = false;
                    break;
                }
            }
            if (eligible) {
                gs.nobles.remove(n);
                p.nobleIds.add(n.nobleId());
                p.prestige += n.prestige();
                gs.pendingNobleVisit = new GameState.NobleVisit(p.userId, n.nobleId());
                return;
            }
        }
    }

    /**
     * 턴 타이머 만료 시 서버 기본 행동 대행(현재 플레이어 연결 여부 무관):
     * MUST_DISCARD면 초과분 자동 반환, 아니면 가능한 서로 다른 색을 최대 3개(10 초과 안 되게) 획득. 이후 턴 종료.
     */
    public static void timeoutDefault(GameState gs, Player p) {
        if (p.mustDiscard) {
            int excess = p.totalTokens() - MAX_TOKENS;
            for (Gem g : Gem.values()) {
                if (excess <= 0) {
                    break;
                }
                int take = Math.min(excess, p.token(g));
                if (take > 0) {
                    p.tokens.merge(g, -take, Integer::sum);
                    gs.bank.merge(g, take, Integer::sum);
                    excess -= take;
                }
            }
            p.mustDiscard = false;
        } else {
            int picks = Math.min(3, MAX_TOKENS - p.totalTokens());
            int taken = 0;
            for (Gem g : Gem.GEMS) {
                if (taken >= picks) {
                    break;
                }
                if (gs.bank(g) >= 1) {
                    gs.bank.merge(g, -1, Integer::sum);
                    p.tokens.merge(g, 1, Integer::sum);
                    taken++;
                }
            }
            // 가져올 토큰이 없으면 패스(획득 0).
        }
        endTurn(gs);
    }

    /** 최종 순위(1위부터). 드롭 플레이어는 최하위·비승자. 명성 내림차순, 동점 시 카드 수 오름차순, 둘 다 같으면 공동 순위. */
    public static List<RankEntry> ranking(GameState gs) {
        List<Player> sorted = new ArrayList<>(gs.players);
        sorted.sort((a, b) -> {
            if (a.dropped != b.dropped) {
                return a.dropped ? 1 : -1;         // 미드롭 우선
            }
            if (a.prestige != b.prestige) {
                return Integer.compare(b.prestige, a.prestige); // 명성 내림차순
            }
            return Integer.compare(a.ownedCardCount(), b.ownedCardCount()); // 카드 적을수록 우선
        });
        List<RankEntry> out = new ArrayList<>();
        int rank = 0;
        Player prev = null;
        for (int i = 0; i < sorted.size(); i++) {
            Player p = sorted.get(i);
            boolean tie = prev != null && !p.dropped && !prev.dropped
                    && p.prestige == prev.prestige && p.ownedCardCount() == prev.ownedCardCount();
            if (!tie) {
                rank = i + 1;
            }
            prev = p;
            out.add(new RankEntry(p, rank, rank == 1 && !p.dropped));
        }
        return out;
    }

    public record RankEntry(Player player, int rank, boolean winner) {
    }

    /** 게임에 남아있는(드롭되지 않은) 플레이어 수. */
    public static int connectedCount(GameState gs) {
        int n = 0;
        for (Player p : gs.players) {
            if (!p.dropped) {
                n++;
            }
        }
        return n;
    }

    /** 보너스 할인 후 색별 잔여 비용(황금 제외, >0 만). */
    public static Map<Gem, Integer> effectiveCost(Card card, Player p) {
        Map<Gem, Integer> eff = new EnumMap<>(Gem.class);
        for (Gem g : Gem.GEMS) {
            int after = Math.max(0, card.cost().getOrDefault(g, 0) - p.bonus(g));
            if (after > 0) {
                eff.put(g, after);
            }
        }
        return eff;
    }

    /** 표준 지불(색 토큰 우선, 부족분 황금). 불가능하면 null. */
    private static Map<Gem, Integer> standardPayment(Map<Gem, Integer> eff, Player p) {
        Map<Gem, Integer> pay = new EnumMap<>(Gem.class);
        int goldNeeded = 0;
        for (Gem g : Gem.GEMS) {
            int need = eff.getOrDefault(g, 0);
            int useColor = Math.min(need, p.token(g));
            if (useColor > 0) {
                pay.put(g, useColor);
            }
            goldNeeded += (need - useColor);
        }
        if (p.token(Gem.GOLD) < goldNeeded) {
            return null;
        }
        if (goldNeeded > 0) {
            pay.put(Gem.GOLD, goldNeeded);
        }
        return pay;
    }

    /** 명시 지불 검증: 각 색은 잔여비용 이하·보유 이하, 황금은 부족분과 정확히 일치. */
    private static int validatePayment(Map<Gem, Integer> eff, Player p, Map<Gem, Integer> pay) {
        int shortfall = 0;
        for (Gem g : Gem.GEMS) {
            int payC = pay.getOrDefault(g, 0);
            int need = eff.getOrDefault(g, 0);
            if (payC < 0 || payC > need) {
                return ERR_INVALID_PAYMENT; // 음수/과지불(불필요 색 포함)
            }
            if (payC > p.token(g)) {
                return ERR_INVALID_PAYMENT; // 미보유
            }
            shortfall += (need - payC);
        }
        int gold = pay.getOrDefault(Gem.GOLD, 0);
        if (gold < 0 || gold != shortfall) {
            return ERR_INVALID_PAYMENT; // 황금은 부족분과 정확히 일치해야 함
        }
        if (gold > p.token(Gem.GOLD)) {
            return ERR_CANNOT_AFFORD;
        }
        return OK;
    }

    private static Card findReserved(Player p, int cardId) {
        for (Card c : p.reservedCards) {
            if (c.cardId() == cardId) {
                return c;
            }
        }
        return null;
    }
}
