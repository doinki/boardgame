/**
 * 포켓몬 테마 에셋 조달 + 매핑 생성 파이프라인 (빌드타임 1회 실행).
 *
 * 실행: pnpm gen:pokemon            (캐시 사용, 없는 이미지만 내려받음 — 멱등)
 *       pnpm gen:pokemon --refresh  (PokeAPI 메타데이터 캐시까지 재취득)
 *       pnpm gen:pokemon --no-images(매핑 TS 만 재생성)
 *       pnpm gen:pokemon --force    (이미 있는 이미지도 다시 내려받음)
 *
 * 산출물:
 *   src/games/splendor/pokemon-mapping.gen.ts  (커밋 대상 — 코드가 import 한다)
 *   public/pokemon/art/NNN.png                 (gitignore — 재생성 가능)
 *   public/pokemon/sprite/NNN.png              (gitignore — 재생성 가능)
 *   public/pokemon/ATTRIBUTION.md              (커밋 대상 — IP 표기)
 *
 * 런타임에 PokeAPI 를 호출하지 않는다. 게임은 위 로컬 파일만 참조한다.
 */
import { mkdir, writeFile, stat, readdir, readFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadPokedex, politeFetch, pool } from "./pokeapi.mjs";
import {
  parseCardData,
  buildLines,
  selectLines,
  assignCards,
  assignNobles,
  colorOf,
  COLOR_ORDER,
  COLOR_TYPES,
  COLOR_PICK_ORDER,
  TARGET,
  GOLD_TYPE,
  GOLD_DEX,
  NOBLE_DEXES,
} from "./rules.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FRONTEND = resolve(here, "../..");
const OUT_TS = resolve(FRONTEND, "src/games/splendor/pokemon-mapping.gen.ts");
const ASSET_DIR = resolve(FRONTEND, "public/pokemon");

const argv = process.argv.slice(2);
const OPT = {
  refresh: argv.includes("--refresh"),
  images: !argv.includes("--no-images"),
  force: argv.includes("--force"),
};

/** UI 색 이름(white..black) → 클라이언트 GemColorName. src/store/types.ts 의 어휘에 맞춘다. */
const COLOR_TO_GEM = { white: "diamond", blue: "sapphire", green: "emerald", red: "ruby", black: "onyx" };

const SPRITES_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";
/**
 * 이미지 종류 선택:
 *  - art: official-artwork(475x475). 카드가 커진 상태라 96px 픽셀 스프라이트는 확대 시 뭉개진다.
 *          카드 삽화·귀족 타일·배경(저투명도 확대)에 쓴다. 장당 평균 ~150KB.
 *  - sprite: 픽셀 스프라이트(96x96). 토큰/보너스 칩처럼 작게 쓰는 자리용. 장당 ~1KB로 사실상 무료.
 * 리사이즈 의존성(sharp 등)을 추가하지 않기로 했으므로 원본을 그대로 저장하고, 표시 크기는 CSS 가 정한다.
 */
const IMAGE_KINDS = [
  { key: "art", dir: "art", url: (dex) => `${SPRITES_BASE}/other/official-artwork/${dex}.png` },
  { key: "sprite", dir: "sprite", url: (dex) => `${SPRITES_BASE}/${dex}.png` },
];

const pad = (dex) => String(dex).padStart(3, "0");
const publicPath = (kind, dex) => `/pokemon/${kind}/${pad(dex)}.png`;

async function dirBytes(dir) {
  if (!existsSync(dir)) return { bytes: 0, files: 0 };
  let bytes = 0;
  let files = 0;
  for (const name of await readdir(dir)) {
    const s = await stat(resolve(dir, name));
    if (s.isFile()) {
      bytes += s.size;
      files++;
    }
  }
  return { bytes, files };
}
const mb = (b) => (b / 1024 / 1024).toFixed(2);

