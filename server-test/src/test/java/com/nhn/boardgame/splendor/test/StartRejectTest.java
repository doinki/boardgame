package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ActionRejectedNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStartedNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Notis;
import com.nhn.boardgame.splendor.test.support.TestUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * TC6/TC7 — 시작 거부 규칙 + 커스텀 에러코드. StartGameReq 거부는 요청자에게만 ActionRejectedNoti.
 * 근거: contract/handlers.md(입력 검증 규칙), contract/error-codes.md,
 * server SplendorRoom.onStartGame(검증 순서: 상태→호스트→인원→준비).
 *
 * <p>에러코드(error-codes.md): 2001 NOT_HOST / 2002 NOT_ENOUGH_PLAYERS / 2003 NOT_ALL_READY /
 * 4001 INVALID_STATE.
 */
class StartRejectTest extends HammerTestBase {

    private static final int ERR_NOT_HOST = 2001;
    private static final int ERR_NOT_ENOUGH_PLAYERS = 2002;
    private static final int ERR_NOT_ALL_READY = 2003;
    private static final int ERR_INVALID_STATE = 4001;

    @Test
    @DisplayName("비호스트 시작 → ActionRejectedNoti(2001 ERR_NOT_HOST)")
    void nonHost_start_rejected_2001() throws Exception {
        String code = uniqueRoomCode();
        joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");

        var rejF = guest.expect(ActionRejectedNoti.getDescriptor());
        guest.sendStartGame();
        ActionRejectedNoti rej = Notis.actionRejected(guest.awaitNoti(rejF));

        assertEquals(ERR_NOT_HOST, rej.getErrorCode());
        assertEquals("StartGameReq", rej.getReqName(), "거부된 요청명");
    }

    @Test
    @DisplayName("호스트 단독(2인 미만) 시작 → ActionRejectedNoti(2002 ERR_NOT_ENOUGH_PLAYERS)")
    void hostAlone_start_rejected_2002() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");

        var rejF = host.expect(ActionRejectedNoti.getDescriptor());
        host.sendStartGame();
        ActionRejectedNoti rej = Notis.actionRejected(host.awaitNoti(rejF));

        assertEquals(ERR_NOT_ENOUGH_PLAYERS, rej.getErrorCode());
    }

    @Test
    @DisplayName("전원 준비 전 시작 → ActionRejectedNoti(2003 ERR_NOT_ALL_READY)")
    void notAllReady_start_rejected_2003() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        joinNamed(code, "Guest"); // 게스트 미준비

        var rejF = host.expect(ActionRejectedNoti.getDescriptor());
        host.sendStartGame();
        ActionRejectedNoti rej = Notis.actionRejected(host.awaitNoti(rejF));

        assertEquals(ERR_NOT_ALL_READY, rej.getErrorCode());
    }

    @Test
    @DisplayName("이미 시작된 방에서 재시작 → ActionRejectedNoti(4001 ERR_INVALID_STATE)")
    void startAfterStarted_rejected_4001() throws Exception {
        String code = uniqueRoomCode();
        TestUser host = joinNamed(code, "Host");
        TestUser guest = joinNamed(code, "Guest");
        ready(guest, true);

        // 1차 시작 성공.
        var startedF = host.expect(GameStartedNoti.getDescriptor());
        host.sendStartGame();
        Notis.gameStarted(host.awaitNoti(startedF));

        // 2차 시작 → 이미 PLAYING 상태 → 거부.
        var rejF = host.expect(ActionRejectedNoti.getDescriptor());
        host.sendStartGame();
        ActionRejectedNoti rej = Notis.actionRejected(host.awaitNoti(rejF));

        assertEquals(ERR_INVALID_STATE, rej.getErrorCode());
    }
}
