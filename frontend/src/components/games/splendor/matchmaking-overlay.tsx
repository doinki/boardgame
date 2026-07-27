import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Gem } from "@/components/gem";

/** screen-005-matchmaking: 빠른 매칭 대기 (취소만 허용) */
export function MatchmakingOverlay({ onCancel, busy }: { onCancel: () => void; busy: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="animate-fade-up flex flex-col items-center gap-8 text-center">
      {/* 회전하는 보석 링 */}
      <div className="relative flex size-40 items-center justify-center">
        <div className="absolute inset-0 animate-spin [animation-duration:6s]">
          {(["emerald", "sapphire", "ruby", "diamond", "onyx", "gold"] as const).map((g, i, arr) => {
            const angle = (i / arr.length) * 360;
            return (
              <span
                key={g}
                className="absolute top-1/2 left-1/2"
                style={{ transform: `rotate(${angle}deg) translateY(-72px) rotate(-${angle}deg)` }}
              >
                <Gem color={g} size="md" />
              </span>
            );
          })}
        </div>
        <div className="animate-pulse-ring flex size-20 items-center justify-center rounded-full border border-gold/40 bg-gold-muted">
          <span className="text-gilt text-2xl font-semibold tabular-nums">
            {mm}:{ss}
          </span>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold tracking-tight">상대를 찾는 중…</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          공개 방에서 함께 플레이할 상대를 매칭하고 있습니다.
        </p>
      </div>

      <Button variant="outline" onClick={onCancel} disabled={busy}>
        <X className="size-4" />
        매칭 취소
      </Button>
    </div>
  );
}
