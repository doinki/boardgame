/**
 * CT-H(재접속) — **자동 재연결 루프의 로직 계약** (`ReconnectController` + `session-claim`).
 *
 * ── 이 파일이 지키는 가장 큰 것: 무한 킥 루프가 열리지 않는다 ────────────────
 * 정책이 "브라우저당 한 계정"이라 같은 브라우저의 두 탭은 서로를 밀어낸다. 여기에 자동 재연결을
 * 그냥 붙이면 **탭A 밀려남 → A 재연결(=B를 쫓아냄) → B 밀려남 → B 재연결 → …** 이 끝나지 않는다.
 * 구현은 3중으로 막는다(① 서버 사유 ② 형제 탭 클레임 ③ flapping). 그 셋이 각각 살아 있는지를
 * **재시도 횟수 0** 이라는 관측 가능한 결과로 고정한다.
 *
 * ── 부정형 단정은 전부 대조군과 짝짓는다 ────────────────────────────────────
 * "재시도 0회"는 컨트롤러가 통째로 고장 나도 통과한다. 그래서 모든 0회 단정 옆에
 * **같은 하네스로 `dropped` 를 흘리면 실제로 재시도한다**를 붙인다. 짝이 깨지면 0회 단정의
 * 신뢰도가 사라졌다는 뜻이므로 함께 빨개진다.
 *
 * ── 가상 시계 ───────────────────────────────────────────────────────────────
 * 마감이 60초라 실시간으로 기다릴 수 없다. `vi.useFakeTimers()` 로 `setTimeout` 과 `Date.now()` 를
 * 함께 가상화하고, `Math.random()` 을 0.5 로 고정해 지터를 상쇄한다
 * (`jittered(base) = base - 0.2b + 0.5·0.4b = base` → 지연이 정확히 [500,1000,2000,4000,8000]).
 * 과거 이 프로젝트에서 teardown 후 타이머 발화로 flaky 가 났으므로 정리를 명시적으로 한다.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ReconnectController, type GiveUpReason } from "@/net/reconnect-controller";
import { getTabId, readClaim, resetSiblingObservation } from "@/net/session-claim";
import type { NetworkClient } from "@/net/types";

const T0 = new Date("2026-08-02T12:00:00.000Z").getTime();
const CLAIM_KEY = "boardgame:sessionClaim";

/** 구현 문서에 적힌 누적 대기(ms). 지터를 상쇄했을 때 시도 시각이 정확히 이 값이어야 한다. */
const EXPECTED_ATTEMPT_OFFSETS = [500, 1500, 3500, 7500, 15500, 23500, 31500, 39500, 47500, 55500];

interface Harness {
  controller: ReconnectController;
  /** 각 시도가 일어난 시각(T0 기준 오프셋 ms) */
  attemptOffsets: number[];
  statuses: Array<ReturnType<typeof structuredClone> | null>;
  giveUps: GiveUpReason[];
  /** 다음 시도부터 성공시킨다 */
  succeedFrom: (attempt: number) => void;
  /** 시도를 붙잡아 둔다(진행 중 상태 재현). 반환값을 호출하면 실패로 끝난다. */
  hold: () => () => void;
}

function makeHarness(
  opts: { nickname?: string | null; deadlineEpochMs?: () => number | null } = {},
): Harness {
  const attemptOffsets: number[] = [];
  const statuses: Harness["statuses"] = [];
  const giveUps: GiveUpReason[] = [];
  let successFrom = Number.POSITIVE_INFINITY;
  let held: { resolve: () => void; reject: () => void } | null = null;
  let n = 0;

  const client = {
    connectAndLogin: vi.fn(async () => {
      attemptOffsets.push(Date.now() - T0);
      n += 1;
      if (held !== null) {
        await new Promise<void>((res, rej) => {
          held = { resolve: res, reject: () => rej(new Error("held-fail")) };
        });
        return;
      }
      if (n >= successFrom) return;
      throw new Error("connect failed");
    }),
  } as unknown as NetworkClient;

  const controller = new ReconnectController({
    client,
    getNickname: () => (opts.nickname === undefined ? "재연결테스터" : opts.nickname),
    onStatus: (s) => statuses.push(s === null ? null : { ...s }),
    onGiveUp: (r) => giveUps.push(r),
    getDeadlineEpochMs: opts.deadlineEpochMs,
  });

  return {
    controller,
    attemptOffsets,
    statuses,
    giveUps,
    succeedFrom: (attempt) => {
      successFrom = attempt;
    },
    hold: () => {
      held = { resolve: () => {}, reject: () => {} };
      return () => held?.reject();
    },
  };
}

