/**
 * CT-D/CT-H(통합, 회차3) — SessionProvider 종료/귀족/연결 이벤트 배선.
 * 근거: contract/messages.md(GameOver/NobleVisit/PlayerConnection), state-sync.md(반영 규칙).
 *
 * 임의 이벤트 방출을 제어하기 위해 createNetworkClient 를 구독 가능한 페이크로 목 처리한다
 * (팩토리 목 패턴 유지). SessionProvider 의 실제 switch 배선이 store 를 갱신하는지 검증한다.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { SessionProvider } from "@/net/session-context";
import { gameStore } from "@/store/game-store";
import type { NetEvent } from "@/net/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

/** 구독 핸들러를 잡아 임의 이벤트를 방출하는 페이크 클라이언트 */
const fake = vi.hoisted(() => {
  let handler: ((e: unknown) => void) | null = null;
  return {
    subscribe(h: (e: unknown) => void) {
      handler = h;
      return () => {
        handler = null;
      };
    },
    emit(e: unknown) {
      handler?.(e);
    },
  };
});

vi.mock("@/net/index", () => ({
  createNetworkClient: () => ({ client: fake, isMock: true }),
}));

function emit(e: NetEvent): void {
  act(() => {
    fake.emit(e);
  });
}

beforeEach(() => {
  gameStore.resetSession();
  render(
    <SessionProvider>
      <div />
    </SessionProvider>,
  );
});

describe("SessionProvider 인게임 종료/이벤트 배선", () => {
  it("gameOver → 결과 저장 + phase=result", () => {
    emit({
      type: "gameOver",
      result: {
        reason: "PRESTIGE_15",
        ranking: [
          { userId: "u-me", nickname: "Me", rank: 1, prestige: 15, ownedCards: 7, isWinner: true },
        ],
      },
    });
    const s = gameStore.getState();
    expect(s.phase).toBe("result");
    expect(s.result?.reason).toBe("PRESTIGE_15");
  });

  it("nobleVisit → store.nobleVisit 반영", () => {
    emit({ type: "nobleVisit", userId: "u-me", nobleId: 100 });
    expect(gameStore.getState().nobleVisit).toMatchObject({ userId: "u-me", nobleId: 100 });
  });

  it("playerConnection(disconnected) → 재접속 마감 반영", () => {
    emit({
      type: "playerConnection",
      userId: "u-bot",
      conn: "disconnected",
      reconnectDeadlineEpochMs: 1712345678000,
    });
    expect(gameStore.getState().reconnectDeadlines["u-bot"]).toBe(1712345678000);
  });
});
