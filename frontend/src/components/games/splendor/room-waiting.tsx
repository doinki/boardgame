import { useRef } from "react";
import { Check, Copy, Crown, Loader2, LogOut, Play, Zap } from "lucide-react";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { IpCreditLine } from "./pokemon-art";
import { cn } from "@/lib/utils";
import { sameUserId } from "@/store/user-id";
import type { PlayerInfo, RoomInfo } from "@/store/types";

interface RoomWaitingProps {
  room: RoomInfo;
  myUserId: string;
  busy: boolean;
  onToggleReady: (ready: boolean) => void;
  onStart: () => void;
  onLeave: () => void;
}

/** screen-006-room-waiting: 대기실 (플레이어·준비·호스트 시작·코드)
 *  - **공유 코드는 비공개 방에만 있다.** 비공개 방의 `joinCode` 는 클라가 만들어
 *    `namedRoom` 의 방 이름으로 쓴 6자라, 다른 유저가 같은 이름으로 입장하면 그 방에 합류한다.
 *  - **공개(빠른 매칭) 방의 `roomCode` 는 서버가 roomId 로 만든 표시용 식별자일 뿐이다.**
 *    이 값을 "코드로 입장"에 넣으면 합류가 아니라 **같은 이름의 새 방이 생성**되고 입력한
 *    사람이 그 방의 호스트가 된다(오케스트레이터 실측: 표시 코드 `0000S2` → 새 PRIVATE 방).
 *    그래서 공개 방에서는 **코드·복사 버튼을 노출하지 않는다** — 초대 가능한 것처럼 보이면 안 된다.
 *  - "전원 준비" = 호스트 제외 전원 준비. 호스트=시작 버튼, 비호스트=준비 토글. */
