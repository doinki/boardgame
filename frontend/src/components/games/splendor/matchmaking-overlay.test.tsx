/**
 * CT-C(컴포넌트) — 빠른 매칭 대기 오버레이.
 * 근거: client-implementation(screen-005-matchmaking), state-sync(매칭 중 취소만 허용).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MatchmakingOverlay } from "@/components/games/splendor/matchmaking-overlay";

describe("MatchmakingOverlay", () => {
  it("매칭 진행 안내와 취소 버튼을 노출한다", () => {
    render(<MatchmakingOverlay onCancel={() => {}} busy={false} />);
    expect(screen.getByText("상대를 찾는 중…")).toBeTruthy();
    expect(screen.getByText("00:00")).toBeTruthy();
  });

  it("매칭 취소 클릭 시 onCancel 을 호출한다", () => {
    const onCancel = vi.fn();
    render(<MatchmakingOverlay onCancel={onCancel} busy={false} />);
    fireEvent.click(screen.getByRole("button", { name: /매칭 취소/ }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("busy 상태에서는 취소 버튼이 비활성화된다", () => {
    render(<MatchmakingOverlay onCancel={() => {}} busy />);
    const btn = screen.getByRole("button", { name: /매칭 취소/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
