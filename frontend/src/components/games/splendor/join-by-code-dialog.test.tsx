/**
 * CT-B(컴포넌트) — 코드 입장 다이얼로그(input-otp 6자리).
 * 근거: client-implementation(screen-004-join-by-code).
 *
 * 6자리 입력 전에는 제출이 잠기고, 6자리 입력 시 대문자로 정규화되어 onSubmit 에 전달된다.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { JoinByCodeDialog } from "@/components/games/splendor/join-by-code-dialog";

// input-otp 는 내부적으로 setTimeout(PWM 배지 감지 등)을 스케줄한다. 실제 타이머로 두면
// jsdom teardown 이후 콜백이 발화해 `window is not defined` 미포착 예외 → 드물게 exit≠0.
// 가짜 타이머로 잡아 두고 테스트 종료 시 폐기해 teardown 후 콜백이 남지 않게 한다.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

function otpInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>("input[data-slot='input-otp']");
  if (!input) throw new Error("input-otp 입력을 찾을 수 없습니다");
  return input;
}

describe("JoinByCodeDialog", () => {
  it("코드가 6자리가 아니면 입장 버튼이 잠긴다", () => {
    render(
      <JoinByCodeDialog open onOpenChange={() => {}} onSubmit={() => {}} busy={false} />,
    );
    const submit = screen.getByRole("button", { name: /입장하기/ }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    fireEvent.change(otpInput(), { target: { value: "ABC" } });
    expect((screen.getByRole("button", { name: /입장하기/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("6자리 입력 시 대문자로 정규화하여 onSubmit 을 호출한다", () => {
    const onSubmit = vi.fn();
    render(
      <JoinByCodeDialog open onOpenChange={() => {}} onSubmit={onSubmit} busy={false} />,
    );
    fireEvent.change(otpInput(), { target: { value: "abcdef" } });

    const submit = screen.getByRole("button", { name: /입장하기/ }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith("ABCDEF");
  });

  it("취소 클릭 시 onOpenChange(false) 를 호출한다", () => {
    const onOpenChange = vi.fn();
    render(
      <JoinByCodeDialog open onOpenChange={onOpenChange} onSubmit={() => {}} busy={false} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /취소/ }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
