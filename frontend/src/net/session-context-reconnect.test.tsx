/**
 * CT-H(통합, 회차3) — SessionProvider 재접속 복귀 분기(loggedIn).
 * 근거: contract/state-sync.md(재로그인 isJoinedRoom/isMatching 분기, 스냅샷이 화면 결정),
 *       KB pitfall(login-result-reconnect-state-unchecked).
 *
 * 핵심: rejoinRoom=true 면 로비로 튕기지 않고, 이어 도착하는 RoomInfo/GameState 스냅샷이
 * 화면(대기실/보드)을 결정한다. createNetworkClient 를 MockNetworkClient 로 목 처리(패턴 유지).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { SessionProvider, useNet } from "@/net/session-context";
import { gameStore } from "@/store/game-store";
import type { NetworkClient } from "@/net/types";
import type { GameSnapshot, PlayerInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/net/index", async () => {
  const { MockNetworkClient } = await import("@/net/mock-client");
  return { createNetworkClient: () => ({ client: new MockNetworkClient(), isMock: true }) };
});

type Priv = { game: GameSnapshot | null };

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

function inProgressGame(): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 4,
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

let captured: NetworkClient | null = null;
function Grab() {
  captured = useNet();
  return null;
}
function renderProvider(): NetworkClient {
  render(
    <SessionProvider>
      <Grab />
    </SessionProvider>,
  );
  return captured!;
}

beforeEach(() => {
  vi.useFakeTimers();
  gameStore.resetSession();
  captured = null;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("loggedIn 재접속 분기", () => {
  it("rejoinRoom=true: 로비로 튕기지 않고 재전송 스냅샷이 보드(playing)를 복원한다", async () => {
    const client = renderProvider();
    // 진행 중 게임 보유 상태에서 재로그인
    (client as unknown as Priv).game = inProgressGame();

    await act(async () => {
      void client.connectAndLogin("Me");
      await vi.advanceTimersByTimeAsync(400);
    });

    const s = gameStore.getState();
    expect(s.phase).toBe("playing"); // 로비 아님
    expect(s.phase).not.toBe("lobby");
    expect(s.game).not.toBeNull();
    expect(s.myUserId).toBe("u-me");
  });

  it("matching=true: 매칭 화면으로 복원한다", async () => {
    const client = renderProvider();

    await act(async () => {
      void client.quickMatch(); // 매칭 진행(배정 전)
      void client.connectAndLogin("Me");
      await vi.advanceTimersByTimeAsync(400); // 1800 미만 → 매칭 유지
    });

    const s = gameStore.getState();
    expect(s.phase).toBe("matchmaking");
    expect(s.matching).toBe(true);
  });

  it("진행 상태 없음: 로비로 진입한다", async () => {
    const client = renderProvider();

    await act(async () => {
      void client.connectAndLogin("Me");
      await vi.advanceTimersByTimeAsync(400);
    });

    expect(gameStore.getState().phase).toBe("lobby");
  });
});
