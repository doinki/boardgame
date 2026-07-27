import { User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const MAX = 16;

/** 게스트 닉네임 입력 (1~16자). 제어 컴포넌트. */
export function NicknameField({
  value,
  onChange,
  onEnter,
  autoFocus,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  autoFocus?: boolean;
  className?: string;
}) {
  const count = value.trim().length;
  const tooLong = value.length > MAX;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor="nickname" className="text-xs text-muted-foreground">
        게스트 닉네임
      </Label>
      <div className="relative">
        <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="nickname"
          value={value}
          autoFocus={autoFocus}
          maxLength={MAX}
          placeholder="닉네임을 입력하세요"
          aria-invalid={tooLong}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter?.();
          }}
          className="pl-9"
        />
        <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs tabular-nums text-muted-foreground">
          {count}/{MAX}
        </span>
      </div>
    </div>
  );
}
