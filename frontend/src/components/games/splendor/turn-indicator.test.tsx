/**
 * CT-F/CT-G(컴포넌트) — 턴/타이머 표시 계약(`TurnIndicator`, 개선 D).
 *
 * 배경: 남은 시간이 **색으로만** 구분되면 색각 이상·저채도 화면에서 임계 상황을 알 수 없다.
 * 그래서 임계 단계를 **색 + 형태(링 두께/점선) + 숫자 굵기 + 숫자 자체**로 동시에 표현한다.
 *
 * 고정 계약:
 *  ① 잔여 초는 상시 표시(>10s 구간에서도 숫자가 보인다)
 *  ② 단계 구분: >10s(중립·가는 링) / ≤10s(빨강·굵은 링·굵은 숫자) / ≤5s(점선·최대 굵기·최대 굵은 숫자)
 *     — **색만이 아니라** stroke-width·stroke-dasharray·font-weight 로도 달라진다
 *  ③ `role="timer"` + aria-label("남은 시간 N초" / "턴 제한 시간 없음") 접근성 계약
 *  ④ 내 턴("내 턴" + 행동 안내) / 상대 턴("관전" + 상대 닉네임 대기 문구) 구분
 *  ⑤ 마감 시각이 없어도(remaining=null) 타이머 슬롯 자리를 예약한다(layout shift 0)
 *
 * ⚠️ 기존 계약 보존: `game-board-endgame.test.tsx` 가 8s 에서 숫자에 `text-red-400` 을 요구한다.
 * 여기서는 그 계약을 **깨지 않고** 형태·굵기 단정을 위에 얹는다.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TurnIndicator } from "@/components/games/splendor/turn-indicator";

type Props = Parameters<typeof TurnIndicator>[0];

function renderIndicator(over: Partial<Props> = {}) {
  const props: Props = {
    myTurn: true,
    currentName: "Bot",
    turnNumber: 3,
    remaining: 30,
    ratio: 0.5,
    justBecameMine: false,
    ...over,
  };
  return render(<TurnIndicator {...props} />);
}

/** 잔여 초 배지(예: "8s") */
function secondsBadge(): HTMLElement {
  return screen.getByText(/^\d+s$/);
}

/** 잔여 비율 링(두 번째 circle = 게이지) */
function gaugeCircle(container: HTMLElement): SVGCircleElement {
  const circles = container.querySelectorAll("circle");
  expect(circles.length).toBe(2); // 트랙 + 게이지
  return circles[1];
}

describe("① 잔여 초 상시 표시", () => {
  it("여유 구간(>10s)에서도 남은 초를 숫자로 노출한다", () => {
    renderIndicator({ remaining: 42 });
    expect(secondsBadge().textContent).toBe("42s");
  });

  it("임계 구간에서도 정확한 초를 노출한다(색 강조에 숫자가 가려지지 않음)", () => {
    renderIndicator({ remaining: 3 });
    expect(secondsBadge().textContent).toBe("3s");
  });

  it("0초에서도 숫자를 노출한다(서버 마감 판정 대기 중)", () => {
    renderIndicator({ remaining: 0, ratio: 0 });
    expect(secondsBadge().textContent).toBe("0s");
  });
});

describe("② 임계 단계 — 색만이 아니라 형태·굵기로도 구분", () => {
  it(">10s: 중립 색 + 가는 링(stroke-width 2) + 실선", () => {
    const { container } = renderIndicator({ remaining: 25, ratio: 0.8 });
    const badge = secondsBadge();
    expect(badge.className).not.toContain("text-red-400"); // 기존 계약 유지
    expect(badge.className).toContain("font-semibold");

    const gauge = gaugeCircle(container);
    expect(gauge.getAttribute("stroke-width")).toBe("2");
    expect(gauge.getAttribute("stroke-dasharray")).not.toBe("4 3"); // 점선 아님(비율 게이지)
  });

  it("≤10s: 빨강 + 굵은 링(3) + 굵은 숫자(font-bold)", () => {
    const { container } = renderIndicator({ remaining: 8, ratio: 0.13 });
    const badge = secondsBadge();
    expect(badge.className).toContain("text-red-400"); // 기존 8s 계약 보존
    expect(badge.className).toContain("font-bold");
    expect(badge.className).not.toContain("font-extrabold");

    expect(gaugeCircle(container).getAttribute("stroke-width")).toBe("3");
  });

  it("≤5s: 점선(stroke-dasharray) + 최대 굵기 링(4) + 최대 굵은 숫자(font-extrabold)", () => {
    const { container } = renderIndicator({ remaining: 4, ratio: 0.06 });
    const badge = secondsBadge();
    expect(badge.className).toContain("text-red-400");
    expect(badge.className).toContain("font-extrabold");

    const gauge = gaugeCircle(container);
    expect(gauge.getAttribute("stroke-width")).toBe("4");
    expect(gauge.getAttribute("stroke-dasharray")).toBe("4 3"); // 형태(점선)로 위급 신호
  });

  it("세 단계의 링 두께·숫자 굵기가 서로 다르다(색 제거해도 구분 가능)", () => {
    const widths: string[] = [];
    const weights: string[] = [];
    for (const remaining of [25, 8, 4]) {
      const { container, unmount } = renderIndicator({ remaining });
      widths.push(gaugeCircle(container).getAttribute("stroke-width") ?? "");
      const cls = secondsBadge().className;
      weights.push(
        cls.includes("font-extrabold") ? "extrabold" : cls.includes("font-bold") ? "bold" : "semibold",
      );
      unmount();
    }
    expect(new Set(widths).size).toBe(3);
    expect(new Set(weights).size).toBe(3);
  });

  it("경계값 계약: 10s 는 경고 구간, 11s 는 아니다 / 5s 는 위급, 6s 는 아니다", () => {
    const cases: Array<[number, string]> = [
      [11, "2"],
      [10, "3"],
      [6, "3"],
      [5, "4"],
    ];
    for (const [remaining, width] of cases) {
      const { container, unmount } = renderIndicator({ remaining });
      expect(gaugeCircle(container).getAttribute("stroke-width")).toBe(width);
      unmount();
    }
  });
});

