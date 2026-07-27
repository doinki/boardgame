import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";
import type { ConnectionState } from "@/store/types";

const META: Record<ConnectionState, { label: string; dot: string; text: string }> = {
  idle: { label: "대기", dot: "bg-muted-foreground", text: "text-muted-foreground" },
  connecting: { label: "연결 중", dot: "bg-amber-400 animate-pulse", text: "text-amber-300" },
  connected: { label: "연결됨", dot: "bg-emerald-400", text: "text-emerald-300" },
  reconnecting: {
    label: "재연결 중",
    dot: "bg-amber-400 animate-pulse",
    text: "text-amber-300",
  },
  error: { label: "오류", dot: "bg-red-500", text: "text-red-400" },
};

export function ConnectionStatus({ className }: { className?: string }) {
  const connection = useGameStore((s) => s.connection);
  const m = META[connection];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium tabular-nums",
        m.text,
        className,
      )}
    >
      <span className={cn("size-2 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}
