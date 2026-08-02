/**
 * 스플렌더 보드 **치수 회귀 스위트** (브라우저 실측 · 서버 의존 0)
 *
 * ── 왜 있는가 ────────────────────────────────────────────────────────────────
 * jsdom(vitest)은 레이아웃을 계산하지 않는다. 그래서 "카드가 해상도에 맞춰 커진다",
 * "하단 여백이 패딩 수준이다", "하단 액션 바가 T1 카드 버튼을 덮지 않는다" 같은
 * **이 화면의 핵심 성과에 자동 가드가 전혀 없었다.** 누가 되돌려도 유닛 테스트 241개는
 * 전부 초록이다. 이 스위트가 그 갭을 메운다.
 *
 * ── 무엇을 재는가 ────────────────────────────────────────────────────────────
 *  L1 무스크롤            문서·보드 스크롤러 모두 스크롤이 없다
 *  L2 하단 여백           마지막 행 아래 여백이 패딩 수준(≤8px)이다
 *  L3 T1 버튼 가시성      최하단 카드 행의 구매/예약 버튼이 온전히 보이고 hit-test 를 통과한다
 *  L4 액션 바 ON/OFF 불변 토큰 선택으로 하단 액션 바가 켜져도 행 높이·카드 크기·여백·T1 가시성이 그대로다
 *  L5 카드 내부 불변      비용 배지 1~5종이 섞여 있어도 배지·액션 슬롯 y 가 모든 카드에서 단일값이다
 *  L6 타이머 폭 불변      잔여 초가 없음/60/9/5 로 바뀌어도 타이머 영역 폭이 그대로다
 *  L7 카드 스케일         해상도가 커지면 카드도 커진다(과거 실패: 어느 해상도서나 113×151 고정)
 *  L8 예약 칩 불변        내 예약 0↔3 에서도 행 높이·카드 크기가 그대로다
 *  L9 삽화 로드 불변      이미지를 차단해도(=로드 전) 카드 내부 y·크기가 그대로다(아트 통합 대비)
 *  L10 축소 하한 정책     창이 하한보다 낮으면 **클리핑이 아니라 스크롤**된다
 *
 * ── 실행 ────────────────────────────────────────────────────────────────────
 *   pnpm test:layout                 # 전체(기본 3해상도 + 확장)
 *   pnpm test:layout -- --quick      # 사용자 환경 3해상도만
 *   pnpm test:layout -- --only L3,L4 # 특정 불변식만
 *   pnpm test:layout -- --headed     # 창을 띄워서 눈으로 확인
 *   pnpm test:layout -- --shots /tmp/x  # 해상도별 스크린샷 저장
 *   pnpm test:layout -- --json /tmp/m.json  # 원시 실측치 덤프
 *
 * 자체 dev 서버(127.0.0.1:3099)를 띄웠다가 종료한다. GameAnvil(18300)·dev(3001) 미사용.
 * 외부 서버를 쓰려면 LAYOUT_BASE_URL 로 지정한다.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launchChrome, sleep } from "./cdp.mjs";
import { REVERTS, REVERT_NAMES } from "./reverts.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const PORT = Number(process.env.LAYOUT_PORT ?? 3099);
const EXTERNAL_URL = process.env.LAYOUT_BASE_URL ?? null;
const BASE = EXTERNAL_URL ?? `http://127.0.0.1:${PORT}`;

// ── 허용 오차 (근거를 코드에 남긴다) ────────────────────────────────────────
const TOL = {
  /** 서브픽셀 반올림. 1px 미만 차이는 스크롤로 치지 않는다. */
  scroll: 1,
  /** 보드 루트의 `py-1.5` = 6px 이 하단 여백의 구조적 하한. +2px 는 반올림 여유. */
  bottomGap: 8,
  /** "같아야 하는" 치수의 허용 편차. 서브픽셀 레이아웃 반올림 폭. */
  same: 0.5,
  /** 해상도 한 단계 상승 시 카드가 최소 이만큼은 커져야 한다(고정 크기 회귀 탐지). */
  scaleStep: 2,
};

const VIEWPORTS_CORE = [
  [1280, 800], // 노트북 기본
  [1920, 1080], // FHD
  [2000, 1250], // 사용자 환경(스크린샷 원본 해상도)
];
const VIEWPORTS_EXTRA = [
  [1440, 900],
  [2560, 1440],
  [1280, 1600], // 극단 세로 — 카드가 가로를 넘어 잘리지 않아야 한다
];

