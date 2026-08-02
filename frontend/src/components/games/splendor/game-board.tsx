import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Coins, Crown, LogOut, X } from "lucide-react";
import { toast } from "sonner";
import { Gem, GEM_VAR } from "@/components/gem";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DevCard } from "./card-view";
import { PlayerPanel } from "./player-panel";
import { TurnIndicator } from "./turn-indicator";
import { DiscardDialog } from "./discard-dialog";
import {
  GemToken,
  nobleBackdropSkins,
  PokemonArt,
  PokemonBackdrop,
  PokemonSprite,
} from "./pokemon-art";
import { cardPokemon, noblePokemon, GOLD_THEME } from "@/games/splendor/pokemon-mapping.gen";
import { useNet } from "@/net/session-context";
import { NetError } from "@/net";
import { gameStore, useGameStore } from "@/store/game-store";
import { sameUserId } from "@/store/user-id";
import {
  GEM_ORDER,
  type CardInfo,
  type GameSnapshot,
  type GemColorName,
  type NobleInfo,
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

/**
 * turnDeadlineEpochMs(서버 절대시각) → 남은 초 + 남은 비율.
 *
 * **표시 전용**이다. 마감 판정은 서버 권위이고 클라는 렌더만 한다(0 이하는 0 으로 클램프).
 * 링 게이지용 총 시간은 서버 설정(현재 60s)을 하드코딩하지 않고, **그 턴에서 처음 관측한 잔여시간**을
 * 총량으로 잡아 비율을 만든다(서버 config 가 바뀌어도 따라간다). 재접속으로 턴 도중 합류하면
 * 링이 부분 채워진 상태로 시작하지만, 숫자(잔여 초)는 항상 정확하다.
 */
function useTurnCountdown(deadlineMs: number): { remaining: number | null; ratio: number } {
  const [remaining, setRemaining] = useState<number | null>(null);
  const totalRef = useRef(1);
  useEffect(() => {
    if (!deadlineMs || deadlineMs <= 0) {
      setRemaining(null);
      return;
    }
    totalRef.current = Math.max(1, deadlineMs - Date.now());
    const tick = () => setRemaining(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadlineMs]);
  const ratio =
    remaining === null ? 0 : Math.max(0, Math.min(1, (remaining * 1000) / totalRef.current));
  return { remaining, ratio };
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

  /**
   * 귀족 방문 연출 (NobleVisitNoti) — **seq 기반 멱등**.
   *
   * 이전 결함: deps 에 `players`(스냅샷 파생 참조)가 있어 `applyGameState` 가 game 을 통째로
   * 교체할 때마다(=턴 전환마다) effect 가 재실행됐고, store 의 `nobleVisit` 은 소비되지 않아
   * non-null 로 남아(sticky) 토스트가 반복 발화됐다.
   *
   * 수정: `nobleVisit.seq` 를 ref 로 기억해 **같은 방문은 1회만** 발화한다(StrictMode 이중 실행도
   * 같은 fiber 의 ref 를 공유하므로 1회로 수렴). 닉네임은 `players` 대신 store 를 직접 읽어
   * deps 를 `nobleVisit` 하나로 줄였다(참조 변경에 반응하지 않음).
   * seq 는 store 인스턴스 전역 증가값이라(resetSession 이 초기화하지 않음) 새 게임의 첫 방문도
   * 항상 새 seq → 정상 발화되고, 같은 귀족의 재방문(seq 증가)도 다시 발화된다.
   * nobleVisit 이 null 로 정리되면(로비 이탈/다시하기) 가드도 초기화한다.
   */
  const lastNobleSeq = useRef<number | null>(null);
  useEffect(() => {
    if (!nobleVisit) {
      lastNobleSeq.current = null;
      return;
    }
    if (lastNobleSeq.current === nobleVisit.seq) return; // 이미 연출한 방문 → 재발화 차단
    lastNobleSeq.current = nobleVisit.seq;
    const who =
      gameStore.getState().game?.players.find((p) => sameUserId(p.userId, nobleVisit.userId))
        ?.nickname ??
      "플레이어";
    toast.success("귀족 방문!", { description: `${who} 님이 귀족을 획득했습니다 (명성 +3)` });
  }, [nobleVisit]);

  const { remaining, ratio } = useTurnCountdown(game?.turnDeadlineEpochMs ?? 0);

  const me = game?.players.find((p) => sameUserId(p.userId, myUserId)) ?? null;
  const myTurn = !!game && sameUserId(game.currentTurnUserId, myUserId);
  const mustDiscard = me?.mustDiscard ?? false;
  const canAct = myTurn && !mustDiscard && !busy;

  // 내 턴 진입 1회성 인지 신호 (토스트/사운드 없이 시각 펄스만)
  const [justMine, setJustMine] = useState(false);
  useEffect(() => {
    if (!myTurn) return;
    setJustMine(true);
    const id = setTimeout(() => setJustMine(false), 1600);
    return () => clearTimeout(id);
  }, [myTurn]);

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

  const opponents = useMemo(
    () =>
      (game?.players ?? [])
        .filter((p) => !sameUserId(p.userId, myUserId))
        .sort((a, b) => a.seat - b.seat),
    [game?.players, myUserId],
  );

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
    game.players.find((p) => sameUserId(p.userId, game.currentTurnUserId))?.nickname ?? "?";
  const canReserve = canAct && (me.reservedCardIds ?? []).length < 3;
  const myReserved = (me.reservedCardIds ?? []).map((id) => seen.current.get(id) ?? null);

  return (
    /**
     * 테이블 뷰 레이아웃 — 상대(위) / 공동 정보 / 카드(흡수) / 뱅크 / 나(아래).
     *
     * 높이 배분: 루트가 `min-h-full`(부모=라우트 main 이 뷰포트 잔여 높이를 확정)이고
     * **고정 행(shrink-0 + 고정 높이) + 흡수 행(flex-1)** 구조라 남는 세로 공간은 전부
     * 카드 그리드가 먹는다 → 하단에 빈 띠가 생기지 않는다. 반대로 창이 카드 축소 하한보다
     * 낮아지면 루트가 뷰포트보다 커지고 main 이 스크롤한다(클리핑 금지 정책).
     * 하단 액션 영역은 **오버레이가 아니라 레이아웃의 행**이며 비활성일 때도 높이를 예약하므로
     * 토큰 선택을 시작해도 카드가 가려지거나 크기가 변하지 않는다.
     */
    <div
      data-splendor-board=""
      // h-full(**정의된** 100% — 부모가 absolute inset-0 라 확정) + min-h(축소 하한).
      //  · h-full 이어야 아래로 내려가는 % / aspect-ratio 체인이 해석된다.
      //    (min-h-full 처럼 height:auto 로 두면 지정 높이가 indefinite 로 취급돼 카드의
      //     `aspect-[3/4] + h-full` 이 0 으로 붕괴한다 — 실측 확인.)
      //  · min-h = 고정행 4×56 + 간격 4×6 + 패딩 12 + 카드그리드 하한 376 = 636px(39.75rem).
      //    창이 이보다 낮으면 보드가 부모보다 커져 **클리핑 대신 부모가 스크롤**한다.
      className="animate-fade-up relative mx-auto flex h-full min-h-[39.75rem] w-full max-w-[1600px] flex-col gap-1.5 px-3 py-1.5"
    >
      {/*
        배경 실루엣은 **테이블 펠트(카드 그리드) 안**에 병합했다(§5.2 "새 레이어를 얹는 것이 아니라
        그 자리를 대체·병합"). 카드 그리드는 3:4 카드 12장이 기하적으로 정사각에 가까워 넓은 화면에서
        좌우에 넉넉한 잔여 공간이 남는데, 실루엣은 정확히 그 **측면 잔여 공간**에만 놓인다
        (§5.3 "정보 밀집 영역 배후에는 이미지 디테일 금지"). 아래 슬롯은 그래서 비어 있다.
      */}
      {/* ── 고정: 상대 패널 (2~4인 → 상대 1~3명) ───────────────────────── */}
      <div
        className="grid h-14 shrink-0 gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, opponents.length)}, minmax(0, 1fr))` }}
      >
        {opponents.map((p) => (
          <PlayerPanel
            key={p.userId}
            player={p}
            isMe={false}
            isCurrent={sameUserId(p.userId, game.currentTurnUserId)}
          />
        ))}
      </div>

      {/* ── 고정: 귀족(공동 목표) + 최종 라운드 + 턴/타이머 ──────────────── */}
      <div className="flex h-14 shrink-0 items-stretch gap-2">
        <div className="card-lux flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-xl bg-card px-3">
          <span className="shrink-0 text-[10px] leading-none text-muted-foreground">귀족</span>
          {/* 4인(귀족 5장) + 최종라운드 배지가 동시에 있어도 잘리지 않도록 가로 스크롤 허용
              (페이지 스크롤이 아닌 스트립 내부 스크롤이며, 행 높이는 고정이라 layout shift 없음) */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {game.nobles.map((n) => (
              <NobleChip key={n.nobleId} noble={n} me={me} />
            ))}
            {game.nobles.length === 0 && (
              <span className="text-[11px] text-muted-foreground">남은 귀족 없음</span>
            )}
          </div>
          {game.finalRound && (
            <span className="ring-gold inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-muted px-2.5 py-1 text-[11px] font-semibold text-gold">
              <Crown className="size-3.5 shrink-0" />
              최종 라운드 — 누군가 명성 15점에 도달했습니다
            </span>
          )}
        </div>

        <TurnIndicator
          myTurn={myTurn}
          currentName={currentName}
          turnNumber={game.turnNumber}
          remaining={remaining}
          ratio={ratio}
          justBecameMine={justMine}
        />

        <Button
          variant="ghost"
          size="sm"
          onClick={onLeave}
          className="h-full shrink-0 text-muted-foreground"
        >
          <LogOut className="size-4" /> 나가기
        </Button>
      </div>

      {/* ── 흡수: 카드 그리드 (남는 세로 공간 전부, 3티어 균등) ───────────
          @container + max-h 로 "가용 높이" 와 "가용 너비" 중 작은 쪽에 맞춘다.
          (세로가 아주 긴 창에서 카드가 가로를 넘어 잘리는 것을 막는 상한) */}
      {/* 테이블 펠트: 카드 그리드(4열×3행, 3:4 비율)는 기하적으로 정사각에 가까워 넓은 화면에서
          좌우 여백이 남는다. 그 여백을 "테이블 표면"으로 읽히게 해 구성이 의도적으로 보이게 한다. */}
      <div
        // min-h: 카드 축소 하한(티어 행 ≈120px × 3 + 간격). 창이 이보다 낮아지면 **클리핑 대신
        // 라우트 main 이 스크롤**된다(잘려서 무스크롤인 상태는 실패로 간주 — 정책적 선택).
        // overflow-hidden: 배경 실루엣이 펠트 모서리 밖으로 새지 않게 자른다(레이아웃 영향 없음).
        className="@container relative flex min-h-[23.5rem] flex-1 flex-col justify-center gap-2 overflow-hidden rounded-2xl border border-gold/10 px-2"
        style={{
          // z0 베이스 — 테이블 펠트. 포켓몬 배경이 뒤에서 비쳐도 카드 그리드 배후에
          // "이미지 디테일"이 남지 않도록 이전(55%)보다 불투명하게 올렸다(§5.3).
          background:
            "radial-gradient(120% 100% at 50% 0%, color-mix(in oklab, var(--gold) 5%, transparent) 0%, transparent 60%), color-mix(in oklab, var(--card) 82%, transparent)",
        }}
      >
        {/* z1 포켓몬 실루엣 + z2 다크 스크림. 문서 흐름 밖(absolute)이라 카드 치수에 영향 0. */}
        <PokemonBackdrop skins={nobleBackdropSkins(game.nobles)} className="rounded-2xl" />

        {[3, 2, 1].map((tier) => {
          const cards = game.boardCards.filter((c) => c.tier === tier);
          const deckLeft = game.deckCounts[tier - 1] ?? 0;
          return (
            <div
              key={tier}
              // 카드 4장 + 좌우 고정열(라벨 2.5rem + 덱 3.5rem) + gap 4×0.5rem = 136px 를 제외한
              // 너비를 4등분한 값이 카드 너비 → 높이 상한 = 그 4/3배 = (100cqw-136px)/3
              // (calc 안의 -,+ 는 CSS 문법상 공백 필요 → Tailwind arbitrary value 에서 `_` 로 표기)
              // relative: 배경 실루엣 레이어(absolute)보다 **위에서** 페인트되게 한다.
              // (positioned 요소가 non-positioned 형제보다 위에 그려지므로, 카드 행도 positioned 로
              //  올려 DOM 순서상 뒤에 오는 이 행들이 배경 위에 오게 만든다.)
              className="relative flex max-h-[calc((100cqw_-_136px)/3)] min-h-0 flex-1 items-stretch justify-center gap-2"
            >
              {/* 티어 라벨·덱 타일은 배경 실루엣 위에 놓이므로 반투명도를 낮춰 불투명 서피스로 만든다
                  (§5.1 "텍스트·숫자는 반드시 불투명 서피스 위에"). */}
              <div className="flex w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-secondary/80">
                <span className="text-gilt text-sm leading-none font-bold">T{tier}</span>
              </div>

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
                      {/* 액션 버튼은 **항상 렌더**하고 내 턴이 아니면 disabled →
                          "행동 가능 여부"가 시각적으로 드러나고, 슬롯 높이도 고정이라 밀림이 없다. */}
                      <Button
                        size="sm"
                        className="h-full flex-1 px-[2cqw] text-[8.8cqw] disabled:cursor-not-allowed"
                        disabled={!canAct || !affordable}
                        title={canAct ? undefined : "내 턴이 아닙니다"}
                        onClick={() => purchase("board", card.cardId)}
                      >
                        구매
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-full flex-1 px-[2cqw] text-[8.8cqw] disabled:cursor-not-allowed"
                        disabled={!canReserve}
                        title={canAct ? undefined : "내 턴이 아닙니다"}
                        onClick={() => reserve({ cardId: card.cardId })}
                      >
                        예약
                      </Button>
                    </DevCard>
                  </div>
                );
              })}

              {/* 덱 잔량 + 덱 예약(맨 위 카드) */}
              <div className="flex w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-secondary/80 px-1">
                <span className="text-[9px] leading-none text-muted-foreground">덱</span>
                <span className="text-sm leading-none font-semibold tabular-nums">{deckLeft}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 w-full px-0 text-[9px] disabled:cursor-not-allowed"
                  disabled={!canReserve || deckLeft === 0}
                  onClick={() => reserve({ deckTier: tier })}
                >
                  예약
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── 고정: 토큰 뱅크(가로 스트립) + 내 예약 ───────────────────────── */}
      <div className="flex h-14 shrink-0 items-stretch gap-2">
        <div
          className={cn(
            "card-lux flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-card px-3",
            !canAct && "opacity-70",
          )}
        >
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] leading-none text-muted-foreground">
            <Coins className="size-3.5" /> 뱅크
          </span>
          <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5">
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
                    "relative flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 transition-all",
                    selectable
                      ? "hover:-translate-y-0.5 hover:bg-secondary"
                      : "cursor-not-allowed opacity-55",
                    picked > 0 && "ring-gold bg-gold-muted",
                  )}
                  title={c === "gold" ? "황금(예약 시에만 획득)" : undefined}
                >
                  {/*
                    토큰은 게임 조작의 핵심이라 **색 판독이 최우선**이다. 그래서 여기서는
                    포켓몬 삽화를 젬 위에 얹지 않고, 젬(색) + 타입 글리프(형태) 2축만 쓴다
                    (§2 색↔타입은 글리프 모양으로 반영: 물방울/잎/화염/링/초승달/번개).
                    황금 토큰만 §2 대로 전기 계열 = 피카츄 스프라이트를 옆에 작게 덧붙인다.
                  */}
                  <GemToken color={c} size="lg" />
                  {c === "gold" && (
                    <PokemonSprite
                      skin={GOLD_THEME.pokemon}
                      alt={GOLD_THEME.pokemon.nameKo}
                      className="-ml-1 size-6"
                    />
                  )}
                  <span className="text-sm font-semibold tabular-nums">{n}</span>
                  {picked > 0 && (
                    <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-gold-foreground">
                      {picked}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 내 예약 카드 (최대 3) — 고정 행이라 카드 대신 가로 칩으로 표시 */}
        <div className="card-lux flex w-[19rem] shrink-0 items-center gap-2 rounded-xl bg-card px-3">
          <span className="shrink-0 text-[10px] leading-none text-muted-foreground">
            내 예약
            <br />
            <span className="tabular-nums">{myReserved.length}/3</span>
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {myReserved.length === 0 && (
              <span className="text-[11px] text-muted-foreground">없음</span>
            )}
            {myReserved.map((card, i) => (
              <ReservedChip
                key={card?.cardId ?? `r${i}`}
                card={card}
                canBuy={canAct && !!card && canAfford(card, me)}
                onBuy={() => card && purchase("reserved", card.cardId)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── 고정: 내 패널 + 액션 영역(항상 높이 예약, 오버레이 아님) ───────── */}
      <div className="flex h-14 shrink-0 items-stretch gap-2">
        <div className="min-w-0 flex-1">
          <PlayerPanel player={me} isMe isCurrent={myTurn} />
        </div>

        <div
          className={cn(
            "card-lux flex w-[19rem] shrink-0 items-center gap-2 rounded-xl px-3 transition-colors",
            picks.length > 0 ? "ring-gold bg-gold-muted/30" : "bg-card",
          )}
        >
          {picks.length > 0 ? (
            <>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[10px] leading-none text-muted-foreground">
                  {isTwoSame ? "같은 색 2개" : `서로 다른 ${new Set(picks).size}색`}
                </span>
                <div className="flex gap-1">
                  {picks.map((c, i) => (
                    <Gem key={i} color={c} size="sm" />
                  ))}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0"
                onClick={() => setPicks([])}
                disabled={busy}
              >
                <X className="size-4" /> 취소
              </Button>
              <Button size="sm" className="shrink-0" onClick={confirmTake} disabled={busy}>
                <Check className="size-4" /> 가져오기
              </Button>
            </>
          ) : (
            <p className="text-[11px] leading-tight text-muted-foreground">
              {canAct
                ? "뱅크에서 토큰을 클릭해 선택하세요 — 서로 다른 3색 / 같은 색 2개(더미 ≥ 4)"
                : "내 턴에 토큰·카드 행동을 할 수 있습니다."}
            </p>
          )}
        </div>
      </div>

      <DiscardDialog open={mustDiscard} tokens={me.tokens ?? {}} busy={busy} onConfirm={discard} />
    </div>
  );
}

/**
 * 귀족 칩 — 상단 공동 목표 라인용 컴팩트 타일(전설 포켓몬 + 요구 보너스 + 명성 3).
 *
 * **요구 색 판독이 최우선이다.** 삽화는 왼쪽 고정 박스 안에만 들어가고, 요구 조건(젬 색 + 숫자)은
 * 삽화와 겹치지 않는 별도 열에 그대로 남는다 — 즉 삽화를 지워도 판독에 아무 변화가 없다.
 * 충족분은 금색 + 체크 대신 굵기로도 구분된다.
 */
function NobleChip({ noble, me }: { noble: NobleInfo; me: PlayerInfo }) {
  const bonuses = me.bonuses ?? {};
  const reqs = GEM_ORDER.filter((c) => (noble.requirement[c] ?? 0) > 0);
  const met = reqs.every((c) => (bonuses[c] ?? 0) >= (noble.requirement[c] ?? 0));
  const skin = noblePokemon(noble.nobleId);
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-lg border py-1 pr-2 pl-1",
        met ? "ring-gold border-gold/40 bg-gold-muted/40" : "border-border/50 bg-secondary/60",
      )}
      title={met ? "조건 충족 — 카드 구매 시 획득" : "귀족 획득 조건"}
    >
      {/* 삽화 슬롯: **크기가 이미지와 무관하게 확정된 박스**(size-9) → 로드 전/후 shift 0.
          이미지가 없으면 아래 왕관 폴백이 그대로 보인다. */}
      <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-black/35 ring-1 ring-white/10">
        <Crown className="size-3.5 text-gold/70" />
        <PokemonArt skin={skin} alt={skin?.nameKo} className="scale-110" />
        {/* 명성 3 — 삽화 위 우하단, 불투명 배지로 대비 확보 */}
        <span className="text-gilt absolute right-0 bottom-0 rounded-tl bg-black/75 px-0.5 text-[9px] leading-[1.1] font-bold">
          3
        </span>
      </span>
      <span className="flex items-center gap-1">
        {reqs.map((c) => {
          const need = noble.requirement[c] ?? 0;
          const have = bonuses[c] ?? 0;
          return (
            <span
              key={c}
              className={cn(
                "inline-flex items-center gap-0.5 text-[11px] leading-none tabular-nums",
                have >= need ? "font-extrabold text-gold" : "font-semibold text-muted-foreground",
              )}
            >
              <Gem color={c} size="sm" className="!size-3" />
              {need}
            </span>
          );
        })}
      </span>
    </div>
  );
}

