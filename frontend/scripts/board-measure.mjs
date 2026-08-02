/**
 * 스플렌더 보드 레이아웃 실측 하니스 (의존성 0 · 브라우저 MCP 없이도 검증 가능)
 *
 * 왜 필요한가: 이 보드는 "무스크롤·클리핑 없음·상태 전환 시 위치 불변"이 요구사항인데
 * jsdom(vitest)은 레이아웃을 계산하지 않아 유닛 테스트로는 증명할 수 없다. 브라우저 MCP 가
 * 불안정하게 끊기는 환경이라, 설치된 Chrome 을 **CDP(WebSocket) 로 직접** 몰아서
 * 해상도별 실측치를 뽑는다(Node 22+ 내장 WebSocket 사용).
 *
 * 사용법:
 *   node scripts/board-measure.mjs                  # 기본 5해상도 측정
 *   node scripts/board-measure.mjs --shot out.png   # 마지막 해상도 스크린샷도 저장
 * 사전조건: GameAnvil 서버 + `pnpm dev` 실행 중, 2인 방을 만들어 게임이 진행 중이어야 한다
 *           (이 스크립트가 로비→방생성→입장→준비→시작까지 자동으로 진행한다).
 */
import { spawn } from "node:child_process";
import { writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BOARD_URL ?? "http://localhost:3001";
const CHROME =
  process.env.CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SIZES = [
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2000, 1250],
  [2560, 1440],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 최소 CDP 클라이언트 ──────────────────────────────────────────────
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      const p = this.pending.get(msg.id);
      if (p) {
        this.pending.delete(msg.id);
        msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(fnSource, awaitPromise = true) {
    const r = await this.send("Runtime.evaluate", {
      expression: `(${fnSource})()`,
      awaitPromise,
      returnByValue: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "eval failed");
    return r.result.value;
  }
  /** SPA 네비게이션으로 컨텍스트가 갈릴 수 있는 구간용 — 실패를 삼킨다 */
  async tryEval(fnSource, awaitPromise = false) {
    try {
      return await this.eval(fnSource, awaitPromise);
    } catch {
      return null;
    }
  }
  /** 조건이 참이 될 때까지 짧은 eval 로 폴링(네비게이션 경계를 안전하게 넘는다) */
  async waitFor(predicateSource, { timeout = 25000, interval = 400 } = {}) {
    const t0 = Date.now();
    for (;;) {
      const ok = await this.tryEval(`() => { try { return !!(${predicateSource}); } catch { return false; } }`);
      if (ok) return true;
      if (Date.now() - t0 > timeout) return false;
      await sleep(interval);
    }
  }
}

async function openTarget(port, url) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, {
    method: "PUT",
  });
  const t = await res.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok, err) => {
    ws.addEventListener("open", ok, { once: true });
    ws.addEventListener("error", err, { once: true });
  });
  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return cdp;
}

// ── 페이지에서 실행할 스크립트들 ────────────────────────────────────
const LOBBY_SCROLL = `() => { const de=document.documentElement; return { scrollHeight: de.scrollHeight, clientHeight: de.clientHeight, scrollable: de.scrollHeight>de.clientHeight }; }`;

const ENTER_NICK = (nick) => `() => {
  const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
  const i=document.querySelector('input');
  setter.call(i, ${JSON.stringify(nick)}); i.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
}`;
const CLICK = (label) => `() => {
  const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes(${JSON.stringify(label)}) && !x.disabled);
  if (b) { b.click(); return true; } return false;
}`;

const READ_CODE = `() => {
  const code=[...document.querySelectorAll('*')].map(e=>e.textContent)
    .filter(t=>t&&/^[A-Z0-9]{6}$/.test(t.trim())).map(t=>t.trim())[0];
  return { code: code ?? null };
}`;

const FILL_OTP = (code) => `() => {
  const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
  const otp=[...document.querySelectorAll('input')].pop();
  if(!otp) return false;
  otp.focus(); setter.call(otp, ${JSON.stringify(code)});
  otp.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
}`;
const CLICK_DIALOG_ENTER = `() => {
  const dlg=document.querySelector('[role=dialog]')||document.querySelector('[data-slot=dialog-content]');
  const go=dlg&&[...dlg.querySelectorAll('button')].find(b=>b.textContent.trim()==='입장하기'&&!b.disabled);
  if(go){go.click();return true;} return false;
}`;
const CLICK_READY = `() => {
  const sw=document.querySelector('[role=switch]');
  if(sw){sw.click();return true;}
  const b=[...document.querySelectorAll('button')].find(x=>/준비하기/.test(x.textContent));
  if(b){b.click();return true;} return false;
}`;



