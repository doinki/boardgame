/**
 * CT-F(컴포넌트, 회차2) — 초과 토큰 반환 모달(정확히 10개 맞춤).
 * 근거: game-rules.md(보유 10개 초과 시 초과분 반환), state-sync.md(MUST_DISCARD).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { DiscardDialog } from "@/components/games/splendor/discard-dialog";

describe("DiscardDialog", () => {
  it("초과분(need)만큼 정확히 선택해야 반환 버튼이 활성화된다", () => {
    const onConfirm = vi.fn();
    // 보유 12개(diamond7 + sapphire5) → 2개 반환 필요
    render(
      <DiscardDialog
        open
        tokens={{ diamond: 7, sapphire: 5 }}
        busy={false}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("토큰 반환")).toBeTruthy();
    const confirm = screen.getByRole("button", { name: /반환하기/ }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true); // 선택 0 / 2

    // diamond 행에서 + 를 2번 눌러 정확히 2개 선택
    const row = screen.getByText("보유 7").closest("div") as HTMLElement;
    const [, plus] = within(row).getAllByRole("button"); // [minus, plus]
    fireEvent.click(plus);
    expect(confirm.disabled).toBe(true); // 선택 1 / 2 (아직 부족)
    fireEvent.click(plus);
    expect(confirm.disabled).toBe(false); // 선택 2 / 2

    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith({ diamond: 2 });
  });

  it("선택이 need 를 초과하지 않도록 + 가 잠긴다", () => {
    render(
      <DiscardDialog
        open
        tokens={{ diamond: 7, sapphire: 5 }} // need 2
        busy={false}
        onConfirm={() => {}}
      />,
    );
    const row = screen.getByText("보유 7").closest("div") as HTMLElement;
    const [, plus] = within(row).getAllByRole("button");
    fireEvent.click(plus);
    fireEvent.click(plus); // 선택 2 = need
    // need 도달 후 + 는 비활성(초과 방지)
    expect((plus as HTMLButtonElement).disabled).toBe(true);
  });
});
