/**
 * 최소 CDP(Chrome DevTools Protocol) 클라이언트 — 의존성 0.
 *
 * 왜 Playwright 가 아닌가: ① 이 저장소는 클라 개발 에이전트가 `package.json`/lock 을
 * 동시에 편집하는 환경이라 lockfile churn 을 만들지 않는 편이 안전하고 ② 브라우저 바이너리
 * 내려받기(≈130MB) 없이 **사용자가 실제로 쓰는 Chrome** 을 그대로 몰 수 있으며
 * ③ 같은 방식의 선례(`scripts/board-measure.mjs`)가 이미 이 저장소에서 검증됐다.
 * Node 22+ 내장 WebSocket 만 사용한다.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method === "Runtime.exceptionThrown") {
        const d = msg.params?.exceptionDetails;
        this.consoleErrors.push(d?.exception?.description ?? d?.text ?? "unknown exception");
        return;
      }
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`CDP timeout: ${method}`));
      }, 30000);
    });
  }

  /** 페이지 컨텍스트에서 표현식 평가 후 값 반환 */
  async eval(expression, { awaitPromise = false } = {}) {
    const r = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(
        r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? "eval failed",
      );
    }
    return r.result.value;
  }

  async tryEval(expression) {
    try {
      return await this.eval(expression);
    } catch {
      return null;
    }
  }

  /** 조건이 참이 될 때까지 폴링(네비게이션 경계를 안전하게 넘는다) */
  async waitFor(expression, { timeout = 30000, interval = 250, label = expression } = {}) {
    const t0 = Date.now();
    for (;;) {
      const ok = await this.tryEval(
        `(() => { try { return !!(${expression}); } catch { return false; } })()`,
      );
      if (ok) return true;
      if (Date.now() - t0 > timeout) throw new Error(`waitFor 타임아웃(${timeout}ms): ${label}`);
      await sleep(interval);
    }
  }

  setViewport(width, height) {
    return this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
  }
}

export async function launchChrome({ headless = true } = {}) {
  const bin =
    process.env.CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const profile = mkdtempSync(join(tmpdir(), "splendor-layout-"));
  // 포트 고정 대신 임시 포트 — 병렬 실행/잔여 프로세스와 충돌하지 않는다.
  const port = 9500 + Number(process.hrtime.bigint() % 400n);
  const proc = spawn(
    bin,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      ...(headless ? ["--headless=new"] : []),
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-features=Translate,MediaRouter,BackForwardCache",
      "--force-device-scale-factor=1",
      "--hide-scrollbars=false",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) break;
    } catch {
      /* 기동 대기 */
    }
    await sleep(250);
    if (i === 79) throw new Error("Chrome DevTools 엔드포인트 기동 실패");
  }

  return {
    port,
    async openPage(url) {
      const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, {
        method: "PUT",
      });
      const target = await res.json();
      const ws = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((ok, err) => {
        ws.addEventListener("open", ok, { once: true });
        ws.addEventListener("error", err, { once: true });
      });
      const cdp = new Cdp(ws);
      await cdp.send("Page.enable");
      await cdp.send("Runtime.enable");
      await cdp.send("Network.enable");
      return cdp;
    },
    close() {
      proc.kill("SIGKILL");
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    },
  };
}
