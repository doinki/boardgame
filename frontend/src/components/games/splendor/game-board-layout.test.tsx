/**
 * CT-F(컴포넌트) — **레이아웃 불변 계약** + 액션 슬롯 계약 (개선 D/E), 그리고
 * 턴 주체 판정의 userId 혼합 표현 내성(개선 C).
 *
 * ⚠️ jsdom 한계: jsdom 은 레이아웃을 계산하지 않으므로(모든 박스가 0×0) **픽셀 검증은 불가능하다.**
 * 실측(1280×800/1440×900/1920×1080 에서 배지 y 좌표 불변, 무스크롤)은 개발자가 브라우저로 이미
 * 확인했다. 여기서는 그 실측을 지탱하는 **구조 계약**만 고정한다:
 *   · 비용 영역 높이는 비용 색 종류 수(무료·1·3·5종)와 **무관하게 동일**
 *   · 액션 슬롯은 버튼이 없을 때도 **항상 렌더되고 높이가 같다**
 *   · 카드 그리드는 카드 수와 무관하게 3티어 × 4슬롯 구조를 유지한다
 *   · 하단 액션 바는 **오버레이가 아니라 레이아웃 행**이다(조상 체인에 absolute/fixed 없음)
 *   · 토큰 선택 전/후로 액션 바 행 높이 클래스가 바뀌지 않는다
 * 값(예: "19cqw")이 아니라 **"조건이 달라도 같다"** 를 단정하므로, 디자인 상수가 바뀌어도
 * 계약이 유지되는 한 이 테스트는 통과한다.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CostSlots, DevCard } from "@/components/games/splendor/card-view";
import { GameBoard } from "@/components/games/splendor/game-board";
import { gameStore } from "@/store/game-store";
import { toUserId } from "@/store/user-id";
import type { CardInfo, GameSnapshot, PlayerInfo, TokenMap } from "@/store/types";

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

const CARD_T1: CardInfo = {
  cardId: 11,
  tier: 1,
  bonus: "emerald",
  prestige: 0,
  cost: { diamond: 1, sapphire: 1 },
};

function snapshot(over: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 4,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [CARD_T1],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [
      gp({ userId: "u-me", nickname: "Me", seat: 0, tokens: { diamond: 3, sapphire: 3 } }),
      gp({ userId: "u-bot", nickname: "Bot", seat: 1 }),
    ],
    ...over,
  };
}

function mount(snap: GameSnapshot, myUserId = "u-me") {
  gameStore.setMyUserId(myUserId);
  gameStore.applyGameState(snap);
  return render(<GameBoard onLeave={vi.fn()} />);
}

/** 인라인 style 로 예약된 높이 문자열(예: "19cqw") */
function inlineHeight(el: Element | null): string {
  return (el as HTMLElement | null)?.style.height ?? "";
}

beforeEach(() => {
  gameStore.resetSession();
});

describe("비용 영역 — 색 종류 수와 무관하게 높이 불변 (layout shift 0)", () => {
  const costs: Array<[string, TokenMap]> = [
    ["무료(0종)", {}],
    ["1종", { diamond: 3 }],
    ["2종", { diamond: 1, onyx: 2 }],
    ["3종", { diamond: 1, sapphire: 1, ruby: 1 }],
    ["5종(이론상 최대)", { diamond: 1, sapphire: 1, emerald: 1, ruby: 1, onyx: 1 }],
  ];

  it("무료·1·2·3·5종의 비용 슬롯 예약 높이가 모두 동일하다", () => {
    const heights = costs.map(([, cost]) => {
      const { container, unmount } = render(<CostSlots cost={cost} />);
      const h = inlineHeight(container.firstElementChild);
      unmount();
      return h;
    });
    expect(heights.every((h) => h !== "")).toBe(true); // 높이가 명시적으로 예약돼 있다
    expect(new Set(heights).size).toBe(1); // 조건이 달라도 같다
  });

  it("비용 배지 개수는 색 종류 수를 따르지만 컨테이너는 넘침을 흘리지 않는다(overflow-hidden)", () => {
    const { container } = render(
      <CostSlots cost={{ diamond: 1, sapphire: 1, emerald: 1, ruby: 1, onyx: 1 }} />,
    );
    const slot = container.firstElementChild as HTMLElement;
    expect(slot.className).toContain("overflow-hidden");
    expect(slot.className).toContain("shrink-0"); // 다른 요소에 밀려 찌그러지지 않음
  });

  it("무료 카드도 빈 컨테이너가 아니라 \"무료\" 라벨로 자리를 채운다", () => {
    render(<CostSlots cost={{}} />);
    expect(screen.getByText("무료")).toBeTruthy();
  });
});

