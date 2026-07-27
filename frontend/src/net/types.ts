/**
 * NetworkClient — UI/store 가 의존하는 네트워크 파사드 인터페이스.
 *
 * 이 인터페이스 뒤에 실제 구현이 갈아끼워진다:
 *  - `GameAnvilNetworkClient` (실 커넥터, gameanvil-knowledge-base MCP 로 API 검증 후 구현)
 *  - `MockNetworkClient` (로컬 개발/데모/테스트용 인메모리 스텁)
 *
 * UI 는 커넥터 세부(클래스/메서드/result code)를 절대 알지 못한다 — 이 파사드로만 통신한다.
 */
import type {
  ActionRejected,
  CardSourceName,
  ConnectionState,
  GameResult,
  GameSnapshot,
  GemColorName,
  PlayerConnName,
  RoomInfo,
  TakeModeName,
  TokenMap,
} from "@/store/types";

/** 커넥터 → 앱 방향 이벤트 (서버 Noti + 연결 상태) */
export type NetEvent =
  | { type: "connection"; state: ConnectionState }
  | {
      type: "loggedIn";
      userId: string;
      /** 재로그인으로 진행 중 룸/게임에 복귀(isJoinedRoom) */
      rejoinRoom: boolean;
      /** 재로그인 시 매칭 진행 중(isMatching) */
      matching: boolean;
    }
  | { type: "roomInfo"; room: RoomInfo }
  | { type: "gameStarted"; roomId: string; playerCount: number; seatOrder: string[] }
  | { type: "gameState"; game: GameSnapshot }
  | {
      type: "turnChanged";
      turnNumber: number;
      currentTurnUserId: string;
      turnDeadlineEpochMs: number;
      finalRound: boolean;
    }
  | { type: "nobleVisit"; userId: string; nobleId: number }
  | {
      type: "playerConnection";
      userId: string;
      conn: PlayerConnName;
      reconnectDeadlineEpochMs: number;
    }
  | { type: "gameOver"; result: GameResult }
  | { type: "actionRejected"; rejected: ActionRejected }
  | { type: "leftRoom" }
  | { type: "error"; message: string };

export type NetEventHandler = (event: NetEvent) => void;

export interface NetworkClient {
  /** connect → authenticate → login 부트스트랩. 게스트 닉네임으로 유저 세션 확립 */
  connectAndLogin(nickname: string): Promise<void>;

  /** 방 만들기(비공개): 6자리 코드 생성 → namedRoom. 생성된 코드를 반환 */
  createRoom(): Promise<{ roomCode: string }>;

  /** 코드로 입장(비공개): namedRoom(code) */
  joinRoomByCode(code: string): Promise<void>;

  /** 빠른 매칭(공개): matchRoom */
  quickMatch(): Promise<void>;

  /** 빠른 매칭 취소 (매칭 중 유일하게 허용되는 액션) */
  cancelMatch(): Promise<void>;

  /** 준비 토글 (PlayerReadyReq) */
  toggleReady(ready: boolean): Promise<void>;

  /** 호스트 게임 시작 (StartGameReq) */
  startGame(): Promise<void>;

  // ── 인게임 액션 (회차 2) — 결과는 서버 GameStateNoti 로 반영(방식 B) ──

  /** 토큰 획득 (TakeTokensReq). THREE_DIFFERENT: 서로 다른 색들 / TWO_SAME: 같은 색 1개 */
  takeTokens(mode: TakeModeName, colors: GemColorName[]): Promise<void>;

  /** 개발 카드 예약 (ReserveCardReq). 공개 카드(cardId>0) 또는 덱 상단(deckTier, cardId=0) */
  reserveCard(opts: { cardId?: number; deckTier?: number }): Promise<void>;

  /** 개발 카드 구매 (PurchaseCardReq). payment 비우면 서버 표준 지불(황금 최소) */
  purchaseCard(source: CardSourceName, cardId: number, payment?: TokenMap): Promise<void>;

  /** 초과 토큰 반환 (DiscardTokensReq). 보유 10개가 되도록 반환 */
  discardTokens(tokens: TokenMap): Promise<void>;

  /** 다시 하기 (RematchReq) — 결과 화면에서 대기실 복귀 */
  rematch(): Promise<void>;

  /** 방 나가기 (leaveRoom) */
  leaveRoom(): Promise<void>;

  /** 연결 해제/정리 */
  disconnect(): void;

  /** 이벤트 구독. 반환값 호출로 해제 */
  subscribe(handler: NetEventHandler): () => void;
}

/** 네트워크 오류(선택적 result code 동반) */
export class NetError extends Error {
  readonly resultCode?: number;
  constructor(message: string, resultCode?: number) {
    super(message);
    this.name = "NetError";
    this.resultCode = resultCode;
  }
}

/** 방 코드 생성: 6자 대문자+숫자 (혼동 문자 O/0/I/1/L 제외) */
export function generateRoomCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

/** 닉네임 검증: 1~16자 (앞뒤 공백 제거 기준) */
export function isValidNickname(nickname: string): boolean {
  const n = nickname.trim();
  return n.length >= 1 && n.length <= 16;
}
