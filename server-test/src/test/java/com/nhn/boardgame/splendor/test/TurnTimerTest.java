package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GemColor;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TurnChangedNoti;
import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.Msgs;
import com.nhn.boardgame.splendor.test.support.Notis;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 회차 3 — 턴 타이머. 60초 실측은 비현실적이라, turnDeadlineEpochMs(절대시각)가 GameStateNoti /
 * TurnChangedNoti 에 실려 오는지만 검증한다(기본행동 대행 로직은 서버 엔진 self-check 로 커버).
 * 근거: game-flow.md/상태표(턴 60초), server SplendorRoom.rescheduleTurnTimer(now+60000).
 */
class TurnTimerTest extends HammerTestBase {

    @Test
    @DisplayName("turnDeadlineEpochMs 가 GameStateNoti/TurnChangedNoti 에 절대시각으로 실림")
    void turnDeadline_present_inSnapshots() throws Exception {
        long before = System.currentTimeMillis();
        Started s = startGame2p();

        long dl = s.initial().getTurnDeadlineEpochMs();
        assertTrue(dl > before, "초기 스냅샷 turnDeadline > now");
        assertTrue(dl <= before + 120_000, "대략 60초(여유 상한 120초 이내)");

        GameStateNoti gs = actState(s.host(),
                Msgs.takeThreeDifferent(GemColor.EMERALD, GemColor.SAPPHIRE, GemColor.RUBY));
        assertTrue(gs.getTurnDeadlineEpochMs() > before, "새 턴 GameStateNoti turnDeadline 갱신");

        TurnChangedNoti tc = Notis.turnChanged(s.host().next(TurnChangedNoti.getDescriptor()));
        assertTrue(tc.getTurnDeadlineEpochMs() > before, "TurnChangedNoti turnDeadline 실림");
    }
}
