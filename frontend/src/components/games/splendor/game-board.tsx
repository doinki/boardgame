import { useCallback, useEffect, useRef, useState } from "react";
import { Ban, Check, Coins, Crown, LogOut, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { Gem } from "@/components/gem";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DevCard, NobleTile } from "./card-view";
import { PlayerPanel } from "./player-panel";
import { DiscardDialog } from "./discard-dialog";
import { useNet } from "@/net/session-context";
import { NetError } from "@/net";
import { useGameStore } from "@/store/game-store";
import {
  GEM_ORDER,
  type CardInfo,
  type GameSnapshot,
  type GemColorName,
  type PlayerInfo,
} from "@/store/types";

/** 카드 지불 가능 여부(보너스 할인 + 황금 대체) — 클라 미리보기(서버 권위) */
function canAfford(card: CardInfo, me: PlayerInfo): boolean {
  const tokens = me.tokens ?? {};
  const bonuses = me.bonuses ?? {};
  let goldNeed = 0;
  for (const c of GEM_ORDER) {
    const need = Math.max(0, (card.cost[c] ?? 0) - (bonuses[c] ?? 0));
    goldNeed += Math.max(0, need - (tokens[c] ?? 0));
  }
  return goldNeed <= (tokens.gold ?? 0);
}

const BANK_COLORS: GemColorName[] = [...GEM_ORDER, "gold"];

/** turnDeadlineEpochMs(절대) → 남은 초. 0/미설정이면 null */
function useTurnCountdown(deadlineMs: number): number | null {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    if (!deadlineMs || deadlineMs <= 0) {
      setRemaining(null);
      return;
    }
    const tick = () => setRemaining(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadlineMs]);
  return remaining;
}

