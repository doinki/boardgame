package com.nhn.boardgame.splendor.game;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 룸 1개의 인게임 상태(룸 Fiber 소유, 단일 스레드 접근). 서버가 유일한 SSOT.
 * 딜 이후 모든 규칙 판정은 SplendorEngine 이 이 객체를 대상으로 수행한다.
 */
public class GameState {

    public static final int[] TIERS = {1, 2, 3};

    /** 공용 토큰 더미(황금 포함). */
    public final Map<Gem, Integer> bank = Player.newGemMap();
    /** 티어별 덱(뽑을 카드 더미). */
    public final Map<Integer, Deque<Card>> drawPiles = new HashMap<>();
    /** 티어별 공개 카드(최대 4장; 덱 소진 시 더 적을 수 있음). */
    public final Map<Integer, List<Card>> faceUp = new HashMap<>();
    /** 공개 귀족(인원 + 1장). */
    public final List<Noble> nobles = new ArrayList<>();
    /** 좌석 순 플레이어. */
    public final List<Player> players = new ArrayList<>();

    public int turnNumber = 0;     // 1-base 전체 턴 카운터
    public int currentSeat = 0;    // players 인덱스
    public long turnDeadlineEpochMs = 0;  // 0 = 제한 없음
    public boolean finalRound = false;    // 15점 도달로 최종 라운드 진행 중
    public boolean gameOver = false;      // 종료 판정 완료
    public String reason = null;          // 종료 사유(GameOverNoti): PRESTIGE_15 / OPPONENTS_LEFT

    /** 직전 카드 구매로 발생한 귀족 방문(있으면 NobleVisitNoti 를 GameStateNoti 보다 먼저 발행). */
    public NobleVisit pendingNobleVisit = null;

    /**
     * 귀족 방문 이벤트. userId 가 int 인데 {@code NobleVisitNoti.userId} 가 int64 인 것은
     * 무손실 widening 이며 의도된 것이다 — 근거는 {@link Player#userId} 주석 참조.
     */
    public record NobleVisit(int userId, int nobleId) {
    }

    public GameState() {
        for (int t : TIERS) {
            drawPiles.put(t, new ArrayDeque<>());
            faceUp.put(t, new ArrayList<>());
        }
    }

    public int bank(Gem g) {
        return bank.getOrDefault(g, 0);
    }

    public Player currentPlayer() {
        return players.get(currentSeat);
    }

    public Player findByUserId(int userId) {
        for (Player p : players) {
            if (p.userId == userId) {
                return p;
            }
        }
        return null;
    }

    /** 다음 좌석으로 턴 이동. 회차 2 는 최종 라운드/승리 판정 없이 순환. */
    public void advanceTurn() {
        currentSeat = (currentSeat + 1) % players.size();
        turnNumber++;
    }

    /** 공개 카드 전체(티어 순). */
    public List<Card> allBoardCards() {
        List<Card> out = new ArrayList<>();
        for (int t : TIERS) {
            out.addAll(faceUp.get(t));
        }
        return out;
    }

    /** 공개 카드에서 cardId 로 조회(없으면 null). */
    public Card findBoardCard(int cardId) {
        for (int t : TIERS) {
            for (Card c : faceUp.get(t)) {
                if (c.cardId() == cardId) {
                    return c;
                }
            }
        }
        return null;
    }

    /** 공개 카드 1장을 제거하고 같은 티어 덱에서 보충(있으면). */
    public void removeBoardCardAndRefill(Card card) {
        List<Card> up = faceUp.get(card.tier());
        up.remove(card);
        Deque<Card> pile = drawPiles.get(card.tier());
        if (!pile.isEmpty()) {
            up.add(pile.pollFirst());
        }
    }
}
