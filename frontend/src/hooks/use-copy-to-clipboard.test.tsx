/**
 * CT-I(단위) — 복사 버튼 상태 훅(`useCopyToClipboard`).
 *
 * 배경(인도 후 결함 B): LAN 비보안 컨텍스트에서 클립보드 API 가 막히면 버튼이 "복사됨" 으로 바뀌지
 * 않은 채 아무 일도 일어나지 않아 사용자가 실패를 알 수 없었다. 이 훅은 3단 폴백 결과를
 * `"copied" | "manual"` 상태로 노출해 UI 가 **실행 가능한 안내**를 띄우게 한다.
 *
 * 고정하는 계약:
 *   ① 초기 상태 "idle"
 *   ② 복사 성공 → "copied", `resetMs` 후 자동 "idle"
 *   ③ 폴백 전부 실패 → "manual", `resetMs` 후 자동 "idle"
 *   ④ `copy()` 는 **동기적으로** copyText 를 호출한다(사용자 제스처 컨텍스트 유지 — await 뒤 호출 금지)
 *   ⑤ 언마운트 시 대기 중 타이머를 정리한다(teardown 후 setState 금지)
 *
 * 타이머 주의: fake timers 를 쓰되 각 테스트 종료 시 확실히 real timers 로 복원한다
 * (과거 이 프로젝트에서 teardown 후 발화한 setTimeout 이 flaky 를 만든 이력이 있다).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { copyText } from "@/lib/clipboard";

vi.mock("@/lib/clipboard", () => ({ copyText: vi.fn() }));
const copyTextMock = vi.mocked(copyText);

beforeEach(() => {
  vi.useFakeTimers();
  copyTextMock.mockResolvedValue("copied");
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("복사 상태 전이", () => {
  it("초기 상태는 \"idle\" 이다", () => {
    const { result } = renderHook(() => useCopyToClipboard());
    expect(result.current.state).toBe("idle");
  });

  it("복사 성공 시 \"copied\" 가 되고 resetMs 후 \"idle\" 로 돌아간다", async () => {
    const { result } = renderHook(() => useCopyToClipboard(2000));

    await act(async () => {
      await result.current.copy("ABCDEF");
    });
    expect(result.current.state).toBe("copied");

    await act(async () => {
      vi.advanceTimersByTime(1999);
    });
    expect(result.current.state).toBe("copied"); // 아직 유지

    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.state).toBe("idle");
  });

  it("폴백까지 실패하면 \"manual\" 이 되고 resetMs 후 \"idle\" 로 돌아간다", async () => {
    copyTextMock.mockResolvedValue("manual");
    const { result } = renderHook(() => useCopyToClipboard(2000));

    await act(async () => {
      await result.current.copy("ABCDEF");
    });
    expect(result.current.state).toBe("manual");

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.state).toBe("idle");
  });

  it("연속 복사 시 타이머가 갱신되어 마지막 복사 기준으로 idle 로 돌아간다", async () => {
    const { result } = renderHook(() => useCopyToClipboard(2000));

    await act(async () => {
      await result.current.copy("A");
    });
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    await act(async () => {
      await result.current.copy("B"); // 타이머 리셋
    });
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.state).toBe("copied"); // 첫 타이머로 조기 idle 되지 않음
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current.state).toBe("idle");
  });
});

describe("사용자 제스처 컨텍스트 보존", () => {
  it("copy() 는 await 없이 즉시(동기적으로) copyText 를 호출하고 그 Promise 를 그대로 돌려준다", () => {
    const { result } = renderHook(() => useCopyToClipboard());
    const el = document.createElement("span");

    const returned = result.current.copy("ABCDEF", el);

    // 이 시점(마이크로태스크 이전)에 이미 호출돼 있어야 한다 = 클릭 제스처 컨텍스트 유지
    expect(copyTextMock).toHaveBeenCalledWith("ABCDEF", el);
    expect(returned).toBeInstanceOf(Promise);
  });
});

describe("언마운트 정리", () => {
  it("대기 중 타이머를 언마운트에서 정리한다(teardown 후 setState 없음)", async () => {
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");
    const { result, unmount } = renderHook(() => useCopyToClipboard(2000));

    await act(async () => {
      await result.current.copy("ABCDEF");
    });
    clearSpy.mockClear();

    unmount();
    expect(clearSpy).toHaveBeenCalled();

    // 남은 타이머를 흘려도 아무 일도 일어나지 않는다(경고/에러 없음).
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    clearSpy.mockRestore();
  });
});