export function GameBoard({ onLeave }: { onLeave: () => void }) {
  const game = useGameStore((s) => s.game);
  const myUserId = useGameStore((s) => s.myUserId);
  const nobleVisit = useGameStore((s) => s.nobleVisit);
  const client = useNet();
  const [busy, setBusy] = useState(false);
  const [picks, setPicks] = useState<GemColorName[]>([]);
  const seen = useRef<Map<number, CardInfo>>(new Map());

  useEffect(() => {
    if (game) for (const c of game.boardCards) seen.current.set(c.cardId, c);
  }, [game]);

  // 귀족 방문 연출 (NobleVisitNoti)
  const players = game?.players;
  useEffect(() => {
    if (!nobleVisit) return;
    const who = players?.find((p) => p.userId === nobleVisit.userId)?.nickname ?? "플레이어";
    toast.success("귀족 방문!", { description: `${who} 님이 귀족을 획득했습니다 (명성 +3)` });
  }, [nobleVisit, players]);

  const remaining = useTurnCountdown(game?.turnDeadlineEpochMs ?? 0);

  const me = game?.players.find((p) => p.userId === myUserId) ?? null;
  const myTurn = !!game && game.currentTurnUserId === myUserId;
  const mustDiscard = me?.mustDiscard ?? false;
  const canAct = myTurn && !mustDiscard && !busy;

  // 내 턴이 아니면 토큰 선택 초기화
  useEffect(() => {
    if (!canAct) setPicks([]);
  }, [canAct]);

  const run = useCallback(async (fn: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toast.error("오류", { description: err instanceof NetError ? err.message : fallback });
    } finally {
      setBusy(false);
    }
  }, []);

  if (!game || !me) return null;

  const bank = game.bank;
  const isTwoSame = picks.length === 2 && picks[0] === picks[1];

  function clickGem(c: GemColorName) {
    if (!canAct || c === "gold") return;
    const count = picks.filter((p) => p === c).length;
    if (count > 0) {
      if (count === 1 && picks.length === 1 && (bank[c] ?? 0) >= 4) {
        setPicks([c, c]); // 같은 색 2개
      } else {
        const idx = picks.indexOf(c);
        setPicks(picks.filter((_, i) => i !== idx)); // 하나 제거
      }
      return;
    }
    if (isTwoSame) return; // 2개 모드에선 다른 색 불가
    if (picks.length >= 3) return;
    if ((bank[c] ?? 0) < 1) return;
    setPicks([...picks, c]);
  }

  function confirmTake() {
    if (picks.length === 0) return;
    const distinct = [...new Set(picks)];
    void run(async () => {
      if (isTwoSame) await client.takeTokens("two_same", [picks[0]]);
      else await client.takeTokens("three_different", distinct);
      setPicks([]);
    }, "토큰을 획득할 수 없습니다.");
  }

  const reserve = (opts: { cardId?: number; deckTier?: number }) =>
    void run(() => client.reserveCard(opts), "예약할 수 없습니다.");
  const purchase = (source: "board" | "reserved", cardId: number) =>
    void run(() => client.purchaseCard(source, cardId), "구매할 수 없습니다.");
  const discard = (d: Parameters<typeof client.discardTokens>[0]) =>
    void run(() => client.discardTokens(d), "반환할 수 없습니다.");

  const currentName =
    game.players.find((p) => p.userId === game.currentTurnUserId)?.nickname ?? "?";
  const canReserve = canAct && (me.reservedCardIds ?? []).length < 3;
  const myReserved = (me.reservedCardIds ?? []).map((id) => seen.current.get(id) ?? null);

  return (
    // 데스크탑 전용: 뷰포트(헤더 제외) 100% 높이 고정, 무스크롤. 내부를 flex 로 높이 배분.
    <div className="animate-fade-up mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-col gap-2 overflow-hidden px-3 py-2">
      {/* 턴 배너 (고정 높이) */}
      <div className="card-lux flex shrink-0 items-center justify-between gap-3 rounded-xl bg-card px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="shrink-0 text-muted-foreground">턴 {game.turnNumber}</span>
          <span className="truncate font-medium">{currentName}의 턴</span>
          {game.finalRound && (
            <Badge variant="outline" className="shrink-0 text-[10px] text-gold">
              최종 라운드
            </Badge>
          )}
          {!myTurn && !mustDiscard && (
            <span className="hidden items-center gap-1 truncate text-xs text-muted-foreground sm:inline-flex">
              <Ban className="size-3.5 shrink-0" /> {currentName}의 턴을 기다리는 중…
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {remaining !== null && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold tabular-nums",
                remaining <= 10 ? "bg-red-500/15 text-red-400" : "bg-secondary text-muted-foreground",
              )}
            >
              <Timer className="size-3.5" />
              {remaining}s
            </span>
          )}
          {myTurn ? (
            <span className="ring-gold rounded-full bg-gold-muted px-2.5 py-1 text-xs font-semibold text-gold">
              내 턴
            </span>
          ) : (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">관전</span>
          )}
          <Button variant="ghost" size="sm" onClick={onLeave}>
            <LogOut className="size-4" /> 나가기
          </Button>
        </div>
      </div>

      {game.finalRound && (
        <div className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gold/30 bg-gold-muted py-1 text-sm font-semibold text-gold">
          <Crown className="size-4" /> 최종 라운드 — 누군가 명성 15점에 도달했습니다
        </div>
      )}

      {/* 플레이어 패널 (고정 높이, 인원수 만큼 컬럼) */}
      <div
        className="grid shrink-0 gap-2"
        style={{ gridTemplateColumns: `repeat(${game.players.length}, minmax(0, 1fr))` }}
      >
        {[...game.players]
          .sort((a, b) => a.seat - b.seat)
          .map((p) => (
            <PlayerPanel
              key={p.userId}
              player={p}
              isMe={p.userId === myUserId}
              isCurrent={p.userId === game.currentTurnUserId}
            />
          ))}
      </div>

      {/* 메인 플레이 영역 (남는 높이 전부): 보드 + 사이드바 */}
      <div className="flex min-h-0 flex-1 gap-3">
        {/* 보드: 귀족 + 3티어 (가용 높이에 맞춰 카드 스케일) */}
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {game.nobles.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 overflow-x-auto">
              <span className="shrink-0 text-[10px] text-muted-foreground">귀족</span>
              {game.nobles.map((n) => (
                <NobleTile key={n.nobleId} noble={n} />
              ))}
            </div>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            {[3, 2, 1].map((tier) => {
              const cards = game.boardCards.filter((c) => c.tier === tier);
              const deckLeft = game.deckCounts[tier - 1] ?? 0;
              return (
                <div key={tier} className="flex min-h-0 flex-1 items-stretch justify-center gap-2">
                  {/* 덱 (카드와 동일 비율) */}
                  <div className="card-lux flex aspect-[3/4] h-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-gradient-to-br from-secondary to-background p-1 text-center">
                    <span className="text-gilt text-base leading-none font-bold">T{tier}</span>
                    <span className="text-[9px] text-muted-foreground">덱 {deckLeft}</span>
                    {canReserve && deckLeft > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 px-1 text-[9px]"
                        onClick={() => reserve({ deckTier: tier })}
                      >
                        예약
                      </Button>
                    )}
                  </div>
                  {/* 공개 카드 4슬롯 (높이 기준으로 스케일) */}
                  {Array.from({ length: 4 }).map((_, i) => {
                    const card = cards[i];
                    if (!card) {
                      return (
                        <div
                          key={i}
                          className="aspect-[3/4] h-full shrink-0 rounded-xl border border-dashed border-border/40"
                        />
                      );
                    }
                    const affordable = canAfford(card, me);
                    return (
                      <div key={card.cardId} className="aspect-[3/4] h-full shrink-0">
                        <DevCard card={card} affordable={canAct && affordable}>
                          {canAct && (
                            <>
                              <Button
                                size="sm"
                                className="h-6 flex-1 px-1 text-[10px]"
                                disabled={!affordable}
                                onClick={() => purchase("board", card.cardId)}
                              >
                                구매
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 flex-1 px-1 text-[10px]"
                                disabled={!canReserve}
                                onClick={() => reserve({ cardId: card.cardId })}
                              >
                                예약
                              </Button>
                            </>
                          )}
                        </DevCard>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* 사이드바: 토큰 뱅크 + 내 예약 카드 */}
        <div className="flex w-56 shrink-0 flex-col gap-2">
          <div className="card-lux shrink-0 rounded-xl bg-card p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Coins className="size-3.5" /> 토큰 더미
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {BANK_COLORS.map((c) => {
                const n = bank[c] ?? 0;
                const picked = picks.filter((p) => p === c).length;
                const selectable = canAct && c !== "gold" && n > 0;
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={!selectable}
                    onClick={() => clickGem(c)}
                    className={cn(
                      "relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 transition-all",
                      selectable ? "hover:-translate-y-0.5 hover:bg-secondary" : "opacity-60",
                      picked > 0 && "ring-gold bg-gold-muted",
                    )}
                    title={c === "gold" ? "황금(예약 시에만 획득)" : undefined}
                  >
                    <Gem color={c} size="md" />
                    <span className="text-xs font-semibold tabular-nums">{n}</span>
                    {picked > 0 && (
                      <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-gold-foreground">
                        {picked}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {canAct && (
              <p className="mt-1.5 text-[10px] leading-tight text-muted-foreground">
                클릭해 선택: 서로 다른 3색 / 같은 색 2개(더미≥4)
              </p>
            )}
          </div>

          {/* 내 예약 카드 */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-1 shrink-0 text-xs text-muted-foreground">
              내 예약 카드 ({myReserved.length}/3)
            </div>
            <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-1.5 overflow-y-auto">
              {myReserved.map((card, i) => (
                <div key={card?.cardId ?? `r${i}`} className="aspect-[3/4]">
                  <DevCard
                    card={card}
                    faceDown={!card}
                    affordable={canAct && !!card && canAfford(card, me)}
                  >
                    {canAct && card && (
                      <Button
                        size="sm"
                        className="h-6 w-full px-1 text-[10px]"
                        disabled={!canAfford(card, me)}
                        onClick={() => purchase("reserved", card.cardId)}
                      >
                        구매
                      </Button>
                    )}
                  </DevCard>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 토큰 선택 액션 트레이 (고정 오버레이 — 스크롤 유발 안 함) */}
      {picks.length > 0 && (
        <div className="animate-fade-up fixed inset-x-0 bottom-0 z-40 border-t border-gold/25 bg-background/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
            <span className="text-sm text-muted-foreground">
              {isTwoSame ? "같은 색 2개" : `서로 다른 ${new Set(picks).size}색`}
            </span>
            <div className="flex gap-1">
              {picks.map((c, i) => (
                <Gem key={i} color={c} size="md" />
              ))}
            </div>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" onClick={() => setPicks([])} disabled={busy}>
                <X className="size-4" /> 취소
              </Button>
              <Button onClick={confirmTake} disabled={busy}>
                <Check className="size-4" /> 가져오기
              </Button>
            </div>
          </div>
        </div>
      )}

      <DiscardDialog open={mustDiscard} tokens={me.tokens ?? {}} busy={busy} onConfirm={discard} />
    </div>
  );
}

/** 스냅샷 미도착 시 placeholder */
export function isGameReady(game: GameSnapshot | null): game is GameSnapshot {
  return !!game && game.players.length > 0;
}