/** 이미지 취득 — 이미 있으면 건너뛴다(멱등). 실패는 수집해 부분 성공을 허용. */
async function fetchImages(dexes) {
  const jobs = [];
  for (const kind of IMAGE_KINDS) {
    await mkdir(resolve(ASSET_DIR, kind.dir), { recursive: true });
    for (const dex of dexes) {
      jobs.push({ kind, dex, dest: resolve(ASSET_DIR, kind.dir, `${pad(dex)}.png`) });
    }
  }
  const todo = OPT.force ? jobs : jobs.filter((j) => !existsSync(j.dest));
  console.log(
    `[images] 대상 ${jobs.length}개 중 ${todo.length}개 취득 필요` +
      `${jobs.length - todo.length ? ` (${jobs.length - todo.length}개는 이미 존재 → 건너뜀)` : ""}`,
  );
  if (!todo.length) return { failures: [] };
  console.log(`[images] 출처: ${SPRITES_BASE}/... (PokeAPI/sprites)`);

  const { failures } = await pool(
    todo,
    async (job) => {
      const url = job.kind.url(job.dex);
      const buf = await politeFetch(url, { as: "buffer" });
      await writeFile(job.dest, buf);
      console.log(`[images]   + ${job.kind.dir}/${pad(job.dex)}.png  ${(buf.length / 1024).toFixed(0)}KB  ← ${url}`);
      return true;
    },
    { concurrency: 5 },
  );
  if (failures.length) {
    console.log(`[images] 실패 ${failures.length}건 (부분 성공 — 재실행하면 실패분만 다시 시도):`);
    for (const f of failures) console.log(`[images]   ! ${f.item.kind.dir}/${pad(f.item.dex)}.png ${f.error}`);
  }
  return { failures };
}

/**
 * 배정에 쓰이지 않는 이미지를 지운다.
 * 배정 규칙이 바뀌면 대상 포켓몬이 달라져 옛 파일이 남는데, 그대로 두면 용량 보고가 틀리고
 * 재실행 결과가 "현재 매핑과 정확히 일치"하지 않게 된다(멱등성 훼손).
 */
async function pruneImages(keepDexes) {
  const keep = new Set(keepDexes.map(pad));
  let removed = 0;
  let bytes = 0;
  for (const kind of IMAGE_KINDS) {
    const dir = resolve(ASSET_DIR, kind.dir);
    if (!existsSync(dir)) continue;
    for (const name of await readdir(dir)) {
      if (!name.endsWith(".png") || keep.has(name.replace(".png", ""))) continue;
      const p = resolve(dir, name);
      bytes += (await stat(p)).size;
      await unlink(p);
      removed++;
      console.log(`[images]   - ${kind.dir}/${name} (현재 배정에 없음)`);
    }
  }
  if (removed) console.log(`[images] 미사용 이미지 ${removed}개 삭제 (${mb(bytes)} MB 회수)`);
  return removed;
}

/**
 * 각 포켓몬의 진화 라인 정보(단계·라인 구성)를 dex 기준으로 모은다.
 * 카드 주석과 생성 TS 의 stage 필드에 쓰인다.
 */
function buildLineInfo(selection) {
  const info = new Map();
  for (const color of COLOR_ORDER) {
    const s = selection[color];
    const put = (line, usedMembers, kind) => {
      const lineKo = line.members.map((m) => m.nameKo);
      usedMembers.forEach(([mon, stage]) => info.set(mon.dex, { stage, lineKo, lineLen: line.len, kind, color }));
    };
    for (const l of s.three) put(l, l.members.map((m, i) => [m, i + 1]), "3단");
    for (const l of s.two) put(l, l.members.map((m, i) => [m, i + 1]), "2단");
    for (const l of s.promoted) put(l, [[l.members[0], 1], [l.members[1], 2]], "2단→T3승격");
    for (const l of s.singles) put(l, [[l.members[0], 1]], "단일");
    for (const l of s.baseOnly) put(l, [[l.members[0], 1]], "기본형만");
  }
  return info;
}

function tsLiteral(v) {
  return JSON.stringify(v);
}

