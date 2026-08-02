import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, LogOut, RefreshCw } from "lucide-react";
import { PlayMenu } from "@/components/games/splendor/play-menu";
import { MatchmakingOverlay } from "@/components/games/splendor/matchmaking-overlay";
import { RoomWaiting } from "@/components/games/splendor/room-waiting";
import { GamePlaceholder } from "@/components/games/splendor/game-placeholder";
import { GameBoard, isGameReady } from "@/components/games/splendor/game-board";
import { ResultScreen } from "@/components/games/splendor/result-screen";
import {
  GEN1_STARTER_DEXES,
  nobleBackdropSkins,
  PokemonBackdrop,
  skinByDex,
} from "@/components/games/splendor/pokemon-art";
import { ReconnectNotice } from "@/components/games/splendor/reconnect-notice";
import { Gem } from "@/components/gem";
import { Button } from "@/components/ui/button";
import { useNet, useReconnect } from "@/net/session-context";
import { NetError } from "@/net";
import { loadName, saveName } from "@/net/identity";
import type { DisconnectReason } from "@/net/types";
import { gameStore, useGameStore } from "@/store/game-store";
import { toast } from "sonner";

export const Route = createFileRoute("/games/splendor")({ component: SplendorSession });

/**
 * 연결 종료 사유별 안내 문구.
 *
 * **브라우저당 한 계정**이라 같은 브라우저의 다른 탭에서 접속하면 기존 탭이 밀려난다(최신 승계).
 *
 * ⚠️ 실측(2계정 라이브, 2026-08-02): 밀려난 탭에는 `onSessionClose` 가 아니라
 * **`onDisconnect`(소켓 끊김)** 가 온다. 즉 클라 신호만으로는 "밀려남"과 "네트워크 끊김"을
 * **구분할 수 없다.** 그래서 두 경우 모두 원인을 단정하지 않고 **둘 다 언급**한다 —
 * 정책상 중복 접속이 구조적으로 흔해졌으므로 그쪽을 먼저 쓴다. 복구 행동("다시 접속")은
 * 어느 쪽이든 동일하므로 안내가 모호해도 사용자가 할 일은 분명하다.
 *
 * 서버가 확정 통보를 보내기 시작하면 `displaced` 로 들어와 단정적인 문구가 나간다
 * (그때 이 UI 는 손댈 필요가 없다 — `gameanvil-client.ts` 의 wiring point 참조).
 */
function disconnectMessage(reason: DisconnectReason | null): {
  title: string;
  description: string;
} {
  if (reason === "displaced") {
    return {
      title: "다른 곳에서 접속되어 연결이 종료되었습니다",
      description:
        "같은 계정으로 새로 접속하면 기존 접속은 종료됩니다. 이 창에서 계속하려면 다시 접속하세요.",
    };
  }
  // dropped · session-closed · 미상 — 원인 단정 불가(위 주석 참조)
  return {
    title: "연결이 종료되었습니다",
    description:
      "같은 브라우저의 다른 탭에서 접속했거나, 네트워크 연결이 끊어졌습니다. 이 창에서 계속하려면 다시 접속하세요.",
  };
}

function reportError(err: unknown, fallback: string) {
  const msg = err instanceof NetError ? err.message : fallback;
  toast.error("오류", { description: msg });
}

