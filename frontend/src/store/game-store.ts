/**
 * GameStore — 세션/룸 상태의 SSOT 미러 (프레임워크 비의존 관측 store).
 *
 * - 서버가 진짜 SSOT 이며, 이 store 는 네트워크 이벤트(RoomInfoNoti 등)를 반영만 한다.
 * - 로컬에서 게임 규칙을 판정하지 않는다(state-sync.md 원칙).
 * - React 는 `useGameStore(selector)` 로 구독한다(useSyncExternalStore, SSR 안전).
 */
import { useSyncExternalStore } from "react";
import type { DisconnectReason, ReconnectStatus } from "@/net/types";
import type {
  ActionRejected,
  ConnectionState,
  GameResult,
  GameSnapshot,
  NobleVisit,
  PlayerConnName,
  RoomInfo,
  SessionPhase,
} from "./types";
import { sameUserId } from "@/store/user-id";

export interface GameState {
  /** 세션 화면 단계 */
  phase: SessionPhase;
  /** 커넥터 연결 상태 */
  connection: ConnectionState;
  /** 게스트 닉네임 (로그인에 사용) */
  nickname: string;
  /** 로그인으로 확립된 내 userId (string). 미로그인 시 "" */
  myUserId: string;
  /** 빠른 매칭 진행 여부 */
  matching: boolean;
  /** 현재 룸 스냅샷 (RoomInfoNoti 미러). 룸 밖이면 null */
  room: RoomInfo | null;
  /** 인게임 전체 스냅샷 (GameStateNoti 미러). 인게임 아니면 null */
  game: GameSnapshot | null;
  /** 게임 종료 결과 (GameOverNoti). 결과 화면에서 사용 */
  result: GameResult | null;
  /** 최근 귀족 방문(NobleVisitNoti) — 연출 트리거 */
  nobleVisit: NobleVisit | null;
  /** userId → 재접속 마감 epoch ms (PlayerConnectionNoti DISCONNECTED) */
  reconnectDeadlines: Record<string, number>;
  /** 마지막 거부 통보(디버그/토스트용) */
  lastRejected: ActionRejected | null;
  /** 사용자 노출용 에러 메시지 */
  error: string | null;
  /**
   * `connection === "error"` 일 때의 원인. 안내 문구를 고르는 데만 쓴다.
   * 정상 상태로 돌아가면 null 로 정리된다.
   */
  disconnectReason: DisconnectReason | null;
  /**
   * 자동 재연결 진행 상태. 루프가 돌고 있지 않으면 null.
   *
   * **`connection === "error"` 와 함께 본다** — 끊겼는데 이 값이 있으면 "재연결 중",
   * 없으면 "복구 불가(수동)". 이 구분이 없으면 짧은 끊김에도 곧바로 실패 화면이 뜬다.
   */
  reconnect: ReconnectStatus | null;
}

const initialState: GameState = {
  phase: "connecting",
  connection: "idle",
  nickname: "",
  myUserId: "",
  matching: false,
  room: null,
  game: null,
  result: null,
  nobleVisit: null,
  reconnectDeadlines: {},
  lastRejected: null,
  error: null,
  disconnectReason: null,
  reconnect: null,
};

class GameStore {
  private state: GameState = initialState;
  private readonly listeners = new Set<() => void>();
  private nobleSeq = 0;

  getState = (): GameState => this.state;

  /** SSR: 서버 스냅샷은 항상 초기값(클라에서 hydrate) */
  getServerState = (): GameState => initialState;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(partial: Partial<GameState>) {
    this.state = { ...this.state, ...partial };
    for (const l of this.listeners) l();
  }

  // ── 액션 (네트워크 이벤트/컨트롤러가 호출) ──────────────────────

  /**
   * 연결 상태 반영. `error` 로 갈 때만 원인을 기록하고, 그 외 상태로 가면 원인을 정리한다
   * (재접속에 성공했는데 이전 종료 사유가 남아 잘못된 안내가 뜨는 것을 막는다).
   *
   * **`displaced` 는 덮어쓰지 않는다.** 세션이 밀려나면 커넥터가 `onSessionClose`(확정 사유) 를
   * 준 **직후 소켓이 닫히며 `onDisconnect`(사유 미상)** 가 뒤따른다. 나중 것이 이기면 확정 사유가
   * "네트워크 끊김"으로 강등돼 오안내가 된다 — 가장 구체적인 사유를 유지한다.
   * (정상 재연결 시 `connecting`/`connected` 를 거치며 자연히 초기화된다.)
   */
  setConnection(connection: ConnectionState, reason?: DisconnectReason) {
    if (connection !== "error") {
      this.set({ connection, disconnectReason: null });
      return;
    }
    // `displaced` 는 자동 재연결 대상이 아니다 — 남아 있던 재연결 표시를 즉시 걷어낸다
    // (그대로 두면 "재연결 중"과 "다른 곳에서 접속됨"이 동시에 보인다).
    if (reason === "displaced" && this.state.reconnect) {
      this.set({ reconnect: null });
    }
    const keepDisplaced = this.state.disconnectReason === "displaced";
    this.set({
      connection,
      disconnectReason: keepDisplaced ? "displaced" : (reason ?? null),
    });
  }