/** 매핑 TS 생성. 손으로 고치는 파일이 아님을 헤더에 명시한다. */
function renderMappingTs({ cards, nobles, cardAssign, nobleAssign, pokemon, selection, lineInfo, fetchedAt }) {
  const byDex = new Map(pokemon.map((p) => [p.dex, p]));
  const gold = byDex.get(GOLD_DEX);

  const entry = (p, stage) =>
    `{ dex: ${p.dex}, nameEn: ${tsLiteral(p.nameEn)}, nameKo: ${tsLiteral(p.nameKo)}, ` +
    `types: ${tsLiteral(p.types)}, bst: ${p.bst}, gen: ${p.gen}, stage: ${stage}, ` +
    `art: ${tsLiteral(publicPath("art", p.dex))}, sprite: ${tsLiteral(publicPath("sprite", p.dex))} }`;

  const cardLines = [...cards]
    .sort((a, b) => a.cardId - b.cardId)
    .map((c) => {
      const p = cardAssign.get(c.cardId);
      const li = lineInfo.get(p.dex);
      return (
        `  ${c.cardId}: ${entry(p, li.stage)}, ` +
        `// tier${c.tier} ${c.bonus} pv${c.prestige} — ${li.lineKo.join("→")} ${li.stage}단계(${li.kind})`
      );
    });

  const nobleLines = [...nobles]
    .sort((a, b) => a.nobleId - b.nobleId)
    .map((n) => {
      const p = nobleAssign.get(n.nobleId);
      const req = COLOR_ORDER.filter((k) => n.requirement[k] > 0)
        .map((k) => `${k}${n.requirement[k]}`)
        .join("+");
      return `  ${n.nobleId}: ${entry(p, 1)}, // ${req} — ${p.gen}세대 전설`;
    });

  const typeLines = COLOR_ORDER.map((color) => {
    const mons = [1, 2, 3].flatMap((t) => selection[color].tiers[t]);
    const counts = {};
    for (const m of mons) counts[m.types[0]] = (counts[m.types[0]] ?? 0) + 1;
    const used = COLOR_TYPES[color].filter((t) => counts[t]).map((t) => `${t}×${counts[t]}`);
    return (
      `  ${COLOR_TO_GEM[color]}: { color: ${tsLiteral(color)}, primaryType: ${tsLiteral(COLOR_TYPES[color][0])}, ` +
      `allowedTypes: ${tsLiteral(COLOR_TYPES[color])} }, // ${used.join(", ")}`
    );
  });

  return `/* eslint-disable */
/**
 * 자동 생성 파일 — 직접 수정하지 마세요.
 *
 * 생성기: frontend/scripts/pokemon/index.mjs  (\`pnpm gen:pokemon\`)
 * 입력  : server/src/main/java/com/nhn/boardgame/splendor/game/CardData.java (카드 SSOT)
 *         frontend/scripts/pokemon/pokeapi-cache.json (PokeAPI 메타데이터 캐시, fetchedAt=${fetchedAt})
 * 규칙  : frontend/scripts/pokemon/rules.mjs — 난수 없음. 같은 입력 → 같은 출력.
 *
 * 티어 = 진화 단계. 같은 진화 라인이 T1(기본형)→T2(중간형)→T3(최종형) 에 걸쳐 배치된다
 * (예: 이상해씨 T1 → 이상해풀 T2 → 이상해꽃 T3). 라인은 색(타입)을 넘나들지 않는다.
 *
 * 포켓몬은 순수 표현(presentation) 레이어다. 카드의 tier/bonus/prestige/cost 와 게임 밸런스에는
 * 아무 영향이 없으며, 서버가 보내는 CardInfo/NobleInfo 가 항상 진실이다. 이 파일은 "그 카드를
 * 어떤 그림으로 보여줄지"만 정한다.
 *
 * 이미지 저작권: public/pokemon/ATTRIBUTION.md 참조.
 */
import type { GemColorName } from "@/store/types";

/** 포켓몬 한 마리의 표시용 정보. */
export interface PokemonSkin {
  /** 전국도감 번호 */
  dex: number;
  nameEn: string;
  /** UI 표시용 한국어명 (PokeAPI pokemon-species names[ko]) */
  nameKo: string;
  /** 주 타입이 types[0] */
  types: string[];
  /** 종족값 총합 — 티어 안에서 명성 높은 카드에 강한 포켓몬을 붙이는 근거 */
  bst: number;
  /** 세대 (PokeAPI pokemon-species.generation) */
  gen: number;
  /** 진화 단계 (1=기본형, 2=중간형, 3=최종형). 카드 tier 와 일치한다. */
  stage: number;
  /** 카드 삽화·배경용 official-artwork (475x475) */
  art: string;
  /** 토큰·칩처럼 작게 쓰는 자리용 픽셀 스프라이트 (96x96) */
  sprite: string;
}

/** 젬 색 ↔ 포켓몬 타입 연결. */
export interface GemTypeTheme {
  /** 감사 문서(ours.md)에서 쓰는 white/blue/green/red/black 표기 */
  color: string;
  /** 대표 타입 */
  primaryType: string;
  /** 대표 + 허용 보조 타입군 (1·2세대 타입 편중 보완용) */
  allowedTypes: string[];
}

/** cardId(101~140, 201~230, 301~320) → 포켓몬. 90장 전부, 중복 없음. */
export const CARD_POKEMON: Record<number, PokemonSkin> = {
${cardLines.join("\n")}
};

/** nobleId(1~10) → 1·2세대 전설 포켓몬. */
export const NOBLE_POKEMON: Record<number, PokemonSkin> = {
${nobleLines.join("\n")}
};

/** 젬 색 → 타입 테마 (5색). */
export const GEM_TYPE_THEME: Record<Exclude<GemColorName, "gold">, GemTypeTheme> = {
${typeLines.join("\n")}
};

/** 황금(조커) 토큰 테마 — 전기 타입(#F8D030 황금색). */
export const GOLD_THEME = {
  type: ${tsLiteral(GOLD_TYPE)},
  pokemon: ${entry(gold, 2)},
} as const;

/** cardId 로 스킨 조회. 미등록 id 는 undefined(서버가 새 카드를 보낼 경우 UI 가 폴백하도록). */
export function cardPokemon(cardId: number): PokemonSkin | undefined {
  return CARD_POKEMON[cardId];
}

/** nobleId 로 스킨 조회. */
export function noblePokemon(nobleId: number): PokemonSkin | undefined {
  return NOBLE_POKEMON[nobleId];
}
`;
}

