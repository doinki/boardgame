import { Gem, GEM_VAR } from "@/components/gem";
import { cn } from "@/lib/utils";
import { cardPokemon } from "@/games/splendor/pokemon-mapping.gen";
import { PokemonArt, TypeGlyph } from "./pokemon-art";
import { GEM_ORDER, type CardInfo, type GemColorName, type TokenMap } from "@/store/types";

/**
 * 카드 내부 치수 규칙(중요)
 * ---------------------------------------------------------------------------
 * 카드 루트는 `@container`(container-type: inline-size)이고, 내부 모든 치수는
 * **cqw = 카드 너비의 %** 로 표기한다. 카드는 항상 `aspect-[3/4]` 래퍼가 크기를 정하므로
 * 너비 ∝ 높이 → 해상도(1280×800/1440×900/1920×1080)마다 카드가 커지면 글자·배지·버튼도
 * 같은 비율로 커진다. px 하드코딩이 없으므로 작은 해상도에서 내부 요소가 카드를 넘겨
 * 100vh 무스크롤을 깨뜨리는 일이 구조적으로 발생하지 않는다.
 *
 * cqw 는 "가장 가까운 조상 컨테이너" 기준으로 해석되므로, `@container` 를 선언한 루트
 * 자신에는 cqw 를 쓰지 않는다(패딩은 내부 정보 컬럼이 담당).
 */

/**
 * 카드 내부 고정 슬롯 치수 (cqw = 카드 너비 %)
 *
 * 비용 영역은 **항상 1행 고정**이다. 색 종류가 1~5개 어떻든 5칸을 가로로 배치하므로
 * 줄바꿈이 구조적으로 불가능하고 높이가 변하지 않는다(2행 예약을 없애 카드 높이 ~20cqw 를
 * 삽화 영역으로 돌렸다 — 배지는 cqw 라 카드가 커지면 같이 커지므로 "카드가 커지면 한 행에 더
 * 들어간다"는 가정은 성립하지 않고, 대신 배지 1개를 가로로 슬림하게(젬 위 / 숫자 아래) 만들어
 * 5칸이 항상 들어가게 했다).
 */
const COST_H = "19cqw"; // 비용 영역 1행 고정(≈22px @1280×800, ≈44px @2000×1250)
const ACTION_H = "21cqw"; // 액션(구매/예약) 슬롯 높이 — 항상 예약해 카드 하단에 고정
const ART_TOP = "17cqw"; // 삽화 슬롯 상단(헤더 아래)
const ART_BOTTOM = "44cqw"; // 삽화 슬롯 하단(= 비용 19 + 간격 4 + 액션 21)

/**
 * 카드 배경 젬 아트 — 저작권 안전한 자체 생성(인라인 SVG). 외부 이미지/CDN/폰트 없음.
 * 보너스 색을 currentColor 로 받아 파셋(면)별 명암을 opacity 로 표현하고, 티어가 높을수록
 * 밝고 화려하게(intensity). 정보(비용/명성/보너스)를 가리지 않도록 낮은 불투명도 + 하단 페이드.
 * defs/gradient/filter 미사용 → 12+ 장 동시 렌더에도 가볍고 SSR 안전.
 *
 * **포켓몬 테마에서도 폐기하지 않는다**(art-direction §0 "기준 변경 경위"): 포켓몬 삽화 아래에
 * 항상 깔려 있어 ① 이미지가 없거나 로드에 실패해도 카드가 보너스 색을 유지하고(폴백)
 * ② 삽화가 정상일 때는 **보너스 색 워시**로서 색 판독을 한 겹 더 받쳐 준다.
 * `dim` 은 삽화가 올라갈 때 젬 아트를 죽여 삽화가 주인공이 되게 하는 배율이다.
 */
