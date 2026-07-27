/**
 * CT-F(컴포넌트) — 로비 닉네임 게이트 + 게임 선택.
 * 근거: client-implementation(screen-001-lobby / screen-002-game-select), 닉네임 1~16자.
 *
 * 닉네임 유효성(canPlay)이 게임 카드 입장 버튼 활성화를 좌우하는 게이트 로직을 검증한다.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NicknameField } from "@/components/platform/nickname-field";
import { GameCard } from "@/components/platform/game-card";
import { GAMES } from "@/games/registry";

const splendor = GAMES.find((g) => g.id === "splendor")!;
const comingSoon = GAMES.find((g) => g.status === "coming-soon")!;

describe("NicknameField", () => {
  it("입력 시 onChange 를 호출하고 현재 글자수를 표시한다", () => {
    const onChange = vi.fn();
    render(<NicknameField value="Alice" onChange={onChange} />);
    // 5/16 카운트 노출
    expect(screen.getByText("5/16")).toBeTruthy();

    const input = screen.getByLabelText("게스트 닉네임") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Bob" } });
    expect(onChange).toHaveBeenCalledWith("Bob");
  });

  it("Enter 키에 onEnter 를 호출한다", () => {
    const onEnter = vi.fn();
    render(<NicknameField value="Alice" onChange={() => {}} onEnter={onEnter} />);
    fireEvent.keyDown(screen.getByLabelText("게스트 닉네임"), { key: "Enter" });
    expect(onEnter).toHaveBeenCalled();
  });

  it("maxLength 16 으로 과도한 입력을 차단한다", () => {
    render(<NicknameField value="" onChange={() => {}} />);
    const input = screen.getByLabelText("게스트 닉네임") as HTMLInputElement;
    expect(input.maxLength).toBe(16);
  });
});

describe("GameCard 게이트", () => {
  it("닉네임이 유효하지 않으면(canPlay=false) 입장 버튼이 비활성화된다", () => {
    render(<GameCard game={splendor} canPlay={false} onPlay={() => {}} />);
    const btn = screen.getByRole("button", { name: /입장하기/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.title).toContain("닉네임");
  });

  it("닉네임이 유효하면(canPlay=true) 입장 버튼 클릭 시 onPlay(game) 를 호출한다", () => {
    const onPlay = vi.fn();
    render(<GameCard game={splendor} canPlay onPlay={onPlay} />);
    const btn = screen.getByRole("button", { name: /입장하기/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(onPlay).toHaveBeenCalledWith(splendor);
  });

  it("준비 중(coming-soon) 게임은 canPlay 와 무관하게 비활성화된다", () => {
    render(<GameCard game={comingSoon} canPlay onPlay={() => {}} />);
    const btn = screen.getByRole("button", { name: /준비 중/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
