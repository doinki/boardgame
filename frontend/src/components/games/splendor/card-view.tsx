import { Crown } from "lucide-react";
import { Gem, GEM_VAR } from "@/components/gem";
import { cn } from "@/lib/utils";
import {
  GEM_ORDER,
  type CardInfo,
  type GemColorName,
  type NobleInfo,
  type TokenMap,
} from "@/store/types";

/**
 * 카드 배경 젬 아트 — 저작권 안전한 자체 생성(인라인 SVG). 외부 이미지/CDN/폰트 없음.
 * 보너스 색을 currentColor 로 받아 파셋(면)별 명암을 opacity 로 표현하고, 티어가 높을수록
 * 밝고 화려하게(intensity). 정보(비용/명성/보너스)를 가리지 않도록 낮은 불투명도 + 하단 페이드.
 * defs/gradient/filter 미사용 → 12+ 장 동시 렌더에도 가볍고 SSR 안전.
 */
function CardGemArt({ color, tier }: { color: GemColorName; tier: number }) {
  const i = tier >= 3 ? 1 : tier === 2 ? 0.82 : 0.62; // 티어별 명도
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
        <polygon points="60,8 66,20 60,26 54,20" fill="currentColor" opacity={0.85} />
      )}
    </svg>
  );
}

/** 색별 비용/요구 뱃지 (작은 젬 + 숫자) */
export function CostRow({ cost, className }: { cost: TokenMap; className?: string }) {
  const entries = GEM_ORDER.filter((c) => (cost[c] ?? 0) > 0);
  if (entries.length === 0) return <span className={cn("text-xs text-muted-foreground", className)}>무료</span>;
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {entries.map((c) => (
        <span
          key={c}
          className="inline-flex items-center gap-0.5 rounded-full bg-black/30 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ring-1 ring-white/10"
        >
          <Gem color={c} size="sm" className="!size-3" />
          {cost[c]}
        </span>
      ))}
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
          "flex h-full w-full flex-col items-center justify-center rounded-xl border border-gold/20 bg-gradient-to-br from-secondary to-background text-muted-foreground",
          className,
        )}
      >
        <span className="text-gilt text-2xl font-bold">◆</span>
        <span className="mt-1 text-[10px]">예약(비공개)</span>
      </div>
    );
  }
  const bonus: GemColorName | null = card.bonus;
  // 크기는 호출부 래퍼(aspect-[3/4] + 높이/너비)가 결정. DevCard 는 부모를 채운다.
  return (
    <div
      className={cn(
        "card-lux group relative h-full w-full overflow-hidden rounded-xl bg-card p-2 transition-all",
        affordable && "ring-gold",
        className,
      )}
    >
      {/* 자체 생성 테마 아트(배경) */}
      {bonus && <CardGemArt color={bonus} tier={card.tier} />}
      {/* 상단 색 액센트 바 (티어 높을수록 진하게) */}
      {bonus && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1"
          style={{
            background: GEM_VAR[bonus],
            opacity: card.tier >= 3 ? 0.9 : card.tier === 2 ? 0.6 : 0.4,
          }}
        />
      )}
      {/* 하단 페이드 — 비용/명성 가독성 보장 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-card via-card/85 to-transparent" />

      {/* 정보(항상 아트 위에) */}
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="inline-flex items-center gap-1 rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-bold text-gold ring-1 ring-gold/20 backdrop-blur-sm">
            T{TIER_LABEL[card.tier] ?? card.tier}
          </span>
          <span className="flex items-center gap-1">
            {card.prestige > 0 && (
              <span className="text-gilt text-lg leading-none font-bold tabular-nums drop-shadow">
                {card.prestige}
              </span>
            )}
            {bonus && <Gem color={bonus} size="md" />}
          </span>
        </div>
        <CostRow cost={card.cost} className="mt-1" />
        {children && <div className="mt-2 flex gap-1">{children}</div>}
      </div>
    </div>
  );
}

/** 귀족 타일 (회차 2는 표시만, 자동 획득 판정은 회차 3) */
export function NobleTile({ noble }: { noble: NobleInfo }) {
  return (
    <div className="card-lux flex w-20 shrink-0 flex-col items-center gap-1 rounded-lg bg-card p-2">
      <span className="inline-flex items-center gap-0.5 text-gilt text-sm font-bold">
        <Crown className="size-3.5 text-gold" />3
      </span>
      <div className="flex flex-col items-center gap-0.5">
        {GEM_ORDER.filter((c) => (noble.requirement[c] ?? 0) > 0).map((c) => (
          <span key={c} className="inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums">
            <Gem color={c} size="sm" className="!size-3" />
            {noble.requirement[c]}
          </span>
        ))}
      </div>
    </div>
  );
}
