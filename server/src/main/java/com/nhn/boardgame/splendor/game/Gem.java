package com.nhn.boardgame.splendor.game;

/**
 * 엔진 내부 보석 색 enum(순수 로직용). proto의 GemColor 와 1:1 대응하되,
 * proto3 의 GEM_UNKNOWN/UNRECOGNIZED 값을 배제해 EnumMap 순회를 안전하게 한다.
 * proto 변환은 뷰/핸들러 계층(SplendorRoom)에서 수행한다.
 */
public enum Gem {
    EMERALD, SAPPHIRE, RUBY, DIAMOND, ONYX, GOLD;

    /** 지불/획득 대상이 되는 5색(황금 제외). 토큰 획득 규칙에서 사용. */
    public static final Gem[] GEMS = {EMERALD, SAPPHIRE, RUBY, DIAMOND, ONYX};

    public boolean isGold() {
        return this == GOLD;
    }
}
