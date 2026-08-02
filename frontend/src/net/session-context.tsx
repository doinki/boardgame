/**
 * SessionProvider — NetworkClient 를 생성하고, 서버 이벤트(NetEvent)를 GameStore 에 배선한다.
 * 화면은 `useNet()` 으로 액션을, `useGameStore()` 로 상태를 사용한다.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createNetworkClient } from "./index";
import type { NetworkClient } from "./types";
import { applyNetEvent } from "./apply-net-event";

interface SessionContextValue {
  client: NetworkClient;
  /** 목 네트워크(개발용 스탠드인) 사용 중 여부 */
  isMock: boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [{ client, isMock }] = useState(() => createNetworkClient());
  const wired = useRef(false);

  useEffect(() => {
    if (wired.current) return;
    wired.current = true;

    const unsubscribe = client.subscribe(applyNetEvent);

    return () => {
      unsubscribe();
    };
  }, [client]);

  return (
    <SessionContext.Provider value={{ client, isMock }}>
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
