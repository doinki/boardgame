/**
 * 도메인 타입 (clean). 서버가 SSOT 이고 store 는 그 미러다.
 *
 * 와이어(protobufjs) 타입과 분리한다:
 *  - int64(userId/roomId 등)는 도메인에서 `string` 으로 다룬다(정밀도 안전).
 *  - proto enum(number)은 아래 문자열 union 으로 매핑해 UI 가독성을 높인다.
 * 변환은 커넥터 어댑터(`@/net`)에서 수행한다.
 */
import {
  RoomState as WireRoomState,
  PlayerConn as WirePlayerConn,
  GemColor as WireGemColor,
} from "@/net/protocol";

/** 세션(플랫폼) 상태 머신 — game-flow.md */
export type SessionPhase =
  | "connecting"
  | "lobby"
  | "matchmaking"
  | "room"
  | "playing"
  | "result";

/** 커넥터 연결 상태 */
export type ConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

/** 룸 진행 상태 (constants.md RoomState) */
export type RoomStateName =
  | "waiting"
  | "dealing"
  | "playing"
  | "finishing"
  | "result";

/** 플레이어 접속 상태 (constants.md PlayerConn) */
export type PlayerConnName = "connected" | "disconnected" | "dropped";

/** 보석 색 (constants.md GemColor) */
export type GemColorName =
  | "emerald"
  | "sapphire"
  | "ruby"
  | "diamond"
  | "onyx"
  | "gold";

/** 색 → 개수 맵 (bank/보유토큰/보너스/비용/귀족요구 공통) */
export type TokenMap = Partial<Record<GemColorName, number>>;

export interface PlayerInfo {
  userId: string;
  nickname: string;
  seat: number;
  isHost: boolean;
  isReady: boolean;
  conn: PlayerConnName;
  /** 회차 2~ 인게임 필드 (대기실에서는 기본값/미설정 가능) */
  prestige: number;
  mustDiscard: boolean;
  tokens?: TokenMap; // 보유 토큰(황금 포함)
  bonuses?: TokenMap; // 색별 보너스(구매 카드 색 누적) — 할인
  ownedCardIds?: number[]; // 구매 확정 카드(장 수 표시)
  reservedCardIds?: number[]; // 예약 카드 ID (본인만 실제 ID)
  nobleIds?: number[]; // 획득 귀족(회차 3)
}

/** 개발 카드 공개 정보 (CardView) */
export interface CardInfo {
  cardId: number;
  tier: number; // 1~3
  bonus: GemColorName | null; // 제공 보너스 색
  prestige: number; // 0~5
  cost: TokenMap; // 색별 비용(황금 제외)
}

/** 귀족 타일 공개 정보 (NobleView) */
export interface NobleInfo {
  nobleId: number;
  prestige: number; // 3
  requirement: TokenMap; // 색별 요구 보너스 수
}

/** 결과 순위 행 (ResultRow) */
export interface ResultRowInfo {
  userId: string;
  nickname: string;
  rank: number; // 1=승, 공동승 동일 rank
  prestige: number;
  ownedCards: number; // 동점 타이브레이크
  isWinner: boolean;
}

/** 게임 종료 결과 (GameOverNoti) */
export interface GameResult {
  ranking: ResultRowInfo[];
  reason: string; // "PRESTIGE_15" / "OPPONENTS_LEFT" 등
}

/** 귀족 방문 이벤트 (NobleVisitNoti) — 연출 트리거 */
export interface NobleVisit {
  userId: string;
  nobleId: number;
  seq: number; // 동일 방문 반복 시 재트리거용 증가 카운터
}

/** 인게임 전체 스냅샷 (GameStateNoti 미러) */
export interface GameSnapshot {
  roomId: string;
  state: RoomStateName;
  turnNumber: number;
  currentTurnUserId: string;
  turnDeadlineEpochMs: number; // 0이면 제한 없음
  finalRound: boolean;
  bank: TokenMap; // 공용 토큰 더미(황금 포함)
  boardCards: CardInfo[]; // 공개 카드(티어별 최대 4)
  deckCounts: number[]; // [티어1, 티어2, 티어3] 잔여
  nobles: NobleInfo[];
  players: PlayerInfo[]; // 좌석 순
}

