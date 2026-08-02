import { useState } from "react";
import { Gem } from "@/components/gem";
import { cn } from "@/lib/utils";
import {
  CARD_POKEMON,
  GEM_TYPE_THEME,
  GOLD_THEME,
  NOBLE_POKEMON,
  type PokemonSkin,
} from "@/games/splendor/pokemon-mapping.gen";
import type { GemColorName } from "@/store/types";

/**
 * 포켓몬 테마 표현 프리미티브 (art-direction.md §5·§6)
 * ---------------------------------------------------------------------------
 * **layout shift 0 이 이 파일의 존재 이유다.** 모든 이미지는 예외 없이
 * `position:absolute; inset:0` 로 **호출부가 이미 확정해 둔 박스**를 채운다. 즉
 *  - 이미지가 아직 안 왔을 때도 박스는 같은 자리·같은 크기를 점유하고,
 *  - 로드에 실패해도(onError) `null` 로 사라질 뿐 박스는 그대로 남는다.
 * 따라서 "로드 전 → 로드 후 → 로드 실패" 어느 전이에서도 형제 요소가 움직이지 않는다.
 * (in-flow 이미지를 쓰면 intrinsic size 가 레이아웃에 참여해 shift 가 생긴다 — 금지.)
 *
 * **포켓몬은 색의 근거가 아니다.** 보너스 색·토큰 색 판독은 젬(색) + 타입 글리프(형태)가
 * 담당하고, 삽화는 그 위에 얹히는 장식이다. 삽화가 없어도(에셋 디렉터리가 비어도) 게임은
 * 그대로 성립한다 — 아래 컴포넌트는 전부 skin 이 undefined 면 조용히 아무것도 렌더하지 않는다.
 */

/** `PokemonSkin` 과 `GOLD_THEME.pokemon`(as const) 을 모두 받기 위한 구조적 최소 타입. */
export interface ArtSkin {
  readonly nameKo: string;
  readonly art: string;
  readonly sprite: string;
}

/**
 * 도감번호 → 스킨 역인덱스.
 *
 * **한국어명을 코드에 손으로 적지 않기 위한 장치다.** 배경 실루엣처럼 "특정 포켓몬"을 지목해야
 * 하는 자리에서 도감번호(기계적으로 확인 가능한 값)만 쓰고, 이름·경로는 전부 생성물에서 가져온다.
 * (사람 기억으로 한글명을 적어 틀린 사고가 2건 있었다 — art-direction §4.1.)
 */
const SKIN_BY_DEX: ReadonlyMap<number, ArtSkin> = new Map<number, ArtSkin>([
  ...Object.values(CARD_POKEMON).map((s): [number, ArtSkin] => [s.dex, s]),
  ...Object.values(NOBLE_POKEMON).map((s): [number, ArtSkin] => [s.dex, s]),
  [GOLD_THEME.pokemon.dex, GOLD_THEME.pokemon],
]);

/** 도감번호로 스킨 조회. 카드/귀족/황금 풀에 없는 번호는 undefined(→ UI 폴백). */
export function skinByDex(dex: number): ArtSkin | undefined {
  return SKIN_BY_DEX.get(dex);
}

/** 대기실(006) 고정 배경 = 1세대 스타터 3마리 (art-direction §5.2). 카드 풀에 이미 있는 에셋. */
export const GEN1_STARTER_DEXES = [1, 4, 7] as const;

/**
 * 배경에 비칠 전설 포켓몬 (art-direction §5.2) — **이번 판에 공개된 귀족의 전설 중
 * `nobleId` 오름차순 최대 2마리**. "이번 판의 목표가 어렴풋이 비친다"는 의도이고,
 * 이미 귀족 타일용으로 받는 이미지라 **추가 다운로드가 0**이다(브라우저 캐시 공유).
 * 007 보드와 008 결과가 같은 규칙을 쓰도록 한 곳에 둔다.
 */
export function nobleBackdropSkins(nobles: ReadonlyArray<{ nobleId: number }>) {
  return [...nobles]
    .sort((a, b) => a.nobleId - b.nobleId)
    .slice(0, 2)
    .map((n) => NOBLE_POKEMON[n.nobleId] as ArtSkin | undefined);
}