// ── 인자 ────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const opt = (name, fallback = null) => {
  const i = argv.indexOf(name);
  return i > -1 && argv[i + 1] ? argv[i + 1] : fallback;
};
const QUICK = flag("--quick");
const HEADED = flag("--headed");
const ONLY = (opt("--only") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const SHOTS = opt("--shots");
const JSON_OUT = opt("--json");
/** 가드 검증 모드 — 결함을 주입하고 `expects` 불변식이 실제로 빨개지는지 확인한다 */
const REVERT = opt("--revert");
if (REVERT && REVERT !== "all" && !REVERTS[REVERT]) {
  console.error(`알 수 없는 --revert "${REVERT}". 가능: all, ${REVERT_NAMES.join(", ")}`);
  process.exit(2);
}

/** `--revert all` — 정의된 결함을 하나씩 주입해 전부 빨개지는지 순회 검증한다. */
if (REVERT === "all") {
  const rest = argv.filter((a, i) => a !== "--revert" && argv[i - 1] !== "--revert");
  const summary = [];
  for (const name of REVERT_NAMES) {
    console.log(
      `\n\n════════ 결함 주입 ${summary.length + 1}/${REVERT_NAMES.length}: ${name} ════════`,
    );
    const code = await new Promise((resolve) => {
      const p = spawn(
        process.execPath,
        [fileURLToPath(import.meta.url), ...rest, "--revert", name],
        {
          cwd: ROOT,
          stdio: "inherit",
        },
      );
      p.on("exit", (c) => resolve(c ?? 1));
    });
    summary.push({ name, ok: code === 0 });
  }
  console.log(`\n═════════ 가드 검증 총괄 ═════════`);
  for (const s of summary)
    console.log(
      `  ${s.ok ? "\x1b[32m통과\x1b[0m" : "\x1b[31m실패\x1b[0m"}  ${s.name} — ${REVERTS[s.name].expects.join(", ")}`,
    );
  const bad = summary.filter((s) => !s.ok).length;
  console.log(`\n${summary.length - bad}/${summary.length} 결함이 기대한 불변식에서 잡혔습니다.`);
  process.exit(bad ? 1 : 0);
}

const VIEWPORTS = QUICK ? VIEWPORTS_CORE : [...VIEWPORTS_CORE, ...VIEWPORTS_EXTRA];

// ── 미니 테스트 러너 ────────────────────────────────────────────────────────
const results = [];
const raw = {};
let currentGroup = "";

function group(name) {
  currentGroup = name;
}

function selected(id) {
  return ONLY.length === 0 || ONLY.some((p) => id.startsWith(p));
}

/** fn 은 `{ ok, detail }` 또는 문자열(=실패 사유) 또는 true/false 를 돌려준다 */
function check(id, title, fn) {
  if (!selected(id)) return;
  let ok = false;
  let detail = "";
  try {
    const r = fn();
    if (typeof r === "boolean") ok = r;
    else if (typeof r === "string") {
      ok = false;
      detail = r;
    } else {
      ok = !!r.ok;
      detail = r.detail ?? "";
    }
  } catch (err) {
    ok = false;
    detail = `예외: ${err.message}`;
  }
  results.push({ id, group: currentGroup, title, ok, detail });
  const mark = ok ? "\x1b[32m  PASS\x1b[0m" : "\x1b[31m× FAIL\x1b[0m";
  console.log(`${mark} [${id}] ${currentGroup} ${title}${detail ? ` — ${detail}` : ""}`);
}

const spread = (arr) =>
  arr.length ? Math.round((Math.max(...arr) - Math.min(...arr)) * 100) / 100 : 0;
const uniq = (arr) => [...new Set(arr)];

// ── dev 서버 ────────────────────────────────────────────────────────────────
async function waitForServer(url, timeoutMs = 120000) {
  const t0 = Date.now();
  for (;;) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      /* 기동 대기 */
    }
    if (Date.now() - t0 > timeoutMs) throw new Error(`dev 서버 기동 타임아웃: ${url}`);
    await sleep(400);
  }
}

function startDevServer() {
  const proc = spawn(
    "pnpm",
    [
      "exec",
      "vite",
      "dev",
      "--config",
      "layout-tests/vite.config.ts",
      "--port",
      String(PORT),
      "--strictPort",
    ],
    {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...(REVERT ? { LAYOUT_REVERT: REVERT } : {}) },
    },
  );
  const log = [];
  proc.stdout.on("data", (d) => log.push(String(d)));
  proc.stderr.on("data", (d) => log.push(String(d)));
  proc.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`\n[dev 서버 종료 code=${code}]\n${log.join("")}`);
    }
  });
  return { proc, log };
}

