package com.nhn.boardgame.splendor.game;

import java.util.Map;

/**
 * 귀족 타일(정적 데이터). requirement 는 색별 요구 보너스 수. prestige 는 항상 3.
 * (자동 방문 판정·부여는 회차 3 — 회차 2 는 공개만 한다.)
 */
public record Noble(int nobleId, int prestige, Map<Gem, Integer> requirement) {
}