/**
 * 내 예약 카드 칩 — 뱅크 행(고정 높이)에 들어가므로 카드(3:4) 대신 가로 칩으로 표현한다.
 * 보너스 색·명성·비용·구매 버튼을 모두 노출해 카드와 같은 판단을 할 수 있다.
 * (마스킹된 상대 예약과 달리 내 예약은 상세가 있고, 상세를 못 받은 경우는 비공개 칩으로 표시)
 */
function ReservedChip({
  card,
  canBuy,
  onBuy,
}: {
  card: CardInfo | null;
  canBuy: boolean;
  onBuy: () => void;
}) {
  if (!card) {
    return (
      <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border border-dashed border-border/50 px-2 text-[10px] text-muted-foreground">
        비공개
      </span>
    );
  }
  const skin = cardPokemon(card.cardId);
  return (
    <span
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border-l-4 border-border/50 bg-secondary/40 px-1.5 pl-1"
      // 보너스 색을 칩 좌측 두꺼운 바로 명시 — 칩이 작아 젬을 키울 수 없으므로 색 신호를
      // 테두리로 옮겼다(삽화가 색의 근거가 되지 않게).
      style={{ borderLeftColor: card.bonus ? GEM_VAR[card.bonus] : undefined }}
    >
      {/* 식별용 소형 스프라이트(96px, ≈0.8KB) — 고정 박스라 로드 전/후 shift 0.
          art(137KB)가 아니라 sprite 를 쓰는 자리다(art-direction §6.2). */}
      <PokemonSprite skin={skin} alt={skin?.nameKo} className="size-7" />
      <span className="flex flex-col items-center gap-0.5">
        <span
          aria-hidden="true"
          className="size-2.5 rounded-sm"
          style={{ background: card.bonus ? GEM_VAR[card.bonus] : undefined }}
        />
        {card.prestige > 0 && (
          <span className="text-gilt text-[9px] leading-none font-bold tabular-nums">
            {card.prestige}
          </span>
        )}
      </span>
      <span className="flex max-w-[4.5rem] flex-wrap items-center gap-0.5 overflow-hidden">
        {GEM_ORDER.filter((c) => (card.cost[c] ?? 0) > 0).map((c) => (
          <span
            key={c}
            className="inline-flex items-center gap-0.5 text-[9px] leading-none font-semibold tabular-nums"
          >
            <Gem color={c} size="sm" className="!size-2.5" />
            {card.cost[c]}
          </span>
        ))}
      </span>
      <Button
        size="sm"
        className="h-6 shrink-0 px-1.5 text-[10px] disabled:cursor-not-allowed"
        disabled={!canBuy}
        onClick={onBuy}
      >
        구매
      </Button>
    </span>
  );
}

/** 스냅샷 미도착 시 placeholder */
export function isGameReady(game: GameSnapshot | null): game is GameSnapshot {
  return !!game && game.players.length > 0;
}