// ── 페이지 부트 스크립트 ────────────────────────────────────────────────────
const PROBE_SRC = readFileSync(join(HERE, "probe.js"), "utf8");
const BOOT = `
// 라우트가 sessionStorage 닉네임으로 자동 부트스트랩하도록 미리 심는다
// (로비에서 타이핑하는 단계를 건너뛰어 측정이 흔들릴 여지를 없앤다).
try { sessionStorage.setItem("splendor:nickname", "레이아웃검증"); } catch (e) {}
${PROBE_SRC}
`;

/**
 * 레이아웃이 안정될 때까지 측정을 반복한다.
 *
 * 흔들리는 이유가 실재한다: ① 진입 애니메이션 `animate-fade-up`(0.5s, translateY) ②
 * 가변 폰트(Inter) 비동기 로드 ③ 하이드레이션 직후의 중간 렌더. 안정 판정을 느슨하게 잡으면
 * **회귀가 아니라 타이밍 때문에 빨개지는** 가드가 되어 신뢰를 잃는다. 그래서 스크롤량까지
 * 포함한 전체 키가 **두 번 연속 동일**할 때만 확정한다.
 */
async function stableMeasure(cdp, { tries = 14, gap = 200 } = {}) {
  const key = (m) =>
    JSON.stringify([
      m.doc,
      m.scroller,
      m.rowHeights,
      m.rowTops,
      m.bottomGap,
      m.cards?.map((c) => [c.w, c.h, c.top, c.costTop, c.actTop]),
    ]);
  let prev = null;
  for (let i = 0; i < tries; i++) {
    const cur = JSON.parse(await cdp.eval("JSON.stringify(window.__probe.measure())"));
    if (prev && key(prev) === key(cur)) return cur;
    prev = cur;
    await sleep(gap);
  }
  return prev;
}

async function loadBoard(cdp, { width, height, scenario = "two-players" }) {
  await cdp.setViewport(width, height);
  await cdp.send("Page.navigate", {
    url: `${BASE}/games/splendor?scenario=${scenario}`,
  });
  await cdp.waitFor("window.__probe && window.__probe.fixtureReady()", {
    label: "픽스처 네트워크 클라이언트 하이드레이션",
  });
  await cdp.waitFor("window.__probe.ready()", { label: "보드 렌더" });
  // 폰트가 늦게 도착하면 텍스트 메트릭이 바뀌어 측정이 흔들린다 → 로드 완료를 기다린다.
  await cdp.eval("document.fonts.ready.then(() => true)", {
    awaitPromise: true,
  });
  // 진입 애니메이션(0.5s) 종료 대기 — translateY 가 rect 를 움직인다.
  await sleep(600);
  return stableMeasure(cdp);
}

// ── 개별 불변식 ─────────────────────────────────────────────────────────────
function checkNoScroll(m) {
  check("L1", "무스크롤(문서·보드 스크롤러)", () => {
    const d = m.doc;
    const s = m.scroller;
    const overflows = [
      ["문서 세로", d.scrollH - d.clientH],
      ["문서 가로", d.scrollW - d.clientW],
      ["보드 세로", s.scrollH - s.clientH],
      ["보드 가로", s.scrollW - s.clientW],
    ].filter(([, v]) => v > TOL.scroll);
    return {
      ok: overflows.length === 0,
      detail: overflows.length
        ? `초과: ${overflows.map(([k, v]) => `${k} +${v}px`).join(", ")}`
        : `여유 0 (doc ${d.scrollH}/${d.clientH}, board ${s.scrollH}/${s.clientH})`,
    };
  });
}

function checkBottomGap(m) {
  check("L2", `하단 여백 ≤ ${TOL.bottomGap}px`, () => ({
    ok: m.bottomGap >= -TOL.scroll && m.bottomGap <= TOL.bottomGap,
    detail: `실측 ${m.bottomGap}px (보드 py=6px 가 구조적 하한)`,
  }));
}

function checkT1Visible(m) {
  check("L3", "T1 행 구매/예약 버튼 완전 가시 + hit-test", () => {
    const t = m.t1;
    if (t.count !== 4) return `최하단 카드 행이 4장이 아님(${t.count}장) — 구조 변경 의심`;
    if (t.buttonCount !== 8) return `T1 버튼 8개가 아님(${t.buttonCount}개)`;
    const bad = t.buttons.filter((b) => !b.inViewport || !b.hitOk);
    if (!bad.length) return { ok: true, detail: `버튼 ${t.buttonCount}개 전부 온전 + 비가림` };
    const first = bad[0];
    const why = !first.inViewport
      ? `뷰포트 밖/잘림 (bottom ${first.rect.bottom} > vp ${m.vp[1]})`
      : `가림: ${first.blockers.map((b) => `${b.tag}.${b.cls}"${b.text}"`).join(" / ")}`;
    return `${bad.length}/${t.buttonCount}개 실패 — [${first.label}] ${why}`;
  });
}