export type { PokemonSkin };

/**
 * IP 고지 1줄 (art-direction §0 · req.md §3-1).
 *
 * `public/pokemon/ATTRIBUTION.md` 와 **같은 4요소**(권리자 표기 · 비공개 내부/개인용 범위 ·
 * PokeAPI 출처 · Splendor 저작권)를 담는다. 문구가 어긋나면 안 되므로 한 곳에서만 정의한다.
 * 정보 위계 최하위 — 게임 정보와 겹치지 않는 화면 하단에만 놓는다.
 *
 * ⚠️ 이 문구는 art-direction §8-5 기준 **승인 대기 상태의 초안**이다(확정되면 여기만 고친다).
 * 외부 링크를 만들지 않는다 — `start.sh` LAN 오프라인 실행에서 죽은 링크가 되지 않도록 평문.
 */
export function IpCreditLine({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "text-center text-[10px] leading-relaxed text-muted-foreground/70 text-balance",
        className,
      )}
    >
      포켓몬 및 관련 명칭·이미지는 Nintendo / GAME FREAK / The Pokémon Company의 저작물입니다. 본
      프로젝트는 권리자와 무관한 비공개 내부·개인용 실험이며, 이미지는 PokeAPI(pokeapi.co)에서 받아
      로컬에만 저장합니다. Splendor는 Space Cowboys / Asmodee의 저작물입니다.
    </p>
  );
}

/**
 * 큰 자리용 공식 아트워크(475×475) 오버레이.
 *
 * 호출부는 **크기가 확정된 `relative` 박스**를 만들고 그 안에 이 컴포넌트를 넣는다.
 * `alt` 를 주면 접근성 트리에 한국어명이 남고(§6.3 — 화면에 이름 텍스트는 없지만 의미는 남는다),
 * 주지 않으면 순수 장식으로 숨긴다.
 */
export function PokemonArt({
  skin,
  alt,
  className,
  style,
}: {
  skin?: ArtSkin;
  /** 접근성 이름(=nameKo). 생략하면 장식으로 간주해 aria-hidden. */
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  if (!skin || failed) return null;
  return (
    <img
      src={skin.art}
      alt={alt ?? ""}
      aria-hidden={alt ? undefined : true}
      // 치수 힌트: 레이아웃은 CSS(absolute+inset-0)가 이미 확정했고, 이 값은 브라우저의
      // 디코딩/스케일 힌트로만 쓰인다(레이아웃에 영향 없음 → shift 0 유지).
      width={475}
      height={475}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full object-contain select-none",
        className,
      )}
      style={style}
    />
  );
}

/**
 * 작은 자리용 픽셀 스프라이트(96×96) — 칩·토큰·좁은 배지 전용(§6.2).
 *
 * 스스로 **고정 크기 박스**(호출부가 `size-*` 로 지정)를 만들고 그 안에 이미지를 절대배치하므로
 * 이미지 유무와 무관하게 자리를 점유한다. 96px 를 넘겨 확대하지 않는다(흐려짐) — 확대가
 * 필요하면 `PokemonArt` 를 쓴다.
 */
export function PokemonSprite({
  skin,
  alt,
  className,
}: {
  skin?: ArtSkin;
  alt?: string;
  /** 크기를 정하는 클래스(예: `size-7`). 박스는 이미지와 무관하게 항상 이 크기다. */
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={cn("relative inline-block shrink-0 align-middle", className)}
    >
      {skin && !failed && (
        <img
          src={skin.sprite}
          alt={alt ?? ""}
          aria-hidden={alt ? undefined : true}
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
        />
      )}
    </span>
  );
}

/* ── 타입 글리프 ─────────────────────────────────────────────────────────────
   §5.3 "색 판독": 토큰·보너스 색 구분은 **젬 색 + 형태/심볼**로 유지한다. 공식 타입 아이콘은
   쓰지 않고(§6.2) 자체 제작 벡터를 쓴다. 6종이 서로 다른 실루엣이라 색각 이상에서도 구분된다. */

