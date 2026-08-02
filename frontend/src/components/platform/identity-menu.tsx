import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { NicknameField } from "./nickname-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { isValidNickname } from "@/net";
import { loadName, saveName } from "@/net/identity";
import { gameStore, useGameStore } from "@/store/game-store";

/**
 * 헤더의 이름 표시 + 이름 변경 진입점.
 *
 * **이름은 계정이 아니다.** 계정 식별자(uuid)는 브라우저 localStorage 에 상주하며 서버가 그것으로
 * 사용자를 구분한다. 여기서 바꾸는 것은 **표시 이름뿐**이고 uuid 는 그대로다(같은 계정 유지).
 *
 * 적용 시점 주의: 이름은 룸 입장 시 `EnterRoomReq{nickname}` 로만 서버에 전달된다. 따라서
 * **이미 룸/게임 안에 있으면 이번 판에는 반영되지 않고 다음 입장부터 적용**된다. 막지 않고
 * 안내한다(막으면 왜 안 되는지 알 수 없어 더 나쁘다).
 */
export function IdentityMenu() {
  const nickname = useGameStore((s) => s.nickname);
  const phase = useGameStore((s) => s.phase);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(nickname);

  // 저장된 이름 복원(로비를 거치지 않고 바로 들어온 경우에도 헤더에 이름이 뜨게 한다).
  // SSR 에서는 localStorage 를 못 읽으므로 마운트 후에 채운다.
  useEffect(() => {
    if (nickname) return;
    const saved = loadName();
    if (saved) gameStore.setNickname(saved);
  }, [nickname]);

  // 다이얼로그를 열 때마다 현재 이름으로 초기화(이전 편집 잔여값 제거)
  useEffect(() => {
    if (open) setDraft(nickname);
  }, [open, nickname]);

  if (!nickname) return null;

  /** 룸/게임/결과 화면 = 이미 서버에 이름을 알린 뒤 */
  const inRoom = phase === "room" || phase === "playing" || phase === "result";
  const valid = isValidNickname(draft);

  function submit() {
    const name = draft.trim();
    if (!isValidNickname(name)) return;
    saveName(name); // 계정 uuid 는 건드리지 않는다
    gameStore.setNickname(name);
    setOpen(false);
    toast.success("이름을 변경했습니다", {
      description: inRoom ? "다음 입장부터 상대에게 표시됩니다." : name,
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            title="이름 변경"
            className="group hidden items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            <span className="text-foreground/80">{nickname}</span> 님
            <Pencil className="size-3 opacity-0 transition-opacity group-hover:opacity-70" />
          </button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>이름 변경</DialogTitle>
          <DialogDescription>
            표시 이름만 바뀝니다. 계정은 이 브라우저에 그대로 유지됩니다.
          </DialogDescription>
        </DialogHeader>

        <NicknameField value={draft} onChange={setDraft} onEnter={submit} autoFocus />

        {/* 높이 고정 슬롯 — 안내 문구 유무로 다이얼로그가 흔들리지 않게 한다. */}
        <p className="h-8 text-xs leading-4 text-muted-foreground">
          {inRoom
            ? "게임/대기실에 있는 동안에는 이번 판 표시 이름이 바뀌지 않습니다. 다음 입장부터 적용됩니다."
            : ""}
        </p>

        <DialogFooter>
          <DialogClose render={<Button variant="ghost">취소</Button>} />
          <Button onClick={submit} disabled={!valid}>
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
