/**
 * PokeAPI 취득 계층 — 빌드타임 전용.
 *
 * 런타임에는 절대 호출되지 않는다. 이 프로젝트는 "자체완결(런타임 외부 CDN 의존 0)" 제약이
 * 있고 LAN 오프라인 실행을 지원해야 하므로, PokeAPI 접근은 설치/빌드 시 1회만 수행하고
 * 결과를 로컬에 캐시·저장한다.
 *
 * 예의 있는 접근:
 *  - 동시성 CONCURRENCY(기본 5)로 제한, 요청 사이 REQUEST_SPACING_MS 간격
 *  - 429/5xx/네트워크 오류는 지수 백오프로 재시도(Retry-After 헤더 우선)
 *  - User-Agent 로 프로젝트를 식별
 *
 * 캐시: pokeapi-cache.json (트림된 필드만). 존재하면 네트워크를 타지 않는다.
 */
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const CACHE_FILE = resolve(here, "pokeapi-cache.json");
/** 캐시 스키마 버전 — 올리면 기존 캐시를 무시하고 재취득한다. */
const CACHE_SCHEMA = 2;

const API = "https://pokeapi.co/api/v2";
const UA = "board-splendor-toy/1.0 (internal, non-commercial; build-time asset fetch)";

/** 세대 경계(전국도감 번호). 1·2세대 우선, 부족분만 3세대 보충. */
export const GEN_RANGES = [
  { gen: 1, from: 1, to: 151 },
  { gen: 2, from: 152, to: 251 },
  { gen: 3, from: 252, to: 386 },
];
export const MAX_DEX = 386;

const CONCURRENCY = 5;
const REQUEST_SPACING_MS = 120;
const MAX_RETRY = 4;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 순차 간격을 보장하는 전역 게이트 — 동시성 안에서도 요청이 뭉치지 않게 한다. */
let nextSlot = 0;
async function politeGate() {
  const now = Date.now();
  const at = Math.max(now, nextSlot);
  nextSlot = at + REQUEST_SPACING_MS;
  if (at > now) await sleep(at - now);
}

/** 재시도해도 의미가 없는 응답(404 등) — 즉시 포기해서 서버를 두 번 두드리지 않는다. */
class NonRetryableError extends Error {}

/** 재시도 백오프가 붙은 fetch. 4xx(429 제외)는 재시도 없이 즉시 실패로 본다. */
export async function politeFetch(url, { as = "json" } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= MAX_RETRY; attempt++) {
    await politeGate();
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (res.ok) return as === "buffer" ? Buffer.from(await res.arrayBuffer()) : await res.json();
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable) throw new NonRetryableError(`HTTP ${res.status} ${url}`);
      const retryAfter = Number(res.headers.get("retry-after"));
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt;
      lastErr = new Error(`HTTP ${res.status} ${url}`);
      if (attempt < MAX_RETRY) await sleep(waitMs);
    } catch (err) {
      // 위에서 던진 non-retryable 은 이 catch 가 삼키지 않도록 즉시 재던진다.
      if (err instanceof NonRetryableError) throw err;
      lastErr = err;
      if (attempt < MAX_RETRY) await sleep(500 * 2 ** attempt);
    }
  }
  throw lastErr;
}

/** 소규모 동시성 워커 풀. 실패는 개별 항목으로 수집해 부분 성공을 허용한다. */
export async function pool(items, worker, { concurrency = CONCURRENCY, onProgress } = {}) {
  const results = new Array(items.length);
  const failures = [];
  let cursor = 0;
  let done = 0;
  const run = async () => {
    for (;;) {
      const i = cursor++;
      if (i >= items.length) return;
      try {
        results[i] = await worker(items[i], i);
      } catch (err) {
        results[i] = undefined;
        failures.push({ item: items[i], error: err?.message ?? String(err) });
      }
      done++;
      if (onProgress) onProgress(done, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run));
  return { results, failures };
}

function genOf(dex) {
  const found = GEN_RANGES.find((g) => dex >= g.from && dex <= g.to);
  return found ? found.gen : 0;
}

/** "generation-ii" → 2 */
const GEN_WORD = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };
function genFromName(name) {
  return GEN_WORD[String(name).replace("generation-", "")] ?? 0;
}

/**
 * 1~3세대 포켓몬의 필요 필드만 트림해 반환.
 * /pokemon/{id}         → types, base stat total  (기본 폼만 — 지역폼/메가는 별도 id 라 여기 안 들어온다)
 * /pokemon-species/{id} → 한국어명, generation, 전설/환상/베이비, evolution_chain
 */
