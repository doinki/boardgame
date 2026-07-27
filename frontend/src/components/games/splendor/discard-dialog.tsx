import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Gem } from "@/components/gem";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { tokenTotal, type GemColorName, type TokenMap } from "@/store/types";

const ALL: GemColorName[] = ["diamond", "sapphire", "emerald", "ruby", "onyx", "gold"];

/** MUST_DISCARD: 보유 10개가 되도록 초과분 반환 */
export function DiscardDialog({
  open,
  tokens,
  busy,
  onConfirm,
}: {
  open: boolean;
  tokens: TokenMap;
  busy: boolean;
  onConfirm: (discard: TokenMap) => void;
}) {
  const [sel, setSel] = useState<TokenMap>({});
  const held = tokenTotal(tokens);
  const need = Math.max(0, held - 10);
  const selected = tokenTotal(sel);

  function step(c: GemColorName, d: number) {
    setSel((prev) => {
      const cur = prev[c] ?? 0;
      const next = Math.min(tokens[c] ?? 0, Math.max(0, cur + d));
      const copy = { ...prev };
      if (next === 0) delete copy[c];
      else copy[c] = next;
      return copy;
    });
  }

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>토큰 반환</DialogTitle>
          <DialogDescription>
            보유 토큰이 10개를 초과했습니다. <b className="text-foreground">{need}개</b>를 반환하세요.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 py-2">
          {ALL.filter((c) => (tokens[c] ?? 0) > 0).map((c) => (
            <div key={c} className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-1.5">
              <Gem color={c} size="md" />
              <span className="text-sm text-muted-foreground">보유 {tokens[c]}</span>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="ghost" size="icon" className="size-7" disabled={!sel[c]} onClick={() => step(c, -1)}>
                  <Minus className="size-3.5" />
                </Button>
                <span className="w-5 text-center text-sm font-semibold tabular-nums">{sel[c] ?? 0}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={(sel[c] ?? 0) >= (tokens[c] ?? 0) || selected >= need}
                  onClick={() => step(c, 1)}
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <DialogFooter>
          <span className={cn("mr-auto text-sm tabular-nums", selected === need ? "text-emerald-400" : "text-muted-foreground")}>
            선택 {selected} / {need}
          </span>
          <Button disabled={selected !== need || busy} onClick={() => onConfirm(sel)}>
            반환하기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
