/**
 * 레이아웃 회귀 스위트용 **결정적 게임 스냅샷 픽스처**.
 *
 * 왜 결정적이어야 하나: 치수 불변식 중 하나가 "비용 배지 개수가 달라도 카드 내부
 * 배지·액션 슬롯의 y 좌표가 모든 카드에서 단일값"이다. 이걸 실제로 검증하려면
 * **비용 색 1~5종 카드가 한 화면에 동시에** 있어야 한다. 랜덤 딜이나 목 클라이언트의
 * 절차적 생성(`buildBoardCards`: 2종·3종만 나옴)에 기대면 4·5종이 영영 등장하지 않아
 * 가드가 조용히 무력화된다(줄바꿈 회귀는 배지가 많을 때만 드러난다).
 *
 * 여기 값은 게임 밸런스와 무관한 **표시용 픽스처**다. 카드 데이터의 정본(SSOT)은
 * 서버 `CardData.java` 이고, 이 파일은 레이아웃만 흔들어 본다.
 */
import type { CardInfo, GameSnapshot, NobleInfo, PlayerInfo, TokenMap } from "@/store/types";

export const MY_USER_ID = "1001";

export type ScenarioName = "two-players" | "four-players";

function player(
  userId: string,
  nickname: string,
  seat: number,
  extra: Partial<PlayerInfo> = {},
): PlayerInfo {
  return {
    userId,
    nickname,
    seat,
    isHost: seat === 0,
    isReady: true,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    tokens: {},
    bonuses: {},
    ownedCardIds: [],
    reservedCardIds: [],
    nobleIds: [],
    ...extra,
  };
}

function card(
  cardId: number,
  tier: number,
  bonus: CardInfo["bonus"],
  prestige: number,
  cost: TokenMap,
): CardInfo {
  return { cardId, tier, bonus, prestige, cost };
}

/**
 * 공개 카드 12장 — **비용 색 종류가 1·2·3·4·5종 전부 등장**한다.
 *
 * 종류 분포: T1 = 1/2/3/4종, T2 = 2/3/4/5종, T3 = 1/3/4/5종.
 * (정본 데이터의 실제 분포는 1~4종이고 5종은 이론상 최대치다. 5종을 일부러 넣어
 *  "5칸이 항상 한 행에 들어간다"는 카드 내부 설계 전제까지 함께 고정한다.)
 *
 * **cardId·tier·bonus·prestige 는 실제 정본 id 대역(101~140/201~230/301~320)을 쓴다.**
 * 포켓몬 삽화 매핑(`pokemon-mapping.gen.ts`)이 cardId 로 조회되기 때문에, 가짜 id 를 쓰면
 * 삽화가 하나도 렌더되지 않아 "삽화 로드 전/후 layout shift 0" 검증이 공회전한다.
 * 색·명성은 매핑 주석(`tier1 black pv0` 등)과 일치시켜 화면이 실제와 같게 보이도록 했다.
 *
 * 비용(cost)만 픽스처가 정한 값이다 — 카드 비용의 SSOT 는 서버 `CardData.java` 이고,
 * 여기서는 **레이아웃을 흔들기 위한 자극**으로만 쓴다(정본 복제본을 만들지 않는다).
 */
export const BOARD_CARDS: CardInfo[] = [
  // ── T1 (하단 행 — 하단 액션 바에 가려지던 바로 그 행) ─────────────
  card(101, 1, "onyx", 0, { diamond: 3 }), // 1종
  card(112, 1, "sapphire", 0, { sapphire: 2, emerald: 2 }), // 2종
  card(124, 1, "diamond", 1, { diamond: 1, sapphire: 1, emerald: 2 }), // 3종
  card(126, 1, "emerald", 0, { diamond: 1, sapphire: 1, emerald: 1, ruby: 1 }), // 4종
  // ── T2 ──────────────────────────────────────────────────────────
  card(209, 2, "sapphire", 2, { ruby: 3, onyx: 2 }), // 2종
  card(218, 2, "diamond", 3, { diamond: 3, sapphire: 2, onyx: 2 }), // 3종
  card(222, 2, "emerald", 2, { sapphire: 2, emerald: 3, ruby: 1, onyx: 1 }), // 4종
  card(230, 2, "ruby", 3, {
    diamond: 2,
    sapphire: 2,
    emerald: 2,
    ruby: 1,
    onyx: 1,
  }), // 5종
  // ── T3 ──────────────────────────────────────────────────────────
  card(304, 3, "onyx", 5, { onyx: 7 }), // 1종
  card(307, 3, "sapphire", 4, { diamond: 3, sapphire: 5, onyx: 3 }), // 3종
  card(316, 3, "emerald", 5, { diamond: 3, sapphire: 3, emerald: 5, ruby: 3 }), // 4종
  card(319, 3, "ruby", 4, {
    diamond: 3,
    sapphire: 3,
    emerald: 3,
    ruby: 3,
    onyx: 3,
  }), // 5종
];

