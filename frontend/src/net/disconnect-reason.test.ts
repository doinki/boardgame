/**
 * CT-I(에러·엣지) — **끊김 사유 매핑**: 커넥터 result code → `DisconnectReason`.
 *
 * ── 왜 이 계약이 중요한가 ───────────────────────────────────────────────────
 * 자동 재연결의 1차 안전장치가 "밀려남(`displaced`)이면 재시도하지 않는다"인데, 그 판정의
 * **유일한 입력**이 이 매핑이다. 매핑이 죽으면 밀려남이 평범한 `dropped` 로 보이고
 * 무한 킥 루프가 열린다 — 그런데 죽어도 화면에는 아무 티가 안 난다.
 *
 * 이 어댑터는 오랫동안 `connector.onDisconnect = () => {}` 로 **resultCode 를 버리고 있었다.**
 * 그래서 "밀려남과 네트워크 끊김을 구분할 수 없다"는 (틀린) 결론이 나왔다. 지금은 읽는다 —
 * 다시 버리는 방향으로 되돌아가지 않게 고정한다.
 *
 * ── 어떻게 커넥터 없이 검증하나 ─────────────────────────────────────────────
 * `connectAndLogin()` 은 `this.ga ??= await import("gameanvil-connector")` 로 커넥터 모듈을
 * **캐시 필드에 담아** 쓴다. 그래서 그 필드에 가짜 모듈을 미리 넣어 두면 실제 커넥터를 로드하지도,
 * 소켓을 열지도 않는다. 콜백은 `connect()` 보다 **먼저** 설치되므로, 로그인을 실패시켜도
 * `onDisconnect`/`onSessionClose` 는 이미 붙어 있다 — 그 둘을 직접 호출해 매핑을 확인한다.
 * (프로덕션 코드는 한 줄도 바뀌지 않는다. 실제 매핑 함수가 그대로 실행된다.)
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GameAnvilNetworkClient } from "@/net/gameanvil-client";
import type { DisconnectReason, NetEvent } from "@/net/types";

/** 밀려남을 뜻하는 커넥터 result code (커넥터 d.ts 실측 — 두 enum 이 같은 숫자를 쓴다) */
const SESSION_CLOSE_DUPLICATE_LOGIN = 2032;
const SESSION_CLOSE_BY_NEW_CONNECTION = 2040;
/** 순수 소켓 끊김 — `receiveSocketOnDisconnected()` 가 항상 이 값을 준다 */
const SOCKET_DISCONNECT = 2100;

interface FakeConnector {
  onDisconnect?: (resultCode?: unknown) => void;
  onException?: (e: Error) => void;
  host?: string;
  port?: number;
  useSsl?: boolean;
  connect: () => Promise<void>;
  authentication: (a: string, b: string, c: string) => Promise<{ resultCode: number }>;
  disconnect: () => void;
}

interface FakeUser {
  onForceLeaveRoom?: () => void;
  onSessionClose?: (u: unknown, resultCode: number) => void;
  setMessageCallback: (descriptor: unknown, cb: unknown) => void;
  login: () => Promise<{ resultCode: number; data: unknown }>;
}

/**
 * 어댑터를 로그인 직전까지 몰아 콜백을 설치시키고, 그 콜백과 방출된 이벤트를 돌려준다.
 *
 * `reachUser=false` 면 `connect()` 에서 끊어 `onDisconnect` 만 설치된 상태를 만든다
 * (콜백 설치 순서가 실제로 `connect()` 앞인지도 함께 검증된다).
 */
async function bootAdapter({ reachUser = true } = {}) {
  const events: NetEvent[] = [];
  const client = new GameAnvilNetworkClient();
  client.subscribe((e) => events.push(e));

  let connector: FakeConnector | null = null;
  let user: FakeUser | null = null;

  const fakeModule = {
    GameAnvilProtocolManager: { registerProtocol: vi.fn() },
    GameAnvilConnector: class {
      connect = reachUser
        ? () => Promise.resolve()
        : () => Promise.reject(new Error("socket refused"));
      authentication = () => Promise.resolve({ resultCode: 0 });
      disconnect = vi.fn();
      constructor() {
        connector = this as unknown as FakeConnector;
      }
    },
    GameAnvilUser: class {
      setMessageCallback = vi.fn();
      // 로그인은 실패시킨다 — 이 시점엔 두 콜백이 이미 설치돼 있고,
      // 스냅샷 반영 경로까지 흉내 낼 필요가 없다.
      login = () => Promise.resolve({ resultCode: 1, data: null });
      constructor() {
        user = this as unknown as FakeUser;
      }
    },
  };

  // 캐시 필드에 가짜 모듈을 심어 실제 커넥터 import 를 우회한다(런타임 접근 — TS private 은 컴파일 타임 제약).
  (client as unknown as { ga: unknown }).ga = fakeModule;

  await expect(client.connectAndLogin("테스터")).rejects.toBeTruthy();

  return {
    events,
    connector: connector as unknown as FakeConnector,
    user: user as unknown as FakeUser,
  };
}