function CardGemArt({ color, tier, dim = 1 }: { color: GemColorName; tier: number; dim?: number }) {
  const i = (tier >= 3 ? 1 : tier === 2 ? 0.82 : 0.62) * dim; // 티어별 명도 × 삽화 유무
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 160"
      preserveAspectRatio="xMidYMin slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ color: GEM_VAR[color] }}
    >
      {/* 은은한 광채 */}
      <circle cx="60" cy="44" r="52" fill="currentColor" opacity={0.12 * i} />
      {/* 커팅된 보석(마름모) — 파셋별 명암 */}
      <polygon points="60,8 102,48 60,92 18,48" fill="currentColor" opacity={0.16 * i} />
      <polygon points="60,8 18,48 60,50" fill="currentColor" opacity={0.22 * i} />
      <polygon points="60,8 102,48 60,50" fill="currentColor" opacity={0.34 * i} />
      <polygon points="18,48 60,92 60,50" fill="currentColor" opacity={0.14 * i} />
      <polygon points="102,48 60,92 60,50" fill="currentColor" opacity={0.26 * i} />
      {/* 테이블(윗면) 하이라이트 */}
      <polygon points="60,8 78,30 60,42 42,30" fill="currentColor" opacity={0.5 * i} />
      {/* 티어3 추가 광택 */}
      {tier >= 3 && (
        <polygon points="60,8 66,20 60,26 54,20" fill="currentColor" opacity={0.85 * dim} />
      )}
    </svg>
  );
}

/**
 * 색별 비용 배지 — **고정 높이 슬롯**.
 *
 * 카드마다 비용 색 종류가 1~4종(정본 데이터 실측: 1종 25장·2종 20장·3종 30장·4종 15장,
 * 이론상 최대 5종)으로 달라 예전 구조(`flex-wrap` + 가변 높이)에서는 줄바꿈 여부에 따라
 * 카드 내부 요소가 아래로 밀리는 layout shift 가 생겼다(3종 카드 costTop 97px vs 2종 121px).
 *
 * 해결: 컨테이너 높이를 **항상 1행분(COST_H)** 으로 예약하고 최대 5칸(젬 5색)이 언제나 한 줄에
 * 들어가도록 배지를 슬림하게(젬 위 / 숫자 아래) 만들어 줄바꿈을 구조적으로 불가능하게 했다.
 * 배지 개수가 1개든 5개든
 *  - 첫 배지 행의 y 좌표가 모든 카드에서 동일하고,
 *  - 비용 영역 아래(=액션 슬롯) 위치도 항상 동일하다.
 * (초기 구현은 2행 예약이었으나 #6 에서 1행으로 바꿨다 — 남는 높이는 삽화 슬롯이 가져갔다.)
 */
export function CostSlots({ cost, className }: { cost: TokenMap; className?: string }) {
  const entries = GEM_ORDER.filter((c) => (cost[c] ?? 0) > 0);
  return (
    <div
      className={cn(
        // 1행 고정 + nowrap + 중앙정렬. 최대 5칸(젬 5색)이 항상 들어가므로 줄바꿈이 불가능하다.
        // 스트립 전체에 반투명 backdrop 을 한 번만 깔아(개별 pill 대신) 삽화 위에서도 판독된다.
        // w-fit + mx-auto: backdrop 이 내용 폭만 감싸 비용 1~2종 카드에서 빈 띠처럼 보이지 않게 한다.
        // (높이는 COST_H 로 고정이라 개수와 무관한 y 불변은 그대로 유지된다 — 폭만 달라진다.)
        // bg-black/60: 삽화가 들어오면서 스트립 배후가 더 밝아질 수 있으므로, 비용 배지 대비
        // 기준(§5.3 ≥ 7:1)을 배후와 무관하게 보장하도록 자체 서피스를 진하게 깐다.
        "mx-auto flex w-fit shrink-0 items-center justify-center gap-[2.5cqw] overflow-hidden rounded-full bg-black/60 px-[2.5cqw] ring-1 ring-white/10 backdrop-blur-[2px]",
        className,
      )}
      style={{ height: COST_H }}
    >
      {entries.length === 0 ? (
        <span className="text-[8.5cqw] leading-none text-muted-foreground">무료</span>
      ) : (
        entries.map((c) => (
          <span
            key={c}
            className="flex shrink-0 flex-col items-center gap-[0.5cqw] leading-none"
            title={`비용 ${cost[c]}`}
          >
            <Gem color={c} size="sm" className="!size-[8.5cqw]" />
            <span className="text-[8cqw] leading-none font-bold tabular-nums drop-shadow">
              {cost[c]}
            </span>
          </span>
        ))
      )}
    </div>
  );
}

