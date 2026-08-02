import { useId } from "react";
import { Ban, Timer } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 잔여 비율만큼의 호(arc) 경로. viewBox 36×36, 중심 (18,18), r=15.
 *
 * SVG 로컬 좌표에서 3시 방향(33,18)에서 시작해 시계방향으로 `ratio` 만큼 돈다.
 * (컨테이너 `<svg>` 에 `-rotate-90` 이 걸려 있어 화면상으로는 12시에서 시작한다 — 링 게이지와 동일.)
 *
 * ratio 0 이면 시작점==끝점인 퇴화 호라 아무것도 그려지지 않는다(= 남은 시간 없음).
 * 1 에 근접하면 같은 이유로 사라지므로 0.9999 로 클램프한다.
 */
function remainingArcPath(ratio: number): string {
  const r = Math.max(0, Math.min(0.9999, ratio));
  const theta = r * 2 * Math.PI;
  const x = 18 + 15 * Math.cos(theta);
  const y = 18 + 15 * Math.sin(theta);
  return `M 33 18 A 15 15 0 ${r > 0.5 ? 1 : 0} 1 ${x.toFixed(3)} ${y.toFixed(3)}`;
}

/**
 * 턴 주체 + 남은 시간 표시 (screen-007 상단 행).
 *
 * 설계 원칙
 * - **턴 주체**: "내 턴"(금색 활성) / "관전"(중립) 을 라벨·색·형태로 동시에 구분. 문구는 이 컴포넌트가
 *   단독으로 갖는다(플레이어 패널은 "진행 중" 배지 + 링/톤다운으로 표현).
 * - **남은 시간**: 초를 항상 노출하고 링(progress ring)으로 잔여 비율을 함께 보여준다.
 *   임계 구간은 **색 + 형태**(링 두께·점선·숫자 굵기)로 동시에 표현해 색각 이상에서도 구분된다.
 *     · >10s  가는 링 / 금색·중립  · ≤10s 굵은 링 + 빨강 + 굵은 숫자  · ≤5s 가장 굵은 점선 링 + 은은한 펄스
 * - **layout shift 0**: 링 컨테이너는 고정 크기, 숫자는 `tabular-nums` + 고정 폭이라 60→9 로 줄어도
 *   주변 요소가 밀리지 않는다. 타이머가 없는 방(deadline 0)에서도 자리를 예약한다.
 *
 * 타이머는 **표시 전용**이다. 마감 판정은 서버(turnDeadline) 권위이며 클라는 초를 렌더만 한다.
 */
export function TurnIndicator({
  myTurn,
  currentName,
  turnNumber,
  remaining,
  ratio,
  justBecameMine,
}: {
  myTurn: boolean;
  currentName: string;
  turnNumber: number;
  /** 남은 초 (null = 마감 시각 없음) */
  remaining: number | null;
  /** 남은 비율 0~1 (링 게이지) */
  ratio: number;
  /** 내 턴으로 막 전환됨 → 1회성 인지 신호(반복 토스트/사운드 없음) */
  justBecameMine: boolean;
}) {
  const critical = remaining !== null && remaining <= 5;
  const warn = remaining !== null && remaining <= 10;

  // 링: r=15 → 원주 ≈ 94.25 (뷰박스 36×36, -rotate-90 으로 12시 시작)
  const C = 2 * Math.PI * 15;
  const dash = Math.max(0, Math.min(1, ratio)) * C;

  /**
   * ≤5s 위급 구간의 **잔여 비율 복원**.
   *
   * 위급 표현은 `strokeDasharray="4 3"`(점선) 로 계약돼 있는데, 점선 패턴이 원 전체를 덮으면
   * "얼마나 남았는지"가 사라져 원래 요구("몇 초 남았는지 직관적으로")를 잃는다.
   * dasharray 값 자체는 계약이라 바꿀 수 없으므로, **점선 링을 잔여 호 모양으로 마스킹**해
   * 점선(위급)과 길이(잔여 비율)를 동시에 표현한다. 마스크 안은 `<path>` 라서
   * "게이지는 circle 2개"라는 구조 계약도 그대로다.
   */
  const maskId = `turn-gauge-${useId()}`;

  return (
    <div
      className={cn(
        "flex h-full shrink-0 items-center gap-2.5 rounded-xl border px-3 transition-colors duration-300",
        myTurn
          ? "ring-gold border-gold/40 bg-gold-muted/30"
          : "border-border/60 bg-secondary/40",
        justBecameMine && "animate-pulse-ring",
      )}
    >
      {/* 턴 번호 + 주체 */}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[10px] leading-none text-muted-foreground">턴 {turnNumber}</span>
        <span className="flex items-center gap-1.5 leading-none">
          {myTurn ? (
            <span className="text-sm font-bold text-gold">내 턴</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
              <Ban className="size-3.5 shrink-0" />
              관전
            </span>
          )}
          <span className="max-w-[9rem] truncate text-xs text-muted-foreground">
            {myTurn ? "행동을 선택하세요" : `${currentName}의 턴을 기다리는 중…`}
          </span>
        </span>
      </div>

      {/* 남은 시간: 링 + 초 (고정 크기 슬롯 → 자리 항상 예약) */}
      <span
        role="timer"
        aria-live="off"
        aria-label={
          remaining === null ? "턴 제한 시간 없음" : `남은 시간 ${remaining}초`
        }
        className="relative inline-flex size-11 shrink-0 items-center justify-center"
      >
        {remaining !== null && (
          <svg
            aria-hidden="true"
            viewBox="0 0 36 36"
            className={cn("absolute inset-0 -rotate-90", critical && "animate-pulse")}
          >
            {critical && (
              <defs>
                {/* 흰 영역만 보인다 → 점선 링이 "남은 호" 길이만큼만 남는다. */}
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">
                  <path
                    d={remainingArcPath(ratio)}
                    fill="none"
                    stroke="white"
                    strokeWidth="8"
                    strokeLinecap="butt"
                  />
                </mask>
              </defs>
            )}
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeWidth={critical ? 4 : warn ? 3 : 2}
              className="text-border/50"
            />
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeWidth={critical ? 4 : warn ? 3 : 2}
              strokeLinecap="round"
              strokeDasharray={critical ? `4 3` : `${dash} ${C}`}
              strokeDashoffset={0}
              mask={critical ? `url(#${maskId})` : undefined}
              className={cn(
                "transition-[stroke-dasharray] duration-500",
                critical ? "text-red-400" : warn ? "text-red-400/80" : "text-gold/80",
              )}
            />
          </svg>
        )}
        {remaining === null ? (
          <Timer className="size-4 text-muted-foreground/50" />
        ) : (
          <span
            className={cn(
              "relative w-[2.6ch] text-center text-[11px] leading-none tabular-nums",
              critical
                ? "font-extrabold text-red-400"
                : warn
                  ? "font-bold text-red-400"
                  : // 여유 구간도 **잔여 초는 판독 핵심 정보**라 §5.3 의 ≥7:1 을 넉넉히 넘겨야 한다.
                    // muted-foreground(oklch 0.708)는 실측 7.10:1 로 기준을 겨우 통과했다 → 밝은 중립색으로 교체.
                    // 단계 구분은 luminance 가 아니라 **색상(중립↔빨강) + 굵기 + 링 두께**가 담당하므로
                    // 여유 구간을 밝게 해도 위급 신호가 약해지지 않는다.
                    "font-semibold text-foreground/90",
            )}
          >
            {remaining}s
          </span>
        )}
      </span>
    </div>
  );
}
