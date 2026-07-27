/**
 * CT-G(facade, 회차2) — MockNetworkClient 인게임 액션 계약.
 * 근거: game-rules.md(토큰획득 3색/2동색·예약 3장+황금·구매 보너스할인+황금대체·초과반환 10개),
 *       contract/messages.md(TakeTokens/ReserveCard/PurchaseCard/DiscardTokens), state-sync.md(방식 B).
 *
 * 목의 인게임 시뮬은 "내 턴"일 때만 액션을 허용하는데, 공개 자동시작 흐름은 봇(좌석0)이
 * 선턴이라 내 턴이 오지 않는다. 따라서 결정적 "내 턴" 스냅샷을 주입(arrange)한 뒤,
 * 공개 액션 메서드(act)를 호출해 방출되는 GameStateNoti/ActionRejectedNoti(assert)를 검증한다.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { MockNetworkClient } from "@/net/mock-client";
import type { NetEvent } from "@/net/types";
import type { GameSnapshot, PlayerInfo } from "@/store/types";

const MY_ID = "u-me";

/** 목 내부 game 상태 주입용(테스트 arrange 전용) */
type WithGame = { game: GameSnapshot | null };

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

/** 내 턴(좌석0=나, 좌석1=봇) 결정적 스냅샷 */
function myTurnGame(over: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 1,
    currentTurnUserId: MY_ID,
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [{ cardId: 1, tier: 1, bonus: "emerald", prestige: 1, cost: { diamond: 1 } }],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [gp({ userId: MY_ID, seat: 0 }), gp({ userId: "u-bot", seat: 1, isHost: true })],
    ...over,
  };
}

let client: MockNetworkClient;
let events: NetEvent[];

function arrange(game: GameSnapshot): void {
  (client as unknown as WithGame).game = game;
  events = [];
  client.subscribe((e) => events.push(e));
}

function lastGame(): GameSnapshot | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.type === "gameState") return e.game;
  }
  return undefined;
}

function myPlayer(g: GameSnapshot): PlayerInfo {
  return g.players.find((p) => p.userId === MY_ID)!;
}

function rejection(): Extract<NetEvent, { type: "actionRejected" }> | undefined {
  return events.find((e): e is Extract<NetEvent, { type: "actionRejected" }> => e.type === "actionRejected");
}

beforeEach(() => {
  client = new MockNetworkClient();
});

describe("takeTokens", () => {
  it("서로 다른 3색을 획득하면 내 토큰에 각 1개씩 반영된다", async () => {
    arrange(myTurnGame());
    await client.takeTokens("three_different", ["diamond", "sapphire", "emerald"]);
    const me = myPlayer(lastGame()!);
    expect(me.tokens).toMatchObject({ diamond: 1, sapphire: 1, emerald: 1 });
  });

  it("같은 색 2개(더미≥4)를 획득하면 내 토큰에 2개 반영된다", async () => {
    arrange(myTurnGame());
    await client.takeTokens("two_same", ["ruby"]);
    expect(myPlayer(lastGame()!).tokens?.ruby).toBe(2);
  });

  it("같은 색 2개는 더미가 4개 미만이면 거부된다", async () => {
    const g = myTurnGame();
    g.bank.ruby = 3;
    arrange(g);
    await client.takeTokens("two_same", ["ruby"]);
    expect(rejection()?.rejected.reqName).toBe("TakeTokensReq");
    expect(lastGame()).toBeUndefined(); // 스냅샷 미방출
  });

  it("황금은 직접 획득할 수 없다(거부)", async () => {
    arrange(myTurnGame());
    await client.takeTokens("three_different", ["gold"]);
    expect(rejection()?.rejected.reqName).toBe("TakeTokensReq");
  });

  it("내 턴이 아니면 거부된다", async () => {
    arrange(myTurnGame({ currentTurnUserId: "u-bot" }));
    await client.takeTokens("three_different", ["diamond"]);
    expect(rejection()?.rejected.reason).toContain("턴");
    expect(lastGame()).toBeUndefined();
  });
});

describe("reserveCard", () => {
  it("공개 카드를 예약하면 예약 목록에 추가되고 황금 1개를 받는다", async () => {
    arrange(myTurnGame());
    await client.reserveCard({ cardId: 1 });
    const me = myPlayer(lastGame()!);
    expect(me.reservedCardIds).toContain(1);
    expect(me.tokens?.gold).toBe(1);
  });

  it("예약이 이미 3장이면 거부된다", async () => {
    const g = myTurnGame();
    myPlayer(g).reservedCardIds = [11, 12, 13];
    arrange(g);
    await client.reserveCard({ cardId: 1 });
    expect(rejection()?.rejected.reason).toContain("3장");
    expect(lastGame()).toBeUndefined();
  });
});

describe("purchaseCard", () => {
  it("지불 가능한 공개 카드를 구매하면 명성·보너스·소유가 갱신되고 토큰이 지불된다", async () => {
    const g = myTurnGame();
    myPlayer(g).tokens = { diamond: 2 }; // cost diamond:1
    arrange(g);
    await client.purchaseCard("board", 1);
    const me = myPlayer(lastGame()!);
    expect(me.ownedCardIds).toContain(1);
    expect(me.prestige).toBe(1); // 카드 prestige 1
    expect(me.bonuses?.emerald).toBe(1); // 카드 bonus emerald
    expect(me.tokens?.diamond).toBe(1); // 2 - 1 지불
  });

  it("색 토큰이 부족해도 황금으로 대체 지불된다", async () => {
    const g = myTurnGame();
    myPlayer(g).tokens = { gold: 1 }; // diamond 0, gold 로 cost diamond:1 대체
    arrange(g);
    await client.purchaseCard("board", 1);
    const me = myPlayer(lastGame()!);
    expect(me.ownedCardIds).toContain(1);
    expect(me.tokens?.gold ?? 0).toBe(0); // 황금 1 지불
  });

  it("보석이 전혀 없으면 구매가 거부된다", async () => {
    const g = myTurnGame();
    myPlayer(g).tokens = {}; // 지불 불가
    arrange(g);
    await client.purchaseCard("board", 1);
    expect(rejection()?.rejected.reason).toContain("부족");
    expect(lastGame()).toBeUndefined();
  });
});

describe("discardTokens (초과 반환)", () => {
  it("정확히 10개가 되도록 반환하면 대기 해제되고 더미로 반환된다", async () => {
    const g = myTurnGame();
    const me = myPlayer(g);
    me.mustDiscard = true;
    me.tokens = { diamond: 7, sapphire: 5 }; // 12개 → 2개 반환 필요
    arrange(g);
    await client.discardTokens({ diamond: 2 });
    const after = myPlayer(lastGame()!);
    expect(after.mustDiscard).toBe(false);
    expect(after.tokens?.diamond).toBe(5); // 7 - 2
  });

  it("반환 후에도 10개를 초과하면 거부된다", async () => {
    const g = myTurnGame();
    const me = myPlayer(g);
    me.mustDiscard = true;
    me.tokens = { diamond: 7, sapphire: 5 }; // 12개
    arrange(g);
    await client.discardTokens({ diamond: 1 }); // 11개 → 여전히 초과
    expect(rejection()?.rejected.reqName).toBe("DiscardTokensReq");
  });

  it("보유보다 많이 반환할 수 없다(거부)", async () => {
    const g = myTurnGame();
    const me = myPlayer(g);
    me.mustDiscard = true;
    me.tokens = { diamond: 11 };
    arrange(g);
    await client.discardTokens({ diamond: 99 });
    expect(rejection()?.rejected.reason).toContain("보유");
  });
});