function checkCardInternals(m) {
  check("L5", "카드 내부 y 단일값(비용 배지 개수 무관)", () => {
    if (m.cardCount !== 12) return `공개 카드가 12장이 아님(${m.cardCount}장)`;
    const pips = uniq(m.cards.map((c) => c.pips)).sort((a, b) => a - b);
    // 픽스처 자가검증 — 배지 개수가 섞여 있지 않으면 이 불변식은 아무것도 지키지 못한다.
    if (pips.length < 4 || Math.max(...pips) < 4) {
      return `픽스처 결함: 비용 배지 종류가 ${pips.join("/")} 뿐 — 1~5종이 섞여야 유효한 검증`;
    }
    const overflow = m.cards.filter((c) => c.costOverflow).length;
    const sCost = spread(m.cards.map((c) => c.costTop));
    const sAct = spread(m.cards.map((c) => c.actTop));
    const sHead = spread(m.cards.map((c) => c.headerTop));
    const sCostH = spread(m.cards.map((c) => c.costH));
    const sActH = spread(m.cards.map((c) => c.actH));
    const bad = [
      ["비용 y", sCost],
      ["액션 y", sAct],
      ["헤더 y", sHead],
      ["비용 높이", sCostH],
      ["액션 높이", sActH],
    ].filter(([, v]) => v > TOL.same);
    if (overflow) return `비용 스트립이 가로로 넘쳐 잘린 카드 ${overflow}장`;
    return {
      ok: bad.length === 0,
      detail: bad.length
        ? `편차: ${bad.map(([k, v]) => `${k} ${v}px`).join(", ")} (배지 ${pips.join("/")}종 혼재)`
        : `배지 ${pips.join("/")}종 혼재에도 편차 ≤ ${TOL.same}px (비용 y=${m.cards[0].costTop}, 액션 y=${m.cards[0].actTop})`,
    };
  });
}

/**
 * 높이 체인이 무너지면 카드가 **붕괴**한다(문서화된 실측: 116×155 → 2×3px).
 * 붕괴는 "모든 카드가 똑같이" 작아지므로 카드 간 편차(L5)로도, 무스크롤(L1)로도,
 * 하단 여백(L2)으로도 잡히지 않는다 — 눈에 보이는 참사인데 자동 가드가 없는 구멍이다.
 *
 * 절대값 하한이지만 **판독 가능성**이라는 근거가 있고 실측치(155px)의 65% 수준이라
 * 정상적인 디자인 변경으로는 걸리지 않는다. 붕괴만 잡는 안전망이다.
 */
const FLOOR = { cardH: 100, btnH: 12, gemH: 6 };

function checkNotCollapsed(m) {
  check("L11", "카드·버튼이 판독 가능한 최소 크기 이상(높이 체인 붕괴 탐지)", () => {
    if (!m.cardCount) return "공개 카드를 찾지 못함";
    const c0 = m.cards[0];
    const bad = [
      ["카드 높이", Math.min(...m.cards.map((c) => c.h)), FLOOR.cardH],
      ["버튼 높이", Math.min(...m.cards.map((c) => c.btnH)), FLOOR.btnH],
      ["비용 젬", Math.min(...m.cards.map((c) => c.gemH)), FLOOR.gemH],
    ].filter(([, v, floor]) => v < floor);
    return {
      ok: bad.length === 0,
      detail: bad.length
        ? `붕괴 의심: ${bad.map(([k, v, f]) => `${k} ${v}px < ${f}px`).join(", ")}`
        : `카드 ${c0.w}×${c0.h}, 버튼 ${c0.btnH}px, 젬 ${c0.gemH}px`,
    };
  });
}

/** 액션 바 ON/OFF, 예약 칩 0↔3 등 "상태가 바뀌어도 같아야 한다" 비교의 공통 축 */
function invariantDiff(a, b) {
  const diffs = [];
  const push = (label, x, y) => {
    const d = Math.round(Math.abs(x - y) * 100) / 100;
    if (d > TOL.same) diffs.push(`${label} ${x}→${y} (Δ${d})`);
  };
  if (a.rowHeights.length !== b.rowHeights.length) {
    diffs.push(`행 개수 ${a.rowHeights.length}→${b.rowHeights.length}`);
  } else {
    a.rowHeights.forEach((h, i) => push(`행${i} 높이`, h, b.rowHeights[i]));
    a.rowTops.forEach((t, i) => push(`행${i} top`, t, b.rowTops[i]));
  }
  push("하단여백", a.bottomGap, b.bottomGap);
  if (a.cardCount !== b.cardCount) {
    diffs.push(`카드 수 ${a.cardCount}→${b.cardCount}`);
  } else {
    a.cards.forEach((c, i) => {
      push(`카드${i} 너비`, c.w, b.cards[i].w);
      push(`카드${i} 높이`, c.h, b.cards[i].h);
      push(`카드${i} top`, c.top, b.cards[i].top);
      push(`카드${i} 비용y`, c.costTop, b.cards[i].costTop);
      push(`카드${i} 액션y`, c.actTop, b.cards[i].actTop);
    });
  }
  return diffs;
}

