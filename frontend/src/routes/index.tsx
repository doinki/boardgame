import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { NicknameField } from "@/components/platform/nickname-field";
import { GameCard } from "@/components/platform/game-card";
import { GAMES, type GameEntry } from "@/games/registry";
import { gameStore, useGameStore } from "@/store/game-store";
import { isValidNickname } from "@/net";
import { loadName, saveName } from "@/net/identity";

export const Route = createFileRoute("/")({ component: LobbyScreen });

/** screen-001-lobby + screen-002-game-select */
function LobbyScreen() {
  const navigate = useNavigate();
  const storedNickname = useGameStore((s) => s.nickname);
  const [nickname, setNickname] = useState(storedNickname);
  const valid = isValidNickname(nickname);

  /**
   * 저장된 이름 복원 — **재방문 시 다시 입력하지 않게** 한다.
   *
   * SSR 에서는 localStorage 를 읽을 수 없으므로 초기 렌더가 아니라 마운트 후에 채운다
   * (서버/클라 첫 렌더 결과가 달라지는 hydration mismatch 방지).
   *
   * ⚠️ 이전 구현은 여기서 `clearSession()` 으로 계정 식별자를 지웠다. 지금은 **지우지 않는다** —
   * 계정(uuid)은 브라우저에 상주하는 정체성이라 로비를 들렀다고 새 계정이 되면 안 된다.
   * "로비에 왔으니 게임 세션 이탈"이라는 판단은 서버가 rejoin 플래그로 내리므로 클라가
   * 계정을 지워서 흉내 낼 필요가 없다.
   */
  useEffect(() => {
    if (storedNickname) return;
    const saved = loadName();
    if (saved) {
      setNickname(saved);
      gameStore.setNickname(saved); // 헤더 표시도 함께 복원
    }
  }, [storedNickname]);

  function enterGame(game: GameEntry) {
    if (!valid || !game.route) return;
    const name = nickname.trim();
    saveName(name); // 이름만 저장 — 계정 uuid 는 그대로다
    gameStore.setNickname(name);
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