describe("③ 접근성 계약 (role=timer + aria-label)", () => {
  it("role=\"timer\" 로 노출되고 aria-label 에 남은 초가 들어간다", () => {
    renderIndicator({ remaining: 17 });
    const timer = screen.getByRole("timer");
    expect(timer.getAttribute("aria-label")).toBe("남은 시간 17초");
  });

  it("마감 시각이 없으면 aria-label 이 \"턴 제한 시간 없음\" 이다", () => {
    renderIndicator({ remaining: null, ratio: 0 });
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe("턴 제한 시간 없음");
  });

  it("aria-live=\"off\" 로 매초 낭독을 막는다(스크린리더 소음 방지)", () => {
    renderIndicator({ remaining: 9 });
    expect(screen.getByRole("timer").getAttribute("aria-live")).toBe("off");
  });
});

describe("④ 턴 주체 표시", () => {
  it("내 턴이면 \"내 턴\" + 행동 안내를 표시한다", () => {
    renderIndicator({ myTurn: true, currentName: "Bot" });
    expect(screen.getByText("내 턴")).toBeTruthy();
    expect(screen.getByText("행동을 선택하세요")).toBeTruthy();
    expect(screen.queryByText("관전")).toBeNull();
  });

  it("상대 턴이면 \"관전\" + 상대 닉네임 대기 문구를 표시한다", () => {
    renderIndicator({ myTurn: false, currentName: "Bot" });
    expect(screen.getByText("관전")).toBeTruthy();
    expect(screen.getByText("Bot의 턴을 기다리는 중…")).toBeTruthy();
    expect(screen.queryByText("내 턴")).toBeNull();
  });

  it("턴 번호를 표시한다", () => {
    renderIndicator({ turnNumber: 12 });
    expect(screen.getByText("턴 12")).toBeTruthy();
  });
});

describe("⑤ 타이머 없음/자리 예약 (layout 안정성)", () => {
  it("remaining=null 이면 초 배지를 렌더하지 않지만 타이머 슬롯은 유지한다", () => {
    const { container } = renderIndicator({ remaining: null, ratio: 0 });
    expect(screen.queryByText(/^\d+s$/)).toBeNull();
    // 잔여 비율 링(r=15)도 없다 — 대신 자리표시용 Timer 아이콘만 들어간다.
    expect(container.querySelectorAll('circle[r="15"]')).toHaveLength(0);

    const timer = screen.getByRole("timer");
    expect(timer.className).toContain("size-11"); // 고정 크기 슬롯 = 자리 예약
    expect(timer.className).toContain("shrink-0");
  });

  it("숫자 폭이 고정(tabular-nums + w-[2.6ch])이라 60s→9s 에서도 밀리지 않는다", () => {
    const { unmount } = renderIndicator({ remaining: 60 });
    const wide = secondsBadge().className;
    unmount();
    renderIndicator({ remaining: 9 });
    const narrow = secondsBadge().className;
    for (const cls of [wide, narrow]) {
      expect(cls).toContain("tabular-nums");
      expect(cls).toContain("w-[2.6ch]");
    }
  });

  it("justBecameMine 이면 1회성 인지 신호 클래스를 붙인다(반복 토스트 없음)", () => {
    const { container } = render(
      <TurnIndicator
        myTurn
        currentName="Me"
        turnNumber={1}
        remaining={30}
        ratio={1}
        justBecameMine
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("animate-pulse-ring");
  });
});

describe("표시 전용 계약", () => {
  it("렌더만 하고 어떤 콜백도 요구하지 않는다(마감 판정은 서버 권위)", () => {
    // props 에 핸들러가 없다 = 클라가 턴 마감을 판정/전송하지 않는다는 계약.
    const spy = vi.fn();
    renderIndicator({ remaining: 0, ratio: 0 });
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("timer")).toBeTruthy();
  });
});
