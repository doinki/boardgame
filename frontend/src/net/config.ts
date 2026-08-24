/**
 * GameAnvil 접속·서비스 식별자 (contract/constants.md SSOT).
 *
 * ⚠️ 아래 문자열이 서버 @어노테이션 / GameAnvilConfig.json 과 "글자 그대로" 일치해야
 *    로그인/입장/매칭이 조용히 실패하지 않는다.
 *
 * ## 접속 주소 결정 (우선순위)
 *   1. `VITE_GA_WS_URL` — 전체 URL override. 운영(HTTPS/nginx) 경로. 예: `wss://boardgame.dongin.kim`
 *   2. `VITE_GA_HOST` / `VITE_GA_PORT` — 개별 override
 *   3. 폴백 — 페이지를 연 호스트 + 18300, 스킴은 **페이지 프로토콜에서 파생**
 *
 * ## ⚠️ `VITE_*` 는 빌드 타임 치환이다 — 런타임 환경변수로 못 바꾼다
 * Vite 는 번들을 만들 때 `import.meta.env.VITE_*` 를 **리터럴 값으로 인라인**한다.
 * 컨테이너에 환경변수를 넣어도 이미 빌드된 번들은 바뀌지 않는다.
 * → **도메인이 바뀌면 프론트 이미지를 다시 빌드해야 한다**(`docker compose build frontend`).
 * `docker-compose.yml` 이 이 값들을 `environment:` 가 아니라 `build.args:` 로 넘기는 이유가 이것이다.
 *
 * ## 커넥터가 URL 을 만드는 방식 (벤더 dist 실측 — `GameAnvilConnector.connect()`)
 *   `url = `${useSsl ? "wss" : "ws"}://${host}:${port}/gameAnvil``
 * 즉 **경로 `/gameAnvil` 은 커넥터가 붙이고, 포트는 항상 삽입된다.** 그래서 여기서는
 * 전체 URL 을 넘기지 않고 `host`/`port`/`useSsl` 세 값으로 분해해 둔다.
 * 포트 없는 `wss://boardgame.dongin.kim` 은 443 으로 채워져 `wss://boardgame.dongin.kim:443/gameAnvil` 이 되는데,
 * WHATWG URL 이 스킴 기본 포트를 제거하므로(실측: `new URL("wss://a:443/x").href === "wss://a/x"`)
 * 브라우저가 실제로 여는 소켓과 보내는 `Host` 헤더는 **포트 없는 형태와 완전히 동일**하다.
 * nginx 의 `location /gameAnvil` 경로 프록시 구성에 그대로 쓸 수 있다.
 */
const env = import.meta.env as Record<string, string | undefined>;

/**
 * Vite 환경변수 읽기 — **빈 문자열은 "미설정"으로 취급한다.**
 *
 * 이게 없으면 배포에서 터진다: `docker-compose.yml` 은 `VITE_GA_HOST: ${VITE_GA_HOST:-}` 로,
 * `Dockerfile` 은 `ENV VITE_GA_HOST=${VITE_GA_HOST}` 로 넘기기 때문에 **값을 안 채운 변수도
 * 번들에 `""` 로 박힌다.** `env.X ?? DEFAULT` 는 `??` 가 null/undefined 만 걸러내므로
 * `""` 가 폴백을 이겨 `connector.host = ""` 가 되고, 커넥터 `connect()` 가
 * `ArgumentNullException('host')` 를 던진다(벤더 dist 확인).
 */
function envStr(name: string): string | undefined {
  const raw = env[name];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** GameAnvilConfig.json WEB_SOCKET.port */
const DEFAULT_PORT = 18300;

/** ws/wss 스킴 기본 포트 — 커넥터가 포트를 반드시 넣으므로 URL 에 포트가 없으면 여기서 채운다. */
const SCHEME_DEFAULT_PORT: Record<string, number> = { "ws:": 80, "wss:": 443 };

/** 커넥터에 그대로 넣을 접속 3요소. */
interface Endpoint {
  host: string;
  port: number;
  useSsl: boolean;
}

/** 페이지 컨텍스트 — SSR(window 미존재)에서는 undefined. 실접속은 브라우저에서만 발생한다. */
const pageLocation = typeof window !== "undefined" ? window.location : undefined;
const PAGE_IS_HTTPS = pageLocation?.protocol === "https:";

function toPort(value: string | undefined, fallback: number, label: string): number {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 65535) {
    // 조용히 넘기지 않는다 — 커넥터는 port 가 0/NaN 이면 ArgumentNullException 을 던진다.
    console.error(`[GA_CONFIG] ${label} 가 유효한 포트가 아닙니다: ${JSON.stringify(value)} → ${fallback} 사용`);
    return fallback;
  }
  return n;
}

/**
 * `VITE_GA_WS_URL` 파싱. 실패하면 **사유를 남기고** null 을 돌려 폴백 경로로 넘긴다
 * (조용히 삼키지 않는다 — 값이 오타면 콘솔에서 바로 보여야 한다).
 */
