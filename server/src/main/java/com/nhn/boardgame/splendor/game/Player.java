package com.nhn.boardgame.splendor.game;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * 인게임 플레이어 상태(룸 Fiber 소유). 좌석 순서 = 턴 순서.
 */
public class Player {

    /**
     * GameAnvil userId. <b>int 이 맞다 — proto 가 int64 인 것과의 폭 차이는 무손실이다.</b>
     *
     * <p>GameAnvil 2.2 는 userId 를 int 로 정의한다: {@code BaseGameUser.getUserId()},
     * {@code BaseSession/ISessionContext/IUserContext/IChannelUserInfo/IUserLoc.getUserId()} 가
     * 모두 int 를 반환하고, 유저 단위 라우팅 키인 {@code IEngineApi.sendToUser(String, int, Packet)}
     * 도 int 를 받는다. 즉 int 범위를 넘는 userId 는 엔진이 표현·라우팅할 수 없다.
     *
     * <p>따라서 값 흐름은 GameAnvil int → 이 필드 int → proto int64 로 <b>widening</b> 뿐이며
     * truncation 이 생길 수 없다. truncation 은 int64 → int 방향에서만 나오는데, userId 를 담는
     * proto 필드 8개(PlayerPublic·RoomInfoNoti.hostUserId·GameStartedNoti.seatOrder·
     * GameState/TurnChangedNoti.currentTurnUserId·NobleVisitNoti·PlayerConnectionNoti·ResultRow)는
     * 전부 서버→클라 방향이라 서버가 되읽는 지점이 없다.
     *
     * <p>이 필드를 long 으로 넓히면 오히려 프레임워크 int 경계에서 되돌리는 narrowing 이 필요해진다
     * (예: {@code SplendorGameNode.onChannelUserInfoUpdate(..., int userId, ...)} 는 @Override 라
     * 시그니처가 고정). 그래서 int 를 유지한다.
     */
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
