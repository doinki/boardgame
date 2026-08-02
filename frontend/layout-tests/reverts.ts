/**
 * **가드 검증용 결함 주입(revert) 정의.**
 *
 * 회귀 테스트는 "초록이다"만으로 아무것도 증명하지 못한다. 지키려는 수정을 되돌렸을 때
 * **실제로 빨개져야** 가드다. 문제는 이 저장소가 여러 에이전트의 동시 편집 환경이라
 * 프로덕션 파일을 잠깐이라도 되돌려 놓는 것이 위험하다는 점이다(다른 에이전트의 저장과
 * 겹치면 복원이 어긋난다 — 실제로 있었던 사고다).
 *
 * 그래서 **디스크를 건드리지 않고 Vite 변환 단계에서만** 원문을 되돌린다. 프로덕션 소스는
 * 1바이트도 바뀌지 않고, 누구나 언제든 재현할 수 있으며, 실험이 끝나면 남는 것이 없다.
 *
 *   pnpm test:layout -- --revert action-bar-overlay
 *   pnpm test:layout -- --revert all        # 전부 순회하며 red 확인
 *
 * 각 항목은 "과거에 실제로 있었던 결함" 또는 "이 수정을 되돌리면 생길 결함"이고,
 * `expects` 에 **빨개져야 하는 불변식 id** 를 적어 둔다(러너가 대조해 자동 판정한다).
 * 치환 문자열이 하나라도 안 맞으면 조용히 넘어가지 않고 **빌드가 실패**한다 —
 * 프로덕션 코드가 바뀌어 결함 주입이 무효가 된 것을 놓치지 않기 위해서다.
 */
export interface RevertPatch {
  /** 대상 파일 경로 접미사 */
  file: string;
  /** [찾을 문자열, 바꿀 문자열, 기대 치환 횟수] */
  edits: Array<[string, string, number]>;
}

export interface RevertRule {
  /** 무엇을 되돌리는가 */
  description: string;
  /** 이 결함에서 반드시 빨개져야 하는 불변식 id */
  expects: string[];
  patches: RevertPatch[];
}

const GAME_BOARD = "src/components/games/splendor/game-board.tsx";
const CARD_VIEW = "src/components/games/splendor/card-view.tsx";
const TURN_INDICATOR = "src/components/games/splendor/turn-indicator.tsx";