describe("카드 액션 슬롯 — 버튼이 없어도 항상 예약", () => {
  it("children 없이 렌더해도 액션 슬롯이 존재하고, 있을 때와 높이가 같다", () => {
    const withoutButtons = render(<DevCard card={CARD_T1} />);
    const emptySlots = withoutButtons.container.querySelectorAll<HTMLElement>("[style*='height']");
    const emptyHeights = [...emptySlots].map((el) => el.style.height).filter(Boolean);
    withoutButtons.unmount();

    const withButtons = render(
      <DevCard card={CARD_T1}>
        <button type="button">구매</button>
        <button type="button">예약</button>
      </DevCard>,
    );
    const filledSlots = withButtons.container.querySelectorAll<HTMLElement>("[style*='height']");
    const filledHeights = [...filledSlots].map((el) => el.style.height).filter(Boolean);

    // 버튼 유무와 무관하게 동일한 높이 예약 집합 → 턴이 바뀌어도 비용 배지가 밀리지 않는다.
    expect(emptyHeights.length).toBeGreaterThan(0);
    expect(filledHeights).toEqual(emptyHeights);
  });

  it("비용 슬롯과 액션 슬롯은 서로 다른 고정 높이를 각각 예약한다(둘 다 존재)", () => {
    const { container } = render(<DevCard card={CARD_T1} />);
    const heights = [...container.querySelectorAll<HTMLElement>("[style*='height']")]
      .map((el) => el.style.height)
      .filter(Boolean);
    expect(heights.length).toBeGreaterThanOrEqual(2);
  });
});

describe("보드 그리드 — 카드 수와 무관한 고정 슬롯 구조", () => {
  it("공개 카드가 1장뿐이어도 3티어 × 4슬롯 자리를 유지한다(빈 슬롯 placeholder)", () => {
    const { container } = mount(snapshot({ boardCards: [CARD_T1] }));
    // 빈 슬롯은 점선 placeholder 로 렌더된다 → 총 12칸 중 11칸.
    const placeholders = container.querySelectorAll(".border-dashed.aspect-\\[3\\/4\\]");
    const slots = container.querySelectorAll(".aspect-\\[3\\/4\\]");
    expect(slots.length).toBe(12);
    expect(placeholders.length).toBe(11);
  });

  it("티어 라벨(T1~T3)과 덱 잔량이 항상 렌더된다", () => {
    mount(snapshot());
    for (const label of ["T1", "T2", "T3"]) expect(screen.getByText(label)).toBeTruthy();
    for (const left of ["30", "20", "10"]) expect(screen.getByText(left)).toBeTruthy();
  });
});

describe("내 턴이 아닐 때 — 버튼은 렌더되지만 disabled (개선 D)", () => {
  it("구매·예약 버튼이 사라지지 않고 disabled 로 남는다(슬롯 높이 유지 + 가능 여부 노출)", () => {
    mount(snapshot({ currentTurnUserId: "u-bot" })); // 상대 턴
    const buy = screen.getByRole("button", { name: "구매" }) as HTMLButtonElement;
    const reserves = screen.getAllByRole("button", { name: "예약" }) as HTMLButtonElement[];

    expect(buy.disabled).toBe(true);
    expect(buy.title).toBe("내 턴이 아닙니다");
    expect(reserves.length).toBeGreaterThan(0);
    expect(reserves.every((b) => b.disabled)).toBe(true);

    fireEvent.click(buy);
    expect(net.purchaseCard).not.toHaveBeenCalled();
  });

  it("내 턴이면 같은 버튼이 활성화된다(렌더 구조는 동일)", () => {
    mount(snapshot({ currentTurnUserId: "u-me" }));
    const buy = screen.getByRole("button", { name: "구매" }) as HTMLButtonElement;
    expect(buy.disabled).toBe(false);
    expect(buy.title).toBe("");
  });
});

