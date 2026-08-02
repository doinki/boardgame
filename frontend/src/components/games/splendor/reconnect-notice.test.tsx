/**
 * CT-F(화면 구조) — **재연결 안내(`ReconnectNotice`)의 layout shift 금지 + 수동 경로 상시 병존.**
 *
 * ── 왜 구조 계약인가 ────────────────────────────────────────────────────────
 * 이 화면은 **1초마다 다시 그려진다**(카운트다운). 폭이나 높이가 값에 따라 변하면 매초 흔들리고,
 * 하필 그 아래에 "지금 다시 시도" 버튼이 있어 **누르려는 순간 움직인다.**
 * jsdom 은 픽셀을 계산하지 못하므로 여기서는 **치수를 고정하는 장치가 그대로 있는지**를
 * 구조 수준에서 고정하고, 실제 픽셀 불변은 브라우저 스위트(`layout-tests/`)의 몫으로 남긴다.
 * 그래서 값("w-[2ch]")을 박되, **상태가 바뀌어도 같은 클래스가 유지되는지**를 함께 본다.
 *
 * ── 두 번째 계약: 자동 대기 중에도 수동 시도가 가능해야 한다 ─────────────────
 * 자동 백오프가 최대 8초까지 벌어지므로, 기다리기 싫은 사용자에게 즉시 시도할 길이 없으면
 * 새로고침(=복구 방해)으로 이어진다. "지금 다시 시도"는 **대기 중에 활성**이어야 한다.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { ReconnectNotice } from "@/components/games/splendor/reconnect-notice";
import type { ReconnectStatus } from "@/net/types";

const NOW = new Date("2026-08-02T12:00:00.000Z").getTime();

function status(over: Partial<ReconnectStatus> = {}): ReconnectStatus {
  return {
    active: true,
    attempt: 1,
    nextAttemptAt: NOW + 8_000,
    deadlineAt: NOW + 45_000,
    attempting: false,
    paused: false,
    ...over,
  };
}

function mount(over: Partial<ReconnectStatus> = {}) {
  const onRetryNow = vi.fn();
  const onLeave = vi.fn();
  const view = render(
    <ReconnectNotice status={status(over)} onRetryNow={onRetryNow} onLeave={onLeave} />,
  );
  return { ...view, onRetryNow, onLeave };
}

const retryButton = () =>
  screen.getByRole("button", { name: /지금 다시 시도/ }) as HTMLButtonElement;

/** 카운트다운 숫자 칸(고정 폭 지정이 붙은 span 들) */
function fixedWidthCells(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("span")].filter((el) =>
    el.className.includes("w-[2ch]"),
  );
}

/** 상태 문구 줄 <p> — 카운트다운/시도 중 문구가 번갈아 들어가는 자리 */
function statusLine(): HTMLElement {
  const p = [...document.querySelectorAll<HTMLElement>("p")].find((el) =>
    el.className.includes("h-5"),
  );
  if (!p) throw new Error("상태 문구 줄(h-5)을 찾지 못했습니다 — 높이 고정이 사라졌을 수 있습니다");
  return p;
}