async function fetchOne(dex) {
  const [mon, species] = await Promise.all([
    politeFetch(`${API}/pokemon/${dex}`),
    politeFetch(`${API}/pokemon-species/${dex}`),
  ]);
  const ko = species.names.find((n) => n.language?.name === "ko")?.name;
  const en = species.names.find((n) => n.language?.name === "en")?.name ?? mon.name;
  const chainUrl = species.evolution_chain?.url ?? "";
  const chainId = Number(chainUrl.replace(/\/$/, "").split("/").pop()) || 0;
  return {
    dex,
    // 세대는 API 의 pokemon-species.generation 으로 판정한다(도감 대역 추정 금지).
    gen: genFromName(species.generation?.name),
    genFromDexRange: genOf(dex),
    slug: mon.name,
    speciesName: species.name,
    nameEn: en,
    nameKo: ko ?? en,
    types: mon.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    bst: mon.stats.reduce((s, st) => s + st.base_stat, 0),
    isLegendary: Boolean(species.is_legendary),
    isMythical: Boolean(species.is_mythical),
    isBaby: Boolean(species.is_baby),
    chainId,
  };
}

/**
 * /evolution-chain/{id} 의 트리를 (종족명 → 단계·부모) 로 평탄화한다.
 * 루트=1단계, 자식=2단계, 손자=3단계. 분기(이브이 등)도 그대로 보존한다.
 */
async function fetchChain(chainId) {
  const data = await politeFetch(`${API}/evolution-chain/${chainId}`);
  const nodes = [];
  const walk = (node, stage, parent) => {
    nodes.push({ speciesName: node.species.name, stage, parent });
    for (const child of node.evolves_to) walk(child, stage + 1, node.species.name);
  };
  walk(data.chain, 1, null);
  return { chainId, nodes };
}

/** 캐시를 읽거나(있으면) PokeAPI 에서 받아 캐시를 만든다. 반환: { pokemon, chains }. */
export async function loadPokedex({ refresh = false, log = console.log } = {}) {
  if (!refresh && existsSync(CACHE_FILE)) {
    const cached = JSON.parse(await readFile(CACHE_FILE, "utf8"));
    if (cached.schema === CACHE_SCHEMA) {
      log(
        `[pokeapi] 캐시 사용: ${CACHE_FILE} (${cached.pokemon.length}종, ` +
          `진화라인 ${cached.chains.length}개, fetchedAt=${cached.fetchedAt})`,
      );
      return cached;
    }
    log(`[pokeapi] 캐시 스키마 불일치(${cached.schema ?? "없음"} → ${CACHE_SCHEMA}) — 재취득합니다.`);
  }
  const dexes = Array.from({ length: MAX_DEX }, (_, i) => i + 1);
  log(`[pokeapi] ${API} 에서 1~${MAX_DEX}번 메타데이터 취득 (동시성 ${CONCURRENCY}, 간격 ${REQUEST_SPACING_MS}ms)`);
  const { results, failures } = await pool(dexes, fetchOne, {
    onProgress: (d, t) => {
      if (d % 50 === 0 || d === t) log(`[pokeapi]   ${d}/${t}`);
    },
  });
  const pokemon = results.filter(Boolean).sort((a, b) => a.dex - b.dex);
  if (failures.length) {
    log(`[pokeapi] 실패 ${failures.length}건:`);
    for (const f of failures) log(`[pokeapi]   dex=${f.item} ${f.error}`);
  }
  if (pokemon.length < MAX_DEX) {
    throw new Error(
      `포켓몬 메타데이터가 불완전합니다(${pokemon.length}/${MAX_DEX}). ` +
        `배정이 결정적이지 않게 되므로 중단합니다. 네트워크 확인 후 재실행하세요.`,
    );
  }
  const chainIds = [...new Set(pokemon.map((p) => p.chainId).filter(Boolean))].sort((a, b) => a - b);
  log(`[pokeapi] 진화 라인 ${chainIds.length}개 취득`);
  const { results: chainResults, failures: chainFailures } = await pool(chainIds, fetchChain, {
    onProgress: (d, t) => {
      if (d % 50 === 0 || d === t) log(`[pokeapi]   chain ${d}/${t}`);
    },
  });
  if (chainFailures.length) {
    log(`[pokeapi] 진화 라인 실패 ${chainFailures.length}건:`);
    for (const f of chainFailures) log(`[pokeapi]   chain=${f.item} ${f.error}`);
    throw new Error(
      `진화 라인 취득이 불완전합니다(${chainFailures.length}건 실패). ` +
        `진화 단계로 티어를 정하므로 중단합니다. 재실행하세요.`,
    );
  }
  const chains = chainResults.filter(Boolean).sort((a, b) => a.chainId - b.chainId);

  await writeFile(
    CACHE_FILE,
    JSON.stringify(
      { schema: CACHE_SCHEMA, source: API, fetchedAt: new Date().toISOString(), maxDex: MAX_DEX, pokemon, chains },
      null,
      2,
    ) + "\n",
  );
  log(`[pokeapi] 캐시 기록: ${CACHE_FILE} (${pokemon.length}종, 진화라인 ${chains.length}개)`);
  return { pokemon, chains };
}