/** 보드 실측 + (옵션) 액션바/최종라운드 주입 후 불변 비교 */
const MEASURE = `() => {
  const de=document.documentElement;
  const root=document.querySelector('[data-splendor-board]');
  if(!root) return { error:'no board' };
  const rows=[...root.children].filter(c=>!c.hasAttribute('aria-hidden'));
  const cards=[...document.querySelectorAll('.card-lux.group')];
  const info=(c)=>c.querySelector(':scope > div.relative.flex');
  const scroller=root.parentElement;
  const tierRows=[...root.querySelectorAll('.items-stretch.justify-center')];
  const t1=tierRows[tierRows.length-1];
  const btns=t1?[...t1.querySelectorAll('button')]:[];
  const visible=(b)=>{
    const r=b.getBoundingClientRect();
    const el=document.elementFromPoint(Math.round(r.left+r.width/2),Math.round(r.top+r.height/2));
    return r.width>0 && r.height>0 && r.bottom<=de.clientHeight+0.5 && r.top>=0
      && !!el && (el===b||b.contains(el)||el.contains(b));
  };
  const snap = () => ({
    rowHeights: rows.map(c=>Math.round(c.getBoundingClientRect().height)),
    cardWH: [...new Set(cards.map(c=>{const r=c.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height);}))],
    costTop: [...new Set(cards.map(c=>{const r=c.getBoundingClientRect();return +(info(c).children[1].getBoundingClientRect().top-r.top).toFixed(1);}))],
    actTop: [...new Set(cards.map(c=>{const r=c.getBoundingClientRect();return +(info(c).children[2].getBoundingClientRect().top-r.top).toFixed(1);}))],
    bottomGap: Math.round(de.clientHeight - Math.max(...rows.map(c=>c.getBoundingClientRect().bottom))),
  });

  const base = snap();

  // (1) 액션 바 ON 주입
  const lastRow = rows[rows.length-1];
  const panel = lastRow.querySelector(':scope > .card-lux:last-child');
  const oh = panel.innerHTML, oc = panel.className;
  panel.className = oc.replace('bg-card','ring-gold bg-gold-muted/30');
  panel.innerHTML = '<div class="flex min-w-0 flex-1 flex-col gap-1"><span class="text-[10px] leading-none text-muted-foreground">서로 다른 3색</span><div class="flex gap-1"><span class="inline-block size-4"></span><span class="inline-block size-4"></span><span class="inline-block size-4"></span></div></div><button class="shrink-0 h-8 px-3 text-sm">취소</button><button class="shrink-0 h-8 px-3 text-sm">가져오기</button>';
  void document.body.offsetHeight;
  const withActionBar = snap();
  panel.innerHTML = oh; panel.className = oc;

  // (2) 최종 라운드 배지 주입
  const nobleStrip = rows[1].querySelector(':scope > .card-lux');
  const badge = document.createElement('span');
  badge.className = 'ring-gold inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-muted px-2.5 py-1 text-[11px] font-semibold text-gold';
  badge.textContent = '최종 라운드 — 누군가 명성 15점에 도달했습니다';
  nobleStrip.appendChild(badge);
  void document.body.offsetHeight;
  const withFinalRound = snap();
  badge.remove();
  void document.body.offsetHeight;

  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  return {
    vp:[innerWidth,innerHeight],
    pageNoScroll: de.scrollHeight===de.clientHeight && de.scrollWidth===de.clientWidth,
    boardScrolls: scroller.scrollHeight>scroller.clientHeight+1 || scroller.scrollWidth>scroller.clientWidth+1,
    ...base,
    costPips: [...new Set(cards.map(c=>info(c).children[1].children.length))].sort(),
    costOverflow: cards.some(c=>{const k=info(c).children[1];return k.scrollWidth>k.clientWidth+1;}),
    t1AllButtonsVisible: btns.length>0 && btns.every(visible),
    t1ButtonCount: btns.length,
    artSlot: (()=>{const c=cards[0]; const a=c.querySelector(':scope > div[aria-hidden]'); const r=c.getBoundingClientRect(), ar=a.getBoundingClientRect(); return { top:+(ar.top-r.top).toFixed(1), h:Math.round(ar.height) };})(),
    invariant: { actionBarOn: eq(base, withActionBar), finalRound: eq(base, withFinalRound) },
    restoredOk: eq(base, snap()),
  };
}`;