  setPhase(phase: SessionPhase) {
    this.set({ phase });
  }

  setNickname(nickname: string) {
    this.set({ nickname });
  }

  setMyUserId(myUserId: string) {
    this.set({ myUserId });
  }

  /** 자동 재연결 진행 상태 반영. null 이면 루프 종료(표시 제거). */
  setReconnect(reconnect: ReconnectStatus | null) {
    this.set({ reconnect });
  }

  setMatching(matching: boolean) {
    this.set({ matching });
  }

  setError(error: string | null) {
    this.set({ error });
  }

  setRejected(lastRejected: ActionRejected | null) {
    this.set({ lastRejected });
  }

  /** RoomInfoNoti 반영. state 에 따라 화면 단계도 조정 */
  applyRoomInfo(room: RoomInfo) {
    const phase: SessionPhase =
      room.state === "waiting"
        ? "room"
        : room.state === "result"
          ? "result"
          : "playing";
    // 대기 상태 RoomInfoNoti(=다시하기 복귀)면 이전 게임/결과 스냅샷 정리
    const cleared =
      room.state === "waiting"
        ? { game: null, result: null, nobleVisit: null, reconnectDeadlines: {} }
        : {};
    this.set({ room, matching: false, phase, ...cleared });
  }

  /** 룸에서 나가 로비로 복귀 */
  leaveToLobby() {
    this.set({
      room: null,
      game: null,
      result: null,
      nobleVisit: null,
      reconnectDeadlines: {},
      matching: false,
      phase: "lobby",
      lastRejected: null,
      reconnect: null,
    });
  }

  /** 게임 시작 알림(GameStartedNoti) 수신 → 인게임 단계로 전환 */
  enterPlaying() {
    this.set({ phase: "playing" });
  }

  /** GameStateNoti 전체 스냅샷 반영 (SSOT 미러). state 에 따라 화면 단계 조정 */
  applyGameState(game: GameSnapshot) {
    const phase: SessionPhase = game.state === "result" ? "result" : "playing";
    this.set({ game, phase });
  }

  /** TurnChangedNoti 경량 반영 (게임 스냅샷의 턴 필드만 갱신) */
  applyTurnChanged(turn: {
    turnNumber: number;
    currentTurnUserId: string;
    turnDeadlineEpochMs: number;
    finalRound: boolean;
  }) {
    const g = this.state.game;
    if (!g) return;
    this.set({
      game: {
        ...g,
        turnNumber: turn.turnNumber,
        currentTurnUserId: turn.currentTurnUserId,
        turnDeadlineEpochMs: turn.turnDeadlineEpochMs,
        finalRound: turn.finalRound,
      },
    });
  }

  /** GameOverNoti → 결과 화면 */
  applyGameOver(result: GameResult) {
    this.set({ result, phase: "result" });
  }

  /** NobleVisitNoti → 귀족 방문 연출 트리거 */
  applyNobleVisit(userId: string, nobleId: number) {
    this.nobleSeq += 1;
    this.set({ nobleVisit: { userId, nobleId, seq: this.nobleSeq } });
  }

  /** PlayerConnectionNoti → 해당 플레이어 연결 상태/재접속 마감 반영 */
  applyPlayerConnection(userId: string, conn: PlayerConnName, reconnectDeadlineEpochMs: number) {
    const g = this.state.game;
    const deadlines = { ...this.state.reconnectDeadlines };
    if (conn === "disconnected" && reconnectDeadlineEpochMs > 0) deadlines[userId] = reconnectDeadlineEpochMs;
    else delete deadlines[userId];
    const patch: Partial<GameState> = { reconnectDeadlines: deadlines };
    if (g) {
      patch.game = {
        ...g,
        players: g.players.map((p) => (sameUserId(p.userId, userId) ? { ...p, conn } : p)),
      };
    }
    // 대기실에서도 반영
    const room = this.state.room;
    if (room) {
      patch.room = {
        ...room,
        players: room.players.map((p) => (sameUserId(p.userId, userId) ? { ...p, conn } : p)),
      };
    }
    this.set(patch);
  }

  /** 세션 리셋(연결 해제/로그아웃) */
  resetSession() {
    this.state = { ...initialState };
    for (const l of this.listeners) l();
  }
}

export const gameStore = new GameStore();

/** React 훅: 셀렉터로 store 구독 (SSR 안전) */
export function useGameStore<T>(selector: (s: GameState) => T): T {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => selector(gameStore.getState()),
    () => selector(gameStore.getServerState()),
  );
}
