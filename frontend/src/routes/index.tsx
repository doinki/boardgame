import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { NicknameField } from "@/components/platform/nickname-field";
import { GameCard } from "@/components/platform/game-card";
import { GAMES, type GameEntry } from "@/games/registry";
import { gameStore, useGameStore } from "@/store/game-store";
import { isValidNickname } from "@/net";
import { clearSession } from "@/net/session-storage";

export const Route = createFileRoute("/")({ component: LobbyScreen });

/** screen-001-lobby + screen-002-game-select */
function LobbyScreen() {
  const navigate = useNavigate();
  const storedNickname = useGameStore((s) => s.nickname);
  const [nickname, setNickname] = useState(storedNickname);
  const valid = isValidNickname(nickname);

  // 플랫폼 로비 진입 = 게임 세션 이탈 → 지속 세션 식별자 클리어(F5 오복원 방지)
  useEffect(() => {
    clearSession();
  }, []);

  function enterGame(game: GameEntry) {
    if (!valid || !game.route) return;
    gameStore.setNickname(nickname.trim());
    navigate({ to: game.route });
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 sm:px-6">
      {/* Hero */}
      <section className="animate-fade-up flex flex-col items-center pt-14 pb-10 text-center sm:pt-20">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-muted px-3 py-1 text-xs font-medium text-gold">
          <Sparkles className="size-3.5" />
          GameAnvil 멀티플레이
        </span>
        <h1 className="text-gilt max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          보드게임 살롱
        </h1>
        <p className="mt-4 max-w-xl text-pretty text-muted-foreground sm:text-lg">
          친구와 함께, 또는 빠른 매칭으로. 우아한 테이블에서 즐기는 실시간 멀티플레이
          보드게임.
        </p>

        <div className="mt-8 w-full max-w-sm">
          <NicknameField value={nickname} onChange={setNickname} autoFocus />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            게스트로 바로 시작하세요. 아래에서 게임을 선택하면 입장합니다.
          </p>
        </div>
      </section>

      {/* Game select */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold tracking-tight">게임 선택</h2>
          <span className="text-xs text-muted-foreground">
            {GAMES.filter((g) => g.status === "available").length}종 플레이 가능
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => (
            <GameCard key={game.id} game={game} canPlay={valid} onPlay={enterGame} />
          ))}
        </div>
      </section>
    </main>
  );
}
