import { Crown, LogOut, RotateCcw, Trophy } from "lucide-react";
import { GemToken, IpCreditLine } from "./pokemon-art";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resultReasonText, type GameResult } from "@/store/types";
import { sameUserId } from "@/store/user-id";

/** screen-008-result: 순위·승자·최종 점수 + 다시하기/나가기 */
export function ResultScreen({
  result,
  myUserId,
  busy,
  onRematch,
  onLeave,
}: {
  result: GameResult;
  myUserId: string;
  busy: boolean;
  onRematch: () => void;
  onLeave: () => void;
}) {
  const ranking = [...result.ranking].sort((a, b) => a.rank - b.rank);
  const winners = ranking.filter((r) => r.isWinner);

  return (
    <div className="animate-fade-up mx-auto flex w-full max-w-lg flex-col items-center gap-6 py-8">
      {/* 보석 헤더 — 보드와 같은 판독 규칙(젬 색 + 타입 글리프)을 그대로 쓴다. */}
      <div className="flex gap-2">
        {(["emerald", "sapphire", "ruby", "diamond", "onyx", "gold"] as const).map((g) => (
          <GemToken key={g} color={g} size="md" />
        ))}
      </div>

      <div className="text-center">
        <Trophy className="mx-auto mb-2 size-8 text-gold" />
        <h2 className="text-gilt text-3xl font-semibold tracking-tight">게임 종료</h2>
        <p className="mt-1 text-sm text-muted-foreground">{resultReasonText(result.reason)}</p>
      </div>

      {/* 승자 스포트라이트 */}
      {winners.length > 0 && (
        <div
          className="ring-gold animate-pulse-ring flex flex-col items-center gap-1 rounded-2xl px-8 py-4 text-center"
          // 배경 실루엣 위에 놓이므로 **불투명 서피스**로 만든다(§5.1 — 반투명 패널 위 텍스트 금지).
          // 이전의 `bg-gold-muted`(투명도 14%)와 같은 색감이되 card 위에 합성해 불투명하다.
          style={{ background: "color-mix(in oklab, var(--gold) 14%, var(--card))" }}
        >
          <span className="inline-flex items-center gap-1.5 text-gilt text-xl font-bold">
            <Crown className="size-5 text-gold" />
            {winners.map((w) => w.nickname).join(", ")}
          </span>
          <span className="text-xs text-muted-foreground">
            {winners.length > 1 ? "공동 승리" : "승리"}
          </span>
        </div>
      )}

      {/* 순위표 */}
      <div className="card-lux w-full overflow-hidden rounded-2xl bg-card">
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-x-3 border-b border-border/50 px-4 py-2 text-[11px] font-medium text-muted-foreground">
          <span>순위</span>
          <span>플레이어</span>
          <span className="text-right">명성</span>
          <span className="text-right">카드</span>
        </div>
        {ranking.map((r) => {
          const isMe = sameUserId(r.userId, myUserId);
          return (
            <div
              key={r.userId}
              className={cn(
                "grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 px-4 py-2.5 text-sm",
                r.isWinner && "bg-gold/10",
              )}
            >
              <span className={cn("w-5 text-center font-bold tabular-nums", r.isWinner ? "text-gold" : "text-muted-foreground")}>
                {r.rank}
              </span>
              <span className="flex items-center gap-1.5 truncate">
                {r.isWinner && <Crown className="size-3.5 shrink-0 text-gold" />}
                <span className="truncate font-medium">{r.nickname}</span>
                {isMe && (
                  <span className="rounded bg-gold/15 px-1 text-[9px] font-semibold text-gold">YOU</span>
                )}
              </span>
              <span className="text-right text-lg font-bold tabular-nums text-gilt">{r.prestige}</span>
              <span className="text-right tabular-nums text-muted-foreground">{r.ownedCards}</span>
            </div>
          );
        })}
      </div>

      <div className="flex w-full gap-2">
        <Button className="flex-1" onClick={onRematch} disabled={busy}>
          <RotateCcw className="size-4" /> 다시 하기
        </Button>
        <Button variant="outline" onClick={onLeave} disabled={busy}>
          <LogOut className="size-4" /> 나가기
        </Button>
      </div>

      {/* IP 고지 — 정보 위계 최하위(art-direction §0). */}
      <IpCreditLine />
    </div>
  );
}