/** 마이크로태스크까지 흘려 보낸다(시도 Promise 의 성패가 다음 스케줄로 이어지도록). */
const flush = () => vi.advanceTimersByTimeAsync(0);

/** 형제 탭 클레임을 심는다. `ageMs` 만큼 과거에 기록된 것으로 만든다. */
function writeClaim(tabId: string, ageMs = 0) {
  localStorage.setItem(CLAIM_KEY, JSON.stringify({ tabId, at: Date.now() - ageMs }));
}

let harnesses: ReconnectController[] = [];
function track(h: Harness): Harness {
  harnesses.push(h.controller);
  return h;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  // 지터 상쇄: jittered(base) === base 가 되도록 한다(백오프 수열을 정확히 단정하기 위해).
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  localStorage.clear();
  resetSiblingObservation();
  harnesses = [];
});

afterEach(() => {
  // 컨트롤러가 살아 있으면 teardown 후 타이머가 발화해 다른 파일을 오염시킬 수 있다.
  for (const c of harnesses) c.dispose();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  resetSiblingObservation();
});

/* ────────────────────────────────────────────────────────────────────────────
 * ① 밀려남에서는 자동 재시도 0회 (무한 킥 루프 1차 방어)
 * ──────────────────────────────────────────────────────────────────────────── */
