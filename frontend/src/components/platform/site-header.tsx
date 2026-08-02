import { Link } from "@tanstack/react-router";
import { Gem } from "@/components/gem";
import { ConnectionStatus } from "./connection-status";
import { IdentityMenu } from "./identity-menu";
import { ThemeToggle } from "./theme-toggle";
import { useGameStore } from "@/store/game-store";

export function SiteHeader() {
  const connection = useGameStore((s) => s.connection);
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="flex items-center -space-x-1.5">
            <Gem color="ruby" size="sm" />
            <Gem color="emerald" size="sm" />
            <Gem color="sapphire" size="sm" />
          </span>
          <span className="text-gilt text-sm font-semibold tracking-wide sm:text-base">
            보드게임 살롱
          </span>
        </Link>
        <div className="flex items-center gap-3">
          {connection !== "idle" && <ConnectionStatus />}
          {/* 이름 표시 + 변경(계정 uuid 는 불변) */}
          <IdentityMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
