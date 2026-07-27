import { useState } from "react";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
import { KeyRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";

/** screen-004-join-by-code: 6자리 방 코드 입력 다이얼로그 */
export function JoinByCodeDialog({
  open,
  onOpenChange,
  onSubmit,
  busy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (code: string) => void;
  busy: boolean;
}) {
  const [code, setCode] = useState("");
  const ready = code.length === 6;

  function submit() {
    if (ready) onSubmit(code);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setCode("");
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-gold" />
            방 코드로 입장
          </DialogTitle>
          <DialogDescription>
            친구에게 받은 6자리 방 코드를 입력하세요.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center py-4">
          <InputOTP
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
            value={code}
            onChange={(v) => setCode(v.toUpperCase())}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          >
            <InputOTPGroup>
              {Array.from({ length: 6 }).map((_, i) => (
                <InputOTPSlot key={i} index={i} className="size-11 text-lg font-semibold" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            취소
          </Button>
          <Button onClick={submit} disabled={!ready || busy}>
            입장하기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