/** 토큰 획득 모드 (constants.md TakeMode) */
export type TakeModeName = "three_different" | "two_same";
/** 카드 출처 (constants.md CardSource) */
export type CardSourceName = "board" | "reserved";

/** 5색(황금 제외) 순서 고정 — UI 표시용 */
export const GEM_ORDER: GemColorName[] = [
  "diamond",
  "sapphire",
  "emerald",
  "ruby",
  "onyx",
];

export interface RoomInfo {
  roomId: string;
  /**
   * 서버 RoomInfoNoti.roomCode — 서버가 roomId 기반으로 만든 **표시용 식별자**.
   * ⚠️ 비공개 방 공유 코드로 쓰지 말 것(공유 코드는 `joinCode`).
   */
  roomCode: string;
  /**
   * 비공개 방에서 **클라가 생성/입력해 namedRoom 이름으로 사용한 6자리 공유 코드**.
   * 이 값이 친구에게 공유·표시하는 코드다. 공개(빠른매칭) 방은 null.
   * 서버 RoomInfoNoti 에는 없고, 커넥터 어댑터가 클라 측 값으로 stamp 한다.
   */
  joinCode: string | null;
  isPublic: boolean;
  state: RoomStateName;
  hostUserId: string;
  maxPlayers: number;
  players: PlayerInfo[];
}

/** 서버 거부 통보 (ActionRejectedNoti) */
export interface ActionRejected {
  errorCode: number;
  reason: string;
  reqName: string;
}

// ────────────────────────────────────────────────────────────
// proto enum(number) → 도메인 union 매퍼
// ────────────────────────────────────────────────────────────

export function toRoomStateName(v: number | null | undefined): RoomStateName {
  switch (v) {
    case WireRoomState.ROOM_DEALING:
      return "dealing";
    case WireRoomState.ROOM_PLAYING:
      return "playing";
    case WireRoomState.ROOM_FINISHING:
      return "finishing";
    case WireRoomState.ROOM_RESULT:
      return "result";
    case WireRoomState.ROOM_WAITING:
    default:
      return "waiting";
  }
}

export function toPlayerConnName(v: number | null | undefined): PlayerConnName {
  switch (v) {
    case WirePlayerConn.CONN_DISCONNECTED:
      return "disconnected";
    case WirePlayerConn.CONN_DROPPED:
      return "dropped";
    case WirePlayerConn.CONN_CONNECTED:
    default:
      return "connected";
  }
}

export function toGemColorName(v: number | null | undefined): GemColorName | null {
  switch (v) {
    case WireGemColor.EMERALD:
      return "emerald";
    case WireGemColor.SAPPHIRE:
      return "sapphire";
    case WireGemColor.RUBY:
      return "ruby";
    case WireGemColor.DIAMOND:
      return "diamond";
    case WireGemColor.ONYX:
      return "onyx";
    case WireGemColor.GOLD:
      return "gold";
    default:
      return null;
  }
}

/** GemColorName → proto GemColor(number) */
export function fromGemColorName(name: GemColorName): number {
  switch (name) {
    case "emerald":
      return WireGemColor.EMERALD;
    case "sapphire":
      return WireGemColor.SAPPHIRE;
    case "ruby":
      return WireGemColor.RUBY;
    case "diamond":
      return WireGemColor.DIAMOND;
    case "onyx":
      return WireGemColor.ONYX;
    case "gold":
      return WireGemColor.GOLD;
  }
}

/** repeated TokenAmount(wire) → TokenMap(도메인) */
export function toTokenMap(
  items: ReadonlyArray<{ color?: number | null; amount?: number | null }> | null | undefined,
): TokenMap {
  const map: TokenMap = {};
  for (const it of items ?? []) {
    const name = toGemColorName(it.color);
    if (name) map[name] = (map[name] ?? 0) + (it.amount ?? 0);
  }
  return map;
}

/** TokenMap 합계 (황금 포함 여부는 호출부에서 결정) */
export function tokenTotal(map: TokenMap): number {
  return Object.values(map).reduce((s, n) => s + (n ?? 0), 0);
}

/** 게임 종료 사유 → 사용자 표시 문구 */
export function resultReasonText(reason: string): string {
  switch (reason) {
    case "PRESTIGE_15":
      return "명성 15점 달성";
    case "OPPONENTS_LEFT":
      return "상대 이탈로 종료";
    default:
      return reason || "게임 종료";
  }
}
