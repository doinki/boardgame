/**
 * CT-D(단위, 회차2) — GameStore 인게임 스냅샷/턴 전이.
 * 근거: contract/state-sync.md(GameStateNoti 전체 스냅샷 반영, 로컬 규칙 판정 없음), game-flow.md.
 *
 * applyGameState(GameStateNoti) / applyTurnChanged(TurnChangedNoti) 반영과 화면 단계 전환,
 * int64→string 미러링, 초과반환(mustDiscard)·현재 턴 상태 보존을 검증한다.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { gameStore } from "@/store/game-store";
import type { GameSnapshot, PlayerInfo, RoomStateName } from "@/store/types";

function gamePlayer(over: Partial<PlayerInfo> & Pick<PlayerInfo, "userId" | "seat">): PlayerInfo {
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
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [{ cardId: 1, tier: 1, bonus: "emerald", prestige: 1, cost: { diamond: 2 } }],
    deckCounts: [36, 26, 16],
    nobles: [{ nobleId: 100, prestige: 3, requirement: { diamond: 3, sapphire: 3 } }],
    players: [
      gamePlayer({ userId: "u-me", seat: 0, prestige: 2, tokens: { diamond: 3 }, bonuses: { emerald: 1 } }),
      gamePlayer({ userId: "u-bot", seat: 1, prestige: 5 }),
    ],
    ...over,
  };
}

beforeEach(() => {
  gameStore.resetSession();
});

describe("applyGameState (GameStateNoti 스냅샷 반영)", () => {
  it("스냅샷을 store.game 에 반영하고 phase=playing 으로 전환한다", () => {
    gameStore.applyGameState(snapshot());
    const s = gameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.game).not.toBeNull();
    expect(s.game?.roomId).toBe("r-1");
  });

  it("state=result 스냅샷은 phase=result 로 전환한다", () => {
    gameStore.applyGameState(snapshot({ state: "result" as RoomStateName }));
    expect(gameStore.getState().phase).toBe("result");
  });

  it("bank/보드카드/덱수/귀족/플레이어 토큰·보너스·명성을 미러링한다", () => {
    gameStore.applyGameState(snapshot());
    const g = gameStore.getState().game!;
    expect(g.bank.gold).toBe(5);
    expect(g.boardCards).toHaveLength(1);
    expect(g.deckCounts).toEqual([36, 26, 16]);
    expect(g.nobles[0]?.prestige).toBe(3);
    const me = g.players.find((p) => p.userId === "u-me")!;
    expect(me.prestige).toBe(2);
    expect(me.tokens?.diamond).toBe(3);
    expect(me.bonuses?.emerald).toBe(1);
  });

  it("식별자(roomId/userId)는 string 으로 유지된다(int64 정밀도 안전)", () => {
    gameStore.applyGameState(
      snapshot({ roomId: "9007199254740993", currentTurnUserId: "9007199254740993" }),
    );
    const g = gameStore.getState().game!;
    expect(typeof g.roomId).toBe("string");
    expect(g.roomId).toBe("9007199254740993");
    expect(typeof g.currentTurnUserId).toBe("string");
  });

  it("현재 턴/초과반환 대기 상태를 보존한다", () => {
    const snap = snapshot({ currentTurnUserId: "u-me" });
    snap.players[0].mustDiscard = true;
    gameStore.applyGameState(snap);
    const g = gameStore.getState().game!;
    expect(g.currentTurnUserId).toBe("u-me");
    expect(g.players.find((p) => p.userId === "u-me")?.mustDiscard).toBe(true);
  });
});

describe("applyTurnChanged (TurnChangedNoti 반영)", () => {
  it("게임 스냅샷의 턴 필드만 갱신한다", () => {
    gameStore.applyGameState(snapshot({ turnNumber: 1, currentTurnUserId: "u-me" }));
    gameStore.applyTurnChanged({
      turnNumber: 2,
      currentTurnUserId: "u-bot",
      turnDeadlineEpochMs: 123456,
      finalRound: true,
    });
    const g = gameStore.getState().game!;
    expect(g.turnNumber).toBe(2);
    expect(g.currentTurnUserId).toBe("u-bot");
    expect(g.turnDeadlineEpochMs).toBe(123456);
    expect(g.finalRound).toBe(true);
    // 나머지 스냅샷(bank/보드)은 그대로
    expect(g.bank.gold).toBe(5);
  });

  it("게임 스냅샷이 없으면 무시한다(no-op)", () => {
    gameStore.applyTurnChanged({
      turnNumber: 9,
      currentTurnUserId: "x",
      turnDeadlineEpochMs: 0,
      finalRound: false,
    });
    expect(gameStore.getState().game).toBeNull();
  });
});

describe("게임 스냅샷 정리", () => {
  it("leaveToLobby 는 game 을 비운다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.leaveToLobby();
    expect(gameStore.getState().game).toBeNull();
    expect(gameStore.getState().phase).toBe("lobby");
  });

  it("resetSession 은 game 을 비운다", () => {
    gameStore.applyGameState(snapshot());
    gameStore.resetSession();
    expect(gameStore.getState().game).toBeNull();
  });
});