async function checkActionBarInvariance(cdp, base) {
  const clicked = await cdp.eval("JSON.stringify(window.__probe.clickBankTokens(3))");
  const on = await stableMeasure(cdp);
  const cancelled = await cdp.eval("window.__probe.cancelPicks()");
  const off = await stableMeasure(cdp);

  check("L4", "액션 바 ON/OFF 시 레이아웃 불변", () => {
    const info = JSON.parse(clicked);
    if (info.clicked < 1)
      return `뱅크 토큰을 클릭하지 못함(가능 ${info.available}개) — 구조 변경 의심`;
    if (!on.picksActive) return "토큰을 선택했는데 하단 액션 바가 나타나지 않음";
    const diffs = invariantDiff(base, on);
    // 액션 바가 켜진 상태에서도 T1 버튼은 여전히 온전해야 한다(원래 버그의 핵심).
    const t1bad = on.t1.buttons.filter((b) => !b.inViewport || !b.hitOk);
    if (t1bad.length) {
      const f = t1bad[0];
      return `액션 바 ON 에서 T1 버튼 ${t1bad.length}개 가려짐/잘림 — [${f.label}] ${
        f.blockers.map((x) => `${x.tag}"${x.text}"`).join(" / ") || "뷰포트 밖"
      }`;
    }
    return {
      ok: diffs.length === 0,
      detail: diffs.length
        ? diffs.slice(0, 4).join("; ") + (diffs.length > 4 ? ` 외 ${diffs.length - 4}건` : "")
        : `토큰 ${info.clicked}개 선택 → 행·카드·여백·T1 전부 동일`,
    };
  });

  check("L4b", "액션 바 OFF 복귀 시 원상복구", () => {
    if (!cancelled) return "취소 버튼을 찾지 못함";
    const diffs = invariantDiff(base, off);
    return {
      ok: diffs.length === 0,
      detail: diffs.length ? diffs.slice(0, 3).join("; ") : "초기 상태와 완전 동일",
    };
  });
}

async function checkTimerWidth(cdp, base) {
  const samples = [];
  for (const sec of [null, 60, 9, 5]) {
    await cdp.eval(`window.__probe.setRemaining(${sec === null ? "null" : sec})`);
    await sleep(260);
    const m = await cdp.eval("JSON.stringify(window.__probe.measure())").then(JSON.parse);
    samples.push({
      sec,
      timer: m.timer,
      rows: m.rowHeights,
      cards: m.cards.map((c) => c.w),
    });
  }
  // 원상복구
  await cdp.eval("window.__probe.setRemaining(null)");
  await sleep(200);

  check("L6", "잔여 초가 바뀌어도 타이머 영역 폭 불변", () => {
    if (samples.some((s) => !s.timer)) return "타이머 요소([role=timer])를 찾지 못함";
    const texts = samples.map((s) => `${s.sec ?? "없음"}:"${s.timer.text}"`);
    const widths = samples.map((s) => s.timer.box.width);
    const heights = samples.map((s) => s.timer.box.height);
    const rootWidths = samples.map((s) => s.timer.rootBox.width);
    // 2자리↔1자리 전환이 실제로 일어났는지 자가검증(안 바뀌면 이 검사는 무의미)
    const digits = uniq(
      samples.filter((s) => s.sec !== null).map((s) => s.timer.text.replace(/\D/g, "").length),
    );
    if (!digits.includes(1) || !digits.includes(2)) {
      return `자릿수 전환이 관측되지 않음(${texts.join(", ")}) — 검증 불성립`;
    }
    const bad = [
      ["타이머 폭", spread(widths)],
      ["타이머 높이", spread(heights)],
      ["턴 영역 폭", spread(rootWidths)],
    ].filter(([, v]) => v > TOL.same);
    return {
      ok: bad.length === 0,
      detail: bad.length
        ? `${bad.map(([k, v]) => `${k} 편차 ${v}px`).join(", ")} (${texts.join(", ")})`
        : `${texts.join(", ")} 전부 폭 ${widths[0]}px · 턴영역 ${rootWidths[0]}px 고정`,
    };
  });

  check("L6b", "잔여 초 변화가 행 높이·카드 크기에 영향 없음", () => {
    const rowSpread = samples[0].rows.map((_, i) => spread(samples.map((s) => s.rows[i])));
    const cardSpread = samples[0].cards.map((_, i) => spread(samples.map((s) => s.cards[i])));
    const bad = Math.max(...rowSpread, ...cardSpread);
    void base;
    return { ok: bad <= TOL.same, detail: `최대 편차 ${bad}px` };
  });
}