/** 방출된 이벤트에서 끊김 사유만 뽑는다 */
function reasonsOf(events: NetEvent[]): Array<DisconnectReason | undefined> {
  return events
    .filter((e): e is Extract<NetEvent, { type: "connection" }> => e.type === "connection")
    .filter((e) => e.state === "error")
    .map((e) => e.reason);
}

let boot: Awaited<ReturnType<typeof bootAdapter>>;

beforeEach(async () => {
  boot = await bootAdapter();
});

describe("onDisconnect(resultCode) → reason", () => {
  it.each([
    ["2032 중복 로그인", SESSION_CLOSE_DUPLICATE_LOGIN],
    ["2040 같은 계정 새 로그인", SESSION_CLOSE_BY_NEW_CONNECTION],
  ])("%s → displaced (자동 재연결 금지 신호)", (_label, code) => {
    boot.connector.onDisconnect?.(code);
    expect(reasonsOf(boot.events)).toEqual(["displaced"]);
  });

  it("대조군: 2100(순수 소켓 끊김) → dropped (재연결 대상)", () => {
    // 이 짝이 없으면 위 단정은 "무조건 displaced 를 준다"로 망가져도 통과한다.
    boot.connector.onDisconnect?.(SOCKET_DISCONNECT);
    expect(reasonsOf(boot.events)).toEqual(["dropped"]);
  });

  it("resultCode 를 안 주는(옛 시그니처) 호출도 dropped 로 안전하게 떨어진다", () => {
    boot.connector.onDisconnect?.();
    expect(reasonsOf(boot.events)).toEqual(["dropped"]);
  });

  it.each([0, 1, 2031, 2033, 2039, 2041, 2044, 9999])(
    "인접/무관 코드 %i 는 displaced 가 아니다(과잉 차단 방지)",
    (code) => {
      boot.connector.onDisconnect?.(code);
      expect(reasonsOf(boot.events)).toEqual(["dropped"]);
    },
  );

  it('문자열 "2032" 는 밀려남으로 보지 않는다 — 판정은 숫자 enum 기준이다', () => {
    // 느슨한 비교로 바꾸면 서버가 보낸 임의 문자열이 재연결을 막을 수 있다.
    boot.connector.onDisconnect?.("2032");
    expect(reasonsOf(boot.events)).toEqual(["dropped"]);
  });

  it("끊김 이벤트는 state='error' 로 방출된다(세션 컨텍스트가 이걸로 트리거한다)", () => {
    boot.connector.onDisconnect?.(SOCKET_DISCONNECT);
    const last = boot.events.at(-1);
    expect(last).toMatchObject({ type: "connection", state: "error", reason: "dropped" });
  });
});

describe("onSessionClose(resultCode) → reason", () => {
  it.each([SESSION_CLOSE_DUPLICATE_LOGIN, SESSION_CLOSE_BY_NEW_CONNECTION])(
    "%i → displaced",
    (code) => {
      boot.user.onSessionClose?.(null, code);
      expect(reasonsOf(boot.events)).toEqual(["displaced"]);
    },
  );

  it("대조군: 그 외 코드는 session-closed (역시 자동 재연결 금지지만 사유가 다르다)", () => {
    boot.user.onSessionClose?.(null, 2001);
    expect(reasonsOf(boot.events)).toEqual(["session-closed"]);
  });

  it("두 콜백이 같은 상수로 같은 판정을 한다 — 어느 경로로 오든 displaced 로 확정된다", () => {
    // WS 경로에서 어느 콜백이 실제로 불리는지가 미검증이라, 양쪽이 일치하는 것이 안전장치다.
    boot.connector.onDisconnect?.(SESSION_CLOSE_DUPLICATE_LOGIN);
    boot.user.onSessionClose?.(null, SESSION_CLOSE_DUPLICATE_LOGIN);
    expect(reasonsOf(boot.events)).toEqual(["displaced", "displaced"]);
  });
});

describe("콜백 설치 시점", () => {
  it("onDisconnect 는 connect() 보다 먼저 설치된다(연결 실패 중 끊김도 잡는다)", async () => {
    // connect() 가 즉시 거부되는 경로 — 그래도 onDisconnect 는 이미 붙어 있어야 한다.
    const early = await bootAdapter({ reachUser: false });
    expect(typeof early.connector.onDisconnect).toBe("function");

    early.connector.onDisconnect?.(SESSION_CLOSE_BY_NEW_CONNECTION);
    expect(reasonsOf(early.events)).toEqual(["displaced"]);
  });
});
