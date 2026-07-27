/**
 * CT-D/CT-F(통합) — SessionProvider 배선: NetEvent → GameStore + toast.
 *
 * 실 SessionProvider 를 렌더해 MockNetworkClient 이벤트가 실제 스위치 로직을 통해
 * store 상태 전이(room/playing/lobby)와 거부 토스트로 이어지는지 검증한다.
 * 근거: contract/state-sync.md(스냅샷 반영), contract/messages.md(RoomInfo/GameStarted/ActionRejected).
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

// 커넥터 벤더링 이후 REAL_NET_READY=true 라 createNetworkClient 가 실 어댑터를 반환한다.
// 이 테스트의 의도는 "MockNetworkClient 이벤트 → store/toast 배선" 검증이므로,
// 팩토리를 목으로 대체해 SessionProvider 가 MockNetworkClient 를 쓰도록 강제한다.
// (실 커넥터(gameanvil-connector, 브라우저 전용)를 jsdom 에서 로드하지 않는 효과도 있다.)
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

function renderProvider(): NetworkClient {
  render(
    <SessionProvider>
      <Grab />
    </SessionProvider>,
  );
  if (!captured) throw new Error("client 미확보");
  return captured;
}

beforeEach(() => {
  vi.useFakeTimers();
  gameStore.resetSession();
  captured = null;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SessionProvider 이벤트 배선", () => {
  it("roomInfo(waiting) 수신 시 store 룸 반영 + phase=room", async () => {
    const client = renderProvider();

    await act(async () => {
      void client.joinRoomByCode("ABCDEF");
      await vi.advanceTimersByTimeAsync(400);
    });

    const s = gameStore.getState();
    expect(s.room).not.toBeNull();
    expect(s.room?.players).toHaveLength(2);
    expect(s.phase).toBe("room");
  });

  it("actionRejected 수신 시 lastRejected 저장 + 에러 토스트", async () => {
    const client = renderProvider();

    // 비호스트로 입장 후 시작 시도 → 거부
    await act(async () => {
      void client.joinRoomByCode("ABCDEF");
      await vi.advanceTimersByTimeAsync(400);
    });
    await act(async () => {
      await client.startGame();
    });

    expect(gameStore.getState().lastRejected?.reqName).toBe("StartGameReq");
    expect(vi.mocked(toast.error)).toHaveBeenCalled();
  });

  it("gameStarted 수신 시 phase=playing 으로 전환", async () => {
    const client = renderProvider();

    await act(async () => {
      void client.joinRoomByCode("ABCDEF");
      await vi.advanceTimersByTimeAsync(400);
    });
    await act(async () => {
      void client.toggleReady(true);
      await vi.advanceTimersByTimeAsync(900 + 700);
    });

    expect(gameStore.getState().phase).toBe("playing");
  });

  it("leftRoom 수신 시 로비로 복귀", async () => {
    const client = renderProvider();

    await act(async () => {
      void client.joinRoomByCode("ABCDEF");
      await vi.advanceTimersByTimeAsync(400);
    });
    await act(async () => {
      await client.leaveRoom();
    });

    const s = gameStore.getState();
    expect(s.room).toBeNull();
    expect(s.phase).toBe("lobby");
  });
});
