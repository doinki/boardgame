/**
 * CT-D/CT-G(통합, 회차2) — SessionProvider 인게임 배선: gameState/turnChanged/actionRejected.
 * 근거: contract/state-sync.md(GameStateNoti 스냅샷 반영), contract/messages.md(TurnChanged/ActionRejected).
 *
 * 실 SessionProvider 를 통해 MockNetworkClient 의 인게임 이벤트가 store(game/turn)와
 * 거부 토스트로 이어지는지 공개 흐름(자동 딜)으로 검증한다. REAL_NET_READY 무관하게
 * MockNetworkClient 를 쓰도록 createNetworkClient 를 목 처리한다(회차1 패턴 유지).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { toast } from "sonner";
import { SessionProvider, useNet } from "@/net/session-context";
import { gameStore } from "@/store/game-store";
import type { NetworkClient } from "@/net/types";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/net/index", async () => {
  const { MockNetworkClient } = await import("@/net/mock-client");
  return {
    createNetworkClient: () => ({ client: new MockNetworkClient(), isMock: true }),
  };
});

let captured: NetworkClient | null = null;
function Grab() {
  captured = useNet();
  return null;
}

/** 자동 딜까지 진행: join → ready → (봇 준비/자동시작/딜) */
async function driveToDeal(client: NetworkClient): Promise<void> {
  await act(async () => {
    void client.joinRoomByCode("ABCDEF");
    await vi.advanceTimersByTimeAsync(400);
  });
  await act(async () => {
    void client.toggleReady(true);
    await vi.advanceTimersByTimeAsync(900 + 700);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  gameStore.resetSession();
  captured = null;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("인게임 스냅샷 배선", () => {
  it("gameState(GameStateNoti) 수신 시 store.game 반영 + phase=playing", async () => {
    render(
      <SessionProvider>
        <Grab />
      </SessionProvider>,
    );
    await driveToDeal(captured!);

    const s = gameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.game).not.toBeNull();
    expect(s.game?.players).toHaveLength(2);
    expect(s.game?.bank.gold).toBeGreaterThan(0);
    expect(s.game?.boardCards.length).toBeGreaterThan(0);
  });

  it("turnChanged(TurnChangedNoti) 로 현재 턴/턴 번호가 반영된다", async () => {
    render(
      <SessionProvider>
        <Grab />
      </SessionProvider>,
    );
    await driveToDeal(captured!);

    const g = gameStore.getState().game!;
    expect(g.turnNumber).toBe(1);
    // 딜 직후 선턴 = 좌석0(봇 호스트)
    expect(g.currentTurnUserId).toBe("u-host");
  });

  it("인게임 액션 거부(ActionRejectedNoti) 시 lastRejected 저장 + 에러 토스트", async () => {
    render(
      <SessionProvider>
        <Grab />
      </SessionProvider>,
    );
    await driveToDeal(captured!);

    // 내 턴이 아님(봇 선턴) → 토큰 획득 거부
    await act(async () => {
      await captured!.takeTokens("three_different", ["diamond", "sapphire", "emerald"]);
    });

    expect(gameStore.getState().lastRejected?.reqName).toBe("TakeTokensReq");
    expect(vi.mocked(toast.error)).toHaveBeenCalled();
  });
});
