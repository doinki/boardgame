/**
 * CT-A(세션 부트스트랩) — **GameAnvil 접속 주소 해석 계약** (`src/net/config.ts`).
 *
 * 왜 이 파일이 있나: 접속 주소는 `GA_CONFIG` 가 **모듈 로드 시점에 한 번** 계산하는 값이라
 * 화면 어디에도 드러나지 않는다. 잘못되면 증상이 "커넥터가 조용히 못 붙는다" 하나뿐이고,
 * 원인(빈 문자열이 폴백을 이겼다 / 스킴이 http 였다)은 콘솔을 열어야 겨우 보인다.
 * 실제로 배포용 Docker 구성이 `VITE_GA_HOST=""` 를 번들에 박아 커넥터 `connect()` 가
 * `ArgumentNullException('host')` 로 죽는 함정을 만들었다 — 그 재발 방지가 이 파일의 1순위다.
 *
 * 우선순위 계약: `VITE_GA_WS_URL` → `VITE_GA_HOST`/`VITE_GA_PORT` → 페이지 호스트 + 18300.
 *
 * 테스트 방법: `GA_CONFIG` 는 모듈 최상위에서 `import.meta.env` 와 `window.location` 을 읽어
 * 확정되므로, 케이스마다 `vi.resetModules()` 후 **환경을 세팅하고 다시 import** 한다.
 * `window` 는 통째로 스텁한다 — jsdom 의 `location` 은 `[Unforgeable]` 이라 재정의할 수 없고,
 * config.ts 는 `window` 외의 DOM 을 전혀 쓰지 않아 이 파일에서는 안전하다.
 */
import { describe, it, expect, vi, afterEach } from "vitest";

type PageLocation = { hostname: string; protocol: string };

const HTTP_PAGE: PageLocation = { hostname: "10.78.66.233", protocol: "http:" };
const HTTPS_PAGE: PageLocation = { hostname: "dongin.kim", protocol: "https:" };

/** 모든 VITE_GA_* 를 명시적으로 지운 뒤 원하는 값만 세팅한다(테스트 간 누수 차단). */
const GA_ENV_KEYS = ["VITE_GA_WS_URL", "VITE_GA_HOST", "VITE_GA_PORT"] as const;

async function loadConfig(
  env: Partial<Record<(typeof GA_ENV_KEYS)[number], string>>,
  /** `null` = SSR(window 미존재). ※ `undefined` 를 쓰면 기본값이 다시 적용돼 SSR 이 안 된다. */
  page: PageLocation | null = HTTP_PAGE,
) {
  vi.resetModules();
  for (const key of GA_ENV_KEYS) {
    vi.stubEnv(key, env[key] as string | undefined as string);
  }
  vi.stubGlobal("window", page === null ? undefined : { location: page });
  return (await import("@/net/config")).GA_CONFIG;
}

function spyConsole() {
  return {
    error: vi.spyOn(console, "error").mockImplementation(() => {}),
    warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("폴백: override 가 없으면 페이지 호스트 + 18300 (로컬/LAN 무회귀)", () => {
  it("http 페이지 → 페이지 호스트 : 18300 · ws(비암호화)", async () => {
    const c = await loadConfig({}, HTTP_PAGE);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "10.78.66.233",
      port: 18300,
      useSsl: false,
    });
    // 커넥터가 실제로 여는 URL 과 같은 형태(경로 /gameAnvil 은 커넥터가 붙인다)
    expect(c.wsUrl).toBe("ws://10.78.66.233:18300/gameAnvil");
  });

  it("VITE_GA_HOST / VITE_GA_PORT 개별 override 는 폴백을 대체한다", async () => {
    const c = await loadConfig({ VITE_GA_HOST: "192.168.0.113", VITE_GA_PORT: "19300" }, HTTP_PAGE);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "192.168.0.113",
      port: 19300,
      useSsl: false,
    });
  });

  it("SSR(window 미존재)에서도 던지지 않고 127.0.0.1 로 확정된다", async () => {
    const c = await loadConfig({}, null);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "127.0.0.1",
      port: 18300,
      useSsl: false,
    });
  });
});

