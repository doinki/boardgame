/**
 * CT-F(컴포넌트, 회차3) — 결과 화면(screen-008-result).
 * 근거: client-implementation(순위·승자·최종 점수·다시하기/나가기), game-rules.md(공동승 타이브레이크).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { ResultScreen } from "@/components/games/splendor/result-screen";
import type { GameResult } from "@/store/types";

const soloWin: GameResult = {
  reason: "PRESTIGE_15",
  ranking: [
    { userId: "u-a", nickname: "Alice", rank: 1, prestige: 15, ownedCards: 8, isWinner: true },
    { userId: "u-me", nickname: "Me", rank: 2, prestige: 12, ownedCards: 9, isWinner: false },
  ],
};

const coWin: GameResult = {
  reason: "PRESTIGE_15",
  ranking: [
    { userId: "u-a", nickname: "Alice", rank: 1, prestige: 15, ownedCards: 7, isWinner: true },
    { userId: "u-me", nickname: "Me", rank: 1, prestige: 15, ownedCards: 7, isWinner: true },
  ],
};

function setup(result: GameResult, over: Partial<Parameters<typeof ResultScreen>[0]> = {}) {
  const props = {
    result,
    myUserId: "u-me",
    busy: false,
    onRematch: vi.fn(),
    onLeave: vi.fn(),
    ...over,
  };
  render(<ResultScreen {...props} />);
  return props;
}

describe("ResultScreen", () => {
  it("종료 사유와 순위표(플레이어·명성·카드)를 표시하고 본인 행에 YOU 를 붙인다", () => {
    setup(soloWin);
    expect(screen.getByText("게임 종료")).toBeTruthy();
    expect(screen.getByText("명성 15점 달성")).toBeTruthy(); // PRESTIGE_15
    expect(screen.getAllByText("Alice").length).toBeGreaterThan(0); // 승자: 스포트라이트+순위표
    expect(screen.getByText("Me")).toBeTruthy();
    expect(screen.getByText("YOU")).toBeTruthy();
  });

  it("단독 승자를 스포트라이트에 '승리'로 표시한다", () => {
    setup(soloWin);
    expect(screen.getByText("승리")).toBeTruthy();
    // 스포트라이트에 승자 이름 노출(Alice 는 순위표+스포트라이트 2곳)
    expect(screen.getAllByText("Alice").length).toBeGreaterThanOrEqual(2);
  });

  it("공동 승리 시 '공동 승리'와 두 승자 이름을 함께 표시한다", () => {
    setup(coWin);
    expect(screen.getByText("공동 승리")).toBeTruthy();
    expect(screen.getByText("Alice, Me")).toBeTruthy(); // 스포트라이트 join
  });

  it("다시 하기 → onRematch, 나가기 → onLeave 를 호출한다", () => {
    const p = setup(soloWin);
    fireEvent.click(screen.getByRole("button", { name: /다시 하기/ }));
    expect(p.onRematch).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /나가기/ }));
    expect(p.onLeave).toHaveBeenCalled();
  });

  it("busy 상태에서는 액션 버튼이 비활성화된다", () => {
    setup(soloWin, { busy: true });
    expect((screen.getByRole("button", { name: /다시 하기/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /나가기/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("순위 행에 명성·카드 수를 노출한다", () => {
    setup(soloWin);
    const meRow = screen.getByText("Me").closest("div") as HTMLElement;
    // 본인 행: 명성 12, 카드 9
    expect(within(meRow).getByText("12")).toBeTruthy();
    expect(within(meRow).getByText("9")).toBeTruthy();
  });
});