describe("① displaced / session-closed → 자동 재시도 0회", () => {
  it.each(["displaced", "session-closed"] as const)(
    "%s 이면 60초가 흘러도 한 번도 시도하지 않고 즉시 포기한다",
    async (reason) => {
      const h = track(makeHarness());
      h.controller.noteDisconnected(reason);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(h.attemptOffsets).toEqual([]);
      expect(h.giveUps).toEqual(["displaced"]);
    },
  );

  it("대조군: 같은 하네스에 dropped 를 흘리면 실제로 재시도한다", async () => {
    // 이 짝이 없으면 위 "0회" 단정은 컨트롤러가 통째로 죽어도 통과한다.
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
    expect(h.giveUps).toEqual([]);
  });

  it("사유가 null(미상)이어도 dropped 와 같이 재시도한다(과잉 차단 방지)", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected(null);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(h.attemptOffsets.length).toBeGreaterThan(0);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ② 백오프 수열과 마감
 * ──────────────────────────────────────────────────────────────────────────── */
describe("② dropped → 백오프 누적 시각이 설계와 일치하고 마감을 넘기지 않는다", () => {
  it("시도 시각이 0.5/1.5/3.5/7.5/15.5/23.5/31.5/39.5/47.5/55.5초다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    expect(h.attemptOffsets).toEqual(EXPECTED_ATTEMPT_OFFSETS);
  });

  it("마감(60초)을 넘긴 시도는 하나도 없고, 마지막에 deadline 으로 포기한다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    expect(Math.max(...h.attemptOffsets)).toBeLessThan(60_000);
    expect(h.giveUps).toEqual(["deadline"]);
  });

  it("포기 후에는 시간이 더 흘러도 시도가 늘지 않는다(루프가 확실히 죽는다)", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);
    const count = h.attemptOffsets.length;

    await vi.advanceTimersByTimeAsync(120_000);
    expect(h.attemptOffsets).toHaveLength(count);
  });

  it("백오프 상한은 8초다 — 후반 간격이 계속 8초로 유지된다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    const gaps = h.attemptOffsets.slice(1).map((t, i) => t - h.attemptOffsets[i]);
    expect(Math.max(...gaps)).toBe(8_000);
  });

  it("지터가 걸려도(random 0/1 극단) 마감을 넘긴 시도는 없다", async () => {
    for (const r of [0, 0.999999]) {
      vi.setSystemTime(T0);
      vi.mocked(Math.random).mockReturnValue(r);
      const h = track(makeHarness());
      h.controller.noteDisconnected("dropped");
      await vi.advanceTimersByTimeAsync(120_000);

      expect(h.attemptOffsets.length).toBeGreaterThan(0);
      expect(Math.max(...h.attemptOffsets)).toBeLessThan(60_000);
      expect(h.giveUps).toEqual(["deadline"]);
    }
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ③ 브라우저 신호
 * ──────────────────────────────────────────────────────────────────────────── */
describe("③ online / visibilitychange 는 남은 대기를 건너뛴다", () => {
  it.each(["online", "visible"] as const)("%s 신호가 오면 즉시 시도한다", async (source) => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100); // 아직 첫 대기(500ms) 중
    expect(h.attemptOffsets).toEqual([]);

    h.controller.wake(source);
    await flush();

    expect(h.attemptOffsets).toEqual([100]); // 남은 400ms 를 기다리지 않았다
  });

  it("offline 이면 시도하지 않고, online 이 오면 그때 시도한다", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    try {
      const h = track(makeHarness());
      h.controller.noteDisconnected("dropped");
      await vi.advanceTimersByTimeAsync(30_000);
      expect(h.attemptOffsets).toEqual([]); // 무의미한 시도를 하지 않는다

      h.controller.wake("online");
      await flush();
      expect(h.attemptOffsets).toEqual([30_000]);
    } finally {
      Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    }
  });

  it("오프라인으로 마감까지 지나면, 깨어날 때 시도하지 않고 deadline 으로 포기한다", async () => {
    // `sleep()` 주석의 계약: **오프라인이어도 마감은 계속 흐른다.** 60초가 지난 뒤 연결이
    // 돌아와도 서버에는 이미 유저가 없어 방으로 못 돌아가므로, 헛시도 대신 명확히 포기한다.
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    try {
      const h = track(makeHarness());
      h.controller.noteDisconnected("dropped");
      await vi.advanceTimersByTimeAsync(60_000);

      h.controller.wake("online");
      await flush();

      expect(h.attemptOffsets).toEqual([]);
      expect(h.giveUps).toEqual(["deadline"]);
    } finally {
      Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    }
  });

  it("대기 중 sleep() 하면 예정된 시도가 취소된다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100);
    h.controller.sleep();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.attemptOffsets).toEqual([]);
    // 오프라인 상태가 상태 객체에 드러나야 UI 가 "네트워크 대기 중"을 보여줄 수 있다.
    expect(h.statuses.at(-1)).toMatchObject({ paused: true, nextAttemptAt: null });
  });

  it("루프가 돌지 않을 때 온 wake/sleep 는 아무 일도 하지 않는다", async () => {
    const h = track(makeHarness());
    h.controller.wake("online");
    h.controller.sleep();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(h.attemptOffsets).toEqual([]);
    expect(h.giveUps).toEqual([]);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ④ 마감 — 서버 제공 값 우선
 * ──────────────────────────────────────────────────────────────────────────── */
describe("④ 마감 초과 → 중단 + giveUp('deadline')", () => {
  it("서버가 알려준 마감이 있으면 기본 60초보다 그것을 우선한다", async () => {
    const h = track(makeHarness({ deadlineEpochMs: () => T0 + 5_000 }));
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    // 5초 창 안에 들어가는 시도만(0.5 / 1.5 / 3.5초) 하고 멈춘다.
    expect(h.attemptOffsets).toEqual([500, 1500, 3500]);
    expect(Math.max(...h.attemptOffsets)).toBeLessThan(5_000);
    expect(h.giveUps).toEqual(["deadline"]);
  });

  it("서버 마감이 이미 지난 값이면 무시하고 기본 60초를 쓴다", async () => {
    const h = track(makeHarness({ deadlineEpochMs: () => T0 - 1_000 }));
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    expect(h.attemptOffsets).toEqual(EXPECTED_ATTEMPT_OFFSETS);
  });

  it("닉네임이 없으면 시도하지 않고 no-nickname 으로 포기한다", async () => {
    const h = track(makeHarness({ nickname: null }));
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.attemptOffsets).toEqual([]);
    expect(h.giveUps).toEqual(["no-nickname"]);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ⑤ 루프 1개
 * ──────────────────────────────────────────────────────────────────────────── */
describe("⑤ 끊김이 연달아 와도 루프는 1개다", () => {
  it("끊김 5연타에도 백오프 수열이 한 벌만 진행된다", async () => {
    const h = track(makeHarness());
    for (let i = 0; i < 5; i++) h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    // 루프가 5개면 시도 시각이 중복돼 10개를 크게 넘는다.
    expect(h.attemptOffsets).toEqual(EXPECTED_ATTEMPT_OFFSETS);
  });

  it("시도가 진행 중일 때 들어온 끊김은 무시된다(옛 커넥터 정리의 메아리)", async () => {
    const h = track(makeHarness());
    const failHeld = h.hold();
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(500);
    expect(h.attemptOffsets).toEqual([500]); // 시도가 붙잡혀 있다

    // 재연결이 옛 커넥터를 disconnect() 할 때 실제로 발생하는 상황.
    h.controller.noteDisconnected("dropped");
    h.controller.noteDisconnected("displaced"); // 이 경로로도 새 판정이 열리면 안 된다
    await flush();

    expect(h.attemptOffsets).toEqual([500]);
    expect(h.giveUps).toEqual([]); // displaced 판정도 새로 나지 않는다
    failHeld();
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ⑥ 성공 처리
 * ──────────────────────────────────────────────────────────────────────────── */
describe("⑥ 성공하면 상태를 지우고 세션 클레임을 남긴다", () => {
  it("2번째 시도에서 성공하면 그 뒤로 시도가 없고 status 가 null 로 끝난다", async () => {
    const h = track(makeHarness());
    h.succeedFrom(2);
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(120_000);

    expect(h.attemptOffsets).toEqual([500, 1500]);
    expect(h.statuses.at(-1)).toBeNull(); // UI 가 재연결 화면을 내린다
    expect(h.giveUps).toEqual([]);
  });

  it("성공 시점에 이 탭의 세션 클레임이 기록된다(형제 탭이 판정할 근거)", async () => {
    const h = track(makeHarness());
    h.succeedFrom(1);
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(1_000);

    const claim = readClaim();
    expect(claim?.tabId).toBe(getTabId());
    expect(claim?.at).toBe(T0 + 500);
  });

  it("수동 로그인(noteLoggedIn)도 같은 경로로 루프를 정리한다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100);

    h.controller.noteLoggedIn(); // 사용자가 직접 재접속에 성공한 경우
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.attemptOffsets).toEqual([]);
    expect(h.statuses.at(-1)).toBeNull();
    expect(readClaim()?.tabId).toBe(getTabId());
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ⑦ 형제 탭 클레임 (무한 킥 루프 2차 방어) ★
 * ──────────────────────────────────────────────────────────────────────────── */
describe("⑦ 형제 탭이 방금 세션을 가져갔으면 재시도하지 않는다", () => {
  it("15초 창 안 · 다른 tabId 클레임 → 재시도 0회 + displaced", async () => {
    writeClaim("other-tab", 1_000);
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped"); // 서버 사유는 모호한 dropped 다

    await vi.advanceTimersByTimeAsync(60_000);
    expect(h.attemptOffsets).toEqual([]);
    expect(h.giveUps).toEqual(["displaced"]);
  });

  it("대조군: 클레임이 오래됐으면(15초 초과) 정상 재연결한다", async () => {
    writeClaim("other-tab", 20_000);
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
    expect(h.giveUps).toEqual([]);
  });

  it("대조군: 마지막 클레임이 내 탭이면 정상 재연결한다", async () => {
    writeClaim(getTabId(), 1_000);
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
    expect(h.giveUps).toEqual([]);
  });

  it("대조군: 클레임이 아예 없으면 정상 재연결한다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
  });

  it("깨진 클레임 JSON 은 판정 불가로 보고 재연결을 막지 않는다", async () => {
    localStorage.setItem(CLAIM_KEY, "{not json");
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
  });

  it("경계: 클레임 나이가 15초를 갓 넘으면 막지 않는다", async () => {
    writeClaim("other-tab", 15_001);
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * ⑧ flapping (무한 킥 루프 3차 방어) ★
 * ──────────────────────────────────────────────────────────────────────────── */
describe("⑧ '붙자마자 또 끊김'은 1회 허용, 2회째 중단", () => {
  it("짧은 수명 세션이 2회 연속이면 flapping 으로 포기한다", async () => {
    const h = track(makeHarness());

    // 1회차: 로그인 → 1초 만에 끊김 → 허용(루프 시작)
    h.controller.noteLoggedIn();
    await vi.advanceTimersByTimeAsync(1_000);
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100);
    expect(h.giveUps).toEqual([]);

    // 2회차: 다시 붙었다가 또 1초 만에 끊김 → 킥 루프로 판정
    h.controller.noteLoggedIn();
    await vi.advanceTimersByTimeAsync(1_000);
    const before = h.attemptOffsets.length;
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.giveUps).toEqual(["flapping"]);
    expect(h.attemptOffsets).toHaveLength(before); // 2회째부터는 한 번도 시도하지 않는다
  });

  it("대조군: 세션이 충분히 오래 유지됐다면(10초 초과) 몇 번이든 정상 재연결한다", async () => {
    const h = track(makeHarness());

    for (let i = 0; i < 3; i++) {
      h.controller.noteLoggedIn();
      await vi.advanceTimersByTimeAsync(11_000); // 짧은 수명이 아니다
      h.controller.noteDisconnected("dropped");
      await vi.advanceTimersByTimeAsync(600);
      expect(h.giveUps).toEqual([]);
      h.controller.stop();
    }
    expect(h.attemptOffsets.length).toBeGreaterThanOrEqual(3);
  });

  it("한 번의 짧은 수명만으로는 막지 않는다(순간 끊김은 정상 복구 대상)", async () => {
    const h = track(makeHarness());
    h.controller.noteLoggedIn();
    await vi.advanceTimersByTimeAsync(500);
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(h.attemptOffsets.length).toBeGreaterThan(0);
    expect(h.giveUps).toEqual([]);
  });
});

/* ────────────────────────────────────────────────────────────────────────────
 * 정리 계약 — 타이머가 살아남지 않는다
 * ──────────────────────────────────────────────────────────────────────────── */
describe("취소·정리", () => {
  it("dispose() 후에는 어떤 신호도 시도를 만들지 않는다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100);
    h.controller.dispose();

    h.controller.noteDisconnected("dropped");
    h.controller.wake("online");
    h.controller.retryNow();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.attemptOffsets).toEqual([]);
    expect(vi.getTimerCount()).toBe(0); // teardown 후 발화할 타이머가 남지 않는다
  });

  it("stop() 은 예정된 시도를 취소하고 상태를 null 로 만든다", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(100);
    h.controller.stop();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(h.attemptOffsets).toEqual([]);
    expect(h.statuses.at(-1)).toBeNull();
  });

  it("retryNow() 는 대기를 건너뛰고 즉시 시도한다(자동 대기 중 수동 경로)", async () => {
    const h = track(makeHarness());
    h.controller.noteDisconnected("dropped");
    await vi.advanceTimersByTimeAsync(200);
    h.controller.retryNow();
    await flush();

    expect(h.attemptOffsets).toEqual([200]);
  });
});
