/**
 * CT-F/CT-H(컴포넌트, 회차3) — 인게임 보드 종료/연출 요소.
 * 근거: client-implementation(턴 타이머·귀족 연출·finalRound·연결 배지), state-sync.md(turnDeadline 절대시각).
 *
 * useNet 스텁 + sonner 목. store 를 실제 applyGameState/applyNobleVisit 로 채워 렌더한다.
 * 타이머는 가짜 시계로 결정적 남은초를 만든다.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { GameBoard } from "@/components/games/splendor/game-board";
import { gameStore } from "@/store/game-store";
import type { GameSnapshot, PlayerInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const net = vi.hoisted(() => ({
  takeTokens: vi.fn(async () => {}),
  reserveCard: vi.fn(async () => {}),
  purchaseCard: vi.fn(async () => {}),
  discardTokens: vi.fn(async () => {}),
}));
vi.mock("@/net/session-context", () => ({ useNet: () => net }));

const NOW = 1_712_345_678_000;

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
    turnNumber: 5,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [
      gp({ userId: "u-me", nickname: "Me", seat: 0 }),
      gp({ userId: "u-bot", nickname: "Bot", seat: 1 }),
    ],
    ...over,
  };
}

function mount(snap: GameSnapshot) {
  gameStore.setMyUserId("u-me");
  gameStore.applyGameState(snap);
  return render(<GameBoard onLeave={vi.fn()} />);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
  gameStore.resetSession();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("finalRound 배너", () => {
  it("최종 라운드면 15점 도달 안내 배너를 노출한다", () => {
    mount(snapshot({ finalRound: true }));
    expect(screen.getByText(/최종 라운드 — 누군가 명성 15점에 도달/)).toBeTruthy();
  });

  it("최종 라운드가 아니면 배너를 노출하지 않는다", () => {
    mount(snapshot({ finalRound: false }));
    expect(screen.queryByText(/명성 15점에 도달/)).toBeNull();
  });
});

describe("턴 타이머 카운트다운", () => {
  it("남은 시간이 10초 이하면 경고(빨강) 강조로 표시한다", () => {
    mount(snapshot({ turnDeadlineEpochMs: NOW + 8000 })); // 8초 남음
    const badge = screen.getByText(/^\d+s$/);
    expect(badge.textContent).toBe("8s");
    expect(badge.className).toContain("text-red-400");
  });

  it("남은 시간이 10초 초과면 일반(경고 아님) 표시다", () => {
    mount(snapshot({ turnDeadlineEpochMs: NOW + 25000 })); // 25초 남음
    const badge = screen.getByText(/^\d+s$/);
    expect(badge.textContent).toBe("25s");
    expect(badge.className).not.toContain("text-red-400");
  });

  it("마감 시각이 없으면(0) 타이머를 표시하지 않는다", () => {
    mount(snapshot({ turnDeadlineEpochMs: 0 }));
    expect(screen.queryByText(/^\d+s$/)).toBeNull();
  });
});

describe("귀족 방문 토스트", () => {
  it("nobleVisit 수신 시 획득 토스트를 띄운다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    gameStore.applyNobleVisit("u-bot", 100);
    render(<GameBoard onLeave={vi.fn()} />);
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
      "귀족 방문!",
      expect.objectContaining({ description: expect.stringContaining("Bot") }),
    );
    // 횟수 단정(보강): 예전에는 `toHaveBeenCalledWith` 만 봐서 **반복 발화 결함을 통과시켰다**.
    // 1회성 계약의 전체 회귀 가드는 game-board-noble-toast.test.tsx 에 있다.
    expect(vi.mocked(toast.success)).toHaveBeenCalledTimes(1);
  });

  it("이후 GameStateNoti 가 더 도착해도 같은 방문 토스트가 재발화하지 않는다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    gameStore.applyNobleVisit("u-bot", 100);
    render(<GameBoard onLeave={vi.fn()} />);
    expect(vi.mocked(toast.success)).toHaveBeenCalledTimes(1);

    act(() => gameStore.applyGameState(snapshot({ turnNumber: 6, currentTurnUserId: "u-bot" })));
    act(() => gameStore.applyGameState(snapshot({ turnNumber: 7, currentTurnUserId: "u-me" })));

    expect(vi.mocked(toast.success)).toHaveBeenCalledTimes(1);
  });
});

describe("연결 상태 배지", () => {
  it("끊김/이탈 플레이어에 각각 '접속 끊김'/'이탈' 배지를 표시한다", () => {
    mount(
      snapshot({
        players: [
          gp({ userId: "u-me", nickname: "Me", seat: 0 }),
          gp({ userId: "u-bot", nickname: "Bot", seat: 1, conn: "disconnected" }),
          gp({ userId: "u-carol", nickname: "Carol", seat: 2, conn: "dropped" }),
        ],
      }),
    );
    expect(screen.getByText("접속 끊김")).toBeTruthy();
    expect(screen.getByText("이탈")).toBeTruthy();
  });
});
