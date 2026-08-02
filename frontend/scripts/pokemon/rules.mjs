/**
 * 포켓몬 ↔ 스플렌더 카드 배정 규칙 — 순수 함수, 난수 없음.
 *
 * 핵심 규칙: **티어 = 진화 단계**. 같은 진화 라인이 T1(기본형) → T2(중간형) → T3(최종형) 에
 * 걸쳐 배치된다(예: 이상해씨 T1 → 이상해풀 T2 → 이상해꽃 T3). 진화 단계·세대·진화 라인은
 * 전부 PokeAPI 데이터(evolution-chain, pokemon-species.generation)로 판정하며 사람 기억으로
 * 채우지 않는다.
 *
 * 결정성: 모든 정렬 기준이 명시적으로 고정되어 있고(동점은 항상 도감번호로 파기),
 * 입력(CardData.java + pokeapi-cache.json)이 같으면 출력이 완전히 같다.
 *
 * 게임 데이터/밸런스에는 영향이 없다. 포켓몬은 순수 표현(presentation) 레이어이며
 * 카드의 tier/bonus/prestige/cost 는 서버 CardData.java 가 유일한 SSOT 다.
 */
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const CARD_DATA_JAVA = resolve(
  here,
  "../../../server/src/main/java/com/nhn/boardgame/splendor/game/CardData.java",
);

/** 엔진 Gem → UI 색 이름. CardData.java 클래스 주석의 매핑을 그대로 따른다. */
export const GEM_TO_COLOR = {
  DIAMOND: "white",
  SAPPHIRE: "blue",
  EMERALD: "green",
  RUBY: "red",
  ONYX: "black",
};
/** 색 정렬 순서 고정(표·정렬 키에 사용). */
export const COLOR_ORDER = ["white", "blue", "green", "red", "black"];

/**
 * 색 ↔ 포켓몬 타입.
 *
 * 근거: 포켓몬 본가 타입 상성표의 관용 타입 색상(type chart color)에 맞췄다.
 *  - white  ← normal(#A8A878 베이지) / 보조 ice(#98D8D8), steel(#B8B8D0), fairy(#EE99AC): 무채·연한 계열
 *  - blue   ← water(#6890F0) / 보조 ice(#98D8D8)
 *  - green  ← grass(#78C850) / 보조 bug(#A8B820)
 *  - red    ← fire(#F08030) / 보조 fighting(#C03028 크림슨)
 *  - black  ← dark(#705848) / 보조 ghost(#705898), poison(#A040A0), rock(#B8A038): 어두운·자주 계열
 *  - gold   ← electric(#F8D030 황금색) — 조커 토큰
 *
 * types[0](주 타입)만 자격으로 인정한다 — 부 타입까지 허용하면 이상해씨(grass/poison)가 black
 * 후보로 잡혀 검은 카드에 초록 포켓몬이 올라간다. 주 타입만 보면 5색 후보군이 서로 겹치지 않는다.
 */
export const COLOR_TYPES = {
  white: ["normal", "ice", "steel", "fairy"],
  blue: ["water", "ice"],
  green: ["grass", "bug"],
  red: ["fire", "fighting"],
  black: ["dark", "ghost", "poison", "rock"],
};
export const GOLD_TYPE = "electric";
/** 황금(조커) 토큰 대표 포켓몬 — 전기 타입, 시리즈 상징. 90마리 풀에서는 제외된다. */
export const GOLD_DEX = 25;

/**
 * 색 순회 순서(보고·로그용 고정 순서).
 *
 * 진화 라인 단위로 배정하면서 "라인의 모든 구성원이 같은 색"을 요구하므로 각 라인은 정확히
 * 한 색에만 속한다 → 색끼리 후보를 다투지 않는다. 따라서 이 순서는 결정성에 영향이 없다.
 */
export const COLOR_PICK_ORDER = ["black", "red", "green", "white", "blue"];

/**
 * 귀족 = 1·2세대 전설 10마리(고정 도감번호).
 *   1세대: 144 프리져 · 145 썬더 · 146 파이어 · 150 뮤츠 · 151 뮤
 *   2세대: 243 라이코 · 244 앤테이 · 245 스이쿤 · 249 루기아 · 250 칠색조
 * 세레비(251, 환상)는 제외해 정확히 10마리 = 귀족 10장이다.
 * 한국어명은 이 주석을 믿지 말고 PokeAPI pokemon-species.names[ko] 값을 쓴다(검증 함수 참조).
 */
