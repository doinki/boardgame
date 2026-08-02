import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), "diag3-"));
const port = 9557;
const chrome = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--headless=new",
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break;
    } catch {}
    await sleep(250);
  }
  const t = await (
    await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent("http://localhost:3001/")}`, {
      method: "PUT",
    })
  ).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
  let id = 0;
  const pend = new Map();
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    const p = pend.get(m.id);
    if (p) {
      pend.delete(m.id);
      p(m);
    }
  });
  const send = (method, params = {}) => {
    const i = ++id;
    ws.send(JSON.stringify({ id: i, method, params }));
    return new Promise((r) => pend.set(i, r));
  };
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(5000);
  const ev = async (fn) => {
    const r = await send("Runtime.evaluate", {
      expression: `(${fn})()`,
      returnByValue: true,
      awaitPromise: true,
    });
    return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r;
  };

  console.log("btns:", JSON.stringify(await ev(() => [...document.querySelectorAll("button")].map((b) => ({ t: b.textContent.trim().slice(0, 12), d: b.disabled })).filter((x) => x.t))));
  console.log("fill:", await ev(() => {
    const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    const i = document.querySelector("input");
    if (!i) return "no input";
    s.call(i, "테스트");
    i.dispatchEvent(new Event("input", { bubbles: true }));
    return i.value;
  }));
  await sleep(1500);
  console.log("after:", JSON.stringify(await ev(() => [...document.querySelectorAll("button")].map((b) => ({ t: b.textContent.trim().slice(0, 12), d: b.disabled })).filter((x) => x.t))));
  console.log("counter:", await ev(() => document.body.textContent.match(/\d+\/16/)?.[0] ?? null));
  console.log("consoleErrors:", await ev(() => (window.__errs ?? []).slice(0, 3)));
} finally {
  chrome.kill("SIGKILL");
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
}
