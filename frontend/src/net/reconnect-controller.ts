/**
 * 자동 재연결 컨트롤러 — 소켓이 끊기면 **검증된 로그인 경로를 그대로 다시 탄다.**
 *
 * ## 왜 웹소켓 라이브러리를 쓰지 않는가 (구조적 이유)
 * ① **주입 지점이 없다.** 커넥터 `connect(url?)` 은 옵션 객체도 소켓 팩토리도 받지 않고
 *    소켓을 내부에서 직접 만든다(`connectInternal(url, new TcpSocket())`). `reconnecting-websocket`
 *    류를 끼워 넣을 자리가 없다.
 * ② **더 중요한 것 — 소켓만 다시 붙여도 세션은 복구되지 않는다.** GameAnvil 은
 *    `connect → authentication → createUser → registerProtocol → setMessageCallback → login`
 *    전 과정을 다시 거쳐야 하고, 룸 복귀는 **로그인 응답의 `roomPayload`** 로 이루어진다.
 *    라이브러리가 조용히 소켓만 되살리면 **"연결은 됐는데 세션이 없는 상태"** 가 되어 더 나쁘다.
 * → 그래서 앱 레이어 컨트롤러로 만든다. **새 런타임 의존성 0.**
 *
 * ## 성공의 정의
 * **"소켓 연결"이 아니라 "로그인 응답 수신 + 스냅샷 반영"이다.**
 * `client.connectAndLogin()` 은 로그인 응답을 받고 `applyRejoinSnapshot()` 까지 끝난 뒤에야
 * resolve 하므로, **이 Promise 가 성공으로 끝나는 것**이 곧 올바른 성공 판정이다.
 * (F5 세션 복원과 완전히 같은 경로다 — 이미 브라우저 실측으로 검증된 경로를 재사용한다.)
 *
 * ## 하지 않는 것
 * - `displaced` 에서는 **절대 자동 재연결하지 않는다**(무한 킥 루프). §안전장치 참조.
 * - 서버/proto 를 바꾸지 않는다. 벤더 dist 를 건드리지 않는다.
 */
import { netDebug } from "./net-debug";
import {
  claimSession,
  resetSiblingObservation,
  wasDisplacedBySibling,
} from "./session-claim";
import type { DisconnectReason, NetworkClient, ReconnectStatus } from "./types";

export type { ReconnectStatus };

/**
 * 백오프 기본 지연(ms). 마지막 값이 상한이라 그 뒤로는 계속 8초다.
 *
 * 근거: 실질 마감이 서버 `userTimeout` **60초**다. 그 안에 재로그인해야 방으로 복귀하고,
 * 넘기면 유저 객체가 사라져 빈 로비로 떨어진다. 그래서
 *  · **초반을 촘촘히** — 순간적인 끊김(와이파이 전환, 서버 재기동)은 1~2초 안에 붙는 경우가 많다.
 *  · **뒤로 갈수록 넓게** — 서버가 죽어 있는데 초당 수십 번 두드려 봐야 의미가 없다.
 *  · **8초 상한** — 60초 창 안에서 마지막 몇 번의 기회를 남기려면 이보다 크면 안 된다.
 * 누적 대기: 0.5 / 1.5 / 3.5 / 7.5 / 15.5 / 23.5 / 31.5 / 39.5 / 47.5 / 55.5 초
 * → 시도 자체에 걸리는 시간까지 합치면 60초 마감이 먼저 닫힌다(마감이 진짜 종료 조건이다).
 */
const BACKOFF_MS = [500, 1_000, 2_000, 4_000, 8_000] as const;

/**
 * 지터 ±20%. 여러 클라이언트가 **같은 순간에** 끊기면(서버 재기동) 백오프가 동일해서
 * 재접속이 한 틱에 몰린다. 흩뜨려서 서버가 기동 직후 몰매를 맞지 않게 한다.
 */
const JITTER_RATIO = 0.2;

/** 서버 `userTimeout` 기본값(ms). 이 안에 재로그인해야 방으로 복귀한다. */
const DEFAULT_DEADLINE_MS = 60_000;

/**
 * "붙자마자 또 끊겼다"로 보는 기준(ms).
 *
 * 킥 루프의 지문이다 — 정상 네트워크 복구는 붙고 나면 한동안 유지되는데, 밀려남 경합은
 * **성공 직후 다시 끊긴다.** 형제 탭 감지(`session-claim`)가 같은 브라우저를 막고, 이 검출기는
 * **다른 브라우저·다른 기기에서 밀려난 경우**까지 막는 마지막 그물이다.
 */
const SHORT_LIVED_MS = 10_000;

