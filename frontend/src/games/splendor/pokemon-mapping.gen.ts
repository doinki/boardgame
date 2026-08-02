/* eslint-disable */
/**
 * 자동 생성 파일 — 직접 수정하지 마세요.
 *
 * 생성기: frontend/scripts/pokemon/index.mjs  (`pnpm gen:pokemon`)
 * 입력  : server/src/main/java/com/nhn/boardgame/splendor/game/CardData.java (카드 SSOT)
 *         frontend/scripts/pokemon/pokeapi-cache.json (PokeAPI 메타데이터 캐시, fetchedAt=2026-07-30T10:57:57.351Z)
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
  101: { dex: 23, nameEn: "Ekans", nameKo: "아보", types: ["poison"], bst: 288, gen: 1, stage: 1, art: "/pokemon/art/023.png", sprite: "/pokemon/sprite/023.png" }, // tier1 black pv0 — 아보→아보크 1단계(2단)
  102: { dex: 74, nameEn: "Geodude", nameKo: "꼬마돌", types: ["rock","ground"], bst: 300, gen: 1, stage: 1, art: "/pokemon/art/074.png", sprite: "/pokemon/sprite/074.png" }, // tier1 black pv0 — 꼬마돌→데구리→딱구리 1단계(3단)
  103: { dex: 185, nameEn: "Sudowoodo", nameKo: "꼬지모", types: ["rock"], bst: 410, gen: 2, stage: 1, art: "/pokemon/art/185.png", sprite: "/pokemon/sprite/185.png" }, // tier1 black pv0 — 꼬지모 1단계(단일)
  104: { dex: 41, nameEn: "Zubat", nameKo: "주뱃", types: ["poison","flying"], bst: 245, gen: 1, stage: 1, art: "/pokemon/art/041.png", sprite: "/pokemon/sprite/041.png" }, // tier1 black pv0 — 주뱃→골뱃→크로뱃 1단계(3단)
  105: { dex: 32, nameEn: "Nidoran♂", nameKo: "니드런♂", types: ["poison"], bst: 273, gen: 1, stage: 1, art: "/pokemon/art/032.png", sprite: "/pokemon/sprite/032.png" }, // tier1 black pv0 — 니드런♂→니드리노→니드킹 1단계(3단)
  106: { dex: 88, nameEn: "Grimer", nameKo: "질퍽이", types: ["poison"], bst: 325, gen: 1, stage: 1, art: "/pokemon/art/088.png", sprite: "/pokemon/sprite/088.png" }, // tier1 black pv0 — 질퍽이→질뻐기 1단계(2단)
  107: { dex: 29, nameEn: "Nidoran♀", nameKo: "니드런♀", types: ["poison"], bst: 275, gen: 1, stage: 1, art: "/pokemon/art/029.png", sprite: "/pokemon/sprite/029.png" }, // tier1 black pv0 — 니드런♀→니드리나→니드퀸 1단계(3단)
  108: { dex: 142, nameEn: "Aerodactyl", nameKo: "프테라", types: ["rock","flying"], bst: 515, gen: 1, stage: 1, art: "/pokemon/art/142.png", sprite: "/pokemon/sprite/142.png" }, // tier1 black pv1 — 프테라 1단계(단일)
  109: { dex: 54, nameEn: "Psyduck", nameKo: "고라파덕", types: ["water"], bst: 320, gen: 1, stage: 1, art: "/pokemon/art/054.png", sprite: "/pokemon/sprite/054.png" }, // tier1 blue pv0 — 고라파덕→골덕 1단계(2단)
  110: { dex: 72, nameEn: "Tentacool", nameKo: "왕눈해", types: ["water","poison"], bst: 335, gen: 1, stage: 1, art: "/pokemon/art/072.png", sprite: "/pokemon/sprite/072.png" }, // tier1 blue pv0 — 왕눈해→독파리 1단계(2단)
  111: { dex: 211, nameEn: "Qwilfish", nameKo: "침바루", types: ["water","poison"], bst: 440, gen: 2, stage: 1, art: "/pokemon/art/211.png", sprite: "/pokemon/sprite/211.png" }, // tier1 blue pv0 — 침바루 1단계(단일)
  112: { dex: 7, nameEn: "Squirtle", nameKo: "꼬부기", types: ["water"], bst: 314, gen: 1, stage: 1, art: "/pokemon/art/007.png", sprite: "/pokemon/sprite/007.png" }, // tier1 blue pv0 — 꼬부기→어니부기→거북왕 1단계(3단)
  113: { dex: 158, nameEn: "Totodile", nameKo: "리아코", types: ["water"], bst: 314, gen: 2, stage: 1, art: "/pokemon/art/158.png", sprite: "/pokemon/sprite/158.png" }, // tier1 blue pv0 — 리아코→엘리게이→장크로다일 1단계(3단)
  114: { dex: 60, nameEn: "Poliwag", nameKo: "발챙이", types: ["water"], bst: 300, gen: 1, stage: 1, art: "/pokemon/art/060.png", sprite: "/pokemon/sprite/060.png" }, // tier1 blue pv0 — 발챙이→슈륙챙이→강챙이 1단계(3단)
  115: { dex: 116, nameEn: "Horsea", nameKo: "쏘드라", types: ["water"], bst: 295, gen: 1, stage: 1, art: "/pokemon/art/116.png", sprite: "/pokemon/sprite/116.png" }, // tier1 blue pv0 — 쏘드라→시드라→킹드라 1단계(3단)
  116: { dex: 131, nameEn: "Lapras", nameKo: "라프라스", types: ["water","ice"], bst: 535, gen: 1, stage: 1, art: "/pokemon/art/131.png", sprite: "/pokemon/sprite/131.png" }, // tier1 blue pv1 — 라프라스 1단계(단일)
  117: { dex: 173, nameEn: "Cleffa", nameKo: "삐", types: ["fairy"], bst: 218, gen: 2, stage: 1, art: "/pokemon/art/173.png", sprite: "/pokemon/sprite/173.png" }, // tier1 white pv0 — 삐→삐삐→픽시 1단계(3단)
  118: { dex: 16, nameEn: "Pidgey", nameKo: "구구", types: ["normal","flying"], bst: 251, gen: 1, stage: 1, art: "/pokemon/art/016.png", sprite: "/pokemon/sprite/016.png" }, // tier1 white pv0 — 구구→피죤→피죤투 1단계(3단)
  119: { dex: 21, nameEn: "Spearow", nameKo: "깨비참", types: ["normal","flying"], bst: 262, gen: 1, stage: 1, art: "/pokemon/art/021.png", sprite: "/pokemon/sprite/021.png" }, // tier1 white pv0 — 깨비참→깨비드릴조 1단계(2단)
  120: { dex: 83, nameEn: "Farfetch’d", nameKo: "파오리", types: ["normal","flying"], bst: 377, gen: 1, stage: 1, art: "/pokemon/art/083.png", sprite: "/pokemon/sprite/083.png" }, // tier1 white pv0 — 파오리 1단계(단일)
  121: { dex: 174, nameEn: "Igglybuff", nameKo: "푸푸린", types: ["normal","fairy"], bst: 210, gen: 2, stage: 1, art: "/pokemon/art/174.png", sprite: "/pokemon/sprite/174.png" }, // tier1 white pv0 — 푸푸린→푸린→푸크린 1단계(3단)
  122: { dex: 19, nameEn: "Rattata", nameKo: "꼬렛", types: ["normal"], bst: 253, gen: 1, stage: 1, art: "/pokemon/art/019.png", sprite: "/pokemon/sprite/019.png" }, // tier1 white pv0 — 꼬렛→레트라 1단계(2단)
  123: { dex: 287, nameEn: "Slakoth", nameKo: "게을로", types: ["normal"], bst: 280, gen: 3, stage: 1, art: "/pokemon/art/287.png", sprite: "/pokemon/sprite/287.png" }, // tier1 white pv0 — 게을로→발바로→게을킹 1단계(3단)
  124: { dex: 108, nameEn: "Lickitung", nameKo: "내루미", types: ["normal"], bst: 385, gen: 1, stage: 1, art: "/pokemon/art/108.png", sprite: "/pokemon/sprite/108.png" }, // tier1 white pv1 — 내루미 1단계(단일)
  125: { dex: 48, nameEn: "Venonat", nameKo: "콘팡", types: ["bug","poison"], bst: 305, gen: 1, stage: 1, art: "/pokemon/art/048.png", sprite: "/pokemon/sprite/048.png" }, // tier1 green pv0 — 콘팡→도나리 1단계(2단)
  126: { dex: 1, nameEn: "Bulbasaur", nameKo: "이상해씨", types: ["grass","poison"], bst: 318, gen: 1, stage: 1, art: "/pokemon/art/001.png", sprite: "/pokemon/sprite/001.png" }, // tier1 green pv0 — 이상해씨→이상해풀→이상해꽃 1단계(3단)
  127: { dex: 13, nameEn: "Weedle", nameKo: "뿔충이", types: ["bug","poison"], bst: 195, gen: 1, stage: 1, art: "/pokemon/art/013.png", sprite: "/pokemon/sprite/013.png" }, // tier1 green pv0 — 뿔충이→딱충이→독침붕 1단계(3단)
  128: { dex: 43, nameEn: "Oddish", nameKo: "뚜벅쵸", types: ["grass","poison"], bst: 320, gen: 1, stage: 1, art: "/pokemon/art/043.png", sprite: "/pokemon/sprite/043.png" }, // tier1 green pv0 — 뚜벅쵸→냄새꼬→라플레시아 1단계(3단)
  129: { dex: 114, nameEn: "Tangela", nameKo: "덩쿠리", types: ["grass"], bst: 435, gen: 1, stage: 1, art: "/pokemon/art/114.png", sprite: "/pokemon/sprite/114.png" }, // tier1 green pv0 — 덩쿠리 1단계(단일)
  130: { dex: 46, nameEn: "Paras", nameKo: "파라스", types: ["bug","grass"], bst: 285, gen: 1, stage: 1, art: "/pokemon/art/046.png", sprite: "/pokemon/sprite/046.png" }, // tier1 green pv0 — 파라스→파라섹트 1단계(2단)
  131: { dex: 10, nameEn: "Caterpie", nameKo: "캐터피", types: ["bug"], bst: 195, gen: 1, stage: 1, art: "/pokemon/art/010.png", sprite: "/pokemon/sprite/010.png" }, // tier1 green pv0 — 캐터피→단데기→버터플 1단계(3단)
  132: { dex: 127, nameEn: "Pinsir", nameKo: "쁘사이저", types: ["bug"], bst: 500, gen: 1, stage: 1, art: "/pokemon/art/127.png", sprite: "/pokemon/sprite/127.png" }, // tier1 green pv1 — 쁘사이저 1단계(단일)
  133: { dex: 66, nameEn: "Machop", nameKo: "알통몬", types: ["fighting"], bst: 305, gen: 1, stage: 1, art: "/pokemon/art/066.png", sprite: "/pokemon/sprite/066.png" }, // tier1 red pv0 — 알통몬→근육몬→괴력몬 1단계(3단)
  134: { dex: 255, nameEn: "Torchic", nameKo: "아차모", types: ["fire"], bst: 310, gen: 3, stage: 1, art: "/pokemon/art/255.png", sprite: "/pokemon/sprite/255.png" }, // tier1 red pv0 — 아차모→영치코→번치코 1단계(3단)
  135: { dex: 155, nameEn: "Cyndaquil", nameKo: "브케인", types: ["fire"], bst: 309, gen: 2, stage: 1, art: "/pokemon/art/155.png", sprite: "/pokemon/sprite/155.png" }, // tier1 red pv0 — 브케인→마그케인→블레이범 1단계(3단)
  136: { dex: 56, nameEn: "Mankey", nameKo: "망키", types: ["fighting"], bst: 305, gen: 1, stage: 1, art: "/pokemon/art/056.png", sprite: "/pokemon/sprite/056.png" }, // tier1 red pv0 — 망키→성원숭 1단계(2단)
  137: { dex: 37, nameEn: "Vulpix", nameKo: "식스테일", types: ["fire"], bst: 299, gen: 1, stage: 1, art: "/pokemon/art/037.png", sprite: "/pokemon/sprite/037.png" }, // tier1 red pv0 — 식스테일→나인테일 1단계(2단)
  138: { dex: 4, nameEn: "Charmander", nameKo: "파이리", types: ["fire"], bst: 309, gen: 1, stage: 1, art: "/pokemon/art/004.png", sprite: "/pokemon/sprite/004.png" }, // tier1 red pv0 — 파이리→리자드→리자몽 1단계(3단)
  139: { dex: 58, nameEn: "Growlithe", nameKo: "가디", types: ["fire"], bst: 350, gen: 1, stage: 1, art: "/pokemon/art/058.png", sprite: "/pokemon/sprite/058.png" }, // tier1 red pv0 — 가디→윈디 1단계(기본형만)
  140: { dex: 324, nameEn: "Torkoal", nameKo: "코터스", types: ["fire"], bst: 470, gen: 3, stage: 1, art: "/pokemon/art/324.png", sprite: "/pokemon/sprite/324.png" }, // tier1 red pv1 — 코터스 1단계(단일)
  201: { dex: 33, nameEn: "Nidorino", nameKo: "니드리노", types: ["poison"], bst: 365, gen: 1, stage: 2, art: "/pokemon/art/033.png", sprite: "/pokemon/sprite/033.png" }, // tier2 black pv1 — 니드런♂→니드리노→니드킹 2단계(3단)
  202: { dex: 30, nameEn: "Nidorina", nameKo: "니드리나", types: ["poison"], bst: 365, gen: 1, stage: 2, art: "/pokemon/art/030.png", sprite: "/pokemon/sprite/030.png" }, // tier2 black pv1 — 니드런♀→니드리나→니드퀸 2단계(3단)
  203: { dex: 24, nameEn: "Arbok", nameKo: "아보크", types: ["poison"], bst: 448, gen: 1, stage: 2, art: "/pokemon/art/024.png", sprite: "/pokemon/sprite/024.png" }, // tier2 black pv2 — 아보→아보크 2단계(2단)
  204: { dex: 75, nameEn: "Graveler", nameKo: "데구리", types: ["rock","ground"], bst: 390, gen: 1, stage: 2, art: "/pokemon/art/075.png", sprite: "/pokemon/sprite/075.png" }, // tier2 black pv2 — 꼬마돌→데구리→딱구리 2단계(3단)
  205: { dex: 42, nameEn: "Golbat", nameKo: "골뱃", types: ["poison","flying"], bst: 455, gen: 1, stage: 2, art: "/pokemon/art/042.png", sprite: "/pokemon/sprite/042.png" }, // tier2 black pv2 — 주뱃→골뱃→크로뱃 2단계(3단)
  206: { dex: 89, nameEn: "Muk", nameKo: "질뻐기", types: ["poison"], bst: 500, gen: 1, stage: 2, art: "/pokemon/art/089.png", sprite: "/pokemon/sprite/089.png" }, // tier2 black pv3 — 질퍽이→질뻐기 2단계(2단)
  207: { dex: 61, nameEn: "Poliwhirl", nameKo: "슈륙챙이", types: ["water"], bst: 385, gen: 1, stage: 2, art: "/pokemon/art/061.png", sprite: "/pokemon/sprite/061.png" }, // tier2 blue pv1 — 발챙이→슈륙챙이→강챙이 2단계(3단)
  208: { dex: 8, nameEn: "Wartortle", nameKo: "어니부기", types: ["water"], bst: 405, gen: 1, stage: 2, art: "/pokemon/art/008.png", sprite: "/pokemon/sprite/008.png" }, // tier2 blue pv1 — 꼬부기→어니부기→거북왕 2단계(3단)
  209: { dex: 55, nameEn: "Golduck", nameKo: "골덕", types: ["water"], bst: 500, gen: 1, stage: 2, art: "/pokemon/art/055.png", sprite: "/pokemon/sprite/055.png" }, // tier2 blue pv2 — 고라파덕→골덕 2단계(2단)
  210: { dex: 117, nameEn: "Seadra", nameKo: "시드라", types: ["water"], bst: 440, gen: 1, stage: 2, art: "/pokemon/art/117.png", sprite: "/pokemon/sprite/117.png" }, // tier2 blue pv2 — 쏘드라→시드라→킹드라 2단계(3단)
  211: { dex: 159, nameEn: "Croconaw", nameKo: "엘리게이", types: ["water"], bst: 405, gen: 2, stage: 2, art: "/pokemon/art/159.png", sprite: "/pokemon/sprite/159.png" }, // tier2 blue pv2 — 리아코→엘리게이→장크로다일 2단계(3단)
  212: { dex: 73, nameEn: "Tentacruel", nameKo: "독파리", types: ["water","poison"], bst: 515, gen: 1, stage: 2, art: "/pokemon/art/073.png", sprite: "/pokemon/sprite/073.png" }, // tier2 blue pv3 — 왕눈해→독파리 2단계(2단)
  213: { dex: 39, nameEn: "Jigglypuff", nameKo: "푸린", types: ["normal","fairy"], bst: 270, gen: 1, stage: 2, art: "/pokemon/art/039.png", sprite: "/pokemon/sprite/039.png" }, // tier2 white pv1 — 푸푸린→푸린→푸크린 2단계(3단)
  214: { dex: 35, nameEn: "Clefairy", nameKo: "삐삐", types: ["fairy"], bst: 323, gen: 1, stage: 2, art: "/pokemon/art/035.png", sprite: "/pokemon/sprite/035.png" }, // tier2 white pv1 — 삐→삐삐→픽시 2단계(3단)
  215: { dex: 288, nameEn: "Vigoroth", nameKo: "발바로", types: ["normal"], bst: 440, gen: 3, stage: 2, art: "/pokemon/art/288.png", sprite: "/pokemon/sprite/288.png" }, // tier2 white pv2 — 게을로→발바로→게을킹 2단계(3단)
  216: { dex: 20, nameEn: "Raticate", nameKo: "레트라", types: ["normal"], bst: 413, gen: 1, stage: 2, art: "/pokemon/art/020.png", sprite: "/pokemon/sprite/020.png" }, // tier2 white pv2 — 꼬렛→레트라 2단계(2단)
  217: { dex: 17, nameEn: "Pidgeotto", nameKo: "피죤", types: ["normal","flying"], bst: 349, gen: 1, stage: 2, art: "/pokemon/art/017.png", sprite: "/pokemon/sprite/017.png" }, // tier2 white pv2 — 구구→피죤→피죤투 2단계(3단)
  218: { dex: 22, nameEn: "Fearow", nameKo: "깨비드릴조", types: ["normal","flying"], bst: 442, gen: 1, stage: 2, art: "/pokemon/art/022.png", sprite: "/pokemon/sprite/022.png" }, // tier2 white pv3 — 깨비참→깨비드릴조 2단계(2단)
  219: { dex: 14, nameEn: "Kakuna", nameKo: "딱충이", types: ["bug","poison"], bst: 205, gen: 1, stage: 2, art: "/pokemon/art/014.png", sprite: "/pokemon/sprite/014.png" }, // tier2 green pv1 — 뿔충이→딱충이→독침붕 2단계(3단)
  220: { dex: 11, nameEn: "Metapod", nameKo: "단데기", types: ["bug"], bst: 205, gen: 1, stage: 2, art: "/pokemon/art/011.png", sprite: "/pokemon/sprite/011.png" }, // tier2 green pv1 — 캐터피→단데기→버터플 2단계(3단)
  221: { dex: 47, nameEn: "Parasect", nameKo: "파라섹트", types: ["bug","grass"], bst: 405, gen: 1, stage: 2, art: "/pokemon/art/047.png", sprite: "/pokemon/sprite/047.png" }, // tier2 green pv2 — 파라스→파라섹트 2단계(2단)
  222: { dex: 2, nameEn: "Ivysaur", nameKo: "이상해풀", types: ["grass","poison"], bst: 405, gen: 1, stage: 2, art: "/pokemon/art/002.png", sprite: "/pokemon/sprite/002.png" }, // tier2 green pv2 — 이상해씨→이상해풀→이상해꽃 2단계(3단)
  223: { dex: 44, nameEn: "Gloom", nameKo: "냄새꼬", types: ["grass","poison"], bst: 395, gen: 1, stage: 2, art: "/pokemon/art/044.png", sprite: "/pokemon/sprite/044.png" }, // tier2 green pv2 — 뚜벅쵸→냄새꼬→라플레시아 2단계(3단)
  224: { dex: 49, nameEn: "Venomoth", nameKo: "도나리", types: ["bug","poison"], bst: 450, gen: 1, stage: 2, art: "/pokemon/art/049.png", sprite: "/pokemon/sprite/049.png" }, // tier2 green pv3 — 콘팡→도나리 2단계(2단)
  225: { dex: 67, nameEn: "Machoke", nameKo: "근육몬", types: ["fighting"], bst: 405, gen: 1, stage: 2, art: "/pokemon/art/067.png", sprite: "/pokemon/sprite/067.png" }, // tier2 red pv1 — 알통몬→근육몬→괴력몬 2단계(3단)
  226: { dex: 5, nameEn: "Charmeleon", nameKo: "리자드", types: ["fire"], bst: 405, gen: 1, stage: 2, art: "/pokemon/art/005.png", sprite: "/pokemon/sprite/005.png" }, // tier2 red pv1 — 파이리→리자드→리자몽 2단계(3단)
  227: { dex: 256, nameEn: "Combusken", nameKo: "영치코", types: ["fire","fighting"], bst: 405, gen: 3, stage: 2, art: "/pokemon/art/256.png", sprite: "/pokemon/sprite/256.png" }, // tier2 red pv2 — 아차모→영치코→번치코 2단계(3단)
  228: { dex: 57, nameEn: "Primeape", nameKo: "성원숭", types: ["fighting"], bst: 455, gen: 1, stage: 2, art: "/pokemon/art/057.png", sprite: "/pokemon/sprite/057.png" }, // tier2 red pv2 — 망키→성원숭 2단계(2단)
  229: { dex: 156, nameEn: "Quilava", nameKo: "마그케인", types: ["fire"], bst: 405, gen: 2, stage: 2, art: "/pokemon/art/156.png", sprite: "/pokemon/sprite/156.png" }, // tier2 red pv2 — 브케인→마그케인→블레이범 2단계(3단)
  230: { dex: 38, nameEn: "Ninetales", nameKo: "나인테일", types: ["fire"], bst: 505, gen: 1, stage: 2, art: "/pokemon/art/038.png", sprite: "/pokemon/sprite/038.png" }, // tier2 red pv3 — 식스테일→나인테일 2단계(2단)
  301: { dex: 76, nameEn: "Golem", nameKo: "딱구리", types: ["rock","ground"], bst: 495, gen: 1, stage: 3, art: "/pokemon/art/076.png", sprite: "/pokemon/sprite/076.png" }, // tier3 black pv3 — 꼬마돌→데구리→딱구리 3단계(3단)
  302: { dex: 31, nameEn: "Nidoqueen", nameKo: "니드퀸", types: ["poison","ground"], bst: 505, gen: 1, stage: 3, art: "/pokemon/art/031.png", sprite: "/pokemon/sprite/031.png" }, // tier3 black pv4 — 니드런♀→니드리나→니드퀸 3단계(3단)
  303: { dex: 34, nameEn: "Nidoking", nameKo: "니드킹", types: ["poison","ground"], bst: 505, gen: 1, stage: 3, art: "/pokemon/art/034.png", sprite: "/pokemon/sprite/034.png" }, // tier3 black pv4 — 니드런♂→니드리노→니드킹 3단계(3단)
  304: { dex: 169, nameEn: "Crobat", nameKo: "크로뱃", types: ["poison","flying"], bst: 535, gen: 2, stage: 3, art: "/pokemon/art/169.png", sprite: "/pokemon/sprite/169.png" }, // tier3 black pv5 — 주뱃→골뱃→크로뱃 3단계(3단)
  305: { dex: 62, nameEn: "Poliwrath", nameKo: "강챙이", types: ["water","fighting"], bst: 510, gen: 1, stage: 3, art: "/pokemon/art/062.png", sprite: "/pokemon/sprite/062.png" }, // tier3 blue pv3 — 발챙이→슈륙챙이→강챙이 3단계(3단)
  306: { dex: 160, nameEn: "Feraligatr", nameKo: "장크로다일", types: ["water"], bst: 530, gen: 2, stage: 3, art: "/pokemon/art/160.png", sprite: "/pokemon/sprite/160.png" }, // tier3 blue pv4 — 리아코→엘리게이→장크로다일 3단계(3단)
  307: { dex: 9, nameEn: "Blastoise", nameKo: "거북왕", types: ["water"], bst: 530, gen: 1, stage: 3, art: "/pokemon/art/009.png", sprite: "/pokemon/sprite/009.png" }, // tier3 blue pv4 — 꼬부기→어니부기→거북왕 3단계(3단)
  308: { dex: 230, nameEn: "Kingdra", nameKo: "킹드라", types: ["water","dragon"], bst: 540, gen: 2, stage: 3, art: "/pokemon/art/230.png", sprite: "/pokemon/sprite/230.png" }, // tier3 blue pv5 — 쏘드라→시드라→킹드라 3단계(3단)
  309: { dex: 40, nameEn: "Wigglytuff", nameKo: "푸크린", types: ["normal","fairy"], bst: 435, gen: 1, stage: 3, art: "/pokemon/art/040.png", sprite: "/pokemon/sprite/040.png" }, // tier3 white pv3 — 푸푸린→푸린→푸크린 3단계(3단)
  310: { dex: 18, nameEn: "Pidgeot", nameKo: "피죤투", types: ["normal","flying"], bst: 479, gen: 1, stage: 3, art: "/pokemon/art/018.png", sprite: "/pokemon/sprite/018.png" }, // tier3 white pv4 — 구구→피죤→피죤투 3단계(3단)
  311: { dex: 36, nameEn: "Clefable", nameKo: "픽시", types: ["fairy"], bst: 483, gen: 1, stage: 3, art: "/pokemon/art/036.png", sprite: "/pokemon/sprite/036.png" }, // tier3 white pv4 — 삐→삐삐→픽시 3단계(3단)
  312: { dex: 289, nameEn: "Slaking", nameKo: "게을킹", types: ["normal"], bst: 670, gen: 3, stage: 3, art: "/pokemon/art/289.png", sprite: "/pokemon/sprite/289.png" }, // tier3 white pv5 — 게을로→발바로→게을킹 3단계(3단)
  313: { dex: 12, nameEn: "Butterfree", nameKo: "버터플", types: ["bug","flying"], bst: 395, gen: 1, stage: 3, art: "/pokemon/art/012.png", sprite: "/pokemon/sprite/012.png" }, // tier3 green pv3 — 캐터피→단데기→버터플 3단계(3단)
  314: { dex: 15, nameEn: "Beedrill", nameKo: "독침붕", types: ["bug","poison"], bst: 395, gen: 1, stage: 3, art: "/pokemon/art/015.png", sprite: "/pokemon/sprite/015.png" }, // tier3 green pv4 — 뿔충이→딱충이→독침붕 3단계(3단)
  315: { dex: 45, nameEn: "Vileplume", nameKo: "라플레시아", types: ["grass","poison"], bst: 490, gen: 1, stage: 3, art: "/pokemon/art/045.png", sprite: "/pokemon/sprite/045.png" }, // tier3 green pv4 — 뚜벅쵸→냄새꼬→라플레시아 3단계(3단)
  316: { dex: 3, nameEn: "Venusaur", nameKo: "이상해꽃", types: ["grass","poison"], bst: 525, gen: 1, stage: 3, art: "/pokemon/art/003.png", sprite: "/pokemon/sprite/003.png" }, // tier3 green pv5 — 이상해씨→이상해풀→이상해꽃 3단계(3단)
  317: { dex: 68, nameEn: "Machamp", nameKo: "괴력몬", types: ["fighting"], bst: 505, gen: 1, stage: 3, art: "/pokemon/art/068.png", sprite: "/pokemon/sprite/068.png" }, // tier3 red pv3 — 알통몬→근육몬→괴력몬 3단계(3단)
  318: { dex: 257, nameEn: "Blaziken", nameKo: "번치코", types: ["fire","fighting"], bst: 530, gen: 3, stage: 3, art: "/pokemon/art/257.png", sprite: "/pokemon/sprite/257.png" }, // tier3 red pv4 — 아차모→영치코→번치코 3단계(3단)
  319: { dex: 6, nameEn: "Charizard", nameKo: "리자몽", types: ["fire","flying"], bst: 534, gen: 1, stage: 3, art: "/pokemon/art/006.png", sprite: "/pokemon/sprite/006.png" }, // tier3 red pv4 — 파이리→리자드→리자몽 3단계(3단)
  320: { dex: 157, nameEn: "Typhlosion", nameKo: "블레이범", types: ["fire"], bst: 534, gen: 2, stage: 3, art: "/pokemon/art/157.png", sprite: "/pokemon/sprite/157.png" }, // tier3 red pv5 — 브케인→마그케인→블레이범 3단계(3단)
};

/** nobleId(1~10) → 1·2세대 전설 포켓몬. */
export const NOBLE_POKEMON: Record<number, PokemonSkin> = {
  1: { dex: 145, nameEn: "Zapdos", nameKo: "썬더", types: ["electric","flying"], bst: 580, gen: 1, stage: 1, art: "/pokemon/art/145.png", sprite: "/pokemon/sprite/145.png" }, // green4+red4 — 1세대 전설
  2: { dex: 146, nameEn: "Moltres", nameKo: "파이어", types: ["fire","flying"], bst: 580, gen: 1, stage: 1, art: "/pokemon/art/146.png", sprite: "/pokemon/sprite/146.png" }, // blue4+green4 — 1세대 전설
  3: { dex: 151, nameEn: "Mew", nameKo: "뮤", types: ["psychic"], bst: 600, gen: 1, stage: 1, art: "/pokemon/art/151.png", sprite: "/pokemon/sprite/151.png" }, // white4+blue4 — 1세대 전설
  4: { dex: 150, nameEn: "Mewtwo", nameKo: "뮤츠", types: ["psychic"], bst: 680, gen: 1, stage: 1, art: "/pokemon/art/150.png", sprite: "/pokemon/sprite/150.png" }, // white4+black4 — 1세대 전설
  5: { dex: 144, nameEn: "Articuno", nameKo: "프리져", types: ["ice","flying"], bst: 580, gen: 1, stage: 1, art: "/pokemon/art/144.png", sprite: "/pokemon/sprite/144.png" }, // red4+black4 — 1세대 전설
  6: { dex: 244, nameEn: "Entei", nameKo: "앤테이", types: ["fire"], bst: 580, gen: 2, stage: 1, art: "/pokemon/art/244.png", sprite: "/pokemon/sprite/244.png" }, // blue3+green3+red3 — 2세대 전설
  7: { dex: 250, nameEn: "Ho-Oh", nameKo: "칠색조", types: ["fire","flying"], bst: 680, gen: 2, stage: 1, art: "/pokemon/art/250.png", sprite: "/pokemon/sprite/250.png" }, // white3+blue3+green3 — 2세대 전설
  8: { dex: 249, nameEn: "Lugia", nameKo: "루기아", types: ["psychic","flying"], bst: 680, gen: 2, stage: 1, art: "/pokemon/art/249.png", sprite: "/pokemon/sprite/249.png" }, // white3+blue3+black3 — 2세대 전설
  9: { dex: 245, nameEn: "Suicune", nameKo: "스이쿤", types: ["water"], bst: 580, gen: 2, stage: 1, art: "/pokemon/art/245.png", sprite: "/pokemon/sprite/245.png" }, // white3+red3+black3 — 2세대 전설
  10: { dex: 243, nameEn: "Raikou", nameKo: "라이코", types: ["electric"], bst: 580, gen: 2, stage: 1, art: "/pokemon/art/243.png", sprite: "/pokemon/sprite/243.png" }, // green3+red3+black3 — 2세대 전설
};