export function RoomWaiting({
  room,
  myUserId,
  busy,
  onToggleReady,
  onStart,
  onLeave,
}: RoomWaitingProps) {
  const me = room.players.find((p) => sameUserId(p.userId, myUserId)) ?? null;
  const isHost = me?.isHost ?? false;
  const count = room.players.length;

  const guests = room.players.filter((p) => !sameUserId(p.userId, room.hostUserId));
  const guestsAllReady = guests.length > 0 && guests.every((p) => p.isReady);
  const canStart = isHost && count >= 2 && count <= room.maxPlayers && guestsAllReady;

  // 비공개 방에만 공유 가능한 코드가 있다(joinCode = namedRoom 이름). 공개 방은 null.
  const isPrivate = room.joinCode != null;
  const shareCode = room.joinCode ?? room.roomCode;

  const seats = Array.from({ length: room.maxPlayers }, (_, seat) =>
    room.players.find((p) => p.seat === seat) ?? null,
  );

  const { state: copyState, copy } = useCopyToClipboard();
  const codeRef = useRef<HTMLSpanElement>(null);

  // 복사: secure context 가 아니면(LAN IP 접속 등) navigator.clipboard 가 없으므로
  // execCommand 폴백 → 그래도 안 되면 코드 텍스트를 선택해 주고 직접 복사 안내(useCopyToClipboard).
  // 클릭 핸들러에서 동기 호출해야 사용자 제스처 컨텍스트가 유지된다(await 뒤 호출 금지).
  // 비공개 방에서만 도달한다(공개 방에는 복사 버튼 자체가 없다).
  function copyCode() {
    void copy(shareCode, codeRef.current).then((result) => {
      if (result === "copied") {
        toast.success("방 코드를 복사했습니다", { description: shareCode });
      }
      // "manual" 은 토스트 대신 코드 자동 선택 + 아래 안내 문구로 처리(실행 가능한 상태 제공)
    });
  }

  return (
    <div className="animate-fade-up mx-auto w-full max-w-2xl">
      {/* 헤더: 코드 + 공개여부 */}
      <div className="card-lux mb-6 flex flex-col gap-4 rounded-2xl bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {isPrivate ? "비공개 방" : "공개 방 (빠른 매칭)"}
            </span>
            <Badge variant={isPrivate ? "outline" : "secondary"} className="text-[10px]">
              {isPrivate ? "PRIVATE" : "PUBLIC"}
            </Badge>
          </div>
          {isPrivate ? (
            <>
              <button
                type="button"
                onClick={copyCode}
                className="group mt-1 flex items-center gap-2"
                title="방 코드 복사"
              >
                <span
                  ref={codeRef}
                  className="text-gilt font-mono text-3xl font-semibold tracking-[0.3em] select-all"
                >
                  {shareCode}
                </span>
                {/* 아이콘/라벨 폭 고정 → "복사 → 복사됨" 전환에도 layout shift 없음 */}
                <span className="inline-flex w-[4.5rem] shrink-0 items-center gap-1 text-xs">
                  {copyState === "copied" ? (
                    <Check className="size-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Copy className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-gold" />
                  )}
                  <span
                    className={cn(
                      "tabular-nums",
                      copyState === "copied" ? "text-emerald-400" : "text-muted-foreground",
                    )}
                  >
                    {copyState === "copied" ? "복사됨" : copyState === "manual" ? "선택됨" : "복사"}
                  </span>
                </span>
              </button>
              {/* 안내 문구: 높이 고정(한 줄) → 상태가 바뀌어도 아래 요소가 밀리지 않음 */}
              <p className="mt-1 h-4 text-xs leading-4 text-muted-foreground">
                {copyState === "manual"
                  ? "자동 복사가 차단된 환경입니다 — 선택된 코드를 ⌘/Ctrl+C 로 복사하세요."
                  : "이 코드를 친구에게 공유하세요."}
              </p>
            </>
          ) : (
            /* 공개(빠른 매칭) 방 — 초대에 쓸 수 있는 코드가 없다.
               roomCode 는 서버 표시용이라 "코드로 입장"에 넣으면 합류가 아니라 새 방이 생긴다.
               그래서 복사 가능한 큰 코드 대신, 초대용이 아님이 분명한 작은 방 번호만 남긴다. */
            <>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-gilt flex items-center gap-2 text-2xl font-semibold">
                  <Zap className="size-5 shrink-0 text-gold" aria-hidden />
                  빠른 매칭 방
                </span>
                <span
                  className="font-mono text-[11px] text-muted-foreground/70 select-none"
                  title="서버가 붙인 방 번호입니다. 초대 코드가 아닙니다."
                >
                  #{room.roomCode}
                </span>
              </div>
              <p className="mt-1 text-xs leading-4 text-muted-foreground">
                이 방은 코드로 초대할 수 없습니다 — 친구와 함께하려면 <b className="font-medium text-foreground/80">방 만들기</b>로 비공개 방을 여세요.
              </p>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">{count}</span>
          <span className="text-sm text-muted-foreground">/ {room.maxPlayers}인</span>
        </div>
      </div>

      {/* 좌석 */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {seats.map((player, seat) => (
          <SeatCard
            key={seat}
            seat={seat}
            player={player}
            isMe={sameUserId(player?.userId, myUserId)}
          />
        ))}
      </div>

      {/* 내 컨트롤 */}
      <div className="card-lux flex flex-col gap-4 rounded-2xl bg-card p-5">
        {isHost ? (
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gold-muted text-gold">
              <Crown className="size-5" />
            </span>
            <div>
              <p className="text-sm font-medium">당신이 호스트입니다</p>
              <p className="text-xs text-muted-foreground">
                {count < 2
                  ? "2인 이상 모이면 시작할 수 있습니다."
                  : guestsAllReady
                    ? "전원 준비 완료! 게임을 시작하세요."
                    : "다른 플레이어가 준비하기를 기다리는 중…"}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Switch
              checked={me?.isReady ?? false}
              onCheckedChange={(c) => onToggleReady(c)}
              disabled={busy || !me}
              aria-label="준비 상태 토글"
            />
            <div>
              <p className="text-sm font-medium">
                {me?.isReady ? "준비 완료" : "준비하기"}
              </p>
              <p className="text-xs text-muted-foreground">
                {me?.isReady
                  ? "호스트가 게임을 시작하기를 기다리는 중…"
                  : "준비되면 토글을 켜세요."}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          {isHost ? (
            <Button className="flex-1" disabled={!canStart || busy} onClick={onStart}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              게임 시작
              {count < 2 && <span className="text-xs opacity-70">(2인 이상 필요)</span>}
            </Button>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-md border border-border/60 bg-secondary/40 px-4 py-2 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              호스트가 게임을 시작하기를 기다리는 중…
            </div>
          )}
          <Button variant="ghost" onClick={onLeave} disabled={busy}>
            <LogOut className="size-4" />
            나가기
          </Button>
        </div>
      </div>

      {/* IP 고지 — 정보 위계 최하위, 게임 정보와 겹치지 않는 화면 하단(art-direction §0). */}
      <IpCreditLine className="mt-5" />
    </div>
  );
}

function SeatCard({
  seat,
  player,
  isMe,
}: {
  seat: number;
  player: PlayerInfo | null;
  isMe: boolean;
}) {
  if (!player) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/60 bg-card/40 p-4 text-muted-foreground">
        <span className="flex size-10 items-center justify-center rounded-full border border-dashed border-border/60">
          <UserRound className="size-4 opacity-50" />
        </span>
        <span className="text-sm">빈 자리 · {seat + 1}번</span>
      </div>
    );
  }

  const initial = player.nickname.trim().charAt(0).toUpperCase() || "?";
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-card p-4 transition-all",
        isMe ? "ring-gold border-gold/40" : "border-border/60",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
          isMe ? "bg-gold-muted text-gold" : "bg-secondary text-secondary-foreground",
        )}
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-medium">{player.nickname}</span>
          {player.isHost && <Crown className="size-3.5 shrink-0 text-gold" />}
          {isMe && (
            <span className="rounded bg-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-gold">
              YOU
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground">{seat + 1}번 좌석</span>
      </div>
      {/* 호스트는 준비 대상이 아님 → 호스트 배지, 그 외엔 준비/대기 표시 */}
      {player.isHost ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-xs font-medium text-gold">
          <Crown className="size-3" /> 호스트
        </span>
      ) : player.isReady ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-300">
          <Check className="size-3" /> 준비
        </span>
      ) : (
        <span className="rounded-full bg-secondary px-2 py-1 text-xs text-muted-foreground">
          대기 중
        </span>
      )}
    </div>
  );
}
