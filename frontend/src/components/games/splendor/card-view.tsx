import { Crown } from "lucide-react";
import { Gem } from "@/components/gem";
import { cn } from "@/lib/utils";
import {
  GEM_ORDER,
  type CardInfo,
  type GemColorName,
  type NobleInfo,
  type TokenMap,
} from "@/store/types";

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
          "flex aspect-[3/4] w-full flex-col items-center justify-center rounded-xl border border-gold/20 bg-gradient-to-br from-secondary to-background text-muted-foreground",
          className,
        )}
      >
        <span className="text-gilt text-2xl font-bold">◆</span>
        <span className="mt-1 text-[10px]">예약(비공개)</span>
      </div>
    );
  }
  const bonus: GemColorName | null = card.bonus;
  return (
    <div
      className={cn(
        "card-lux group relative flex aspect-[3/4] w-full flex-col justify-between rounded-xl bg-card p-2.5 transition-all",
        affordable && "ring-gold",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="inline-flex items-center gap-1 rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-bold text-gold ring-1 ring-gold/20">
          T{TIER_LABEL[card.tier] ?? card.tier}
        </span>
        <span className="flex items-center gap-1">
          {card.prestige > 0 && (
            <span className="text-gilt text-lg leading-none font-bold tabular-nums">{card.prestige}</span>
          )}
          {bonus && <Gem color={bonus} size="md" />}
        </span>
      </div>
      <CostRow cost={card.cost} className="mt-1" />
      {children && <div className="mt-2 flex gap-1">{children}</div>}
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