const TIER_LABEL: Record<number, string> = { 1: "I", 2: "II", 3: "III" };

/** 개발 카드 (공개/예약 공용) */
export function DevCard({
  card,
  affordable,
  children,
  faceDown,
  className,
}: {
  card?: CardInfo | null;
  affordable?: boolean;
  faceDown?: boolean;
  children?: React.ReactNode; // 액션 버튼 슬롯
  className?: string;
}) {
  if (faceDown || !card) {
    return (
      <div
        className={cn(
          "@container flex h-full w-full flex-col items-center justify-center rounded-xl border border-gold/20 bg-gradient-to-br from-secondary to-background text-muted-foreground",
          className,
        )}
      >
        <span className="text-gilt text-[21cqw] leading-none font-bold">◆</span>
        <span className="mt-[3cqw] text-[8.8cqw] leading-none">예약(비공개)</span>
      </div>
    );
  }
  const bonus: GemColorName | null = card.bonus;
  const skin = cardPokemon(card.cardId);
  // 크기는 호출부 래퍼(aspect-[3/4] + 높이/너비)가 결정. DevCard 는 부모를 채운다.
  // @container: 내부 치수를 카드 너비 비율(cqw)로 잡기 위한 컨테이너 선언.
  return (
    <div
      className={cn(
        "card-lux group @container relative h-full w-full overflow-hidden rounded-xl bg-card transition-all",
        affordable && "ring-gold",
        className,
      )}
    >
      {/*
        ── 삽화 슬롯 ──────────────────────────────────────────────────────────
        **위치·크기가 고정된 박스**다(top/bottom 이 cqw 상수 → 카드 크기에만 비례).
        박스 크기가 이미지와 무관하게 이미 확정돼 있으므로 **이미지 로드 전/후 layout shift 가 0**이고,
        정보 레이어(헤더·비용·액션)는 이 슬롯 밖에 있어 삽화가 정보를 밀어내지 않는다.

        레이어: 젬 아트(보너스 색 워시 · 폴백) → 포켓몬 공식 아트워크.
        삽화가 없거나 로드에 실패하면 `PokemonArt` 가 스스로 사라지고 젬 아트만 남는다
        (에셋 디렉터리를 비워도 게임이 성립해야 한다는 요구 — art-direction §1-4).
      */}
      <div
        className="pointer-events-none absolute inset-x-0 overflow-hidden"
        style={{ top: ART_TOP, bottom: ART_BOTTOM }}
      >
        {bonus && <CardGemArt color={bonus} tier={card.tier} dim={skin ? 0.45 : 1} />}
        {/* 화면에 이름 텍스트는 넣지 않는다(§6.3). 의미는 alt 로만 남긴다 — 값은 생성물의
            nameKo 를 그대로 쓰며 사람이 타이핑하지 않는다(한글명 오기 사고 2건의 재발 방지). */}
        <PokemonArt
          skin={skin}
          alt={skin?.nameKo}
          className="drop-shadow-[0_2px_6px_oklch(0_0_0/45%)]"
        />
      </div>

      {/*
        ── 보너스 색 판독 레이어 ───────────────────────────────────────────────
        **포켓몬 타입으로 색을 추론하게 만들지 않는다.** 삽화가 들어와도 "이 카드가 무슨 색을
        주는가"는 아래 두 개의 명시적 신호로만 읽는다:
          ① 카드 전 둘레의 보너스 색 내부 링 (멀리서 보드를 훑을 때의 1차 신호)
          ② 우상단 보너스 배지 = 젬(색) + 타입 글리프(형태) — 색각 이상 대비 2축
        링은 삽화·배경 위에 그려지므로 삽화가 아무리 화려해도 색 신호가 묻히지 않는다.
      */}
      {bonus && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            // 3겹으로 쌓는다(먼저 쓴 것이 위에 그려짐 → 바깥에서 안쪽 순서):
            //   ① 1px 밝은 헤어라인 — **어두운 젬(오닉스)도 링의 존재가 보이게** 하는 구조 신호.
            //      색 대비만으로는 검정 카드 위의 검정 링이 원리적으로 3:1 을 넘을 수 없으므로,
            //      "링이 있다"는 사실은 밝기로, "무슨 색인가"는 아래 색 밴드로 분리해 전달한다.
            //   ② 보너스 색 밴드 — 색 판독의 1차 신호. 어두운 젬은 흰색을 15% 섞어 색상(hue)이
            //      드러나게 살짝 들어올린다(색 정체성은 유지 — 오닉스는 여전히 가장 어둡다).
            //   ③ 안쪽 어두운 분리선 — 삽화와 색 밴드가 붙어 번지는 것을 막는다.
            boxShadow: [
              "inset 0 0 0 1px oklch(1 0 0 / 42%)",
              `inset 0 0 0 2.8cqw color-mix(in oklab, ${GEM_VAR[bonus]} 85%, white)`,
              "inset 0 0 0 3.8cqw oklch(0 0 0 / 60%)",
            ].join(", "),
          }}
        />
      )}
      {/* 하단 페이드 — 비용/명성 가독성 보장 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-card via-card/88 to-transparent" />

      {/* 정보(항상 아트 위에) — 상단 헤더 / (여백) / 고정 비용 슬롯 / 하단 고정 액션 슬롯 */}
      <div className="relative flex h-full flex-col p-[7cqw]">
        <div className="flex shrink-0 items-start justify-between">
          <span className="inline-flex items-center gap-[1.75cqw] rounded bg-black/60 px-[5cqw] py-[1.5cqw] text-[8.8cqw] leading-none font-bold text-gold ring-1 ring-gold/20 backdrop-blur-sm">
            T{TIER_LABEL[card.tier] ?? card.tier}
          </span>
          {/* 명성 + 보너스 배지는 삽화 위에 겹치므로 **불투명 서피스(§5.1 z3)** 를 깔고 올린다
              — 반투명 패널 위 숫자 금지 규칙을 명성 점수에도 적용한 것. */}
          <span className="flex items-center gap-[3cqw] rounded-full bg-black/60 py-[1cqw] pr-[1cqw] pl-[3.5cqw] ring-1 ring-white/15 backdrop-blur-sm">
            {card.prestige > 0 && (
              <span className="text-gilt text-[15.8cqw] leading-none font-bold tabular-nums drop-shadow">
                {card.prestige}
              </span>
            )}
            {bonus && (
              <span className="relative inline-flex shrink-0">
                <Gem color={bonus} size="md" className="!size-[21cqw]" />
                <TypeGlyph
                  color={bonus}
                  className="absolute inset-0 m-auto size-[52%]"
                  style={{
                    color:
                      bonus === "diamond" || bonus === "gold"
                        ? "oklch(0.18 0.02 80 / 78%)"
                        : "oklch(1 0 0 / 88%)",
                    filter: "drop-shadow(0 0.5px 0.5px oklch(0 0 0 / 55%))",
                  }}
                />
              </span>
            )}
          </span>
        </div>

        {/* mt-auto: 남는 높이를 아트에 주고, 비용+액션 블록을 카드 하단에 붙인다.
            비용/액션 높이가 모두 고정이므로 두 블록의 y 좌표가 모든 카드에서 동일하다. */}
        <CostSlots cost={card.cost} className="mt-auto" />

        {/* 액션 슬롯: 버튼이 없을 때(내 턴 아님)도 **항상 높이를 예약** → 턴이 바뀌어도 비용 배지가 밀리지 않는다. */}
        <div
          className="mt-[3.5cqw] flex shrink-0 items-stretch gap-[3.5cqw]"
          style={{ height: ACTION_H }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/* 귀족 타일은 테이블 뷰 재구성에서 상단 공동목표 라인의 `NobleChip`(game-board.tsx)으로 대체됐다. */
