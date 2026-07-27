import { useState } from "react";
import { ChevronRight, DoorOpen, KeyRound, Zap } from "lucide-react";
import { JoinByCodeDialog } from "./join-by-code-dialog";
import { Gem } from "@/components/gem";
import { cn } from "@/lib/utils";

interface PlayMenuProps {
  onQuickMatch: () => void;
  onCreateRoom: () => void;
  onJoinByCode: (code: string) => void;
  busy: boolean;
}

/** screen-002~005 진입: 빠른 매칭 / 방 만들기 / 코드로 입장 */
export function PlayMenu({ onQuickMatch, onCreateRoom, onJoinByCode, busy }: PlayMenuProps) {
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="animate-fade-up mx-auto w-full max-w-lg">
      <div className="mb-8 text-center">
        <div className="mb-4 flex justify-center gap-2">
          {(["emerald", "sapphire", "ruby", "diamond", "onyx", "gold"] as const).map((g) => (
            <Gem key={g} color={g} size="md" />
          ))}
        </div>
        <h1 className="text-gilt text-3xl font-semibold tracking-tight sm:text-4xl">스플렌더</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          플레이 방식을 선택하세요.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <MenuOption
          icon={<Zap className="size-5" />}
          title="빠른 매칭"
          subtitle="랜덤 상대와 바로 시작 (공개 방)"
          accent
          disabled={busy}
          onClick={onQuickMatch}
        />
        <MenuOption
          icon={<DoorOpen className="size-5" />}
          title="방 만들기"
          subtitle="비공개 방을 열고 코드를 공유하세요"
          disabled={busy}
          onClick={onCreateRoom}
        />
        <MenuOption
          icon={<KeyRound className="size-5" />}
          title="코드로 입장"
          subtitle="친구에게 받은 6자리 코드로 참여"
          disabled={busy}
          onClick={() => setJoinOpen(true)}
        />
      </div>

      <JoinByCodeDialog
        open={joinOpen}
        onOpenChange={setJoinOpen}
        onSubmit={(code) => {
          setJoinOpen(false);
          onJoinByCode(code);
        }}
        busy={busy}
      />
    </div>
  );
}

function MenuOption({
  icon,
  title,
  subtitle,
  accent,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accent?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group card-lux flex items-center gap-4 rounded-xl bg-card p-4 text-left transition-all duration-200",
        "hover:-translate-y-0.5 hover:bg-card/80 disabled:pointer-events-none disabled:opacity-50",
        accent && "ring-gold",
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors",
          accent
            ? "bg-gold-muted text-gold"
            : "bg-secondary text-secondary-foreground group-hover:text-gold",
        )}
      >
        {icon}
      </span>
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{subtitle}</span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-gold" />
    </button>
  );
}