/**
 * ⚠️ **이 describe 가 이 파일의 존재 이유다.**
 *
 * `docker-compose.yml` 은 `VITE_GA_HOST: ${VITE_GA_HOST:-}`, `Dockerfile` 은
 * `ENV VITE_GA_HOST=${VITE_GA_HOST}` 로 넘긴다 → **값을 안 채워도 번들에 `""` 가 박힌다.**
 * `env.X ?? DEFAULT` 는 `??` 가 null/undefined 만 걸러내므로 `""` 가 폴백을 이겨
 * `host=""` 가 되고 커넥터 `connect()` 가 `ArgumentNullException('host')` 로 죽는다.
 * 즉 "설정을 비워 뒀을 뿐인데 접속이 안 되는" 상태가 된다.
 */
describe("빈 문자열 환경변수는 '미설정'이다 — 폴백을 이기지 못한다", () => {
  it("VITE_GA_HOST='' 가 페이지 호스트 폴백을 덮어쓰지 않는다", async () => {
    const c = await loadConfig({ VITE_GA_HOST: "" }, HTTP_PAGE);
    expect(c.host).toBe("10.78.66.233");
    expect(c.host).not.toBe(""); // 커넥터가 ArgumentNullException 을 던지는 값
  });

  it("VITE_GA_PORT='' 가 18300 폴백을 덮어쓰지 않는다", async () => {
    const c = await loadConfig({ VITE_GA_PORT: "" }, HTTP_PAGE);
    expect(c.port).toBe(18300);
  });

  it("VITE_GA_WS_URL='' 는 override 로 취급되지 않는다", async () => {
    const c = await loadConfig({ VITE_GA_WS_URL: "" }, HTTP_PAGE);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "10.78.66.233",
      port: 18300,
      useSsl: false,
    });
  });

  it("공백뿐인 값도 미설정이며, 유효한 값은 trim 되어 살아남는다", async () => {
    const blank = await loadConfig({ VITE_GA_HOST: "   ", VITE_GA_WS_URL: "  " }, HTTP_PAGE);
    expect(blank.host).toBe("10.78.66.233");

    // 반대 방향(과잉 차단 방지): 앞뒤 공백이 붙은 정상 값은 버려지지 않는다.
    const padded = await loadConfig({ VITE_GA_HOST: "  10.0.0.9  " }, HTTP_PAGE);
    expect(padded.host).toBe("10.0.0.9");
  });

  it("세 변수가 전부 빈 문자열이어도(= 컨테이너 기본값) 접속 가능한 값이 나온다", async () => {
    const c = await loadConfig(
      { VITE_GA_WS_URL: "", VITE_GA_HOST: "", VITE_GA_PORT: "" },
      HTTP_PAGE,
    );
    expect(c.host.length).toBeGreaterThan(0);
    expect(Number.isInteger(c.port) && c.port > 0).toBe(true);
  });
});

