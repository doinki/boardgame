package com.nhn.boardgame.splendor.game;

import java.util.Map;

/**
 * 개발 카드(정적 데이터). cost 는 색별 보석 개수(황금 제외).
 * bonus 는 구매 시 제공하는 보너스 색(할인에 상시 적용).
 */
public record Card(int cardId, int tier, Gem bonus, int prestige, Map<Gem, Integer> cost) {
}
