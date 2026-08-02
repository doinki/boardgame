import { FlaskConical } from "lucide-react";
import { useOptionalSession } from "@/net/session-context";

/**
 * 개발용 목 네트워크가 활성일 때 노출하는 배너.
 * 실 GameAnvil 서버가 아니라 인메모리 스탠드인으로 동작 중임을 명확히 알린다.
 *
 * 세션 컨텍스트가 없으면(=목 여부를 알 수 없으면) **조용히 숨긴다.** 이 배너는 장식성 경고라
 * 세션이 없다고 트리를 무너뜨릴 이유가 없다 — `useOptionalSession` 주석의 HMR 사례 참조.
 * (렌더 결과는 종전과 동일하다: 실 네트워크 모드에서는 어차피 `null` 이라 셸 높이 불변.)
 */
export function MockBanner() {
  const session = useOptionalSession();
  if (!session?.isMock) return null;
  return (
    <div className="flex items-center justify-center gap-2 border-b border-amber-500/25 bg-amber-500/10 px-4 py-1.5 text-center text-xs font-medium text-amber-300/90">
      <FlaskConical className="size-3.5 shrink-0" />
      <span>
        개발용 <strong>목(Mock) 네트워크</strong>로 동작 중입니다 — 실 GameAnvil 서버에
        연결되어 있지 않습니다.
      </span>
    </div>
  );
}
