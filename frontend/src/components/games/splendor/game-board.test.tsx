/**
 * CT-F/CT-G(컴포넌트, 회차2) — 인게임 보드.
 * 근거: client-implementation(screen-007 보드: 카드·토큰더미·플레이어 패널·현재턴/본인 강조),
 *       game-rules.md(토큰 선택 3색/2동색, 구매 가능 미리보기).
 *
 * useNet 은 스텁으로 대체해 액션 호출을 단언한다(실 서버/커넥터 무의존). store 는 실제로
 * applyGameState 로 채운 뒤 렌더한다.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GameBoard } from "@/components/games/splendor/game-board";
import { gameStore } from "@/store/game-store";
import type { CardInfo, GameSnapshot, PlayerInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const net = vi.hoisted(() => ({
  takeTokens: vi.fn(async () => {}),
  reserveCard: vi.fn(async () => {}),
  purchaseCard: vi.fn(async () => {}),
  discardTokens: vi.fn(async () => {}),
}));
vi.mock("@/net/session-context", () => ({ useNet: () => net }));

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
    turnNumber: 3,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [
      gp({ userId: "u-me", nickname: "Me", seat: 0 }),
      gp({ userId: "u-bot", nickname: "Bot", seat: 1, isHost: true }),
    ],
    ...over,
  };
}

function mount(snap: GameSnapshot) {
  gameStore.setMyUserId("u-me");
  gameStore.applyGameState(snap);
  return render(<GameBoard onLeave={vi.fn()} />);
}

/** 색 이름 → Gem aria-label */
const LABEL: Record<string, string> = {
  diamond: "다이아몬드",
  sapphire: "사파이어",
  emerald: "에메랄드",
  gold: "황금",
};
function bankBtn(color: string): HTMLButtonElement {
  return screen.getByRole("button", { name: new RegExp(LABEL[color]) }) as HTMLButtonElement;
}

beforeEach(() => {
  gameStore.resetSession();
});

describe("보드 렌더 / 현재턴·본인 강조", () => {
  it("플레이어 패널·토큰 더미를 렌더하고 내 턴이면 '내 턴'을 강조한다", () => {
    mount(snapshot({ currentTurnUserId: "u-me" }));
    expect(screen.getByText("Me")).toBeTruthy();
    expect(screen.getByText("Bot")).toBeTruthy();
    expect(screen.getByText("내 턴")).toBeTruthy();
    expect(screen.getByText(/턴 3/)).toBeTruthy();
    // 토큰 더미(황금 포함) 버튼 존재
    expect(bankBtn("gold")).toBeTruthy();
  });

  it("내 턴이 아니면 관전 상태로 표시한다", () => {
    mount(snapshot({ currentTurnUserId: "u-bot" }));
    expect(screen.getByText("관전")).toBeTruthy();
    expect(screen.getByText(/기다리는 중/)).toBeTruthy();
  });
});

describe("토큰 선택 트레이 (3색 / 2동색)", () => {
  it("서로 다른 3색 선택 후 가져오면 three_different 로 요청한다", () => {
    mount(snapshot({ currentTurnUserId: "u-me", boardCards: [] }));
    fireEvent.click(bankBtn("diamond"));
    fireEvent.click(bankBtn("sapphire"));
    fireEvent.click(bankBtn("emerald"));

    // 트레이 등장(가져오기 버튼) → 확정 시 three_different 규칙으로 요청
    fireEvent.click(screen.getByRole("button", { name: /가져오기/ }));
    expect(net.takeTokens).toHaveBeenCalledWith("three_different", [
      "diamond",
      "sapphire",
      "emerald",
    ]);
  });

  it("같은 색을 두 번 선택(더미≥4)하면 two_same 으로 요청한다", () => {
    mount(snapshot({ currentTurnUserId: "u-me", boardCards: [] }));
    fireEvent.click(bankBtn("diamond"));
    fireEvent.click(bankBtn("diamond")); // 같은 색 2개 (더미≥4)

    fireEvent.click(screen.getByRole("button", { name: /가져오기/ }));
    expect(net.takeTokens).toHaveBeenCalledWith("two_same", ["diamond"]);
  });
});

describe("구매 미리보기 (canAfford)", () => {
  const card: CardInfo = { cardId: 1, tier: 1, bonus: "emerald", prestige: 1, cost: { diamond: 1 } };

  it("지불 가능하면 구매 버튼이 활성화되고 클릭 시 purchaseCard 를 호출한다", () => {
    mount(
      snapshot({
        currentTurnUserId: "u-me",
        boardCards: [card],
        players: [
          gp({ userId: "u-me", nickname: "Me", seat: 0, tokens: { diamond: 2 } }),
          gp({ userId: "u-bot", nickname: "Bot", seat: 1, isHost: true }),
        ],
      }),
    );
    const buy = screen.getByRole("button", { name: /구매/ }) as HTMLButtonElement;
    expect(buy.disabled).toBe(false);
    fireEvent.click(buy);
    expect(net.purchaseCard).toHaveBeenCalledWith("board", 1);
  });

  it("지불 불가하면(보석·황금 부족) 구매 버튼이 비활성화된다", () => {
    mount(
      snapshot({
        currentTurnUserId: "u-me",
        boardCards: [card],
        players: [
          gp({ userId: "u-me", nickname: "Me", seat: 0, tokens: {} }),
          gp({ userId: "u-bot", nickname: "Bot", seat: 1, isHost: true }),
        ],
      }),
    );
    const buy = screen.getByRole("button", { name: /구매/ }) as HTMLButtonElement;
    expect(buy.disabled).toBe(true);
    expect(net.purchaseCard).not.toHaveBeenCalled();
  });
});
