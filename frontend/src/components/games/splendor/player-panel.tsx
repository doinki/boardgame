import { Crown, Gem as GemIcon, Layers } from "lucide-react";
import { Gem } from "@/components/gem";
import { cn } from "@/lib/utils";
import { GEM_ORDER, tokenTotal, type GemColorName, type PlayerInfo } from "@/store/types";

const ALL_COLORS: GemColorName[] = [...GEM_ORDER, "gold"];

/** 색별 토큰/보너스 칩 줄 */
function ChipRow({
  map,
  colors,
  bonus,
}: {
  map: Record<string, number | undefined>;
  colors: GemColorName[];
  bonus?: boolean;
}) {
  const shown = colors.filter((c) => (map[c] ?? 0) > 0);
  if (shown.length === 0) return <span className="text-[11px] text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((c) => (
        <span
          key={c}
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
            bonus ? "bg-gold/10 ring-1 ring-gold/25" : "bg-black/25 ring-1 ring-white/10",
          )}
        >
          <Gem color={c} size="sm" className="!size-3" />
          {map[c]}
        </span>
      ))}
    </div>
  );
}

export function PlayerPanel({
  player,
  isMe,
  isCurrent,
}: {
  player: PlayerInfo;
  isMe: boolean;
  isCurrent: boolean;
}) {
  const tokens = player.tokens ?? {};
  const bonuses = player.bonuses ?? {};
  const held = tokenTotal(tokens);
  const initial = player.nickname.trim().charAt(0).toUpperCase() || "?";
  return (
    <div
      className={cn(
        "card-lux flex flex-col gap-2 rounded-xl bg-card p-3 transition-all",
        isCurrent ? "ring-gold animate-pulse-ring" : isMe ? "ring-1 ring-gold/30" : "",
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
            isMe ? "bg-gold-muted text-gold" : "bg-secondary text-secondary-foreground",
          )}
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-sm font-medium">{player.nickname}</span>
            {player.isHost && <Crown className="size-3 shrink-0 text-gold" />}
            {isMe && (
              <span className="rounded bg-gold/15 px-1 text-[9px] font-semibold text-gold">YOU</span>
            )}
            {player.conn === "disconnected" && (
              <span className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-300">
                접속 끊김
              </span>
            )}
            {player.conn === "dropped" && (
              <span className="rounded bg-red-500/15 px-1 text-[9px] font-semibold text-red-400">
                이탈
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-0.5">
              <Layers className="size-3" />
              {(player.ownedCardIds ?? []).length}장
            </span>
            {(player.reservedCardIds ?? []).length > 0 && (
              <span>예약 {(player.reservedCardIds ?? []).length}</span>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="text-gilt text-xl leading-none font-bold tabular-nums">{player.prestige}</div>
          <div className="text-[9px] text-muted-foreground">명성</div>
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr] items-start gap-x-2 gap-y-1 text-[10px]">
        <span className="pt-1 text-muted-foreground">토큰</span>
        <div className="flex items-center gap-1.5">
          <ChipRow map={tokens} colors={ALL_COLORS} />
          <span
            className={cn(
              "ml-auto inline-flex items-center gap-0.5 tabular-nums",
              held > 10 ? "font-semibold text-red-400" : "text-muted-foreground",
            )}
          >
            <GemIcon className="size-3" />
            {held}/10
          </span>
        </div>
        <span className="pt-1 text-muted-foreground">보너스</span>
        <ChipRow map={bonuses} colors={GEM_ORDER} bonus />
      </div>
    </div>
  );
}
