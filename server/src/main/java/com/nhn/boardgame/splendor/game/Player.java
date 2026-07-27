package com.nhn.boardgame.splendor.game;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * 인게임 플레이어 상태(룸 Fiber 소유). 좌석 순서 = 턴 순서.
 */
public class Player {

    public final int userId;
    public final String nickname;
    public final int seat;
    public final boolean isHost;

    /** 보유 토큰(황금 포함). */
    public final Map<Gem, Integer> tokens = newGemMap();
    /** 색별 보너스(구매 확정 카드의 bonus 색 누적) — 할인에 사용. */
    public final Map<Gem, Integer> bonuses = newGemMap();

    public final List<Card> ownedCards = new ArrayList<>();
    public final List<Card> reservedCards = new ArrayList<>();
    public final List<Integer> nobleIds = new ArrayList<>();

    public int prestige = 0;
    public boolean mustDiscard = false;
    public boolean dropped = false;   // 재접속 타임아웃 초과로 드롭(패배 처리, 승자 제외)

    /** 구매 확정 카드 수(동점 타이브레이크: 적을수록 유리). */
    public int ownedCardCount() {
        return ownedCards.size();
    }

    public Player(int userId, String nickname, int seat, boolean isHost) {
        this.userId = userId;
        this.nickname = (nickname == null) ? "" : nickname;
        this.seat = seat;
        this.isHost = isHost;
    }

    public int token(Gem g) {
        return tokens.getOrDefault(g, 0);
    }

    public int bonus(Gem g) {
        return bonuses.getOrDefault(g, 0);
    }

    /** 보유 토큰 총합(황금 포함). 10 초과 시 MUST_DISCARD. */
    public int totalTokens() {
        int sum = 0;
        for (int v : tokens.values()) {
            sum += v;
        }
        return sum;
    }

    static Map<Gem, Integer> newGemMap() {
        Map<Gem, Integer> m = new EnumMap<>(Gem.class);
        for (Gem g : Gem.values()) {
            m.put(g, 0);
        }
        return m;
    }
}