describe("하단 액션 바 — 오버레이가 아니라 레이아웃 행", () => {
  /** el 에서 보드 루트까지 올라가며 클래스 목록을 모은다 */
  function ancestorClasses(el: HTMLElement): string[] {
    const out: string[] = [];
    let cur: HTMLElement | null = el;
    while (cur && !cur.hasAttribute("data-splendor-board")) {
      out.push(cur.className);
      cur = cur.parentElement;
    }
    return out;
  }

  it("액션 영역 조상 체인에 absolute/fixed 가 없다(카드를 덮지 않음)", () => {
    mount(snapshot({ currentTurnUserId: "u-bot" }));
    const guide = screen.getByText("내 턴에 토큰·카드 행동을 할 수 있습니다.");
    const classes = ancestorClasses(guide);

    expect(classes.length).toBeGreaterThan(0); // 보드 루트까지 도달했다
    for (const cls of classes) {
      expect(cls).not.toMatch(/\babsolute\b/);
      expect(cls).not.toMatch(/\bfixed\b/);
    }
  });

  it("액션 영역은 비활성(내 턴 아님)일 때도 안내 문구로 자리를 채운다", () => {
    mount(snapshot({ currentTurnUserId: "u-bot" }));
    expect(screen.getByText("내 턴에 토큰·카드 행동을 할 수 있습니다.")).toBeTruthy();
  });

  it("토큰을 선택해도 액션 바 행의 고정 높이 클래스가 바뀌지 않는다", () => {
    mount(snapshot({ currentTurnUserId: "u-me" }));
    const before = screen.getByText(/뱅크에서 토큰을 클릭해 선택하세요/);
    const rowBefore = before.closest(".h-14")?.className ?? "";
    expect(rowBefore).toContain("h-14"); // 액션 바가 들어있는 고정 높이 행을 실제로 찾았다
    expect(rowBefore).toContain("shrink-0"); // 눌려서 줄어들지 않는다

    fireEvent.click(screen.getByRole("button", { name: /다이아몬드/ }));

    // 선택 트레이로 내용이 바뀐 뒤에도 같은 행 클래스(h-14 고정)를 유지한다.
    const tray = screen.getByRole("button", { name: /가져오기/ });
    const rowAfter = tray.closest(".h-14")?.className ?? "";
    expect(rowAfter).toBe(rowBefore);
  });
});

describe("턴 주체 판정 — userId 혼합 표현 내성 (개선 C)", () => {
  /** protobufjs Long 유사 객체(proto int64 의 실제 런타임 표현) */
  const long = (v: number) => ({ low: v, high: 0, unsigned: false, toString: () => String(v) });

  it("경계에서 정규화된 경우: 로그인 number / 스냅샷 Long 이 같은 유저로 판정된다", () => {
    const myId = toUserId(1001); // 커넥터 로그인 결과 = number
    const botId = toUserId(long(1002)); // proto int64 = Long
    mount(
      snapshot({
        currentTurnUserId: toUserId(long(1001)), // 같은 유저, 다른 표현으로 도착
        players: [
          gp({ userId: myId, nickname: "Me", seat: 0, tokens: { diamond: 3, sapphire: 3 } }),
          gp({ userId: botId, nickname: "Bot", seat: 1 }),
        ],
      }),
      myId,
    );

    expect(screen.getByText("내 턴")).toBeTruthy(); // 판정 실패 시 "관전" 이 된다
    expect(screen.getByText("Me")).toBeTruthy();
    expect(screen.getByText("Bot")).toBeTruthy();
  });

  it("정규화가 누락된 경우에도 비교 지점(sameUserId)이 방어한다", () => {
    // 어댑터가 어떤 경로에서 정규화를 빠뜨려 raw number/Long 이 도메인까지 흘러도
    // 화면이 조용히 깨지지 않아야 한다(=== 로 되돌리면 이 테스트가 실패한다).
    const rawNumber = 1001 as unknown as string;
    const rawLong = long(1002) as unknown as string;
    mount(
      snapshot({
        currentTurnUserId: rawNumber,
        players: [
          gp({ userId: rawNumber, nickname: "Me", seat: 0, tokens: { diamond: 3, sapphire: 3 } }),
          gp({ userId: rawLong, nickname: "Bot", seat: 1 }),
        ],
      }),
      "1001", // 로그인은 정규화된 string
    );

    expect(screen.getByText("내 턴")).toBeTruthy();
    expect(screen.getByText("Me")).toBeTruthy();
    expect(screen.getByText("Bot")).toBeTruthy(); // 상대 목록(filter)도 정상 분리
  });

  it("상대 턴도 혼합 표현에서 올바르게 판정된다(닉네임 대기 문구)", () => {
    const myId = toUserId(1001);
    const botId = toUserId(long(1002));
    mount(
      snapshot({
        currentTurnUserId: toUserId("1002"),
        players: [
          gp({ userId: myId, nickname: "Me", seat: 0 }),
          gp({ userId: botId, nickname: "Bot", seat: 1 }),
        ],
      }),
      myId,
    );

    expect(screen.getByText("관전")).toBeTruthy();
    expect(screen.getByText("Bot의 턴을 기다리는 중…")).toBeTruthy();
  });
});
