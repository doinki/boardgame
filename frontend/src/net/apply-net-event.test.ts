/**
 * 회귀(회차3) — applyNetEvent 재접속 복귀 분기의 이벤트 순서 레이스.
 * 근거: contract/state-sync.md(재로그인 isJoinedRoom 분기, 스냅샷이 화면 결정),
 *       KB pitfall(login-result-reconnect-state-unchecked).
 *
 * 버그: 대기실에서 F5 시 서버 onRejoinRoom 의 RoomInfoNoti 가 login 응답보다 먼저 도착해
 * phase 를 "room" 으로 세팅했는데, 뒤이은 loggedIn{rejoinRoom} 이 phase 를 "connecting" 으로
 * 되돌려 대기실이 영구 정지했다. 근본 수정: 스냅샷(room/game/result)이 이미 있으면 phase 를
 * 덮어쓰지 않는다(단조 전환). 아래 테스트로 재발을 영구 차단한다.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { applyNetEvent } from "@/net/apply-net-event";
import { gameStore } from "@/store/game-store";
import type { GameResult, GameSnapshot, PlayerInfo, RoomInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

function gp(over: Partial<PlayerInfo> & Pick<PlayerInfo, "userId" | "seat">): PlayerInfo {
  return {
    nickname: over.userId,
    isHost: false,
    isReady: true,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    tokens: {},
    bonuses: {},
    ownedCardIds: [],
    reservedCardIds: [],
    nobleIds: [],
    ...over,
  };
}

function waitingRoom(): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    hostUserId: "u-me",
    maxPlayers: 4,
    players: [gp({ userId: "u-me", seat: 0, isHost: true }), gp({ userId: "u-bot", seat: 1 })],
  };
}

function playingGame(): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 3,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { gold: 5 },
    boardCards: [],
    deckCounts: [20, 10, 5],
    nobles: [],
    players: [gp({ userId: "u-me", seat: 0 }), gp({ userId: "u-bot", seat: 1 })],
  };
}

const LOGIN_REJOIN = { type: "loggedIn", userId: "u-me", rejoinRoom: true, matching: false } as const;

beforeEach(() => {
  gameStore.resetSession();
});

describe("재접속 복귀 이벤트 순서 레이스 (대기실 F5 멈춤 회귀)", () => {
  it("핵심: RoomInfo(waiting)가 loggedIn{rejoinRoom} 보다 먼저 와도 phase 는 'room' 을 유지한다", () => {
    // 서버가 login 응답보다 먼저 onRejoinRoom RoomInfoNoti 를 보낸 순서
    applyNetEvent({ type: "connection", state: "connected" });
    applyNetEvent({ type: "roomInfo", room: waitingRoom() });
    expect(gameStore.getState().phase).toBe("room");

    // 뒤늦게 도착한 로그인 응답 — 여기서 'connecting' 으로 되돌리면 대기실 정지(버그)
    applyNetEvent({ ...LOGIN_REJOIN });

    const s = gameStore.getState();
    expect(s.phase).toBe("room"); // ← 회귀 가드: connecting 으로 덮이지 않음
    expect(s.phase).not.toBe("connecting");
    expect(s.myUserId).toBe("u-me");
    expect(s.connection).toBe("connected");
  });

  it("인게임 스냅샷-먼저: GameState(playing) 후 loggedIn{rejoinRoom} 이면 phase 'playing' 유지", () => {
    applyNetEvent({ type: "gameState", game: playingGame() });
    expect(gameStore.getState().phase).toBe("playing");

    applyNetEvent({ ...LOGIN_REJOIN });
    expect(gameStore.getState().phase).toBe("playing");
  });

  it("결과 스냅샷-먼저: GameOver 후 loggedIn{rejoinRoom} 이면 phase 'result' 유지", () => {
    const result: GameResult = {
      reason: "PRESTIGE_15",
      ranking: [{ userId: "u-me", nickname: "Me", rank: 1, prestige: 15, ownedCards: 7, isWinner: true }],
    };
    applyNetEvent({ type: "gameOver", result });
    expect(gameStore.getState().phase).toBe("result");

    applyNetEvent({ ...LOGIN_REJOIN });
    expect(gameStore.getState().phase).toBe("result");
  });

  it("정상 순서: 스냅샷 없이 loggedIn{rejoinRoom} 먼저면 'connecting', 이후 RoomInfo(waiting) 로 'room'", () => {
    // 스냅샷 아직 없음 상태를 명확히 하기 위해 다른 phase 에서 시작
    gameStore.setPhase("lobby");
    applyNetEvent({ ...LOGIN_REJOIN }); // room/game/result 없음 → connecting 대기
    expect(gameStore.getState().phase).toBe("connecting");

    applyNetEvent({ type: "roomInfo", room: waitingRoom() }); // 이어 도착한 스냅샷이 화면 결정
    expect(gameStore.getState().phase).toBe("room");
  });
});

describe("loggedIn 비-복귀 분기", () => {
  it("matching=true → matchmaking", () => {
    applyNetEvent({ type: "loggedIn", userId: "u-me", rejoinRoom: false, matching: true });
    const s = gameStore.getState();
    expect(s.phase).toBe("matchmaking");
    expect(s.matching).toBe(true);
  });

  it("rejoinRoom/matching 둘 다 false → lobby", () => {
    applyNetEvent({ type: "loggedIn", userId: "u-me", rejoinRoom: false, matching: false });
    expect(gameStore.getState().phase).toBe("lobby");
  });
});