// ── main ────────────────────────────────────────────────────────────
const profile = mkdtempSync(join(tmpdir(), "board-measure-"));
const port = 9333 + Number(process.hrtime.bigint() % 200n);
const chrome = spawn(
  CHROME,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-features=Translate,MediaRouter",
    "--force-device-scale-factor=1",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const results = {};
try {
  // devtools 준비 대기
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) break;
    } catch {
      /* retry */
    }
    await sleep(250);
  }

  const host = await openTarget(port, `${BASE}/`);
  const guest = await openTarget(port, `${BASE}/`);
  const setViewport = (cdp, w, h) =>
    cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });

  await setViewport(host, 1280, 800);
  await setViewport(guest, 1280, 800);
  await host.waitFor("document.querySelector('input')");
  await guest.waitFor("document.querySelector('input')");
  await sleep(3500); // hydration 안정화 (SSR HTML 은 hydration 전에도 input 이 있다)

  // 공용 로비 스크롤 동작(회귀 확인) — 보드 변경이 플랫폼 화면에 영향 없어야 한다
  results.lobbyScroll = await host.eval(LOBBY_SCROLL);

  // 로비 → 스플렌더 입장
  for (const [cdp, nick] of [[host, "측정호스트"], [guest, "측정게스트"]]) {
    // SSR HTML 은 hydration 전에도 input 이 있으므로, "닉네임 입력 → 입장 버튼 활성화" 가
    // 성립할 때까지 재시도한다(하이드레이션 타이밍 의존 제거).
    let entered = false;
    for (let i = 0; i < 25 && !entered; i++) {
      await cdp.tryEval(ENTER_NICK(nick));
      await sleep(900);
      entered = !!(await cdp.tryEval(
        `() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('입장하기')); return !!b && !b.disabled; }`,
      ));
    }
    if (!entered) {
      const dump = await cdp.tryEval(
        `() => ({ inputValue: document.querySelector('input')?.value ?? null, buttons: [...document.querySelectorAll('button')].map(b=>({t:b.textContent.trim().slice(0,10),d:b.disabled})).filter(x=>x.t).slice(0,4), text: document.body.textContent.slice(0,120) })`,
      );
      throw new Error(`${nick}: 닉네임 입력/hydration 실패 — ${JSON.stringify(dump)}`);
    }
    await cdp.tryEval(CLICK("입장하기"));
    const ok = await cdp.waitFor("/플레이 방식/.test(document.body.textContent)", { timeout: 30000 });
    if (!ok) throw new Error(`${nick}: 스플렌더 진입 실패(서버 연결?)`);
  }

  // 방 생성 → 코드 확보
  await host.tryEval(CLICK("방 만들기"));
  if (!(await host.waitFor("/비공개 방/.test(document.body.textContent)"))) throw new Error("방 생성 실패");
  const { code } = await host.eval(READ_CODE);
  if (!code) throw new Error("방 코드 없음");
  results.roomCode = code;

  // 게스트 입장 → 준비
  await guest.tryEval(CLICK("코드로 입장"));
  await guest.waitFor("!!document.querySelector('[role=dialog],[data-slot=dialog-content]')");
  await guest.tryEval(FILL_OTP(code));
  await sleep(600);
  await guest.tryEval(CLICK_DIALOG_ENTER);
  if (!(await guest.waitFor("/비공개 방/.test(document.body.textContent)"))) throw new Error("코드 입장 실패");
  await guest.tryEval(CLICK_READY);
  results.guestReady = await guest.waitFor("/준비 완료/.test(document.body.textContent)");

  // 시작 → 보드 대기
  await host.tryEval(CLICK("게임 시작"));
  const boarded = await host.waitFor("document.querySelectorAll('.card-lux.group').length === 12", { timeout: 30000 });
  if (!boarded) throw new Error("보드 렌더 실패");

  // 해상도별 실측 (+ 액션바/최종라운드 주입 불변 비교)
  for (const [w, h] of SIZES) {
    await setViewport(host, w, h);
    await sleep(800);
    results[`${w}x${h}`] = await host.eval(MEASURE);
  }

  // 축소 하한 아래: 클리핑 대신 스크롤 정책 확인
  await setViewport(host, 1280, 620);
  await sleep(800);
  results["1280x620_belowFloor"] = await host.eval(MEASURE);

  // 스크린샷(옵션)
  const shotIdx = process.argv.indexOf("--shot");
  if (shotIdx > -1 && process.argv[shotIdx + 1]) {
    await setViewport(host, 2000, 1250);
    await sleep(1000);
    const { data } = await host.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(process.argv[shotIdx + 1], Buffer.from(data, "base64"));
    results.screenshot = process.argv[shotIdx + 1];
  }

  console.log(JSON.stringify(results, null, 2));
} finally {
  chrome.kill("SIGKILL");
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}