export const NOBLE_DEXES = [144, 145, 146, 150, 151, 243, 244, 245, 249, 250];

/**
 * 색당 목표 구성 — T1 8 / T2 6 / T3 4 = 18장.
 *   3단 진화 라인 × 4 → T1·T2·T3 각 4  (기본형·중간형·최종형)
 *   2단 진화 라인 × 2 → T1·T2 각 2     (기본형·최종형)
 *   단일 형태     × 2 → T1 2
 * 합계 T1 4+2+2=8, T2 4+2=6, T3 4.
 */
export const TARGET = { three: 4, two: 2, single: 2 };
export const TIER_SLOTS = { 1: 8, 2: 6, 3: 4 };

// ─────────────────────────────────────────────────────────────────────────────
// CardData.java 파싱 (SSOT)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 서버 CardData.java 에서 개발 카드 90장과 귀족 10장을 읽는다.
 *
 * 주의: card(...) 의 비용 인자 순서는 원본 CSV 유래로
 * (id, tier, bonus, pv, onyx, sapphire, emerald, ruby, diamond) = black, blue, green, red, white 다.
 * 표의 white..black 순서와 반대이므로 여기서 명시적으로 되돌린다.
 */
export async function parseCardData(file = CARD_DATA_JAVA) {
  const src = await readFile(file, "utf8");

  const cards = [];
  for (const tier of [1, 2, 3]) {
    const block = new RegExp(`TIER${tier}\\s*=\\s*List\\.of\\(([\\s\\S]*?)\\n    \\);`).exec(src);
    if (!block) throw new Error(`CardData.java 에서 TIER${tier} 리스트를 찾지 못했습니다.`);
    const re =
      /card\(\s*(\d+),\s*(\d+),\s*Gem\.(\w+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/g;
    for (const m of block[1].matchAll(re)) {
      const [, id, t, gem, pv, onyx, sapphire, emerald, ruby, diamond] = m;
      if (Number(t) !== tier) {
        throw new Error(`카드 ${id}: tier 인자(${t})가 소속 리스트(TIER${tier})와 다릅니다.`);
      }
      const color = GEM_TO_COLOR[gem];
      if (!color) throw new Error(`카드 ${id}: 알 수 없는 Gem.${gem}`);
      cards.push({
        cardId: Number(id),
        tier,
        bonus: color,
        prestige: Number(pv),
        cost: {
          white: Number(diamond),
          blue: Number(sapphire),
          green: Number(emerald),
          red: Number(ruby),
          black: Number(onyx),
        },
      });
    }
  }

  const nobleBlock = /allNobles\(\)[\s\S]*?return nobles;/.exec(src);
  if (!nobleBlock) throw new Error("CardData.java 에서 allNobles() 를 찾지 못했습니다.");
  const nobles = [];
  for (const m of nobleBlock[0].matchAll(/noble\(\s*(\d+),\s*([\s\S]*?)\)\);/g)) {
    const requirement = { white: 0, blue: 0, green: 0, red: 0, black: 0 };
    for (const pair of m[2].matchAll(/Gem\.(\w+),\s*(\d+)/g)) {
      requirement[GEM_TO_COLOR[pair[1]]] = Number(pair[2]);
    }
    nobles.push({ nobleId: Number(m[1]), prestige: 3, requirement });
  }

  if (cards.length !== 90) throw new Error(`개발 카드가 90장이 아닙니다: ${cards.length}`);
  if (nobles.length !== 10) throw new Error(`귀족이 10장이 아닙니다: ${nobles.length}`);
  if (new Set(cards.map((c) => c.cardId)).size !== 90) {
    throw new Error("개발 카드 id 에 중복이 있습니다.");
  }
  return { cards, nobles };
}

/** 카드 정렬 키: prestige ASC → cost(white,blue,green,red,black) ASC → cardId ASC. */
function cardSortKey(c) {
  return [c.prestige, ...COLOR_ORDER.map((k) => c.cost[k]), c.cardId];
}
/** 귀족 정렬 키: 요구 벡터(white..black) 사전순 → nobleId ASC. */
function nobleSortKey(n) {
  return [...COLOR_ORDER.map((k) => n.requirement[k]), n.nobleId];
}
function byKey(keyFn) {
  return (a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 진화 라인 구성
// ─────────────────────────────────────────────────────────────────────────────

/** 포켓몬의 주 타입으로 색을 판정. 어느 색에도 안 붙으면 null(배정 대상 아님). */
export function colorOf(mon) {
  for (const color of COLOR_ORDER) {
    if (COLOR_TYPES[color].includes(mon.types[0])) return color;
  }
  return null;
}

/**
 * 진화 체인을 "색이 균일한 선형 경로(line)" 후보로 분해한다.
 *
 *  - 후보 풀: 비전설·비환상, 귀족 10마리·황금 대표 제외, 캐시에 있는 기본 폼만(지역폼/메가는
 *    애초에 도감 1~386 기본 폼만 받았으므로 들어오지 않는다).
 *  - 분기 진화(이브이·배루키·야돈 등)는 루트→리프 경로를 각각 후보로 만든다. 단 기본형을
 *    공유하므로 **체인 하나당 경로 하나만** 최종 선택된다(selectLines 에서 체인 단위로 소비).
 *  - 라인의 모든 구성원이 같은 색이어야 후보가 된다("라인이 색을 넘나들면 안 된다").
 *    예: 롱스톤(rock)→강철톤(steel) 은 black↔white 를 넘나들어 탈락한다.
 *  - 4세대 이후 진화형은 풀에 없으므로 자동으로 잘려, 풀 안에서의 단계 구조로 재계산된다
 *    (예: 폴리곤→폴리곤2 는 폴리곤Z(4세대)가 없어 2단 라인이 된다).
 */
export function buildLines(pokemon, chains) {
  const pool = pokemon.filter(
    (p) => !p.isLegendary && !p.isMythical && !NOBLE_DEXES.includes(p.dex) && p.dex !== GOLD_DEX,
  );
  const bySpecies = new Map(pool.map((p) => [p.speciesName, p]));

  const candidates = { white: [], blue: [], green: [], red: [], black: [] };
  const rejected = { crossColor: [], noColor: 0 };

  for (const chain of chains) {
    const nodes = chain.nodes.filter((n) => bySpecies.has(n.speciesName));
    if (!nodes.length) continue;
    const present = new Set(nodes.map((n) => n.speciesName));
    const roots = nodes.filter((n) => !n.parent || !present.has(n.parent));

    // 루트→리프 경로 열거
    const paths = [];
    const walk = (node, acc) => {
      const path = [...acc, node];
      const kids = nodes.filter((x) => x.parent === node.speciesName);
      if (!kids.length) paths.push(path);
      else for (const k of kids) walk(k, path);
    };
    for (const r of roots.sort((a, b) => bySpecies.get(a.speciesName).dex - bySpecies.get(b.speciesName).dex)) {
      walk(r, []);
    }

    for (const path of paths) {
      const members = path.map((n) => bySpecies.get(n.speciesName));
      const colors = new Set(members.map(colorOf));
      if (colors.size !== 1) {
        rejected.crossColor.push(members.map((m) => `${m.nameKo}(${m.types[0]})`).join("→"));
        continue;
      }
      const color = [...colors][0];
      if (color === null) {
        rejected.noColor++;
        continue;
      }
      candidates[color].push({
        chainId: chain.chainId,
        color,
        members, // [기본형, (중간형), 최종형]
        len: members.length,
        baseDex: members[0].dex,
        leafDex: members[members.length - 1].dex,
        // 세대 판정은 라인 구성원 중 가장 늦은 세대 기준 — 3세대 구성원이 하나라도 있으면 후순위
        maxGen: Math.max(...members.map((m) => m.gen)),
        finalBst: members[members.length - 1].bst,
      });
    }
  }
  return { candidates, rejected };
}

/**
 * 라인 선택 우선순위 키.
 * 1) 1·2세대 라인(0) → 3세대 포함 라인(1)   ← "1·2세대 우선, 부족분만 3세대 보충"
 * 2) 기본형 도감번호 ASC
 * 3) 최종형 도감번호 ASC                     ← 분기 경로 동점 파기(항상 유일)
 */
function lineSortKey(l) {
  return [l.maxGen <= 2 ? 0 : 1, l.baseDex, l.leafDex];
}

/**
 * 색별로 목표 구성(3단 4 + 2단 2 + 단일 2)을 채운다. 체인 하나는 한 번만 쓴다.
 *
 * 폴백(라인이 부족한 색에만 적용, 사용 시 fallbacks 에 사유 기록):
 *  F1 3단 부족 → 2단 라인의 최종형을 T3 로 승격(기본형은 T1, 그 라인은 T2 를 채우지 않음)
 *  F2 단일 부족 → 미사용 라인의 **기본형만** 단독으로 T1 에 넣는다(그 라인의 진화형은 미사용).
 *     기본형이므로 "T1 = 기본형" 불변식을 그대로 지킨다.
 * 두 폴백 모두 색·타입 경계를 넘지 않으므로 "라인은 같은 색" 불변식이 유지된다.
 */
export function selectLines(candidates) {
  const selection = {};
  for (const color of COLOR_PICK_ORDER) {
    const usedChains = new Set();
    const pool = [...candidates[color]].sort(byKey(lineSortKey));
    const take = (pred, limit) => {
      const out = [];
      for (const l of pool) {
        if (out.length >= limit) break;
        if (usedChains.has(l.chainId) || !pred(l)) continue;
        usedChains.add(l.chainId);
        out.push(l);
      }
      return out;
    };

    const fallbacks = [];
    const three = take((l) => l.len >= 3, TARGET.three);
    // F1: 3단이 부족하면 2단 최종형을 T3 로 승격
    const promoted = [];
    if (three.length < TARGET.three) {
      const need = TARGET.three - three.length;
      promoted.push(...take((l) => l.len === 2, need));
      if (promoted.length) {
        fallbacks.push(
          `3단 라인이 ${three.length}개뿐 → 2단 라인 ${promoted.length}개의 최종형을 T3 로 승격` +
            ` (${promoted.map((l) => l.members.map((m) => m.nameKo).join("→")).join(", ")})`,
        );
      }
    }
    // T2 는 3단 라인의 중간형 + (승격되지 않은) 2단 라인의 최종형으로 채운다
    const twoNeed = TIER_SLOTS[2] - three.length;
    const two = take((l) => l.len === 2, twoNeed);

    // T1 = 3단 기본형 + 승격 2단 기본형 + 일반 2단 기본형 + 단일
    const filledT1 = three.length + promoted.length + two.length;
    const singleNeed = TIER_SLOTS[1] - filledT1;
    const singles = take((l) => l.len === 1, singleNeed);
    // F2: 단일 형태가 부족하면 미사용 라인의 기본형만 단독으로 쓴다
    const baseOnly = [];
    if (singles.length < singleNeed) {
      const need = singleNeed - singles.length;
      baseOnly.push(...take((l) => l.len >= 2, need));
      if (baseOnly.length) {
        fallbacks.push(
          `단일 형태(진화 없음)가 ${singles.length}마리뿐 → 미사용 라인의 기본형 ${baseOnly.length}마리를` +
            ` T1 에 단독 배치 (${baseOnly.map((l) => `${l.members[0].nameKo}` + `[${l.members.map((m) => m.nameKo).join("→")} 중 기본형만]`).join(", ")})`,
        );
      }
    }

    // 티어별 슬롯 구성
    const t1 = [
      ...three.map((l) => l.members[0]),
      ...promoted.map((l) => l.members[0]),
      ...two.map((l) => l.members[0]),
      ...singles.map((l) => l.members[0]),
      ...baseOnly.map((l) => l.members[0]),
    ];
    const t2 = [...three.map((l) => l.members[1]), ...two.map((l) => l.members[1])];
    const t3 = [
      ...three.map((l) => l.members[2]),
      ...promoted.map((l) => l.members[1]),
    ];

    for (const [tier, arr] of [
      [1, t1],
      [2, t2],
      [3, t3],
    ]) {
      if (arr.length !== TIER_SLOTS[tier]) {
        throw new Error(
          `색 '${color}' T${tier} 슬롯이 ${arr.length}개입니다(기대 ${TIER_SLOTS[tier]}개). ` +
            `사용 가능한 라인: 3단 ${candidates[color].filter((l) => l.len >= 3).length}, ` +
            `2단 ${candidates[color].filter((l) => l.len === 2).length}, ` +
            `단일 ${candidates[color].filter((l) => l.len === 1).length}. ` +
            `COLOR_TYPES.${color} 에 보조 타입을 추가하거나 세대 범위를 넓히세요.`,
        );
      }
    }
    selection[color] = { three, promoted, two, singles, baseOnly, tiers: { 1: t1, 2: t2, 3: t3 }, fallbacks };
  }
  return selection;
}

/**
 * 티어 슬롯의 포켓몬을 개별 cardId 로 내린다.
 *
 * 티어 안에서는 **종족값 총합(BST) 오름차순**으로 정렬해 카드 가치(prestige → 비용) 오름차순과
 * 짝짓는다. 즉 강한 라인의 최종형이 명성이 높은 카드에 온다
 * (T3 카드 4장의 명성은 3·4·4·5 이므로 가장 강한 최종형이 5점 카드로 간다).
 * 동점은 도감번호 ASC 로 파기해 항상 유일하다.
 */
export function assignCards(cards, selection) {
  const assignment = new Map();
  for (const color of COLOR_ORDER) {
    for (const tier of [1, 2, 3]) {
      const mons = [...selection[color].tiers[tier]].sort(byKey((p) => [p.bst, p.dex]));
      const group = cards.filter((c) => c.tier === tier && c.bonus === color).sort(byKey(cardSortKey));
      if (group.length !== mons.length) {
        throw new Error(`tier${tier}/${color}: 카드 ${group.length}장 vs 포켓몬 ${mons.length}마리 불일치.`);
      }
      group.forEach((card, i) => assignment.set(card.cardId, mons[i]));
    }
  }
  if (assignment.size !== 90) throw new Error(`카드 배정이 90건이 아닙니다: ${assignment.size}`);
  return assignment;
}

/**
 * 귀족 10장 ↔ 1·2세대 전설 10마리.
 *
 * 전설의 타입으로는 색을 맞출 수 없다(10마리 중 불꽃이 3마리, 풀·악은 0마리이고
 * 애초에 귀족은 2~3색을 동시에 요구해서 1:1 타입↔색 대응이 성립하지 않는다).
 * 대신 요구 형태와 세대를 묶는다 — 두 그룹이 정확히 5:5 로 맞는다:
 *   2색 각 4 요구 5장 ↔ 1세대 전설 5마리(프리져·썬더·파이어·뮤츠·뮤)
 *   3색 각 3 요구 5장 ↔ 2세대 전설 5마리(라이코·앤테이·스이쿤·루기아·칠색조)
 * 그룹 안에서는 귀족=요구 벡터 사전순, 전설=도감번호 ASC 로 짝짓는다(결정적).
 */
export function assignNobles(nobles, pokemon) {
  const byDex = new Map(pokemon.map((p) => [p.dex, p]));
  const legends = NOBLE_DEXES.map((d) => {
    const p = byDex.get(d);
    if (!p) throw new Error(`전설 포켓몬 dex=${d} 를 캐시에서 찾지 못했습니다.`);
    return p;
  });
  // 전설 목록 검증 — 사람이 적은 목록이 틀릴 수 있으므로 API 플래그로 교차 확인한다.
  const notLegendary = legends.filter((p) => !p.isLegendary && !p.isMythical);
  if (notLegendary.length) {
    throw new Error(
      `NOBLE_DEXES 에 전설/환상이 아닌 포켓몬이 있습니다: ` +
        notLegendary.map((p) => `${p.dex} ${p.nameKo}(${p.nameEn})`).join(", "),
    );
  }
  const shapeOf = (n) =>
    COLOR_ORDER.map((k) => n.requirement[k])
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
  const two = nobles.filter((n) => shapeOf(n).length === 2).sort(byKey(nobleSortKey));
  const three = nobles.filter((n) => shapeOf(n).length === 3).sort(byKey(nobleSortKey));
  const gen1 = legends.filter((p) => p.gen === 1).sort((a, b) => a.dex - b.dex);
  const gen2 = legends.filter((p) => p.gen === 2).sort((a, b) => a.dex - b.dex);
  if (two.length !== gen1.length || three.length !== gen2.length) {
    throw new Error(
      `귀족 요구 형태와 전설 세대 그룹 크기가 맞지 않습니다: ` +
        `2색=${two.length} vs 1세대=${gen1.length}, 3색=${three.length} vs 2세대=${gen2.length}`,
    );
  }
  const assignment = new Map();
  two.forEach((n, i) => assignment.set(n.nobleId, gen1[i]));
  three.forEach((n, i) => assignment.set(n.nobleId, gen2[i]));
  return assignment;
}
