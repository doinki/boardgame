/**
 * 프로덕션 SSR 서버 (의존성 0)
 *
 * `vite build` 산출물은
 *   dist/server/server.js  — **fetch 핸들러**(`export default { fetch(request) }`). 스스로 listen 하지 않는다.
 *   dist/client/**         — 정적 에셋
 * 이라서, 이 파일이 Node http 서버로 감싸 정적 파일 + SSR 을 함께 서비스한다.
 *
 * 새 npm 의존성을 추가하지 않는다(프로젝트 원칙). Node 20+ 의 전역 fetch/Request/Response 를 사용한다.
 *
 * 환경변수
 *   PORT        (기본 3000)
 *   HOST        (기본 0.0.0.0)
 *   CLIENT_DIR  (기본 ./dist/client)
 *   SERVER_ENTRY(기본 ./dist/server/server.js)
 *
 * 리버스 프록시(nginx) 뒤에서 동작하므로 `X-Forwarded-Proto` / `X-Forwarded-Host` 를 신뢰해
 * SSR 이 만드는 절대 URL 이 실제 공개 도메인과 일치하게 한다.
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const CLIENT_DIR = resolve(process.env.CLIENT_DIR ?? "./dist/client");
const SERVER_ENTRY = resolve(process.env.SERVER_ENTRY ?? "./dist/server/server.js");

// ⚠️ 상대 경로 import 는 **이 파일 기준**으로 해석되므로, cwd 기준 절대 경로 URL 로 변환한다.
//    (docker/serve.mjs 에서 "./dist/..." 를 그대로 import 하면 docker/dist/... 를 찾아 실패한다)
const serverEntryUrl = pathToFileURL(SERVER_ENTRY).href;
let activeEntryVersion;
let activeFetchHandler;
let pendingEntryVersion;
let pendingEntryLoad;

function getEntryVersion() {
  const st = statSync(SERVER_ENTRY);
  return `${st.mtimeMs}-${st.size}-${st.ino}`;
}

async function loadFetchHandler(version) {
  const entry = await import(`${serverEntryUrl}?v=${encodeURIComponent(version)}`);
  const handler = entry.default?.fetch ?? entry.fetch;
  if (typeof handler !== "function") {
    throw new Error(`SSR 엔트리에서 fetch 핸들러를 찾지 못했습니다: ${SERVER_ENTRY}`);
  }
  return handler;
}

/**
 * `vite build`가 실행 중인 서버의 dist를 제자리에서 교체해도 SSR 매니페스트와
 * dist/client가 서로 다른 빌드 세대에 머물지 않게 한다.
 */
async function getFetchHandler() {
  const version = getEntryVersion();
  if (version === activeEntryVersion && activeFetchHandler) return activeFetchHandler;

  if (version !== pendingEntryVersion) {
    pendingEntryVersion = version;
    pendingEntryLoad = loadFetchHandler(version)
      .then((handler) => {
        activeEntryVersion = version;
        activeFetchHandler = handler;
        console.log(`[serve] SSR 엔트리 로드: ${version}`);
        return handler;
      })
      .catch((error) => {
        // 빌드 도중의 짧은 교체 구간에서 import가 실패했다면 다음 요청에서 재시도한다.
        if (pendingEntryVersion === version) pendingEntryVersion = undefined;
        throw error;
      });
  }

  return pendingEntryLoad;
}

await getFetchHandler();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};

/** 정적 파일이면 직접 응답하고 true 를 반환한다. */
function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false; // 잘못된 인코딩 → SSR 로 넘긴다
  }
  if (decoded === "/" || decoded.endsWith("/")) return false;

  const file = normalize(join(CLIENT_DIR, decoded));
  // 경로 탈출 차단: 반드시 CLIENT_DIR 하위여야 한다
  if (file !== CLIENT_DIR && !file.startsWith(CLIENT_DIR + "/")) return false;
  if (!existsSync(file)) return false;

  let st;
  try {
    st = statSync(file);
  } catch {
    return false;
  }
  if (!st.isFile()) return false;

  // 해시가 붙은 번들/에셋은 불변 캐시, 그 외는 짧게
  const immutable = decoded.startsWith("/assets/") || decoded.startsWith("/pokemon/");
  res.writeHead(200, {
    "content-type": MIME[extname(file).toLowerCase()] ?? "application/octet-stream",
    "content-length": String(st.size),
    "cache-control": immutable
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600, must-revalidate",
    "last-modified": st.mtime.toUTCString(),
  });
  if (req.method === "HEAD") {
    res.end();
    return true;
  }
  createReadStream(file).pipe(res);
  return true;
}

/** Node IncomingMessage → 웹 표준 Request */
function toWebRequest(req) {
  const proto = String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0].trim();
  const host = String(
    req.headers["x-forwarded-host"] ?? req.headers.host ?? `localhost:${PORT}`,
  )
    .split(",")[0]
    .trim();

  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((one) => headers.append(k, one));
    else headers.set(k, String(v));
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(new URL(req.url ?? "/", `${proto}://${host}`), {
    method: req.method,
    headers,
    body: hasBody ? Readable.toWeb(req) : undefined,
    ...(hasBody ? { duplex: "half" } : {}),
  });
}

const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    if (serveStatic(req, res, pathname)) return;

    const fetchHandler = await getFetchHandler();
    const response = await fetchHandler(toWebRequest(req));

    const outHeaders = {};
    response.headers.forEach((value, key) => {
      // set-cookie 는 여러 개일 수 있어 배열로 모은다
      if (key.toLowerCase() === "set-cookie") {
        outHeaders["set-cookie"] = outHeaders["set-cookie"]
          ? [...outHeaders["set-cookie"], value]
          : [value];
      } else {
        outHeaders[key] = value;
      }
    });
    // 해시 에셋 URL이 든 HTML을 재사용하면 다음 배포에서 삭제된 파일을 가리킬 수 있다.
    if (response.headers.get("content-type")?.startsWith("text/html")) {
      outHeaders["cache-control"] = "no-cache";
    }
    res.writeHead(response.status, outHeaders);

    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch (err) {
    console.error("[serve] 요청 처리 실패:", err);
    if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("Internal Server Error");
  }
});

server.listen(PORT, HOST, () => {
  const address = server.address();
  const listeningPort = typeof address === "object" && address ? address.port : PORT;
  console.log(`[serve] listening on http://${HOST}:${listeningPort}  (client=${CLIENT_DIR})`);
});

// 컨테이너 정상 종료(docker stop → SIGTERM)
for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    console.log(`[serve] ${sig} 수신 — 종료합니다`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
