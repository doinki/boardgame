/**
 * CT-B(컴포넌트) — 플레이 메뉴(빠른 매칭 / 방 만들기 / 코드로 입장).
 * 근거: client-implementation(screen-002~005 진입), game-flow.md(로비 액션).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PlayMenu } from "@/components/games/splendor/play-menu";

// "코드로 입장" 다이얼로그가 input-otp 를 렌더한다. input-otp 의 내부 setTimeout 이
// jsdom teardown 후 발화하지 않도록 가짜 타이머로 잡아 두고 종료 시 폐기한다.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

function setup(over: Partial<Parameters<typeof PlayMenu>[0]> = {}) {
  const props = {
    onQuickMatch: vi.fn(),
    onCreateRoom: vi.fn(),
    onJoinByCode: vi.fn(),
    busy: false,
    ...over,
  };
  render(<PlayMenu {...props} />);
  return props;
}

describe("PlayMenu", () => {
  it("빠른 매칭 선택 시 onQuickMatch 를 호출한다", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: /빠른 매칭/ }));
    expect(p.onQuickMatch).toHaveBeenCalled();
  });

  it("방 만들기 선택 시 onCreateRoom 을 호출한다", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: /방 만들기/ }));
    expect(p.onCreateRoom).toHaveBeenCalled();
  });

  it("코드로 입장 선택 시 코드 입력 다이얼로그를 연다", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /코드로 입장/ }));
    // 다이얼로그 제목 노출
    expect(screen.getByText("방 코드로 입장")).toBeTruthy();
  });

  it("busy 상태에서는 메뉴 옵션이 비활성화된다", () => {
    setup({ busy: true });
    const quick = screen.getByRole("button", { name: /빠른 매칭/ }) as HTMLButtonElement;
    expect(quick.disabled).toBe(true);
  });
});
