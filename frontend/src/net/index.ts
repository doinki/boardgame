/**
 * 네트워크 파사드 진입점. UI 는 여기(및 `@/store`)만 의존한다.
 */
import type { NetworkClient } from "./types";
import { GameAnvilNetworkClient } from "./gameanvil-client";
import { MockNetworkClient } from "./mock-client";
import { USE_MOCK_NET } from "./config";

export type { NetworkClient, NetEvent, NetEventHandler } from "./types";
export { NetError, generateRoomCode, isValidNickname } from "./types";
export { GA_CONFIG } from "./config";

/**
 * 실 GameAnvil 커넥터 어댑터 준비 여부 플래그.
 * 커넥터 SDK(gameanvil-connector, 벤더링) 도입 + `gameanvil-client.ts` 실호출 구현 완료 → true.
 * 개발/테스트용 목은 `VITE_GA_MOCK=1` 로 강제 사용 가능(USE_MOCK_NET).
 */
export const REAL_NET_READY = true;

export function createNetworkClient(): { client: NetworkClient; isMock: boolean } {
  const useMock = USE_MOCK_NET || !REAL_NET_READY;
  return useMock
    ? { client: new MockNetworkClient(), isMock: true }
    : { client: new GameAnvilNetworkClient(), isMock: false };
}
