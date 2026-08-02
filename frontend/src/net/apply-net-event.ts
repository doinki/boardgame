/**
 * applyNetEvent — 서버 이벤트(NetEvent)를 GameStore 에 반영하는 순수 배선.
 * SessionProvider 와 유닛테스트가 공용으로 사용한다(재접속 복귀 분기 등을 store 경계에서 검증 가능).
 */
import { toast } from "sonner";
import { gameStore } from "@/store/game-store";
import type { NetEvent } from "./types";

export function applyNetEvent(event: NetEvent): void {
  switch (event.type) {
    case "connection":
      gameStore.setConnection(event.state, event.reason);
      break;
    case "loggedIn":
      gameStore.setMyUserId(event.userId);
      // 재로그인 복귀 분기 (KB pitfall.client-ts.login-result-reconnect-state-unchecked)
      if (event.matching) {
        gameStore.setMatching(true);
        gameStore.setPhase("matchmaking");
      } else if (event.rejoinRoom) {
        // 진행 중 룸/게임: 로비로 리셋 금지. 이어 도착하는
        // RoomInfoNoti/GameStateNoti 가 RoomState→phase 로 화면(대기실/보드)을 결정.
        //
        // ⚠️ 레이스(대기실 F5 멈춤의 근본 원인): 서버 onRejoinRoom 의 RoomInfoNoti 가
        // login 응답보다 먼저 소켓 수신되어 applyRoomInfo 가 이미 phase 를 "room" 으로
        // 세팅했을 수 있다. 그 경우 "connecting" 으로 되돌리면 대기실이 영구 정지한다.
        // → 스냅샷(room/game/result)이 이미 있으면 phase 를 덮어쓰지 않는다(단조 전환).
        const s = gameStore.getState();
        if (!s.room && !s.game && !s.result) gameStore.setPhase("connecting");
      } else {
        gameStore.setPhase("lobby");
      }
      break;
    case "roomInfo":
      gameStore.applyRoomInfo(event.room);
      break;
    case "gameStarted":
      gameStore.enterPlaying();
      break;
    case "gameState":
      gameStore.applyGameState(event.game);
      break;
    case "turnChanged":
      gameStore.applyTurnChanged({
        turnNumber: event.turnNumber,
        currentTurnUserId: event.currentTurnUserId,
        turnDeadlineEpochMs: event.turnDeadlineEpochMs,
        finalRound: event.finalRound,
      });
      break;
    case "nobleVisit":
      gameStore.applyNobleVisit(event.userId, event.nobleId);
      break;
    case "playerConnection":
      gameStore.applyPlayerConnection(event.userId, event.conn, event.reconnectDeadlineEpochMs);
      break;
    case "gameOver":
      gameStore.applyGameOver(event.result);
      break;
    case "actionRejected":
      gameStore.setRejected(event.rejected);
      toast.error("요청이 거부되었습니다", { description: event.rejected.reason });
      break;
    case "leftRoom":
      gameStore.leaveToLobby();
      break;
    case "error":
      gameStore.setError(event.message);
      toast.error("네트워크 오류", { description: event.message });
      break;
  }
}
