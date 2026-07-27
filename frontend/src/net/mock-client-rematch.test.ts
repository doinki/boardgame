/**
 * CT-H(facade, 회차3) — MockNetworkClient 다시하기/재접속.
 * 근거: game-flow.md(결과→다시하기 대기실 복귀, 재로그인 복귀 분기),
 *       contract/state-sync.md(재접속 스냅샷 재전송), contract/messages.md(RematchReq).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MockNetworkClient } from "@/net/mock-client";
import type { NetEvent } from "@/net/types";
import type { GameSnapshot, PlayerInfo, RoomInfo } from "@/store/types";

const MY_ID = "u-me";

type Priv = { room: RoomInfo | null; game: GameSnapshot | null };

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

function playedRoom(): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "result",
    hostUserId: MY_ID,
    maxPlayers: 4,
    players: [
      gp({ userId: MY_ID, seat: 0, isHost: true, isReady: true, prestige: 15, tokens: { diamond: 3 } }),
      gp({ userId: "u-bot", seat: 1, isReady: true, prestige: 9 }),
    ],
  };
}

function playedGame(): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 8,
    currentTurnUserId: MY_ID,
    turnDeadlineEpochMs: 0,
    finalRound: true,
    bank: { gold: 3 },
    boardCards: [],
    deckCounts: [10, 5, 2],
    nobles: [],
    players: [gp({ userId: MY_ID, seat: 0 }), gp({ userId: "u-bot", seat: 1 })],
  };
}

let client: MockNetworkClient;
let events: NetEvent[];

function capture(): void {
  events = [];
  client.subscribe((e) => events.push(e));
}

function lastRoom(): RoomInfo | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.type === "roomInfo") return e.room;
  }
  return undefined;
}

function loggedIn(): Extract<NetEvent, { type: "loggedIn" }> | undefined {
  return events.find((e): e is Extract<NetEvent, { type: "loggedIn" }> => e.type === "loggedIn");
}

beforeEach(() => {
  vi.useFakeTimers();
  client = new MockNetworkClient();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("rematch (다시 하기 → 대기실 복귀)", () => {
  it("룸을 WAITING 으로 되돌리고 준비/명성/토큰을 리셋한 RoomInfo 를 방출한다", async () => {
    (client as unknown as Priv).room = playedRoom();
    (client as unknown as Priv).game = playedGame();
    capture();

    const p = client.rematch();
    await vi.advanceTimersByTimeAsync(200);
    await p;

    const r = lastRoom()!;
    expect(r.state).toBe("waiting");
    for (const pl of r.players) {
      expect(pl.isReady).toBe(false);
      expect(pl.prestige).toBe(0);
      expect(pl.tokens).toEqual({});
    }
  });

  it("룸이 없으면 거부된다(RematchReq)", async () => {
    capture();
    await client.rematch();
    const rejected = events.find((e) => e.type === "actionRejected");
    expect(rejected).toBeDefined();
    if (rejected?.type === "actionRejected") {
      expect(rejected.rejected.reqName).toBe("RematchReq");
    }
  });
});

describe("connectAndLogin 재접속 분기 플래그(loggedIn)", () => {
  it("진행 중 게임이 있으면 rejoinRoom=true 로 로그인하고 스냅샷을 재전송한다", async () => {
    (client as unknown as Priv).game = playedGame();
    capture();

    const p = client.connectAndLogin("Me");
    await vi.advanceTimersByTimeAsync(400);
    await p;

    expect(loggedIn()?.rejoinRoom).toBe(true);
    // 로그인 후 GameStateNoti 재전송(화면 복원)
    const idx = events.findIndex((e) => e.type === "loggedIn");
    expect(events.slice(idx + 1).some((e) => e.type === "gameState")).toBe(true);
  });

  it("진행 중 룸만 있으면 rejoinRoom=true 로 로그인하고 RoomInfo 를 재전송한다", async () => {
    (client as unknown as Priv).room = playedRoom();
    capture();

    const p = client.connectAndLogin("Me");
    await vi.advanceTimersByTimeAsync(400);
    await p;

    expect(loggedIn()?.rejoinRoom).toBe(true);
    const idx = events.findIndex((e) => e.type === "loggedIn");
    expect(events.slice(idx + 1).some((e) => e.type === "roomInfo")).toBe(true);
  });

  it("매칭 진행 중이면 matching=true 로 로그인한다", async () => {
    await client.quickMatch(); // matchTimer 설정(아직 배정 전)
    capture();

    const p = client.connectAndLogin("Me");
    await vi.advanceTimersByTimeAsync(400); // 1800 미만 → 매칭 유지
    await p;

    expect(loggedIn()?.matching).toBe(true);
    expect(loggedIn()?.rejoinRoom).toBe(false);
  });

  it("진행 상태가 없으면 rejoinRoom=false·matching=false 로 로그인한다", async () => {
    capture();
    const p = client.connectAndLogin("Me");
    await vi.advanceTimersByTimeAsync(400);
    await p;

    expect(loggedIn()).toMatchObject({ rejoinRoom: false, matching: false });
  });
});
