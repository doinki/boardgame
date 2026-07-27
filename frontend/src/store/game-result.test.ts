/**
 * CT-H/CT-D(단위, 회차3) — GameStore 종료/귀족/연결 상태.
 * 근거: contract/state-sync.md(GameOver/NobleVisit/PlayerConnection 반영, 다시하기 복귀 정리),
 *       game-flow.md(result 단계·재접속), game-rules.md(15점 종료·귀족).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { gameStore } from "@/store/game-store";
import { resultReasonText } from "@/store/types";
import type {
  GameResult,
  GameSnapshot,
  PlayerInfo,
  RoomInfo,
} from "@/store/types";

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

function snapshot(over: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 1,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { gold: 5 },
    boardCards: [],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [gp({ userId: "u-me", seat: 0 }), gp({ userId: "u-bot", seat: 1 })],
    ...over,
  };
}

function room(over: Partial<RoomInfo> = {}): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    hostUserId: "u-me",
    maxPlayers: 4,
    players: [gp({ userId: "u-me", seat: 0, isHost: true }), gp({ userId: "u-bot", seat: 1 })],
    ...over,
  };
}

const result: GameResult = {
  reason: "PRESTIGE_15",
  ranking: [
    { userId: "u-bot", nickname: "Bot", rank: 1, prestige: 15, ownedCards: 8, isWinner: true },
    { userId: "u-me", nickname: "Me", rank: 2, prestige: 12, ownedCards: 9, isWinner: false },
  ],
};

beforeEach(() => {
  gameStore.resetSession();
});

describe("applyGameOver (GameOverNoti)", () => {
  it("결과를 저장하고 phase=result 로 전환한다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.applyGameOver(result);
    const s = gameStore.getState();
    expect(s.phase).toBe("result");
    expect(s.result?.reason).toBe("PRESTIGE_15");
    expect(s.result?.ranking[0]?.isWinner).toBe(true);
  });
});

describe("applyNobleVisit (NobleVisitNoti)", () => {
  it("귀족 방문을 저장하고 반복 시 seq 를 증가시켜 재트리거한다", () => {
    gameStore.applyNobleVisit("u-me", 100);
    const first = gameStore.getState().nobleVisit;
    expect(first).toMatchObject({ userId: "u-me", nobleId: 100 });
    const seq1 = first!.seq;

    gameStore.applyNobleVisit("u-me", 100); // 동일 방문 반복
    const second = gameStore.getState().nobleVisit!;
    expect(second.seq).toBe(seq1 + 1);
  });
});

describe("applyPlayerConnection (PlayerConnectionNoti)", () => {
  it("disconnected + 마감시각을 게임/재접속 목록에 반영한다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.applyPlayerConnection("u-bot", "disconnected", 1712345678000);
    const s = gameStore.getState();
    expect(s.reconnectDeadlines["u-bot"]).toBe(1712345678000);
    expect(s.game?.players.find((p) => p.userId === "u-bot")?.conn).toBe("disconnected");
  });

  it("connected 복귀 시 재접속 마감을 제거한다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.applyPlayerConnection("u-bot", "disconnected", 1712345678000);
    gameStore.applyPlayerConnection("u-bot", "connected", 0);
    const s = gameStore.getState();
    expect(s.reconnectDeadlines["u-bot"]).toBeUndefined();
    expect(s.game?.players.find((p) => p.userId === "u-bot")?.conn).toBe("connected");
  });

  it("dropped 이탈을 반영하고 마감을 제거한다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.applyPlayerConnection("u-bot", "dropped", 0);
    const s = gameStore.getState();
    expect(s.reconnectDeadlines["u-bot"]).toBeUndefined();
    expect(s.game?.players.find((p) => p.userId === "u-bot")?.conn).toBe("dropped");
  });

  it("대기실(room)에서도 연결 상태를 반영한다", () => {
    gameStore.applyRoomInfo(room());
    gameStore.applyPlayerConnection("u-bot", "disconnected", 1712345678000);
    const r = gameStore.getState().room!;
    expect(r.players.find((p) => p.userId === "u-bot")?.conn).toBe("disconnected");
  });
});

describe("다시하기 복귀(applyRoomInfo waiting) — 이전 게임/결과 정리", () => {
  it("대기 RoomInfo 수신 시 game/result/nobleVisit/재접속 목록을 비운다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.applyGameOver(result);
    gameStore.applyNobleVisit("u-me", 100);
    gameStore.applyPlayerConnection("u-bot", "disconnected", 999);

    gameStore.applyRoomInfo(room({ state: "waiting" }));
    const s = gameStore.getState();
    expect(s.game).toBeNull();
    expect(s.result).toBeNull();
    expect(s.nobleVisit).toBeNull();
    expect(s.reconnectDeadlines).toEqual({});
    expect(s.phase).toBe("room");
  });
});

describe("finalRound / turnDeadline 스냅샷 반영", () => {
  it("applyGameState 가 finalRound·turnDeadline 을 반영한다", () => {
    gameStore.applyGameState(snapshot({ finalRound: true, turnDeadlineEpochMs: 1712345680000 }));
    const g = gameStore.getState().game!;
    expect(g.finalRound).toBe(true);
    expect(g.turnDeadlineEpochMs).toBe(1712345680000);
  });
});

describe("resultReasonText", () => {
  it("사유 코드를 사용자 문구로 변환한다", () => {
    expect(resultReasonText("PRESTIGE_15")).toBe("명성 15점 달성");
    expect(resultReasonText("OPPONENTS_LEFT")).toBe("상대 이탈로 종료");
    expect(resultReasonText("SOMETHING_ELSE")).toBe("SOMETHING_ELSE");
    expect(resultReasonText("")).toBe("게임 종료");
  });
});
