import { Coins, Crown, Gem as GemIcon, Layers } from "lucide-react";
import { Gem } from "@/components/gem";
import { cn } from "@/lib/utils";
import { GEM_ORDER, tokenTotal, type GemColorName, type PlayerInfo } from "@/store/types";

const ALL_COLORS: GemColorName[] = [...GEM_ORDER, "gold"];

/**
 * 색별 토큰/보너스 칩 줄 — **한 줄 고정(nowrap)**.
 * 테이블 뷰의 패널 행은 고정 높이라 줄바꿈이 생기면 안 된다(칩이 늘어나도 높이 불변).
 */
function ChipRow({
  map,
  colors,
  bonus,
  label,
}: {
  map: Record<string, number | undefined>;
  colors: GemColorName[];
  bonus?: boolean;
  label: string;
}) {
  const shown = colors.filter((c) => (map[c] ?? 0) > 0);
  return (
    <div className="flex min-w-0 items-center gap-1 overflow-hidden" title={label}>
      {bonus ? (
        <GemIcon className="size-3 shrink-0 text-gold/70" />
      ) : (
        <Coins className="size-3 shrink-0 text-muted-foreground" />
      )}
      {shown.length === 0 ? (
        <span className="text-[11px] text-muted-foreground">—</span>
      ) : (
        shown.map((c) => (
          <span
            key={c}
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums",
              bonus ? "bg-gold/10 ring-1 ring-gold/25" : "bg-black/25 ring-1 ring-white/10",
            )}
          >
            <Gem color={c} size="sm" className="!size-3" />
            {map[c]}
          </span>
        ))
      )}
    </div>
  );
}

/**
 * 플레이어 패널 (테이블 뷰: 상대는 상단 행, 나는 하단 행).
 *
 * - **고정 2줄 구조**(이름줄 + 칩줄)라 토큰/보너스가 늘어도 높이가 변하지 않는다(layout shift 0).
 * - 턴 주체 표현: `isCurrent` 면 금색 링 + 활성 톤, 아니면 톤다운(opacity) → 화면을 한 번 보면
 *   누구 턴인지 읽힌다. 톤다운은 opacity 만 쓰므로 위치/크기에 영향이 없다.
 */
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
        "card-lux relative flex h-full min-w-0 items-center gap-2.5 overflow-hidden rounded-xl bg-card px-3 py-2 transition-all duration-300",
        isCurrent
          ? "ring-gold bg-gold-muted/20"
          : "opacity-65 saturate-75 hover:opacity-90", // 턴 아님 → 톤다운
      )}
    >
      {/* 현재 턴 표시 바(좌측) — 색 외에 형태로도 구분 */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 left-0 w-1 transition-colors",
          isCurrent ? "bg-gold" : "bg-transparent",
        )}
      />
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
          isMe ? "bg-gold-muted text-gold" : "bg-secondary text-secondary-foreground",
        )}
      >
        {initial}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* 1줄: 닉네임 + 배지 */}
        <div className="flex min-w-0 items-center gap-1">
          <span className="truncate text-sm leading-none font-medium">{player.nickname}</span>
          {player.isHost && <Crown className="size-3 shrink-0 text-gold" />}
          {isMe && (
            <span className="shrink-0 rounded bg-gold/15 px-1 text-[9px] font-semibold text-gold">
              YOU
            </span>
          )}
          {/* 라벨은 "진행 중" 하나로 통일 — "내 턴"/"관전" 문구는 상단 TurnIndicator 가 단독으로 갖는다
              (같은 문구가 화면에 두 번 나오면 사용자에게도, 접근성 트리에서도 중복이 된다). */}
          {isCurrent && (
            <span className="shrink-0 rounded bg-gold px-1 text-[9px] font-bold text-gold-foreground">
              진행 중
            </span>
          )}
          {player.conn === "disconnected" && (
            <span className="shrink-0 rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-300">
              접속 끊김
            </span>
          )}
          {player.conn === "dropped" && (
            <span className="shrink-0 rounded bg-red-500/15 px-1 text-[9px] font-semibold text-red-400">
              이탈
            </span>
          )}
          <span className="ml-1 inline-flex shrink-0 items-center gap-0.5 text-[10px] text-muted-foreground">
            <Layers className="size-3" />
            {(player.ownedCardIds ?? []).length}장
          </span>
          {(player.reservedCardIds ?? []).length > 0 && (
            <span className="shrink-0 text-[10px] text-muted-foreground">
              예약 {(player.reservedCardIds ?? []).length}
            </span>
          )}
        </div>
        {/* 2줄: 토큰 칩 · 보너스 칩 (한 줄 고정, 넓은 화면에서 좌우 균형을 위해 가운데 정렬) */}
        <div className="flex min-w-0 items-center justify-center gap-2 overflow-hidden">
          <ChipRow map={tokens} colors={ALL_COLORS} label="보유 토큰" />
          <span className="h-3 w-px shrink-0 bg-border/60" />
          <ChipRow map={bonuses} colors={GEM_ORDER} bonus label="카드 보너스(상시 할인)" />
        </div>
      </div>

      {/* 우측: 보유 토큰 합계 + 명성 */}
      <div className="flex shrink-0 items-center gap-3">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 text-[11px] tabular-nums",
            held > 10 ? "font-semibold text-red-400" : "text-muted-foreground",
          )}
          title="보유 토큰 합계(턴 종료 시 10개 초과분 반환)"
        >
          <GemIcon className="size-3" />
          {held}/10
        </span>
        <div className="text-right">
          <div className="text-gilt text-xl leading-none font-bold tabular-nums">
            {player.prestige}
          </div>
          <div className="text-[9px] leading-none text-muted-foreground">명성</div>
        </div>
      </div>
    </div>
  );
}