const TYPE_PATH: Record<string, React.ReactNode> = {
  // 노말(흰색) — 링
  normal: <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="3.2" />,
  // 물(파랑) — 물방울
  water: <path d="M12 2.5c0 0-7 8.2-7 12.2a7 7 0 0 0 14 0c0-4-7-12.2-7-12.2z" />,
  // 풀(초록) — 잎
  grass: (
    <path d="M20.5 3.2C9.8 3.2 3.5 9.6 3.5 17.4c0 1.4.2 2.6.5 3.4l2.2-2.2c.7-3.6 3.2-6.6 6.6-8.2-2.8 2.2-4.6 5-5.2 8C15.4 19.2 20.5 12.6 20.5 3.2z" />
  ),
  // 불꽃(빨강) — 화염
  fire: (
    <path d="M12.6 1.6c.4 4 3.2 5.2 4.6 8a6.4 6.4 0 1 1-11.4 4c0-3 1.8-4.6 3-6.6.2 1.8.9 2.8 2 2.8 1.2 0 2-1.1 2-2.9 0-1.9-.5-3.4-.2-5.3z" />
  ),
  // 악/어둠(검정) — 초승달
  dark: <path d="M16.4 2.4a9.6 9.6 0 1 0 5.2 14.8A7.9 7.9 0 0 1 16.4 2.4z" />,
  // 전기(황금) — 번개
  electric: <path d="M13.6 1.8 4.9 13.9h5l-1.3 8.3 8.9-12.6h-5.1z" />,
};

/** 젬 색 → 대표 타입 (art-direction §2). 황금은 카드에 배정되지 않는 전기 전용. */
export function gemType(color: GemColorName): string {
  return color === "gold" ? "electric" : GEM_TYPE_THEME[color].primaryType;
}

/** 젬 색의 대표 타입 심볼 — 색 외의 **두 번째 판독 축**(순수 장식 아님, 하지만 텍스트는 아님). */
export function TypeGlyph({
  color,
  className,
  style,
}: {
  color: GemColorName;
  className?: string;
  style?: React.CSSProperties;
}) {
  const path = TYPE_PATH[gemType(color)];
  if (!path) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("pointer-events-none", className)}
      style={style}
    >
      {path}
    </svg>
  );
}

/** 밝은 젬(다이아·황금) 위에는 어두운 글리프, 그 외에는 밝은 글리프가 대비가 크다. */
const GLYPH_ON_LIGHT = new Set<GemColorName>(["diamond", "gold"]);

/**
 * 토큰용 젬 — **색(젬) + 형태(타입 글리프)** 두 축으로 판독되는 조작 요소.
 *
 * 접근성 이름은 여전히 `Gem` 의 `aria-label`(=한국어 색 이름) 하나뿐이다. 글리프는
 * `aria-hidden` 장식이라 버튼의 접근성 이름을 오염시키지 않는다(뱅크 버튼 = "다이아몬드 4").
 */
export function GemToken({
  color,
  size = "lg",
  className,
  glyphClassName,
}: {
  color: GemColorName;
  size?: "sm" | "md" | "lg";
  className?: string;
  glyphClassName?: string;
}) {
  const onLight = GLYPH_ON_LIGHT.has(color);
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <Gem color={color} size={size} />
      <TypeGlyph
        color={color}
        className={cn("absolute inset-0 m-auto size-[52%]", glyphClassName)}
        style={{
          color: onLight ? "oklch(0.18 0.02 80 / 78%)" : "oklch(1 0 0 / 88%)",
          filter: onLight
            ? "drop-shadow(0 0.5px 0 oklch(1 0 0 / 45%))"
            : "drop-shadow(0 0.5px 0.5px oklch(0 0 0 / 65%))",
        }}
      />
    </span>
  );
}

/* ── 배경 레이어 ─────────────────────────────────────────────────────────────
   §5.1 위계: z0 베이스(테이블 펠트) → z1 포켓몬 실루엣 → z2 다크 스크림 → 이 위부터 "정보".
   §5.3 실효 처리: blur ≥ 8px · saturate ≤ 60% · opacity ≤ 0.20 + 스크림. */