export const REVERTS: Record<string, RevertRule> = {
  /**
   * 사용자가 스크린샷으로 보고한 원본 결함(#6):
   * 하단 액션 바가 레이아웃 행이 아니라 **fixed 오버레이**여서 아래 카드 행의
   * 구매/예약 버튼을 덮어 버렸다(= 무스크롤이 아니라 클리핑).
   *
   * 높이를 `h-14`(=원래 행 높이) 로 두면 마침 바로 위의 뱅크 행만 덮고 카드까지는 닿지
   * 않아 재현이 안 된다(실측 확인). 원본 결함은 액션 트레이가 카드 영역까지 침범한
   * 상황이었으므로, 오버레이 높이를 `h-24` 로 잡아 **카드 행 하단을 덮게** 한다.
   * (L2 하단 여백은 빨개지지 않는다 — 흡수 행이 남은 공간을 먹어 여백은 그대로 6px 다.
   *  즉 이 결함을 잡는 가드는 오직 L3 뿐이라는 뜻이고, 그 사실 자체가 기록할 가치가 있다.)
   */
  "action-bar-overlay": {
    description: "하단 액션 행을 fixed 오버레이로 되돌려 카드 행을 덮게 함 (사용자 보고 #6)",
    expects: ["L3"],
    patches: [
      {
        file: GAME_BOARD,
        edits: [
          [
            `<div className="flex h-14 shrink-0 items-stretch gap-2">
        <div className="min-w-0 flex-1">`,
            `<div className="fixed inset-x-0 bottom-0 z-50 flex h-24 items-stretch gap-2 px-3">
        <div className="min-w-0 flex-1">`,
            1,
          ],
        ],
      },
    ],
  },

  /**
   * 카드가 가용 높이에 맞춰 스케일되지 않고 **고정 크기**였던 상태.
   * 2026-07-30 실측: 어느 해상도서나 113×151 고정 → 2000×1250 에서 하단 30%가 빈 여백.
   */
  "card-fixed-size": {
    description: "카드를 해상도 무관 고정 크기로 (하단 30% 빈 여백 결함)",
    expects: ["L7"],
    patches: [
      {
        file: GAME_BOARD,
        edits: [
          [
            `<div key={card.cardId} className="aspect-[3/4] h-full shrink-0">`,
            `<div key={card.cardId} className="h-[151px] w-[113px] shrink-0">`,
            1,
          ],
          [
            `className="aspect-[3/4] h-full shrink-0 rounded-xl border border-dashed border-border/40"`,
            `className="h-[151px] w-[113px] shrink-0 rounded-xl border border-dashed border-border/40"`,
            1,
          ],
        ],
      },
    ],
  },

  /**
   * 보드 루트를 `h-full`(정의된 높이) → `min-h-full`(height:auto) 로 되돌린다.
   * 소스 주석이 "실측 확인"으로 기록한 붕괴 경로: %/aspect 체인이 해석되지 않아
   * 카드가 무너진다(실측 116×155 → 2.66px).
   *
   * 주의: 하단 여백(L2)·무스크롤(L1)은 **초록으로 남는다** — 흡수 행이 남은 공간을 먹기
   * 때문이다. 즉 "카드만 사라진 텅 빈 보드"를 그 둘은 통과시킨다. 그래서 붕괴 전용
   * 하한 검사(L11)를 따로 두었다.
   */
  "board-indefinite-height": {
    description: "보드 루트 h-full → min-h-full (높이 체인 붕괴 · 카드 붕괴)",
    expects: ["L7", "L11"],
    patches: [
      {
        file: GAME_BOARD,
        edits: [
          [
            `className="animate-fade-up relative mx-auto flex h-full min-h-[39.75rem]`,
            `className="animate-fade-up relative mx-auto flex min-h-full`,
            1,
          ],
        ],
      },
    ],
  },

  /**
   * 비용 배지를 **개별 pill + flex-wrap** 이었던 예전 구조로 되돌린다(고정 높이 예약도 제거).
   * 2026-07-30 기록의 실제 증상: 3종 카드 costTop 97px vs 2종 121px — 배지 개수에 따라
   * 줄바꿈이 생겨 카드 내부가 밀렸다.
   */
  "cost-pill-wrap": {
    description: "비용 배지를 개별 pill + flex-wrap 로 (배지 개수별 카드 내부 밀림)",
    expects: ["L5"],
    patches: [
      {
        file: CARD_VIEW,
        edits: [
          [
            `"mx-auto flex w-fit shrink-0 items-center justify-center`,
            `"mx-auto flex w-fit shrink-0 flex-wrap items-center justify-center`,
            1,
          ],
          [`      style={{ height: COST_H }}\n`, ``, 1],
          [
            `            className="flex shrink-0 flex-col items-center gap-[0.5cqw] leading-none"`,
            `            className="inline-flex shrink-0 items-center gap-[1.5cqw] rounded-full bg-black/40 px-[3.5cqw] py-[1.5cqw] leading-none"`,
            1,
          ],
        ],
      },
    ],
  },

  /**
   * 액션 슬롯의 **항상 예약** 을 없앤다: 카드 내부 슬롯 높이 고정 제거 + 버튼을
   * "내 턴일 때만" 조건부 렌더로 되돌린다. 턴이 넘어가면 카드 내부가 통째로 밀린다.
   */
  "action-slot-unreserved": {
    description: "액션 슬롯 높이 예약 제거 + 버튼 조건부 렌더 (턴 전환 시 카드 내부 밀림)",
    expects: ["L5b"],
    patches: [
      {
        file: CARD_VIEW,
        edits: [[`          style={{ height: ACTION_H }}\n`, ``, 1]],
      },
      {
        file: GAME_BOARD,
        edits: [
          [
            `<DevCard card={card} affordable={canAct && affordable}>`,
            `<DevCard card={card} affordable={canAct && affordable}>{canAct && (<>`,
            1,
          ],
          [
            `                      </Button>
                    </DevCard>`,
            `                      </Button>
                      </>)}
                    </DevCard>`,
            1,
          ],
        ],
      },
    ],
  },

  /**
   * 타이머 자리의 **고정 크기 슬롯**(`size-11`)과 숫자 고정 폭(`w-[2.6ch] tabular-nums`)을
   * 함께 제거한다. 잔여 초가 없음 → 60s → 9s 로 바뀔 때 타이머 영역 폭이 따라 변한다.
   *
   * 참고: `w-[2.6ch]` 만 제거해서는 빨개지지 않는다 — 바깥 `size-11` 이 이미 폭을 고정하고
   * 있어 숫자 폭 변화가 밖으로 새지 않기 때문이다(실측 확인). 즉 layout shift 를 실제로
   * 막고 있는 것은 **슬롯 고정 크기**이고, L6 이 지키는 계약도 그것이다.
   */
  "timer-elastic-width": {
    description: "타이머 슬롯 고정 크기 제거 (잔여 초 자릿수에 따른 layout shift)",
    expects: ["L6"],
    patches: [
      {
        file: TURN_INDICATOR,
        edits: [
          [
            `className="relative inline-flex size-11 shrink-0 items-center justify-center"`,
            `className="relative inline-flex shrink-0 items-center justify-center"`,
            1,
          ],
          [
            `"relative w-[2.6ch] text-center text-[11px] leading-none tabular-nums"`,
            `"relative text-center text-[11px] leading-none"`,
            1,
          ],
        ],
      },
    ],
  },
};

export const REVERT_NAMES = Object.keys(REVERTS);

/** 결함 주입 적용. 패턴이 안 맞으면 던진다(조용한 무효화 방지). */
export function applyRevert(name: string, file: string, code: string): string | null {
  const rule = REVERTS[name];
  if (!rule) throw new Error(`알 수 없는 revert: ${name} (가능: ${REVERT_NAMES.join(", ")})`);
  const normalized = file.replace(/\\/g, "/");
  const patch = rule.patches.find((p) => normalized.endsWith(p.file));
  if (!patch) return null;
  let out = code;
  for (const [from, to, expected] of patch.edits) {
    const count = out.split(from).length - 1;
    if (count !== expected) {
      throw new Error(
        `[revert ${name}] ${patch.file}: 패턴 ${expected}회 기대했으나 ${count}회 발견 — ` +
          `프로덕션 코드가 바뀌어 결함 주입이 무효가 되었습니다. reverts.ts 를 갱신하세요.\n` +
          `  패턴: ${JSON.stringify(from.slice(0, 90))}`,
      );
    }
    out = out.split(from).join(to);
  }
  return out;
}