/** 젬 색 → 타입 테마 (5색). */
export const GEM_TYPE_THEME: Record<Exclude<GemColorName, "gold">, GemTypeTheme> = {
  diamond: { color: "white", primaryType: "normal", allowedTypes: ["normal","ice","steel","fairy"] }, // normal×15, fairy×3
  sapphire: { color: "blue", primaryType: "water", allowedTypes: ["water","ice"] }, // water×18
  emerald: { color: "green", primaryType: "grass", allowedTypes: ["grass","bug"] }, // grass×7, bug×11
  ruby: { color: "red", primaryType: "fire", allowedTypes: ["fire","fighting"] }, // fire×13, fighting×5
  onyx: { color: "black", primaryType: "dark", allowedTypes: ["dark","ghost","poison","rock"] }, // poison×13, rock×5
};

/** 황금(조커) 토큰 테마 — 전기 타입(#F8D030 황금색). */
export const GOLD_THEME = {
  type: "electric",
  pokemon: { dex: 25, nameEn: "Pikachu", nameKo: "피카츄", types: ["electric"], bst: 320, gen: 1, stage: 2, art: "/pokemon/art/025.png", sprite: "/pokemon/sprite/025.png" },
} as const;

/** cardId 로 스킨 조회. 미등록 id 는 undefined(서버가 새 카드를 보낼 경우 UI 가 폴백하도록). */
export function cardPokemon(cardId: number): PokemonSkin | undefined {
  return CARD_POKEMON[cardId];
}

/** nobleId 로 스킨 조회. */
export function noblePokemon(nobleId: number): PokemonSkin | undefined {
  return NOBLE_POKEMON[nobleId];
}
