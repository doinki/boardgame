package com.nhn.boardgame.splendor.test.support;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.CardView;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameOverNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ResultRow;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TokenAmount;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * GameStateNoti 스냅샷을 읽기 쉬운 형태로 변환하는 헬퍼(서버 push 상태를 관측 기반 검증).
 * 딜이 랜덤 셔플이라 카드 ID/비용을 하드코딩할 수 없으므로, 테스트는 이 리더로 관측한 상태를 근거로 액션한다.
 */
public final class Snap {

    private Snap() {
    }

    /** 공용 더미(bank) 색→개수. */
    public static Map<GemColor, Integer> bank(GameStateNoti gs) {
        return toMap(gs.getBankList());
    }

    public static int bank(GameStateNoti gs, GemColor color) {
        return bank(gs).getOrDefault(color, 0);
    }

    /** 특정 티어의 공개 카드 목록. */
    public static List<CardView> boardTier(GameStateNoti gs, Tier tier) {
        List<CardView> out = new ArrayList<>();
        for (CardView c : gs.getBoardCardsList()) {
            if (c.getTier() == tier) {
                out.add(c);
            }
        }
        return out;
    }

    public static PlayerPublic player(GameStateNoti gs, long userId) {
        for (PlayerPublic p : gs.getPlayersList()) {
            if (p.getUserId() == userId) {
                return p;
            }
        }
        throw new AssertionError("userId " + userId + " 가 스냅샷에 없음");
    }

    /** RoomInfoNoti 에서 특정 유저의 PlayerPublic. */
    public static PlayerPublic playerInRoom(RoomInfoNoti ri, long userId) {
        for (PlayerPublic p : ri.getPlayersList()) {
            if (p.getUserId() == userId) {
                return p;
            }
        }
        throw new AssertionError("userId " + userId + " 가 RoomInfoNoti 에 없음");
    }

    /** GameOverNoti 랭킹에서 특정 유저의 결과행. */
    public static ResultRow row(GameOverNoti go, long userId) {
        for (ResultRow r : go.getRankingList()) {
            if (r.getUserId() == userId) {
                return r;
            }
        }
        throw new AssertionError("userId " + userId + " 가 랭킹에 없음");
    }

    /** 플레이어 보유 토큰 색→개수(황금 포함). */
    public static Map<GemColor, Integer> tokens(PlayerPublic p) {
        return toMap(p.getTokensList());
    }

    public static int token(PlayerPublic p, GemColor color) {
        return tokens(p).getOrDefault(color, 0);
    }

    /** 플레이어 색별 보너스(구매 확정 카드의 색 누적) 개수. */
    public static int bonus(PlayerPublic p, GemColor color) {
        return toMap(p.getBonusesList()).getOrDefault(color, 0);
    }

    public static int totalTokens(PlayerPublic p) {
        int sum = 0;
        for (TokenAmount ta : p.getTokensList()) {
            sum += ta.getAmount();
        }
        return sum;
    }

    /** 카드 비용 색→개수(황금 제외). */
    public static Map<GemColor, Integer> cost(CardView c) {
        return toMap(c.getCostList());
    }

    private static Map<GemColor, Integer> toMap(List<TokenAmount> list) {
        Map<GemColor, Integer> m = new EnumMap<>(GemColor.class);
        for (TokenAmount ta : list) {
            m.merge(ta.getColor(), ta.getAmount(), Integer::sum);
        }
        return m;
    }
}
