import { Hammer, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Gem } from "@/components/gem";
import type { RoomInfo } from "@/store/types";

/**
 * screen-007-game-board 플레이스홀더.
 * 인게임 보드/규칙은 2회차 범위. 1회차는 게임 시작 전환만 확인한다.
 */
export function GamePlaceholder({ room, onLeave }: { room: RoomInfo | null; onLeave: () => void }) {
  return (
    <div className="animate-fade-up mx-auto flex w-full max-w-lg flex-col items-center gap-6 text-center">
      <div className="flex gap-2">
        {(["emerald", "sapphire", "ruby", "diamond", "onyx", "gold"] as const).map((g) => (
          <Gem key={g} color={g} size="md" className="animate-fade-up" />
        ))}
      </div>
      <div>
        <h2 className="text-gilt text-2xl font-semibold tracking-tight">게임이 시작되었습니다</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {room ? `${room.players.length}인 테이블` : "테이블"}이 준비되었습니다.
        </p>
      </div>

      <div className="card-lux flex items-center gap-3 rounded-xl bg-card px-5 py-4 text-left text-sm text-muted-foreground">
        <Hammer className="size-5 shrink-0 text-gold" />
        <span>
          인게임 보드(토큰·개발 카드·귀족·턴 진행)는 <strong className="text-foreground">2회차</strong>에
          구현됩니다. 이번 회차는 접속·매칭·대기실·게임 시작 전환까지 지원합니다.
        </span>
      </div>

      <Button variant="outline" onClick={onLeave}>
        <LogOut className="size-4" />
        대기실 나가기
      </Button>
    </div>
  );
}
