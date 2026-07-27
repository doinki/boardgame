import { FlaskConical } from "lucide-react";
import { useSession } from "@/net/session-context";

/**
 * 개발용 목 네트워크가 활성일 때 노출하는 배너.
 * 실 GameAnvil 서버가 아니라 인메모리 스탠드인으로 동작 중임을 명확히 알린다.
 */
export function MockBanner() {
  const { isMock } = useSession();
  if (!isMock) return null;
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
