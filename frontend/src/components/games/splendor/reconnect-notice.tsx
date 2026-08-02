/**
 * 재연결 중 안내 — 끊김 직후 곧바로 실패 화면을 띄우지 않기 위한 화면.
 *
 * ## 왜 별도 화면인가
 * 짧은 끊김(와이파이 전환, 서버 재기동)은 **사용자가 아무것도 하지 않아도 복구된다.**
 * 그런데 곧바로 "연결이 종료되었습니다"를 띄우면 사용자는 복구 중이라는 사실을 모른 채
 * 방을 포기하거나 새로고침해서 오히려 복구를 방해한다.
 *
 * ## layout shift 금지 (프로젝트 원칙)
 * 카운트다운 숫자·시도 횟수가 1초마다 바뀌므로, **폭이 변하면 매초 흔들린다.**
 *  · 숫자에 `tabular-nums` — 등폭 숫자라 자릿수 안에서 폭이 고정된다
 *  · 카운트다운 칸에 고정 폭(`w-[2ch]`) — 한 자리 ↔ 두 자리 전환에도 밀리지 않는다
 *  · 상태 문구 줄에 고정 높이(`h-5 leading-5`) — "n초 후 재시도" ↔ "연결 중…" 전환에도 불변
 */
import { useEffect, useState } from "react";
import { Loader2, LogOut, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReconnectStatus } from "@/net/types";

interface ReconnectNoticeProps {
  status: ReconnectStatus;
  onRetryNow: () => void;
  onLeave: () => void;
}

/** 남은 초(올림). 음수는 0으로. */
function secondsUntil(epochMs: number | null, now: number): number {
  if (epochMs === null) return 0;
  return Math.max(0, Math.ceil((epochMs - now) / 1000));
}

export function ReconnectNotice({ status, onRetryNow, onLeave }: ReconnectNoticeProps) {
  // 1초 틱 — 카운트다운과 마감 표시를 갱신한다. 대기 중이 아니면 굳이 돌리지 않는다.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const retryIn = secondsUntil(status.nextAttemptAt, now);
  const deadlineIn = secondsUntil(status.deadlineAt, now);

  return (
    <div className="flex max-w-md flex-col items-center gap-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-gold-muted text-gold">
        {status.paused ? (
          <WifiOff className="size-6" />
        ) : (
          <Loader2 className="size-6 animate-spin" />
        )}
      </span>

      <div>
        <p className="text-base font-medium">
          {status.paused ? "네트워크 연결을 기다리는 중…" : "재연결 중…"}
        </p>
        {/* 높이 고정 — 문구가 바뀌어도 아래 버튼이 밀리지 않는다 */}
        <p className="mt-1 flex h-5 items-center justify-center gap-1 text-sm leading-5 text-muted-foreground">
          {status.paused ? (
            <span>오프라인 상태입니다. 연결되면 자동으로 다시 시도합니다.</span>
          ) : status.attempting ? (
            <span>
              서버에 연결하는 중 · <span className="tabular-nums">{status.attempt}</span>번째 시도
            </span>
          ) : (
            <span>
              <span className="inline-block w-[2ch] text-right tabular-nums">{retryIn}</span>초 후
              재시도 · <span className="tabular-nums">{status.attempt}</span>번째 시도
            </span>
          )}
        </p>
        {/* 마감 안내도 높이 고정. 사용자가 "얼마나 기다리면 되는지"를 알 수 있어야 한다. */}
        <p className="mt-1 h-4 text-xs leading-4 text-muted-foreground/80">
          약 <span className="inline-block w-[2ch] text-right tabular-nums">{deadlineIn}</span>초
          안에 복구되면 진행 중이던 게임으로 돌아갑니다.
        </p>
      </div>

      {/* 자동 대기 중에도 즉시 시도할 수 있어야 한다(수동 경로 상시 병존). */}
      <div className="mt-1 flex gap-2">
        <Button onClick={onRetryNow} disabled={status.attempting}>
          <RefreshCw className="size-4" />
          지금 다시 시도
        </Button>
        <Button variant="outline" onClick={onLeave}>
          <LogOut className="size-4" />
          로비로
        </Button>
      </div>
    </div>
  );
}
