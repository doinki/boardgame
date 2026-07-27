import { Clock, Play, Users } from "lucide-react";
import { Gem } from "@/components/gem";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { GameEntry } from "@/games/registry";

/** 게임 선택 카드 (플랫폼 로비). coming-soon 은 비활성. */
export function GameCard({
  game,
  canPlay,
  onPlay,
}: {
  game: GameEntry;
  canPlay: boolean;
  onPlay: (game: GameEntry) => void;
}) {
  const available = game.status === "available";
  return (
    <div
      className={cn(
        "card-lux group relative flex flex-col overflow-hidden rounded-2xl bg-card p-5 transition-all duration-300",
        available
          ? "hover:-translate-y-1 hover:shadow-2xl"
          : "opacity-70 saturate-[0.5]",
      )}
    >
      {/* 상단 보석 띠 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30 blur-2xl">
        <div className="mx-auto flex justify-center gap-3 pt-2">
          {game.gems.map((g) => (
            <Gem key={g} color={g} size="lg" />
          ))}
        </div>
      </div>

      <div className="relative flex items-start justify-between">
        <div className="flex -space-x-1.5">
          {game.gems.slice(0, 5).map((g) => (
            <Gem key={g} color={g} size="sm" className="transition-transform group-hover:rotate-[55deg]" />
          ))}
        </div>
        {!available && <Badge variant="outline" className="text-[10px]">준비 중</Badge>}
      </div>

      <h3 className="mt-4 text-lg font-semibold tracking-tight">{game.name}</h3>
      <p className="text-gilt text-xs font-medium">{game.tagline}</p>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
        {game.description}
      </p>

      <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" /> {game.minPlayers}–{game.maxPlayers}인
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" /> 약 {game.durationMin}분
        </span>
      </div>

      <Button
        className="mt-5 w-full"
        disabled={!available || !canPlay}
        onClick={() => onPlay(game)}
        title={!canPlay ? "먼저 닉네임을 입력하세요" : undefined}
      >
        <Play className="size-4" />
        {available ? "입장하기" : "준비 중"}
      </Button>
    </div>
  );
}
