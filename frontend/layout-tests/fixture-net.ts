/**
 * 레이아웃 회귀 스위트 전용 NetworkClient 스텁.
 *
 * ⚠️ 이 파일은 **테스트 전용**이며 프로덕션 번들에 들어가지 않는다.
 *    `layout-tests/vite.config.ts` 의 `layout-fixture-net` 플러그인이 모듈 해석 단계에서
 *    `src/net/gameanvil-client.ts` → 이 파일로 갈아끼운다.
 *
 * 왜 목(`MockNetworkClient`)이 아니라 실 커넥터 자리를 대체하나:
 *  - `USE_MOCK_NET` 을 켜면 `MockBanner` 가 셸 상단에 한 줄 더 그려져 **가용 높이가 달라진다**.
 *    치수 회귀 스위트는 사용자가 실제로 보는 화면과 픽셀 단위로 같은 조건이어야 하므로,
 *    목 경로 대신 실 커넥터 자리를 대체해 셸을 프로덕션과 동일하게 유지한다.
 *  - 그 결과 `__root.tsx` → `routes/games/splendor.tsx` → `GameBoard` 로 이어지는
 *    **높이 체인 전부가 프로덕션 그대로** 측정된다(하니스가 레이아웃을 재현하지 않는다).
 *
 * GameAnvil 서버(18300)·dev 서버(3001)에 의존하지 않는다 — 소켓을 아예 열지 않는다.
 */
import type { NetEvent, NetEventHandler, NetworkClient } from "@/net/types";
import type {
  CardSourceName,
  GameSnapshot,
  GemColorName,
  TakeModeName,
  TokenMap,
} from "@/store/types";
import { buildSnapshot, MY_USER_ID, type ScenarioName } from "./fixtures";

/** 하니스(CDP)가 페이지 안에서 호출하는 제어 창구 */
export interface LayoutFixtureApi {
  /** 클라이언트가 하이드레이션돼 이벤트를 흘리기 시작했는지 */
  ready: boolean;
  /** 현재 스냅샷 사본 */
  snapshot: () => GameSnapshot | null;
  /** 스냅샷 부분 갱신 → GameStateNoti 로 재방출 */
  patch: (partial: Partial<GameSnapshot>) => void;
  /** 남은 초를 지정(마감 시각을 역산). null = 제한 시간 없음 */
  setRemainingSeconds: (seconds: number | null) => void;
  /** 임의 NetEvent 주입(연결 끊김 등 확장용) */
  emit: (event: NetEvent) => void;
}

declare global {
  interface Window {
    __layoutFixture?: LayoutFixtureApi;
  }
}

function currentScenario(): ScenarioName {
  if (typeof window === "undefined") return "two-players";
  const q = new URLSearchParams(window.location.search).get("scenario");
  return q === "four-players" ? "four-players" : "two-players";
}

/**
 * 이름이 `GameAnvilNetworkClient` 인 것이 중요하다 — `src/net/index.ts` 가
 * 이 이름으로 import 하므로, 모듈만 갈아끼우면 프로덕션 코드는 한 줄도 바뀌지 않는다.
 */
export class GameAnvilNetworkClient implements NetworkClient {
  private readonly handlers = new Set<NetEventHandler>();
  private game: GameSnapshot | null = null;

  subscribe(handler: NetEventHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  private emit(event: NetEvent): void {
    for (const h of [...this.handlers]) h(event);
  }

  private pushGame(): void {
    if (this.game) this.emit({ type: "gameState", game: structuredClone(this.game) });
  }

  private installControlSurface(): void {
    if (typeof window === "undefined") return;
    window.__layoutFixture = {
      ready: true,
      snapshot: () => (this.game ? structuredClone(this.game) : null),
      patch: (partial) => {
        if (!this.game) return;
        this.game = { ...this.game, ...partial };
        this.pushGame();
      },
      setRemainingSeconds: (seconds) => {
        if (!this.game) return;
        // `useTurnCountdown` 은 `ceil((deadline - now) / 1000)` 으로 남은 초를 만든다.
        // 정확히 N 초가 나오도록 150ms 를 당겨 잡는다(측정 직후 ~800ms 동안 N 유지).
        const deadline = seconds === null ? 0 : Date.now() + seconds * 1000 - 150;
        this.game = { ...this.game, turnDeadlineEpochMs: deadline };
        this.pushGame();
      },
      emit: (event) => this.emit(event),
    };
  }

  async connectAndLogin(_nickname: string): Promise<void> {
    this.emit({ type: "connection", state: "connecting" });
    await Promise.resolve();
    this.emit({ type: "connection", state: "connected" });
    this.emit({
      type: "loggedIn",
      userId: MY_USER_ID,
      rejoinRoom: false,
      matching: false,
    });
    this.game = buildSnapshot(currentScenario());
    this.emit({
      type: "gameStarted",
      roomId: this.game.roomId,
      playerCount: this.game.players.length,
      seatOrder: this.game.players.map((p) => p.userId),
    });
    this.pushGame();
    this.installControlSurface();
  }

  // ── 이하 액션: 레이아웃 측정에 서버 왕복이 필요 없으므로 조용히 성공 처리한다.
  //    (토큰 선택 → 하단 액션 바 노출은 컴포넌트 로컬 state 라 실제 클릭으로 재현된다.)
  async createRoom(): Promise<{ roomCode: string }> {
    return { roomCode: "LAYOUT" };
  }
  async joinRoomByCode(_code: string): Promise<void> {}
  async quickMatch(): Promise<void> {}
  async cancelMatch(): Promise<void> {}
  async toggleReady(_ready: boolean): Promise<void> {}
  async startGame(): Promise<void> {}
  async takeTokens(_mode: TakeModeName, _colors: GemColorName[]): Promise<void> {}
  async reserveCard(_opts: { cardId?: number; deckTier?: number }): Promise<void> {}
  async purchaseCard(
    _source: CardSourceName,
    _cardId: number,
    _payment?: TokenMap,
  ): Promise<void> {}
  async discardTokens(_tokens: TokenMap): Promise<void> {}
  async rematch(): Promise<void> {}
  async leaveRoom(): Promise<void> {}
  disconnect(): void {}
}