/** 마감 안내 줄 <p> */
function deadlineLine(): HTMLElement {
  const p = [...document.querySelectorAll<HTMLElement>("p")].find((el) =>
    el.className.includes("h-4"),
  );
  if (!p) throw new Error("마감 안내 줄(h-4)을 찾지 못했습니다");
  return p;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  // 1초 인터벌이 살아 있으면 teardown 후 setState 가 발화해 다른 파일이 흔들린다.
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("치수 고정 장치가 존재한다", () => {
  it("카운트다운 숫자 칸이 고정 폭 + tabular-nums 다", () => {
    mount();
    const cells = fixedWidthCells();
    // 재시도 카운트다운 + 마감 카운트다운 두 곳.
    expect(cells.length).toBeGreaterThanOrEqual(2);
    for (const cell of cells) {
      expect(cell.className).toContain("tabular-nums");
      expect(cell.className).toContain("w-[2ch]");
    }
  });

  it("상태 문구 줄과 마감 줄이 높이 고정 클래스를 갖는다", () => {
    mount();
    expect(statusLine().className).toContain("h-5");
    expect(statusLine().className).toContain("leading-5");
    expect(deadlineLine().className).toContain("h-4");
    expect(deadlineLine().className).toContain("leading-4");
  });

  it("시도 횟수 숫자도 tabular-nums 다(1→10 전환에서 흔들리지 않게)", () => {
    mount({ attempt: 9 });
    const attemptCell = [...document.querySelectorAll("span")].find(
      (el) => el.textContent === "9" && el.className.includes("tabular-nums"),
    );
    expect(attemptCell).toBeTruthy();
  });
});

describe("상태가 바뀌어도 고정 장치가 유지된다 (핵심 — 값이 아니라 불변을 본다)", () => {
  it("대기 중 → 시도 중 전환에도 상태 문구 줄의 클래스가 그대로다", () => {
    const waiting = mount({ attempting: false });
    const waitingClass = statusLine().className;
    expect(statusLine().textContent).toMatch(/재시도/);
    waiting.unmount();

    mount({ attempting: true });
    expect(statusLine().textContent).toMatch(/연결하는 중/); // 문구는 실제로 바뀌었다
    expect(statusLine().className).toBe(waitingClass); // 높이 고정은 불변
  });

  it("오프라인(paused) 상태에서도 두 줄의 클래스가 그대로다", () => {
    const online = mount({ paused: false });
    const statusClass = statusLine().className;
    const deadlineClass = deadlineLine().className;
    online.unmount();

    mount({ paused: true });
    expect(statusLine().textContent).toMatch(/오프라인/);
    expect(statusLine().className).toBe(statusClass);
    expect(deadlineLine().className).toBe(deadlineClass);
  });

  it("카운트다운이 두 자리 → 한 자리로 줄어도 칸의 클래스가 그대로다", () => {
    // 12초 → 1초. 폭 고정이 사라지면 이 전환에서 버튼이 좌우로 움직인다.
    mount({ nextAttemptAt: NOW + 12_000 });
    expect(statusLine().textContent).toMatch(/12초 후/);
    const before = fixedWidthCells().map((c) => c.className);

    act(() => {
      vi.advanceTimersByTime(11_000);
    });

    expect(statusLine().textContent).toMatch(/1초 후/);
    expect(fixedWidthCells().map((c) => c.className)).toEqual(before);
  });

  it("카운트다운은 1초 틱으로 실제로 감소한다(정지된 화면이 아니다)", () => {
    mount({ nextAttemptAt: NOW + 8_000 });
    expect(statusLine().textContent).toMatch(/8초 후/);
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(statusLine().textContent).toMatch(/5초 후/);
  });

  it("마감이 지나도 음수가 아니라 0 으로 클램프된다", () => {
    mount({ deadlineAt: NOW + 2_000 });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(deadlineLine().textContent).toMatch(/0초/);
    expect(deadlineLine().textContent).not.toMatch(/-/);
  });
});

describe("수동 경로가 자동 대기와 병존한다", () => {
  it('자동 대기 중에도 "지금 다시 시도"가 활성이고 클릭이 전달된다', () => {
    const { onRetryNow } = mount({ attempting: false });
    const btn = retryButton();
    expect(btn.disabled).toBe(false);
    btn.click();
    expect(onRetryNow).toHaveBeenCalledTimes(1);
  });

  it("대조군: 시도가 진행 중일 때만 비활성이다(중복 시도 방지)", () => {
    mount({ attempting: true });
    expect(retryButton().disabled).toBe(true);
  });

  it("오프라인 대기 중에도 수동 시도는 막지 않는다", () => {
    // `navigator.onLine` 은 신뢰도가 낮다 — 사용자가 직접 시도할 길은 열어 둔다.
    mount({ paused: true, attempting: false });
    expect(retryButton().disabled).toBe(false);
  });

  it('"로비로" 는 항상 활성이며 onLeave 를 부른다(빠져나갈 길이 늘 있다)', () => {
    const { onLeave } = mount({ attempting: true });
    const leave = screen.getByRole("button", { name: /로비로/ }) as HTMLButtonElement;
    expect(leave.disabled).toBe(false);
    leave.click();
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});

describe("안내 내용", () => {
  it("복구되면 게임으로 돌아간다는 사실과 남은 시간을 함께 알려 준다", () => {
    mount({ deadlineAt: NOW + 45_000 });
    const text = deadlineLine().textContent ?? "";
    expect(text).toMatch(/45/);
    expect(text).toMatch(/돌아갑니다/);
  });

  it("오프라인이면 자동으로 다시 시도한다는 사실을 알려 준다(사용자가 할 일이 없음을 안다)", () => {
    mount({ paused: true });
    expect(statusLine().textContent).toMatch(/연결되면 자동으로/);
  });
});