const ATTRIBUTION = `# 이미지 저작권 표기 (ATTRIBUTION)

## 포켓몬 저작권

이 디렉터리의 포켓몬 이미지와 포켓몬의 이름·디자인·캐릭터는
**닌텐도(Nintendo) / 게임프리크(GAME FREAK inc.) / 포켓몬사(The Pokémon Company)** 의 저작물이며,
해당 권리자에게 모든 권리가 있습니다. 본 프로젝트는 권리자와 아무런 제휴·후원·승인 관계가 없습니다.

본 프로젝트는 **내부·개인용 토이 프로젝트**로, 학습과 사내 실험 목적으로만 사용합니다.
**공개 배포하지 않으며, 상업적으로 사용하지 않습니다.**
포켓몬 이미지는 저장소에 커밋하지 않고(\`.gitignore\` 처리) 필요할 때 스크립트로 내려받습니다.

## 이미지 출처

- **PokeAPI** — <https://pokeapi.co> (메타데이터: 도감번호, 한국어명, 타입, 종족값, 진화 라인, 세대)
- **PokeAPI/sprites** — <https://github.com/PokeAPI/sprites> (이미지 파일)
  - \`art/NNN.png\` ← \`sprites/pokemon/other/official-artwork/NNN.png\`
  - \`sprite/NNN.png\` ← \`sprites/pokemon/NNN.png\`

PokeAPI 는 비영리 오픈 API 이며, 스프라이트 저장소 자체도 원 저작권이 위 권리자에게 있음을 명시하고 있습니다.
PokeAPI 는 런타임에 호출하지 않습니다 — 빌드/설치 시 1회만 받아 로컬에 저장하고, 게임은 로컬 파일만 참조합니다.

## 재생성

\`\`\`sh
pnpm gen:pokemon          # 매핑 재생성 + 없는 이미지만 내려받기 (멱등)
pnpm gen:pokemon --force  # 이미지 전체 재취득
\`\`\`

## 스플렌더

보드게임 *Splendor* 는 Space Cowboys / Asmodee 의 저작물입니다.
카드 데이터(비용·명성·귀족 요건)는 게임 규칙 데이터이며, 포켓몬 테마는 순수 표현 레이어로
게임 데이터·밸런스에 영향을 주지 않습니다.
`;

// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  const { pokemon, chains } = await loadPokedex({ refresh: OPT.refresh });
  const cacheMeta = JSON.parse(await readFile(resolve(here, "pokeapi-cache.json"), "utf8"));

  const { cards, nobles } = await parseCardData();
  console.log(`[cards] CardData.java 파싱: 개발 카드 ${cards.length}장, 귀족 ${nobles.length}장`);

  const { candidates, rejected } = buildLines(pokemon, chains);
  console.log(`[lines] 색이 균일한 진화 경로 후보: ` + COLOR_ORDER.map((c) => `${c} ${candidates[c].length}`).join(", "));
  if (rejected.crossColor.length) {
    console.log(`[lines] 색을 넘나들어 탈락한 라인 ${rejected.crossColor.length}건: ${rejected.crossColor.join(" | ")}`);
  }

  const selection = selectLines(candidates);
  const cardAssign = assignCards(cards, selection);
  const nobleAssign = assignNobles(nobles, pokemon);
  const lineInfo = buildLineInfo(selection);

  // ── 불변식 검증 ────────────────────────────────────────────────────────────
  const cardDexes = [...cardAssign.values()].map((p) => p.dex);
  const nobleDexes = [...nobleAssign.values()].map((p) => p.dex);
  const dup = cardDexes.filter((d, i) => cardDexes.indexOf(d) !== i);
  if (dup.length) throw new Error(`개발 카드 포켓몬에 중복이 있습니다: ${dup.join(", ")}`);
  const clash = cardDexes.filter((d) => nobleDexes.includes(d) || d === GOLD_DEX);
  if (clash.length) throw new Error(`개발 카드가 전설/황금 포켓몬과 겹칩니다: ${clash.join(", ")}`);
  if (new Set(nobleDexes).size !== 10) throw new Error("귀족 포켓몬이 10마리 유니크가 아닙니다.");
  // tier == 진화 단계, 그리고 라인은 한 색에만
  for (const c of cards) {
    const p = cardAssign.get(c.cardId);
    const li = lineInfo.get(p.dex);
    if (li.stage !== c.tier) {
      throw new Error(`카드 ${c.cardId}(tier${c.tier}) 에 ${li.stage}단계 ${p.nameKo} 가 배정됐습니다.`);
    }
    if (colorOf(p) === null || li.color !== c.bonus) {
      throw new Error(`카드 ${c.cardId}(${c.bonus}) 에 ${li.color} 라인의 ${p.nameKo} 가 배정됐습니다.`);
    }
  }

  // ── 구성 보고 ──────────────────────────────────────────────────────────────
  console.log("[assign] 색별 구성 (3단/2단/단일 · 세대):");
  for (const color of COLOR_PICK_ORDER) {
    const s = selection[color];
    const mons = [1, 2, 3].flatMap((t) => s.tiers[t]);
    const gens = [1, 2, 3].map((g) => `${g}세대×${mons.filter((m) => m.gen === g).length}`).filter((x) => !x.endsWith("×0"));
    const ideal = s.three.length === TARGET.three && s.two.length === TARGET.two && s.singles.length === TARGET.single;
    console.log(
      `[assign]   ${color.padEnd(6)} 3단×${s.three.length} 2단×${s.two.length} 단일×${s.singles.length}` +
        `${s.promoted.length ? ` 승격×${s.promoted.length}` : ""}${s.baseOnly.length ? ` 기본형만×${s.baseOnly.length}` : ""}` +
        `  ${ideal ? "[이상적]" : "[폴백]"}  ${gens.join(", ")}`,
    );
    for (const l of s.three) console.log(`[assign]       3단: ${l.members.map((m) => `${m.nameKo}(${m.dex})`).join(" → ")}`);
    for (const l of s.promoted) console.log(`[assign]       승격: ${l.members.map((m) => `${m.nameKo}(${m.dex})`).join(" → ")} [T1→T3]`);
    for (const l of s.two) console.log(`[assign]       2단: ${l.members.map((m) => `${m.nameKo}(${m.dex})`).join(" → ")}`);
    for (const l of s.singles) console.log(`[assign]       단일: ${l.members[0].nameKo}(${l.members[0].dex})`);
    for (const l of s.baseOnly) console.log(`[assign]       기본형만: ${l.members[0].nameKo}(${l.members[0].dex}) [${l.members.map((m) => m.nameKo).join("→")} 중]`);
    for (const f of s.fallbacks) console.log(`[assign]       ⚠ 폴백: ${f}`);
  }
  const gen3 = [...cardAssign.values()].filter((p) => p.gen === 3);
  console.log(
    `[assign] 3세대 보충: ${gen3.length}마리` +
      `${gen3.length ? ` (${gen3.map((p) => `${p.nameKo}/${COLOR_ORDER.find((c) => lineInfo.get(p.dex).color === c)}`).join(", ")})` : ""}`,
  );
  console.log("[assign] 귀족(전설 10마리):");
  for (const n of [...nobles].sort((a, b) => a.nobleId - b.nobleId)) {
    const p = nobleAssign.get(n.nobleId);
    const req = COLOR_ORDER.filter((k) => n.requirement[k] > 0).map((k) => `${k}${n.requirement[k]}`).join("+");
    console.log(`[assign]   귀족${String(n.nobleId).padEnd(2)} ${req.padEnd(24)} → ${p.nameKo} (${p.nameEn}, ${p.dex}, ${p.gen}세대)`);
  }

  // ── 산출물 기록 ────────────────────────────────────────────────────────────
  await mkdir(dirname(OUT_TS), { recursive: true });
  await writeFile(
    OUT_TS,
    renderMappingTs({
      cards,
      nobles,
      cardAssign,
      nobleAssign,
      pokemon,
      selection,
      lineInfo,
      fetchedAt: cacheMeta.fetchedAt,
    }),
  );
  console.log(`[write] ${OUT_TS}`);

  await mkdir(ASSET_DIR, { recursive: true });
  await writeFile(resolve(ASSET_DIR, "ATTRIBUTION.md"), ATTRIBUTION);
  console.log(`[write] ${resolve(ASSET_DIR, "ATTRIBUTION.md")}`);

  let failures = [];
  const allDexes = [...new Set([...cardDexes, ...nobleDexes, GOLD_DEX])].sort((a, b) => a - b);
  if (OPT.images) {
    ({ failures } = await fetchImages(allDexes));
    await pruneImages(allDexes);
  } else {
    console.log("[images] --no-images 지정 → 이미지 취득/정리 건너뜀");
  }

  console.log(`[size] 대상 포켓몬 ${allDexes.length}마리 (개발카드 90 + 귀족 10 + 황금 1)`);
  let total = 0;
  for (const kind of IMAGE_KINDS) {
    const { bytes, files } = await dirBytes(resolve(ASSET_DIR, kind.dir));
    total += bytes;
    console.log(`[size]   ${kind.dir.padEnd(7)} ${String(files).padStart(3)}개  ${mb(bytes)} MB`);
  }
  console.log(`[size]   합계    ${mb(total)} MB`);

  if (failures.length) {
    console.error(`\n실패 ${failures.length}건이 남았습니다. 재실행하면 실패분만 다시 시도합니다.`);
    process.exitCode = 1;
  } else {
    console.log("\ngen:pokemon 완료.");
  }
}

main().catch((err) => {
  console.error(`\ngen:pokemon 실패: ${err.message}`);
  process.exitCode = 1;
});
