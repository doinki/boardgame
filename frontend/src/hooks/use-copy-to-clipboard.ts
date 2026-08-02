import { useCallback, useEffect, useRef, useState } from "react";
import { copyText, type CopyResult } from "@/lib/clipboard";

export type CopyState = "idle" | CopyResult;

/**
 * 복사 버튼용 훅 — 상태("idle" | "copied" | "manual")를 일정 시간 뒤 자동으로 idle 로 되돌린다.
 * 복사 대상 텍스트를 화면에 표시하는 엘리먼트를 `targetRef` 로 넘기면, 클립보드 API 가 모두 막힌
 * 환경(LAN IP 등)에서 그 텍스트를 자동 선택해 사용자가 직접 ⌘/Ctrl+C 할 수 있게 한다.
 *
 * 주의: `copy` 는 클릭 핸들러에서 **동기적으로** 호출해야 한다(사용자 제스처 컨텍스트 유지).
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(
    (text: string, selectTarget?: HTMLElement | null): Promise<CopyResult> => {
      // await 없이 즉시 호출 → 제스처 유지
      const p = copyText(text, selectTarget);
      void p.then((result) => {
        setState(result);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), resetMs);
      });
      return p;
    },
    [resetMs],
  );

  return { state, copy };
}
