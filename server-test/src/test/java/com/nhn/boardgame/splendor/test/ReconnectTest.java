package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.CardView;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConn;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConnectionNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerPublic;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomState;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.Tier;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.Snap;
import com.nhn.boardgame.splendor.test.support.TestUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * 회차 3 — 재접속. 소켓 단절 후 동일 계정 재로그인 → onRejoinRoom 으로 당사자에게 현재 스냅샷 재전송
 * (상대 예약 카드 ID 마스킹), 나머지에 PlayerConnectionNoti(CONNECTED).
 * 근거: state-sync.md(재접속 프로토콜·마스킹), server SplendorRoom.onRejoinRoom / SplendorUser.onReLogin.
 * (config userTimeout=60000 → 재접속 창 60초.)
 */
class ReconnectTest extends HammerTestBase {

    @Test
    @DisplayName("소켓 단절 → 동일 계정 재접속 → 스냅샷 재전송(상대 예약 마스킹) + 상대에 CONNECTED 통지")
    void reconnect_resendsSnapshot_masksReserved_notifiesOthers() throws Exception {
        Started s = startGame2p();

        // 호스트가 공개 카드 예약(재접속 스냅샷의 상대 예약 마스킹 검증용) → 턴이 게스트로.
        CardView target = Snap.boardTier(s.initial(), Tier.TIER_1).get(0);
        actState(s.host(), Msgs.reserveBoard(target.getCardId()));

        s.host().subscribe(PlayerConnectionNoti.getDescriptor());

        // 게스트 소켓 종료(leaveRoom 아님). userTimeout(60s) 내라 유저 객체 잔류 → 재접속 가능.
        s.guest().connection().close();
        Thread.sleep(700);

        // 동일 계정으로 재접속(relogin) → 서버 onRejoinRoom.
        TestUser guest2 = hammer.reconnect(s.guest());

        // 재접속 당사자에게 현재 스냅샷 재전송.
        GameStateNoti snap = Notis.gameState(guest2.next(GameStateNoti.getDescriptor()));
        assertEquals(RoomState.ROOM_PLAYING, snap.getState(), "진행 중 상태 복원");

        // 상대(host) 예약 카드 ID 마스킹(0), 개수는 유지.
        PlayerPublic hostView = Snap.player(snap, s.host().userId());
        assertEquals(1, hostView.getReservedCardIdsCount(), "예약 개수는 유지");
        assertEquals(0, hostView.getReservedCardIds(0), "상대 예약 카드 ID 마스킹=0");

        // 기존 유저(host)에게 복귀 통지.
        PlayerConnectionNoti pc = Notis.playerConnection(s.host().next(PlayerConnectionNoti.getDescriptor()));
        assertEquals(PlayerConn.CONN_CONNECTED, pc.getConn(), "복귀 통지");
        assertEquals(s.guest().userId(), pc.getUserId(), "복귀한 게스트");
    }
}