describe("VITE_GA_WS_URL 전체 override (HTTPS 배포 경로)", () => {
  it("wss://dongin.kim → host=dongin.kim · port=443 · useSsl=true", async () => {
    const c = await loadConfig({ VITE_GA_WS_URL: "wss://dongin.kim" }, HTTPS_PAGE);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "dongin.kim",
      port: 443,
      useSsl: true,
    });
  });

  it("포트를 명시하면 그 포트를 쓴다 (ws:// 는 useSsl=false)", async () => {
    const c = await loadConfig({ VITE_GA_WS_URL: "ws://10.0.0.5:19000" }, HTTP_PAGE);
    expect({ host: c.host, port: c.port, useSsl: c.useSsl }).toEqual({
      host: "10.0.0.5",
      port: 19000,
      useSsl: false,
    });
  });

  it("포트 없는 ws:// 는 80 으로 채운다 (커넥터가 포트를 반드시 삽입하므로)", async () => {
    const c = await loadConfig({ VITE_GA_WS_URL: "ws://plain.example" }, HTTP_PAGE);
    expect(c.port).toBe(80);
  });

  it("WS_URL 이 있으면 HOST/PORT 개별 override 를 이긴다(우선순위 1)", async () => {
    const c = await loadConfig(
      { VITE_GA_WS_URL: "wss://dongin.kim", VITE_GA_HOST: "should-be-ignored", VITE_GA_PORT: "1" },
      HTTPS_PAGE,
    );
    expect({ host: c.host, port: c.port }).toEqual({ host: "dongin.kim", port: 443 });
  });

  it("경로를 붙이면 무시하되 조용히 넘기지 않고 경고한다(커넥터가 /gameAnvil 을 붙인다)", async () => {
    const spy = spyConsole();
    const c = await loadConfig({ VITE_GA_WS_URL: "wss://dongin.kim/socket" }, HTTPS_PAGE);
    expect(c.host).toBe("dongin.kim");
    expect(c.wsUrl).toBe("wss://dongin.kim:443/gameAnvil"); // 준 경로는 반영되지 않는다
    expect(spy.warn).toHaveBeenCalled();
  });
});

describe("잘못된 값은 폴백하되 반드시 콘솔에 남긴다 (조용한 실패 금지)", () => {
  it("스킴이 https:// 면 폴백 + console.error", async () => {
    const spy = spyConsole();
    const c = await loadConfig({ VITE_GA_WS_URL: "https://dongin.kim" }, HTTPS_PAGE);
    expect(c.host).toBe("dongin.kim"); // 폴백 = 페이지 호스트
    expect(c.port).toBe(18300); // override 가 무효화됐다는 증거(443 이 아니다)
    expect(spy.error).toHaveBeenCalled();
    expect(String(spy.error.mock.calls[0][0])).toContain("VITE_GA_WS_URL");
  });

  it("URL 로 파싱조차 안 되면 폴백 + console.error", async () => {
    const spy = spyConsole();
    const c = await loadConfig({ VITE_GA_WS_URL: "웹소켓주소아님" }, HTTP_PAGE);
    expect({ host: c.host, port: c.port }).toEqual({ host: "10.78.66.233", port: 18300 });
    expect(spy.error).toHaveBeenCalled();
  });

  it.each(["abc", "0", "70000", "18300.5", "-1"])(
    "VITE_GA_PORT=%j 는 유효한 포트가 아니므로 18300 + console.error",
    async (bad) => {
      const spy = spyConsole();
      const c = await loadConfig({ VITE_GA_PORT: bad }, HTTP_PAGE);
      expect(c.port).toBe(18300);
      expect(spy.error).toHaveBeenCalled();
    },
  );

  it("정상 포트는 경고 없이 그대로 통과한다(과잉 차단 방지)", async () => {
    const spy = spyConsole();
    const c = await loadConfig({ VITE_GA_PORT: "65535" }, HTTP_PAGE);
    expect(c.port).toBe(65535);
    expect(spy.error).not.toHaveBeenCalled();
  });
});

describe("HTTPS 페이지 대응", () => {
  it("override 가 없으면 스킴을 페이지에서 파생(wss)하고, 설정하라고 경고한다", async () => {
    const spy = spyConsole();
    const c = await loadConfig({}, HTTPS_PAGE);
    // mixed content 로 100% 차단되던 ws:// 대신 wss:// — 동작하던 구성이 깨질 여지가 없다.
    expect(c.useSsl).toBe(true);
    expect(c.wsUrl.startsWith("wss://")).toBe(true);
    expect(spy.warn).toHaveBeenCalled();
    expect(String(spy.warn.mock.calls[0][0])).toContain("VITE_GA_WS_URL");
  });

  it("http 페이지에서는 그 경고를 띄우지 않는다(개발 콘솔 소음 금지)", async () => {
    const spy = spyConsole();
    await loadConfig({}, HTTP_PAGE);
    expect(spy.warn).not.toHaveBeenCalled();
    expect(spy.error).not.toHaveBeenCalled();
  });
});
