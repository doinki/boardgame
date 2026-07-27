import { cn } from "@/lib/utils";
import type { GemColorName } from "@/store/types";

/** 젬 색 → Tailwind 테마 CSS 변수 (SVG fill/color 에도 사용) */
export const GEM_VAR: Record<GemColorName, string> = {
  emerald: "var(--gem-emerald)",
  sapphire: "var(--gem-sapphire)",
  ruby: "var(--gem-ruby)",
  diamond: "var(--gem-diamond)",
  onyx: "var(--gem-onyx)",
  gold: "var(--gem-gold)",
};

const GEM_LABEL: Record<GemColorName, string> = {
  emerald: "에메랄드",
  sapphire: "사파이어",
  ruby: "루비",
  diamond: "다이아몬드",
  onyx: "오닉스",
  gold: "황금",
};

const SIZES = { sm: "size-4", md: "size-6", lg: "size-9" } as const;

/** 보석 토큰 비주얼 (색만 표현하는 장식/식별용 프리미티브) */
export function Gem({
  color,
  size = "md",
  className,
}: {
  color: GemColorName;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const c = GEM_VAR[color];
  return (
    <span
      role="img"
      aria-label={GEM_LABEL[color]}
      title={GEM_LABEL[color]}
      className={cn(
        "inline-block rotate-45 rounded-[30%] ring-1 ring-black/20",
        SIZES[size],
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(120% 120% at 30% 25%, color-mix(in oklab, ${c} 55%, white) 0%, ${c} 45%, color-mix(in oklab, ${c} 70%, black) 100%)`,
        boxShadow: `0 2px 6px -2px ${c}, inset 0 1px 2px oklch(1 0 0 / 45%)`,
      }}
    />
  );
}