export interface ReconnectDeps {
  client: NetworkClient;
  /** 로그인에 쓸 표시 이름. 없으면 재연결하지 않는다(로비에서 입력받아야 한다). */
  getNickname: () => string | null;
  /** 상태 변경 통지 — store 에 반영해 UI 가 보여준다. null 이면 종료. */
  onStatus: (status: ReconnectStatus | null) => void;
  /** 마감을 넘겨 최종 실패했을 때 */
  onGiveUp: (reason: GiveUpReason) => void;
  /** 서버가 알려준 복귀 마감(epoch ms). 모르면 null → 60초 기본값 */
  getDeadlineEpochMs?: () => number | null;
}

export type GiveUpReason = "deadline" | "no-nickname" | "displaced" | "flapping";

function jittered(base: number): number {
  const delta = base * JITTER_RATIO;
  return Math.max(0, Math.round(base - delta + Math.random() * delta * 2));
}

/**
 * 재연결 루프. **인스턴스당 루프는 항상 1개**다(중복 시작 금지).
 *
 * 끊김 이벤트는 연달아 올 수 있다 — 예를 들어 재연결 시도가 옛 커넥터를 `disconnect()` 할 때
 * 그 커넥터의 `onDisconnect` 가 한 번 더 발화한다. 그래서 `start()` 는 멱등이고,
 * **시도 중(`attempting`)에 들어온 끊김은 무시**한다.
 */
export class ReconnectController {
  private readonly deps: ReconnectDeps;

  private active = false;
  private attempting = false;
  private paused = false;
  private attempt = 0;
  private deadlineAt = 0;
  private nextAttemptAt: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** 마지막으로 로그인에 성공한 시각 — 짧은 수명 세션(킥 루프 지문) 판정용 */
  private lastLoginAt = 0;
  /** 이 컨트롤러가 자동으로 붙인 세션이 짧게 끝난 횟수 */
  private shortLivedCount = 0;

  private disposed = false;

  constructor(deps: ReconnectDeps) {
    this.deps = deps;
  }

  // ── 외부 신호 ─────────────────────────────────────────────

  /** 로그인 성공을 알린다(수동 접속 포함). 세션 클레임을 남기고 루프를 정리한다. */
  noteLoggedIn(): void {
    this.lastLoginAt = Date.now();
    claimSession();
    resetSiblingObservation();
    this.stop();
  }

  /**
   * 연결이 끊겼다. **여기가 유일한 트리거다.**
   * 자동 재연결 여부를 판정하고, 대상이면 루프를 시작한다.
   */
  noteDisconnected(reason: DisconnectReason | null): void {
    if (this.disposed) return;

    // 시도 중에 들어온 끊김은 무시한다 — 옛 커넥터 정리에서 오는 메아리이거나,
    // 어차피 진행 중인 시도의 성패로 결론이 난다. (루프 중복 시작 방지)
    if (this.attempting || this.active) {
      netDebug("reconnect:ignored", { reason, attempting: this.attempting, active: this.active });
      return;
    }

    // ① 서버가 "밀려남"을 확정해 줬다 → 자동 재연결 금지.
    if (reason === "displaced" || reason === "session-closed") {
      netDebug("reconnect:skip", { why: reason });
      this.deps.onGiveUp("displaced");
      return;
    }

    // ② 사유가 모호한 `dropped` — 같은 브라우저의 형제 탭이 방금 세션을 가져갔는지 직접 확인한다.
    //    (WS 경로에서 서버 사유 코드가 안 오는 경우의 실질적 방어선)
    if (wasDisplacedBySibling()) {
      netDebug("reconnect:skip", { why: "sibling-claim" });
      this.deps.onGiveUp("displaced");
      return;
    }

    // ③ 붙자마자 또 끊긴 이력이 쌓였다 → 킥 루프로 보고 멈춘다.
    if (this.lastLoginAt > 0 && Date.now() - this.lastLoginAt < SHORT_LIVED_MS) {
      this.shortLivedCount += 1;
      if (this.shortLivedCount >= 2) {
        netDebug("reconnect:skip", { why: "flapping", shortLivedCount: this.shortLivedCount });
        this.deps.onGiveUp("flapping");
        return;
      }
    } else {
      this.shortLivedCount = 0;
    }

    const nickname = this.deps.getNickname();
    if (!nickname) {
      netDebug("reconnect:skip", { why: "no-nickname" });
      this.deps.onGiveUp("no-nickname");
      return;
    }

    this.start();
  }

  /** 사용자가 "지금 다시 시도"를 눌렀다 — 대기를 건너뛰고 즉시 시도한다. */
  retryNow(): void {
    if (this.disposed || !this.active || this.attempting) return;
    this.clearTimer();
    void this.runAttempt();
  }

