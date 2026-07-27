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

/** 네트워크 액션 클라이언트 */
export function useNet(): NetworkClient {
  return useSession().client;
}