/**
 * 턴 주체가 바뀌어도(내 턴 ↔ 상대 턴) 카드 내부가 밀리지 않아야 한다.
 *
 * 근거 계약(card-view.tsx): "액션 슬롯은 버튼이 없을 때도 **항상 높이를 예약** →
 * 턴이 바뀌어도 비용 배지가 밀리지 않는다". 카드 간 편차(L5)만으로는 이걸 못 잡는다 —
 * 모든 카드가 **똑같이** 밀리면 편차는 0 그대로이기 때문이다. 그래서 상태 간으로 비교한다.
 */
async function checkTurnStateInvariance(cdp, base) {
  const opponent = await cdp.eval(
    `window.__layoutFixture.snapshot().players.find(p => p.userId !== "1001").userId`,
  );
  await cdp.eval(`window.__probe.patch({ currentTurnUserId: ${JSON.stringify(opponent)} })`);
  const notMine = await stableMeasure(cdp);
  await cdp.eval(`window.__probe.patch({ currentTurnUserId: "1001" })`);
  await sleep(200);

  check("L5b", "내 턴 ↔ 상대 턴 전환 시 카드 내부·행 레이아웃 불변", () => {
    const buttons = notMine.t1.buttonCount;
    if (buttons !== 8) {
      return `상대 턴에서 T1 액션 버튼이 ${buttons}개 (항상 렌더 계약 위반 — 슬롯이 비면 카드가 밀린다)`;
    }
    if (notMine.t1.buttons.some((x) => !x.disabled)) {
      return "상대 턴인데 활성 버튼이 있음 (disabled 계약 위반)";
    }
    const diffs = invariantDiff(base, notMine);
    return {
      ok: diffs.length === 0,
      detail: diffs.length
        ? diffs.slice(0, 4).join("; ") + (diffs.length > 4 ? ` 외 ${diffs.length - 4}건` : "")
        : "버튼 8개 렌더+disabled 유지, 카드 내부 y·행 높이 전부 동일",
    };
  });
}

async function checkReservedChips(cdp, base) {
  await cdp.eval(
    `window.__probe.patch({ players: window.__layoutFixture.snapshot().players.map(p => p.userId === "1001" ? { ...p, reservedCardIds: [101, 209, 304] } : p) })`,
  );
  const withChips = await stableMeasure(cdp);
  await cdp.eval(
    `window.__probe.patch({ players: window.__layoutFixture.snapshot().players.map(p => p.userId === "1001" ? { ...p, reservedCardIds: [] } : p) })`,
  );
  await sleep(200);

  check("L8", "내 예약 0↔3 에서 행 높이·카드 크기 불변", () => {
    const diffs = invariantDiff(base, withChips);
    return {
      ok: diffs.length === 0,
      detail: diffs.length ? diffs.slice(0, 3).join("; ") : "예약 칩 3개를 넣어도 전부 동일",
    };
  });
}

async function checkArtLoadShift(cdp, base) {
  // 삽화(포켓몬 아트) 통합 대비 — 이미지가 늦게 도착해도 레이아웃이 흔들리면 안 된다.
  await cdp.send("Network.setBlockedURLs", {
    urls: ["*/pokemon/*", "*.png", "*.jpg", "*.jpeg", "*.webp", "*.avif", "*.gif"],
  });
  await cdp.send("Page.reload", { ignoreCache: true });
  await cdp.waitFor("window.__probe && window.__probe.ready()", {
    label: "이미지 차단 후 보드",
  });
  const blocked = await stableMeasure(cdp);
  await cdp.send("Network.setBlockedURLs", { urls: [] });

  check("L9", "삽화 로드 전/후 layout shift 0", () => {
    const diffs = invariantDiff(base, blocked);
    const imgs = base.cards.reduce((s, c) => s + c.imgs, 0);
    const note =
      imgs === 0 ? "(현재 카드에 <img> 0장 — 아트 통합 전이라 선제 가드)" : `(<img> ${imgs}장)`;
    return {
      ok: diffs.length === 0,
      detail: diffs.length ? diffs.slice(0, 3).join("; ") : `이미지 전면 차단해도 동일 ${note}`,
    };
  });
}

// ── main ────────────────────────────────────────────────────────────────────
let server = null;
let chrome = null;
const t0 = Date.now();