/** 화면에 존재하는 비용 색 종류 수 집합 — 스위트가 픽스처 자체를 자가검증한다. */
export const COST_KIND_COUNTS: number[] = [
  ...new Set(BOARD_CARDS.map((c) => Object.keys(c.cost).length)),
].sort((a, b) => a - b);

/** 귀족 id 는 정본 대역(1~10) — 귀족 삽화·배경 실루엣 매핑이 nobleId 로 조회된다. */
function nobles(count: number): NobleInfo[] {
  const all: NobleInfo[] = [
    {
      nobleId: 1,
      prestige: 3,
      requirement: { diamond: 3, sapphire: 3, emerald: 3 },
    },
    { nobleId: 2, prestige: 3, requirement: { ruby: 4, onyx: 4 } },
    { nobleId: 3, prestige: 3, requirement: { diamond: 4, onyx: 4 } },
    { nobleId: 4, prestige: 3, requirement: { emerald: 3, ruby: 3, onyx: 3 } },
    { nobleId: 5, prestige: 3, requirement: { sapphire: 4, emerald: 4 } },
  ];
  return all.slice(0, count);
}

/**
 * 내 보유 토큰/보너스 — T1 4장이 **전부 구매 가능**하도록 맞춘다.
 * (원래 버그가 "T1 행 구매/예약 버튼이 잘림"이었으므로, 그 버튼들이 실제로
 *  활성 상태여야 hit-test 가 의미 있는 검증이 된다. 총 10개 = 상한이라 초과반환 다이얼로그도 안 뜬다.)
 */
const MY_TOKENS: TokenMap = {
  diamond: 3,
  sapphire: 3,
  emerald: 2,
  ruby: 1,
  onyx: 1,
};
const MY_BONUSES: TokenMap = {
  diamond: 2,
  sapphire: 1,
  emerald: 1,
  ruby: 1,
  onyx: 1,
};

export function buildSnapshot(scenario: ScenarioName): GameSnapshot {
  const opponentCount = scenario === "four-players" ? 3 : 1;
  const opponents = ["라이벌 하나", "라이벌 두울", "라이벌 세엣"]
    .slice(0, opponentCount)
    .map((nick, i) =>
      player(`200${i + 1}`, nick, i, {
        prestige: 2 + i,
        tokens: { diamond: 2, ruby: 1 },
        bonuses: { emerald: 1, onyx: 1 },
        ownedCardIds: [900 + i],
        reservedCardIds: i === 0 ? [910] : [],
      }),
    );
  const me = player(MY_USER_ID, "레이아웃검증", opponentCount, {
    isHost: false,
    prestige: 4,
    tokens: MY_TOKENS,
    bonuses: MY_BONUSES,
    ownedCardIds: [901, 902, 903, 904, 905, 906],
  });

  const perColor = opponentCount + 1 >= 3 ? (opponentCount + 1 === 4 ? 7 : 5) : 4;
  const bank: TokenMap = {
    diamond: perColor,
    sapphire: perColor,
    emerald: perColor,
    ruby: perColor,
    onyx: perColor,
    gold: 5,
  };

  return {
    roomId: "layout-fixture-room",
    state: "playing",
    turnNumber: 7,
    // 내 턴 — 카드 액션 버튼이 활성 상태여야 hit-test 가 의미를 갖는다.
    currentTurnUserId: MY_USER_ID,
    turnDeadlineEpochMs: 0,
    finalRound: false,
    bank,
    boardCards: BOARD_CARDS.map((c) => ({ ...c, cost: { ...c.cost } })),
    deckCounts: [36, 26, 16],
    nobles: nobles(opponentCount + 2),
    players: [...opponents, me],
  };
}