function SplendorSession() {
  const navigate = useNavigate();
  const client = useNet();
  const reconnectController = useReconnect();

  const phase = useGameStore((s) => s.phase);
  const connection = useGameStore((s) => s.connection);
  const room = useGameStore((s) => s.room);
  const game = useGameStore((s) => s.game);
  const result = useGameStore((s) => s.result);
  const nickname = useGameStore((s) => s.nickname);
  const myUserId = useGameStore((s) => s.myUserId);
  const disconnectReason = useGameStore((s) => s.disconnectReason);
  const reconnect = useGameStore((s) => s.reconnect);

  const [busy, setBusy] = useState(false);
  const bootstrapped = useRef(false);

  const bootstrap = useCallback(async (nick: string) => {
    try {
      saveName(nick); // 이름 지속(계정 uuid 는 어댑터가 localStorage 로 지속)
      gameStore.setPhase("connecting");
      // 수동 접속은 자동 재연결 루프보다 우선한다 — 대기 타이머가 남아 있으면 겹친다.
      reconnectController.stop();
      // 로그인 성공 시 `loggedIn` 이벤트 핸들러(session-context)가 복귀 분기로 phase 를 정한다:
      // matching→매칭대기, rejoinRoom→스냅샷 대기(이후 RoomInfo/GameState 가 화면 결정), 그 외→lobby.
      await client.connectAndLogin(nick);
    } catch (err) {
      gameStore.setConnection("error");
      reportError(err, "서버 연결에 실패했습니다.");
    }
  }, [client, reconnectController]);

  // 이 화면을 벗어나면(로비 이동·언마운트) 자동 재연결을 취소한다 —
  // 사용자가 떠난 세션을 백그라운드에서 되살리면 다른 탭을 쫓아낼 수도 있다.
  useEffect(() => {
    return () => {
      reconnectController.stop();
    };
  }, [reconnectController]);

  // 진입: 닉네임이 store 에 없으면 sessionStorage(F5 복원)에서 복구. 그래도 없으면 로비로.
  useEffect(() => {
    if (bootstrapped.current) return;
    let nick = nickname;
    if (!nick) {
      const saved = loadName();
      if (saved) {
        nick = saved;
        gameStore.setNickname(saved); // F5 복원: 저장된 닉네임으로 자동 재로그인
      }
    }
    if (!nick) {
      navigate({ to: "/" });
      return;
    }
    bootstrapped.current = true;
    void bootstrap(nick);
  }, [nickname, navigate, bootstrap]);

  // 복원 폴백은 **신호 기반이 1차**다:
  //  - 복원할 게 없으면(비-rejoin) loggedIn 핸들러가 즉시 phase=lobby (여기서 대기 안 함).
  //  - rejoin/matching 이면 서버 onRejoinRoom 스냅샷을 기다린다(실측 ~8~10s). 단조 가드가 도착 시 확정.
  //  - rejoin 연결이 실패/끊기면 onDisconnect/onSessionClose → connection="error" → 아래 에러 화면(재시도).
  // 최후 백스톱은 **관대하게(30s)** — 연결은 살아있는데 스냅샷이 끝내 안 오는 드문 경우만 로비로.
  //   (정상 ~10s 복원을 절대 가로채지 않도록 3배 여유. 고정 5s 폴백이 회귀를 유발했던 문제 교정.)
  useEffect(() => {
    if (phase !== "connecting" || connection !== "connected") return;
    const id = setTimeout(() => {
      if (gameStore.getState().phase === "connecting") {
        toast.error("세션 복원 지연", {
          description: "진행 중인 게임을 불러오지 못했습니다. 로비로 이동합니다.",
        });
        navigate({ to: "/" });
      }
    }, 30000);
    return () => clearTimeout(id);
  }, [phase, connection, navigate]);

  // ── 액션 ─────────────────────────────────────────────
  const withBusy = useCallback(
    async (fn: () => Promise<void>, fallback: string) => {
      setBusy(true);
      try {
        await fn();
      } catch (err) {
        reportError(err, fallback);
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const onQuickMatch = useCallback(() => {
    gameStore.setMatching(true);
    gameStore.setPhase("matchmaking");
    void withBusy(() => client.quickMatch(), "매칭을 시작할 수 없습니다.");
  }, [client, withBusy]);

  const onCancelMatch = useCallback(() => {
    void withBusy(async () => {
      await client.cancelMatch();
      gameStore.setMatching(false);
      gameStore.setPhase("lobby");
    }, "매칭 취소에 실패했습니다.");
  }, [client, withBusy]);

  const onCreateRoom = useCallback(() => {
    void withBusy(async () => {
      await client.createRoom();
    }, "방을 만들 수 없습니다.");
  }, [client, withBusy]);

  const onJoinByCode = useCallback(
    (code: string) => {
      void withBusy(() => client.joinRoomByCode(code), "방에 입장할 수 없습니다.");
    },
    [client, withBusy],
  );

  const onToggleReady = useCallback(
    (ready: boolean) => {
      void withBusy(() => client.toggleReady(ready), "준비 상태를 바꿀 수 없습니다.");
    },
    [client, withBusy],
  );

  const onStart = useCallback(() => {
    void withBusy(() => client.startGame(), "게임을 시작할 수 없습니다.");
  }, [client, withBusy]);

  const onLeave = useCallback(() => {
    void withBusy(() => client.leaveRoom(), "방을 나갈 수 없습니다.");
  }, [client, withBusy]);

  const onRematch = useCallback(() => {
    void withBusy(() => client.rematch(), "다시 시작할 수 없습니다.");
  }, [client, withBusy]);

  // ── 렌더 ─────────────────────────────────────────────
  const content = () => {
    if (!nickname) return <Centered>로비로 이동 중…</Centered>;

    // 끊겼지만 **자동 재연결이 돌고 있으면** 실패 화면 대신 진행 상황을 보여준다.
    // 짧은 끊김은 사용자가 아무것도 하지 않아도 복구되므로, 곧바로 실패를 선언하면
    // 사용자가 방을 포기하거나 새로고침해서 오히려 복구를 방해한다.
    if (connection === "error" && reconnect?.active) {
      return (
        <Centered>
          <ReconnectNotice
            status={reconnect}
            onRetryNow={() => reconnectController.retryNow()}
            onLeave={() => {
              reconnectController.stop();
              navigate({ to: "/" });
            }}
          />
        </Centered>
      );
    }

    if (connection === "error") {
      const notice = disconnectMessage(disconnectReason);
      return (
        <Centered>
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            <p className="text-base font-medium">{notice.title}</p>
            <p className="text-sm text-balance text-muted-foreground">{notice.description}</p>
            {/* 복구 경로 2개: 이 탭에서 다시 붙기 / 로비로 빠지기.
                쫓긴 탭에서 "다시 접속"을 누르면 이번엔 이 탭이 최신이 되어 접속에 성공한다. */}
            <div className="mt-1 flex gap-2">
              <Button
                onClick={() => {
                  gameStore.setConnection("idle");
                  void bootstrap(nickname || loadName() || "");
                }}
              >
                <RefreshCw className="size-4" />
                다시 접속
              </Button>
              <Button variant="outline" onClick={() => navigate({ to: "/" })}>
                <LogOut className="size-4" />
                로비로
              </Button>
            </div>
          </div>
        </Centered>
      );
    }

    if (phase === "connecting" || connection === "connecting") {
      return (
        <Centered>
          <div className="flex flex-col items-center gap-4">
            <div className="flex gap-2">
              {(["emerald", "sapphire", "ruby"] as const).map((g) => (
                <Gem key={g} color={g} size="md" />
              ))}
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {connection === "connected" ? "세션 복원 중…" : "서버에 연결하는 중…"}
            </p>
          </div>
        </Centered>
      );
    }

    if (phase === "matchmaking") {
      return <MatchmakingOverlay onCancel={onCancelMatch} busy={busy} />;
    }

    if (phase === "room" && room) {
      return (
        <RoomWaiting
          room={room}
          myUserId={myUserId}
          busy={busy}
          onToggleReady={onToggleReady}
          onStart={onStart}
          onLeave={onLeave}
        />
      );
    }

    if (phase === "result" && result) {
      return (
        <ResultScreen
          result={result}
          myUserId={myUserId}
          busy={busy}
          onRematch={onRematch}
          onLeave={onLeave}
        />
      );
    }

    if (phase === "playing" || phase === "result") {
      // result 는 위에서 ResultScreen 처리됨. 여기 오면 스냅샷 대기(딜 진행 중) → 준비 화면.
      return <GamePlaceholder room={room} onLeave={onLeave} />;
    }

    // phase === "lobby"
    return (
      <PlayMenu
        onQuickMatch={onQuickMatch}
        onCreateRoom={onCreateRoom}
        onJoinByCode={onJoinByCode}
        busy={busy}
      />
    );
  };

  // 스플렌더 게임 보드만 뷰포트 100% 고정·무스크롤(데스크탑). 그 외 화면은 중앙정렬 + 내부 스크롤.
  // (플랫폼 로비/공용 셸은 이 라우트 밖이라 기존 스크롤 동작 그대로 유지.)
  /**
   * 보드 렌더 조건에 **연결 오류가 아닐 것**을 포함한다.
   *
   * 이게 없으면 쫓겨난 탭(중복 로그인)이 `phase`·`game` 스냅샷을 그대로 들고 있어서
   * `content()` 가 아예 호출되지 않고 **멈춘 보드만 계속 보인다** — 헤더의 작은 "오류" 배지가
   * 유일한 신호가 되어, 정작 안내가 가장 필요한 순간(게임 중 밀려남)에 안내가 안 나온다.
   * (라이브 2계정 실측으로 발견. 끊긴 보드를 계속 조작하게 두는 것보다 안내+복구가 옳다.)
   */
  const boardReady = phase === "playing" && isGameReady(game) && connection !== "error";
  return (
    /**
     * 보드의 높이 기준선 — **절대배치로 "정의된(definite) 높이"를 만든다.**
     *
     * 정공법(공용 셸 flex 체인 + `min-h-0`)을 실제로 구현해 실측해 봤고, **실패했다**:
     * 셸(`min-h-svh`) → `.app-shell-body`(flex-1) → `main`(flex-1) 체인은 각 단계의 높이가
     * 자식 컨텐츠에 의해 결정되는 **순환 참조**라 CSS 가 이 체인의 높이를 indefinite 로 취급한다.
     * 그 결과 `%` 높이가 해석되지 않아(`min-height:100%` → 0 취급) 카드의
     * `aspect-[3/4] + h-full` 이 붕괴했다(실측: 카드 116×155 → **2×3px**, 보드 높이 743 → 636).
     * `:has()` 로 공용 래퍼의 min-height 를 풀어도 순환 자체는 남아 동일하게 붕괴했다.
     *
     * 절대배치는 그 순환을 끊는다: `inset-0` 이 부모(main)의 패딩박스로 높이를 **확정**하므로
     * 아래로 내려가는 `%`/aspect 체인이 전부 정상 동작한다(카드가 가용 높이에 맞춰 스케일).
     * in-flow 기여가 0이라 공용 셸을 밀지 않고, `__root.tsx` 를 건드릴 필요도 없다.
     *
     * 스크롤 정책(클리핑 금지): 이 래퍼가 `overflow-auto` 이고 보드 루트는 `min-h-full` + 내부
     * 축소 하한(카드 그리드 `min-h`)을 갖는다. 정상 데스크탑에서는 정확히 맞아 스크롤이 없고,
     * 창이 하한보다 낮아지면 보드가 래퍼보다 커져 **잘리는 대신 스크롤**된다.
     * (뷰포트 단위는 셸의 `svh` 를 그대로 따른다 — `dvh` 는 브라우저 UI 접힘에 따라 값이 변해
     *  게임 중 보드 높이가 흔들리므로, 고정 높이 보드에는 stable 인 svh 가 맞다. 데스크탑에선 동일.)
     */
    <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {/*
        ── 포켓몬 배경 레이어 (art-direction §5.1~§5.3) ─────────────────────────
        **스플렌더 게임 화면에만** 적용한다(테마 적용 범위 = 006 대기실 · 007 보드 · 008 결과).
        플랫폼 공용 화면(로비·게임선택·매칭·`__root`)은 이 라우트 밖이라 중립 다크 톤 그대로다.

        007 보드의 배경은 여기가 아니라 **테이블 펠트(카드 그리드) 안에 병합**돼 있다 —
        보드는 화면 전체를 정보로 채우므로 "측면 잔여 공간"이 펠트 안쪽에 생기기 때문이다.
        여기서는 가운데가 좁은 카드(대기실·결과)라 main 전체가 잔여 공간이다.

        문서 흐름 밖(absolute inset-0) + pointer-events-none 이라 레이아웃·조작에 영향이 0이다.
      */}
      {phase === "room" && (
        <PokemonBackdrop skins={GEN1_STARTER_DEXES.map(skinByDex)} layout="row" height="58%" />
      )}
      {phase === "result" && (
        <PokemonBackdrop skins={nobleBackdropSkins(game?.nobles ?? [])} layout="sides" />
      )}
      {boardReady ? (
        <div className="absolute inset-0 overflow-auto">
          <GameBoard onLeave={onLeave} />
        </div>
      ) : (
        // relative: 위 배경 레이어(absolute)보다 뒤 DOM 순서 + positioned 로 만들어 정보가 항상 위에 온다.
        <div className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
          {content()}
        </div>
      )}
    </main>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 items-center justify-center">{children}</div>;
}
