/**
 * SessionProvider — NetworkClient 를 생성하고, 서버 이벤트(NetEvent)를 GameStore 에 배선한다.
 * 화면은 `useNet()` 으로 액션을, `useGameStore()` 로 상태를 사용한다.
 *
 * 자동 재연결(`ReconnectController`)도 여기서 소유한다 — 클라이언트와 수명이 같아야 하고,
 * 브라우저 신호(online/offline/visibilitychange) 구독을 한 곳에서 정리해야 하기 때문이다.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { createNetworkClient } from "./index";
import type { NetworkClient } from "./types";
import { applyNetEvent } from "./apply-net-event";
import { ReconnectController, type GiveUpReason } from "./reconnect-controller";
import { watchSiblingClaims } from "./session-claim";
import { loadName } from "./identity";
import { gameStore } from "@/store/game-store";

interface SessionContextValue {
  client: NetworkClient;
  /** 목 네트워크(개발용 스탠드인) 사용 중 여부 */
  isMock: boolean;
  /** 자동 재연결 컨트롤러 — 화면에서 "지금 다시 시도"/취소에 쓴다 */
  reconnect: ReconnectController;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/** 최종 포기 사유별 안내. 사용자가 **다음에 무엇을 할 수 있는지**까지 말한다. */
function giveUpNotice(reason: GiveUpReason): { title: string; description: string } | null {
  switch (reason) {
    case "deadline":
      return {
        title: "재연결하지 못했습니다",
        description:
          "복귀 가능 시간(약 60초)이 지나 진행 중이던 방에서 나왔습니다. 다시 접속해 새로 시작하세요.",
      };
    case "flapping":
      return {
        title: "연결이 계속 끊깁니다",
        description:
          "다른 곳에서 같은 계정으로 접속 중일 수 있습니다. 자동 재연결을 멈췄습니다 — 계속하려면 다시 접속하세요.",
      };
    // `displaced` 는 화면이 전용 안내를 이미 보여준다(중복 토스트 금지).
    // `no-nickname` 은 로비로 보내면 되는 상황이라 별도 안내가 필요 없다.
    case "displaced":
    case "no-nickname":
      return null;
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [{ client, isMock }] = useState(() => createNetworkClient());
  const [controller] = useState(
    () =>
      new ReconnectController({
        client,
        // 표시 이름은 store 가 1차, localStorage 가 2차(F5 직후엔 store 가 비어 있을 수 있다).
        getNickname: () => gameStore.getState().nickname || loadName(),
        onStatus: (status) => gameStore.setReconnect(status),
        onGiveUp: (reason) => {
          const notice = giveUpNotice(reason);
          if (notice) toast.error(notice.title, { description: notice.description });
        },
        // 서버가 알려준 복귀 마감이 있으면 그것을 쓴다(없으면 컨트롤러가 60초 기본값을 쓴다).
        getDeadlineEpochMs: () => {
          const s = gameStore.getState();
          return s.reconnectDeadlines[s.myUserId] ?? null;
        },
      }),
  );
  const wired = useRef(false);

  useEffect(() => {
    if (wired.current) return;
    wired.current = true;

    /*
     * 구독은 **하나만** 건다.
     *
     * 재연결 배선을 두 번째 `subscribe()` 로 분리하고 싶지만, 그러면 파사드가 **다중 구독자를
     * 지원한다는 전제**에 기대게 된다. 실제 어댑터는 `Set` 이라 문제없지만 인터페이스가 그것을
     * 보장하지 않으므로, 구독자를 하나로 두고 그 안에서 순서를 명시한다.
     * (순서: store 먼저 → 컨트롤러. 컨트롤러가 store 를 읽을 때 최신 상태를 보게 한다.)
     */
    const unsubscribe = client.subscribe((event) => {
      applyNetEvent(event);
      // 재연결 트리거는 **끊김 이벤트 하나뿐**이다. 로그인 성공은 루프를 정리한다.
      if (event.type === "connection" && event.state === "error") {
        controller.noteDisconnected(event.reason ?? null);
      } else if (event.type === "loggedIn") {
        controller.noteLoggedIn();
      }
    });

    // 형제 탭이 세션을 가져가는 것을 실시간 감시(무한 킥 루프 방지의 핵심).
    const unwatch = watchSiblingClaims();

    // 브라우저 신호 — 백그라운드 탭은 타이머가 스로틀되므로 visibilitychange 가 실제로 중요하다.
    const onOnline = () => controller.wake("online");
    const onOffline = () => controller.sleep();
    const onVisibility = () => {
      if (document.visibilityState === "visible") controller.wake("visible");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      unsubscribe();
      unwatch();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibility);
      controller.dispose();
      wired.current = false;
    };
  }, [client, controller]);

  return (
    <SessionContext.Provider value={{ client, isMock, reconnect: controller }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within <SessionProvider>");
  }
  return ctx;
}

/**
 * 세션이 **없어도 성립해야 하는** UI 전용 접근자 — 프로바이더 밖이면 `null` 을 준다.
 *
 * `useSession()` 이 던지는 계약 자체는 유지한다(네트워크를 실제로 쓰는 화면은 프로바이더 밖에서
 * 조용히 망가지는 것보다 즉시 실패하는 편이 낫다). 다만 **장식성 배너처럼 세션이 없으면 그냥
 * 숨기면 되는 컴포넌트**까지 트리를 무너뜨릴 이유는 없다.
 *
 * 실제 사례(2026-08-02): 개발 중 HMR 로 `session-context` 모듈이 새 인스턴스로 교체되면
 * `__root` 가 들고 있는 옛 Provider 와 소비자가 보는 새 `SessionContext` 가 **서로 다른 객체**가 되어
 * 컨텍스트가 null 로 읽힌다. 이때 `MockBanner` 가 던지면서 렌더 루프 + 콘솔 수십만 줄이 되어
 * **다른 문제의 진단을 방해했다.** 프로덕션 결함은 아니지만(프로바이더 안에 정상 배치돼 있다)
 * 진단 가능성을 지키기 위해 이 경로만 방어한다.
 */
export function useOptionalSession(): SessionContextValue | null {
  return useContext(SessionContext);
}

/** 네트워크 액션 클라이언트 */
export function useNet(): NetworkClient {
  return useSession().client;
}

/** 자동 재연결 컨트롤러 */
export function useReconnect(): ReconnectController {
  return useSession().reconnect;
}