try {
  if (!EXTERNAL_URL) {
    console.log(`▸ dev 서버 기동 (${BASE}, 픽스처 네트워크)…`);
    server = startDevServer();
  }
  await waitForServer(`${BASE}/`);
  console.log("▸ dev 서버 준비 완료");

  chrome = await launchChrome({ headless: !HEADED });
  const cdp = await chrome.openPage("about:blank");
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: BOOT });
  console.log(`▸ Chrome 준비 완료 (headless=${!HEADED})\n`);

  // ── 해상도별 ─────────────────────────────────────────────────────────────
  const byViewport = {};
  for (const [w, h] of VIEWPORTS) {
    group(`${w}×${h}`);
    const base = await loadBoard(cdp, { width: w, height: h });
    byViewport[`${w}x${h}`] = base;
    raw[`${w}x${h}`] = base;

    checkNoScroll(base);
    checkBottomGap(base);
    checkT1Visible(base);
    checkCardInternals(base);
    checkNotCollapsed(base);
    if (selected("L4")) await checkActionBarInvariance(cdp, base);
    if (selected("L5b")) await checkTurnStateInvariance(cdp, base);
    if (selected("L6")) await checkTimerWidth(cdp, base);
    if (selected("L8")) await checkReservedChips(cdp, base);

    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "png",
      });
      writeFileSync(join(SHOTS, `${w}x${h}.png`), Buffer.from(data, "base64"));
    }
  }

  // ── 해상도 간: 카드 스케일 ────────────────────────────────────────────────
  group("해상도 간");
  check("L7", "해상도가 커지면 카드도 커진다", () => {
    // 세로 흡수 레이아웃이므로 "가용 높이" 기준으로 줄 세운다(1280×1600 은 가로 상한이 걸려 제외).
    const ladder = [
      [1280, 800],
      [1440, 900],
      [1920, 1080],
      [2000, 1250],
      [2560, 1440],
    ].filter(([w, h]) => byViewport[`${w}x${h}`]);
    if (ladder.length < 2) return "비교할 해상도가 부족함";
    if (ladder.some(([w, h]) => !byViewport[`${w}x${h}`].cards?.length)) {
      return "일부 해상도에서 공개 카드를 찾지 못함";
    }
    const sizes = ladder.map(([w, h]) => {
      const m = byViewport[`${w}x${h}`];
      return { vp: `${w}×${h}`, w: m.cards[0].w, h: m.cards[0].h };
    });
    const regress = [];
    for (let i = 1; i < sizes.length; i++) {
      if (sizes[i].h < sizes[i - 1].h + TOL.scaleStep) {
        regress.push(`${sizes[i - 1].vp}(${sizes[i - 1].h}) → ${sizes[i].vp}(${sizes[i].h})`);
      }
    }
    const growth = (sizes[sizes.length - 1].h / sizes[0].h).toFixed(2);
    if (regress.length) return `카드가 커지지 않음: ${regress.join(", ")}`;
    return {
      ok: true,
      detail: `${sizes.map((s) => `${s.vp}:${s.w}×${s.h}`).join(" < ")} (최대/최소 ${growth}배)`,
    };
  });

  check("L7b", "카드 내부 치수도 카드와 함께 비례 확대", () => {
    const small = byViewport["1280x800"];
    const large = byViewport["2560x1440"] ?? byViewport["2000x1250"];
    if (!small || !large) return "비교할 해상도가 부족함";
    if (!small.cards?.length || !large.cards?.length) return "공개 카드를 찾지 못함";
    const rs = large.cards[0].w / small.cards[0].w;
    const rCost = large.cards[0].costH / small.cards[0].costH;
    const rAct = large.cards[0].actH / small.cards[0].actH;
    // cqw 기반이면 카드 확대 비율과 내부 슬롯 확대 비율이 같아야 한다(±3%).
    const off = [
      ["비용 슬롯", Math.abs(rCost - rs) / rs],
      ["액션 슬롯", Math.abs(rAct - rs) / rs],
    ].filter(([, d]) => d > 0.03);
    return {
      ok: off.length === 0,
      detail: off.length
        ? `카드 ${rs.toFixed(3)}배인데 ${off.map(([k, d]) => `${k} 편차 ${(d * 100).toFixed(1)}%`).join(", ")}`
        : `카드 ${rs.toFixed(3)}배 · 비용 ${rCost.toFixed(3)}배 · 액션 ${rAct.toFixed(3)}배`,
    };
  });

  // ── 4인 시나리오 ──────────────────────────────────────────────────────────
  if (!QUICK) {
    group("4인 1920×1080");
    const four = await loadBoard(cdp, {
      width: 1920,
      height: 1080,
      scenario: "four-players",
    });
    raw["four-players-1920x1080"] = four;
    checkNoScroll(four);
    checkBottomGap(four);
    checkT1Visible(four);
    checkCardInternals(four);
    checkNotCollapsed(four);
  }

  // ── 삽화 로드 shift (1920×1080) ──────────────────────────────────────────
  if (selected("L9")) {
    group("삽화 로드 1920×1080");
    const base = await loadBoard(cdp, { width: 1920, height: 1080 });
    await checkArtLoadShift(cdp, base);
  }

  // ── 축소 하한 아래 정책 ───────────────────────────────────────────────────
  if (selected("L10")) {
    group("1280×620 (하한 미만)");
    const low = await loadBoard(cdp, { width: 1280, height: 620 });
    raw["1280x620"] = low;
    check("L10", "축소 하한 아래에서는 클리핑이 아니라 스크롤", () => {
      const scrolls = low.scroller.scrollH > low.scroller.clientH + TOL.scroll;
      const t1 = low.t1;
      // 스크롤로 도달 가능해야 한다 = 보드 안에 온전히 들어있다(뷰포트 밖이어도 됨).
      const rowSum = low.rowHeights.reduce((s, x) => s + x, 0);
      const clipped = low.board.height + 1 < rowSum;
      const problems = [];
      if (!scrolls) problems.push(`스크롤이 발생하지 않음(보드가 잘렸을 가능성)`);
      if (clipped) problems.push(`행 합계 ${rowSum}px > 보드 높이 ${low.board.height}px (클리핑)`);
      if (t1.buttonCount !== 8) problems.push(`T1 버튼 ${t1.buttonCount}개(8 기대)`);
      return {
        ok: problems.length === 0,
        detail: problems.length
          ? problems.join("; ")
          : `스크롤 발생(${low.scroller.scrollH} > ${low.scroller.clientH}), T1 버튼 8개 온전 = 클리핑 아님`,
      };
    });
  }

  if (cdp.consoleErrors.length) {
    group("콘솔");
    check("L0", "페이지 예외 없음", () => ({
      ok: false,
      detail: cdp.consoleErrors.slice(0, 3).join(" | "),
    }));
  }
} catch (err) {
  console.error(`\n\x1b[31m치명적 오류:\x1b[0m ${err.stack ?? err.message}`);
  results.push({
    id: "FATAL",
    group: "-",
    title: String(err.message),
    ok: false,
    detail: "",
  });
} finally {
  chrome?.close();
  if (server) {
    server.proc.kill("SIGTERM");
    await sleep(400);
    server.proc.kill("SIGKILL");
  }
}