  /** 네트워크가 돌아왔다(`online`) 또는 탭이 다시 보인다 — 남은 대기를 건너뛴다. */
  wake(source: "online" | "visible"): void {
    if (this.disposed || !this.active) return;
    this.paused = false;
    netDebug("reconnect:wake", { source, attempt: this.attempt });
    if (this.attempting) return;
    this.clearTimer();
    void this.runAttempt();
  }

  /** 네트워크가 끊겼다(`offline`) — 무의미한 시도를 멈추고 대기한다(마감은 계속 흐른다). */
  sleep(): void {
    if (this.disposed || !this.active) return;
    this.paused = true;
    this.clearTimer();
    this.nextAttemptAt = null;
    netDebug("reconnect:paused", {});
    this.publish();
  }

  /** 루프 중단 + 상태 초기화. 성공·로비 이탈·언마운트 등에서 호출한다. */
  stop(): void {
    const wasActive = this.active;
    this.clearTimer();
    this.active = false;
    this.paused = false;
    this.attempt = 0;
    this.nextAttemptAt = null;
    this.deadlineAt = 0;
    if (wasActive) netDebug("reconnect:stop", {});
    this.deps.onStatus(null);
  }

  dispose(): void {
    this.disposed = true;
    this.clearTimer();
    this.active = false;
    this.deps.onStatus(null);
  }

  // ── 내부 ──────────────────────────────────────────────────

  private start(): void {
    this.active = true;
    this.attempt = 0;
    this.shortLivedCount = this.shortLivedCount; // 유지(연속 판정용)
    const known = this.deps.getDeadlineEpochMs?.() ?? null;
    // 서버가 알려준 마감이 있으면 그것이 진실이다. 없으면 userTimeout 기본값으로 잡는다.
    this.deadlineAt = known && known > Date.now() ? known : Date.now() + DEFAULT_DEADLINE_MS;
    // `navigator.onLine` 은 신뢰도가 낮아 **단독 판단 근거로 쓰지 않는다.** 여기서는 첫 시도를
    // 낭비하지 않기 위한 힌트로만 쓰고, 실제 해제는 `online` 이벤트가 한다.
    this.paused = typeof navigator !== "undefined" && navigator.onLine === false;
    netDebug("reconnect:start", { deadlineAt: this.deadlineAt, paused: this.paused });
    if (this.paused) {
      this.publish();
      return;
    }
    this.scheduleNext();
  }

  private scheduleNext(): void {
    if (!this.active || this.disposed) return;

    const base = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)];
    const delay = jittered(base);
    const now = Date.now();

    // 마감을 넘길 시도는 아예 시작하지 않는다 — 서버에 유저가 이미 없어 방으로 못 돌아간다.
    if (now + delay >= this.deadlineAt) {
      netDebug("reconnect:deadline", { attempt: this.attempt, deadlineAt: this.deadlineAt });
      this.active = false;
      this.deps.onStatus(null);
      this.deps.onGiveUp("deadline");
      return;
    }

    this.nextAttemptAt = now + delay;
    this.publish();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.runAttempt();
    }, delay);
  }

  private async runAttempt(): Promise<void> {
    if (!this.active || this.disposed || this.attempting) return;

    if (Date.now() >= this.deadlineAt) {
      this.active = false;
      this.deps.onStatus(null);
      this.deps.onGiveUp("deadline");
      return;
    }

    const nickname = this.deps.getNickname();
    if (!nickname) {
      this.active = false;
      this.deps.onStatus(null);
      this.deps.onGiveUp("no-nickname");
      return;
    }

    this.attempt += 1;
    this.attempting = true;
    this.nextAttemptAt = null;
    this.publish();
    netDebug("reconnect:attempt", { attempt: this.attempt });

    try {
      // 성공 판정 = 이 Promise 가 정상 종료 = 로그인 응답 수신 + 스냅샷 반영 완료.
      await this.deps.client.connectAndLogin(nickname);
      this.attempting = false;
      if (this.disposed) return;
      netDebug("reconnect:success", { attempt: this.attempt });
      // `noteLoggedIn()` 이 클레임·정리를 담당한다(수동 접속과 같은 경로).
      this.noteLoggedIn();
    } catch (err) {
      this.attempting = false;
      if (this.disposed || !this.active) return;
      netDebug("reconnect:fail", {
        attempt: this.attempt,
        error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      });
      this.scheduleNext();
    }
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private publish(): void {
    if (this.disposed) return;
    this.deps.onStatus({
      active: this.active,
      attempt: this.attempt,
      nextAttemptAt: this.nextAttemptAt,
      deadlineAt: this.deadlineAt,
      attempting: this.attempting,
      paused: this.paused,
    });
  }
}