function parseWsUrl(raw: string): Endpoint | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    console.error(`[GA_CONFIG] VITE_GA_WS_URL 을 URL 로 파싱할 수 없습니다: ${JSON.stringify(raw)}`);
    return null;
  }
  if (url.protocol !== "ws:" && url.protocol !== "wss:") {
    // 커넥터도 같은 검사를 한다(`/^wss?:\/\//i`). http(s):// 를 넣는 실수가 흔하다.
    console.error(
      `[GA_CONFIG] VITE_GA_WS_URL 의 스킴은 ws:// 또는 wss:// 여야 합니다: ${JSON.stringify(raw)}`,
    );
    return null;
  }
  if (url.pathname !== "" && url.pathname !== "/") {
    // 경로는 커넥터가 "/gameAnvil" 로 고정해 붙이므로 여기서 준 경로는 버려진다.
    console.warn(
      `[GA_CONFIG] VITE_GA_WS_URL 의 경로 "${url.pathname}" 는 무시됩니다 — 커넥터가 "/gameAnvil" 을 붙입니다.`,
    );
  }
  return {
    host: url.hostname,
    port: url.port ? toPort(url.port, SCHEME_DEFAULT_PORT[url.protocol], "VITE_GA_WS_URL 의 포트") : SCHEME_DEFAULT_PORT[url.protocol],
    useSsl: url.protocol === "wss:",
  };
}

/**
 * 폴백 — **로컬/LAN 개발의 편의성이 여기 걸려 있다.**
 * 페이지를 연 호스트로 자동 접속하므로 클라 배포 IP 를 따로 설정할 필요가 없다.
 *   예) http://192.168.0.113:3000 에서 열면 → ws://192.168.0.113:18300
 *
 * 스킴만 **페이지 프로토콜에서 파생**한다(http → ws / https → wss).
 * http 페이지에서는 결과가 종전과 완전히 동일하고(=개발·LAN 무회귀), https 페이지에서만
 * 달라지는데 그 경우 종전의 `ws://` 는 mixed content 로 **100% 차단**되던 값이라
 * 동작하던 구성이 깨질 여지가 없다.
 */
function fallbackEndpoint(): Endpoint {
  return {
    host: envStr("VITE_GA_HOST") ?? pageLocation?.hostname ?? "127.0.0.1",
    port: toPort(envStr("VITE_GA_PORT"), DEFAULT_PORT, "VITE_GA_PORT"),
    useSsl: PAGE_IS_HTTPS,
  };
}

const WS_URL_OVERRIDE = envStr("VITE_GA_WS_URL");
const ENDPOINT: Endpoint = (WS_URL_OVERRIDE ? parseWsUrl(WS_URL_OVERRIDE) : null) ?? fallbackEndpoint();

// HTTPS 페이지에서 override 가 없으면 포트까지는 추측할 수 없다(18300 을 그대로 쓴다).
// 실패 사유가 TLS 핸드셰이크 오류로만 보여 원인 파악이 어려우므로 무엇을 설정해야 하는지 미리 알린다.
if (!WS_URL_OVERRIDE && PAGE_IS_HTTPS) {
  console.warn(
    `[GA_CONFIG] HTTPS 페이지인데 VITE_GA_WS_URL 이 설정되지 않았습니다 — ${ENDPOINT.host}:${ENDPOINT.port} 로 wss 접속을 시도합니다.\n` +
      `  운영에서는 .env 에 VITE_GA_WS_URL=wss://<도메인> 을 넣고 프론트 이미지를 다시 빌드하세요(VITE_* 는 빌드 타임 치환).`,
  );
}

export const GA_CONFIG = {
  host: ENDPOINT.host,
  port: ENDPOINT.port,
  /** 커넥터가 ws:// 대신 wss:// 로 붙을지 여부. `GameAnvilConnector.useSsl` 에 그대로 대입한다. */
  useSsl: ENDPOINT.useSsl,
  /** 진단·로그 표시용. 커넥터가 host/port/useSsl 로 만드는 URL 과 같은 값이다(경로 포함). */
  wsUrl: `${ENDPOINT.useSsl ? "wss" : "ws"}://${ENDPOINT.host}:${ENDPOINT.port}/gameAnvil`,

  // 서비스 식별자 (constants.md)
  serviceName: "SplendorGame",
  serviceId: 1,
  subId: 1, // [1,127] — 단일 게임 클라는 1 고정

  userType: "SplendorUser",
  roomType: "SplendorRoom",
  channelId: "", // 채널 미사용(빈 문자열 통일)

  matchingGroup: "SplendorPublic",
  matchingUserCategory: "", // USER_CATEGORY_DEFAULT

  maxPlayers: 4, // 스플렌더 상한
  minPlayers: 2,
} as const;

/** 로컬 개발용 목 네트워크 클라이언트 강제 사용 여부 (VITE_GA_MOCK=1) */
export const USE_MOCK_NET = env.VITE_GA_MOCK === "1" || env.VITE_GA_MOCK === "true";