if (JSON_OUT) {
  mkdirSync(dirname(JSON_OUT), { recursive: true });
  writeFileSync(JSON_OUT, JSON.stringify(raw, null, 2));
  console.log(`\n원시 실측치 → ${JSON_OUT}`);
}

const failed = results.filter((r) => !r.ok);
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(
  `\n─────────────────────────────────────────────\n` +
    `치수 회귀: ${results.length - failed.length}/${results.length} 통과 · ${secs}s`,
);
if (failed.length) {
  console.log(`\n실패 ${failed.length}건:`);
  for (const f of failed) console.log(`  × [${f.id}] ${f.group} ${f.title} — ${f.detail}`);
}

// ── 가드 검증 모드: "빨개져야 할 것이 실제로 빨개졌는가" 를 판정한다 ──────────
if (REVERT) {
  const rule = REVERTS[REVERT];
  const redIds = new Set(failed.map((f) => f.id));
  const missed = rule.expects.filter((id) => !redIds.has(id));
  const extra = [...redIds].filter((id) => !rule.expects.includes(id));
  console.log(
    `\n═════════ 가드 검증 (--revert ${REVERT}) ═════════\n` +
      `주입한 결함: ${rule.description}\n` +
      `빨개져야 할 불변식: ${rule.expects.join(", ")}\n` +
      `실제로 빨개진 것: ${[...redIds].join(", ") || "(없음)"}`,
  );
  if (extra.length) console.log(`부수적으로 함께 빨개진 것: ${extra.join(", ")}`);
  if (missed.length) {
    console.log(
      `\n\x1b[31m가드 검증 실패\x1b[0m — ${missed.join(", ")} 가 결함을 놓쳤습니다.\n` +
        `이 불변식은 가드가 아닙니다. 단정을 강화하거나 결함 주입을 정정하세요.`,
    );
    process.exit(1);
  }
  console.log(
    `\n\x1b[32m가드 검증 통과\x1b[0m — 결함을 주입하면 ${rule.expects.join(", ")} 가 실제로 실패합니다.`,
  );
  process.exit(0);
}

process.exit(failed.length ? 1 : 0);
