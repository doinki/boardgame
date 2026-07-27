package com.nhn.boardgame.splendor.test.support;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.CardSource;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.DiscardTokensReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PurchaseCardReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RematchReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ReserveCardReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TakeMode;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TakeTokensReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TokenAmount;

import java.util.List;
import java.util.Map;

/** 회차 2 게임 액션 메시지(C→S) 빌더. */
public final class Msgs {

    private Msgs() {
    }

    public static TakeTokensReq takeThreeDifferent(GemColor... colors) {
        TakeTokensReq.Builder b = TakeTokensReq.newBuilder().setMode(TakeMode.THREE_DIFFERENT);
        for (GemColor c : colors) {
            b.addColors(c);
        }
        return b.build();
    }

    public static TakeTokensReq takeTwoSame(GemColor color) {
        return TakeTokensReq.newBuilder().setMode(TakeMode.TWO_SAME).addColors(color).build();
    }

    /** 잘못된 TWO_SAME(다색) 등 임의 색 리스트로 생성(거부 케이스용). */
    public static TakeTokensReq take(TakeMode mode, GemColor... colors) {
        TakeTokensReq.Builder b = TakeTokensReq.newBuilder().setMode(mode);
        for (GemColor c : colors) {
            b.addColors(c);
        }
        return b.build();
    }

    public static ReserveCardReq reserveBoard(int cardId) {
        return ReserveCardReq.newBuilder().setSource(CardSource.BOARD).setCardId(cardId).build();
    }

    /** 덱 상단 예약: cardId=0, deckTier 지정 → 서버 deck 경로. */
    public static ReserveCardReq reserveDeck(Tier tier) {
        return ReserveCardReq.newBuilder().setDeckTier(tier).build();
    }

    /** 공개 카드 구매(payment 비움 → 서버 표준 지불). */
    public static PurchaseCardReq purchaseBoard(int cardId) {
        return PurchaseCardReq.newBuilder().setSource(CardSource.BOARD).setCardId(cardId).build();
    }

    public static PurchaseCardReq purchaseBoard(int cardId, List<TokenAmount> payment) {
        return PurchaseCardReq.newBuilder()
                .setSource(CardSource.BOARD).setCardId(cardId).addAllPayment(payment).build();
    }

    public static PurchaseCardReq purchaseReserved(int cardId) {
        return PurchaseCardReq.newBuilder().setSource(CardSource.RESERVED).setCardId(cardId).build();
    }

    public static DiscardTokensReq discard(Map<GemColor, Integer> tokens) {
        DiscardTokensReq.Builder b = DiscardTokensReq.newBuilder();
        for (Map.Entry<GemColor, Integer> e : tokens.entrySet()) {
            if (e.getValue() != null && e.getValue() > 0) {
                b.addTokens(TokenAmount.newBuilder().setColor(e.getKey()).setAmount(e.getValue()));
            }
        }
        return b.build();
    }

    public static DiscardTokensReq discard(GemColor color, int amount) {
        return DiscardTokensReq.newBuilder()
                .addTokens(TokenAmount.newBuilder().setColor(color).setAmount(amount)).build();
    }

    public static RematchReq rematch() {
        return RematchReq.newBuilder().build();
    }
}