/**
 * §5.3 이 요구하는 배경 실효 처리값 — 한 곳에서만 정의해 화면마다 어긋나지 않게 한다.
 * 기준: `blur ≥ 8px` **및** `saturate ≤ 60%` **및** `opacity ≤ 0.20`,
 *       스크림 적용 후 배경 최대 상대휘도 **≤ 0.15**.
 * 실측(1280×800 보드): 최대 상대휘도 0.03 대 — 상한 대비 여유가 커서 opacity 를 상한값까지 쓴다.
 */
const BACKDROP_FILTER = "blur(10px) saturate(45%)";
const BACKDROP_OPACITY = 0.2;

/**
 * 포켓몬 배경 실루엣 레이어.
 *
 * **정보 밀집 영역 뒤에 두지 않는다**(§5.3): 이미지는 컨테이너의 좌·우 **측면 잔여 공간**에만
 * 배치되고, 그 위에 다크 스크림이 한 겹 더 깔린다. 카드·패널·뱅크는 전부 불투명 서피스라
 * 이 레이어보다 위에서 자기 배경을 갖는다.
 *
 * 호출부 컨테이너는 `relative` + (원하면) `overflow-hidden` 이어야 한다. 이 레이어 자체는
 * 문서 흐름 밖(absolute inset-0)이라 **레이아웃에 어떤 영향도 주지 않는다**.
 */
export function PokemonBackdrop({
  skins,
  layout = "sides",
  height = "78%",
  className,
  // 실측상 최대 상대휘도가 상한(0.15)의 1/5 수준이라, 스크림을 42%→22% 로 낮춰
  // 테마 존재감을 올리면서도 기준을 크게 만족한다(측정값은 아래 §5.3 실측 참조).
  scrim = "oklch(0 0 0 / 22%)",
}: {
  /** 좌 → 우 순으로 배치할 스킨. 없으면 스크림만 남는다. */
  skins: Array<ArtSkin | undefined>;
  /**
   * `sides` = 좌·우 측면 잔여 공간(007 보드·008 결과 — 가운데는 카드/표가 점유).
   * `row`   = 가로로 균등 배치(006 대기실 — 스타터 3마리 로우).
   */
  layout?: "sides" | "row";
  /** 컨테이너 높이 대비 이미지 높이. */
  height?: string;
  className?: string;
  /** 이미지 위에 덮는 다크 스크림 색(대비 확보용). */
  scrim?: string;
}) {
  const shown = skins.filter(Boolean).slice(0, layout === "sides" ? 2 : 3) as ArtSkin[];
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {shown.map((skin, i) => (
        <BackdropImage
          key={`${skin.art}-${i}`}
          skin={skin}
          height={height}
          // sides: 좌우 끝으로 밀어 컨테이너 밖으로 살짝 흘린다.
          // row  : (i+0.5)/n 지점에 중심을 맞춰 균등 배치한다.
          position={
            layout === "sides"
              ? i === 0
                ? { left: "-6%" }
                : { right: "-6%" }
              : { left: `${((i + 0.5) / shown.length) * 100}%`, translateX: true }
          }
          mirrored={layout === "sides" && i === 1}
        />
      ))}
      {/* z2 스크림 — 배경 최대 상대휘도를 정보 레이어 아래로 눌러 놓는다(§5.3). */}
      <div className="absolute inset-0" style={{ background: scrim }} />
    </div>
  );
}

function BackdropImage({
  skin,
  height,
  position,
  mirrored,
}: {
  skin: ArtSkin;
  height: string;
  position: { left?: string; right?: string; translateX?: boolean };
  mirrored: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={skin.art}
      alt=""
      aria-hidden="true"
      width={475}
      height={475}
      loading="lazy"
      decoding="async"
      // 배경은 정보가 아니므로 카드 삽화보다 늦게 받아도 된다.
      fetchPriority="low"
      draggable={false}
      onError={() => setFailed(true)}
      // 높이 %만 지정하고 너비는 auto(1:1 원본) → 컨테이너 크기에 따라 자동 스케일.
      className="absolute top-1/2 w-auto object-contain select-none"
      style={{
        height,
        left: position.left,
        right: position.right,
        transform: `translateY(-50%)${position.translateX ? " translateX(-50%)" : ""}${
          mirrored ? " scaleX(-1)" : ""
        }`,
        filter: BACKDROP_FILTER,
        opacity: BACKDROP_OPACITY,
      }}
    />
  );
}
