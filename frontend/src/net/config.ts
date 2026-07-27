/**
 * GameAnvil 접속·서비스 식별자 (contract/constants.md SSOT).
 *
 * ⚠️ 아래 문자열이 서버 @어노테이션 / GameAnvilConfig.json 과 "글자 그대로" 일치해야
 *    로그인/입장/매칭이 조용히 실패하지 않는다.
 * host/port 는 Vite 환경변수로 override 가능(VITE_GA_HOST / VITE_GA_PORT).
 */
const env = import.meta.env as Record<string, string | undefined>;

// LAN 접근: 기본 접속 호스트를 "페이지를 연 호스트"로 둔다.
//   예) http://192.168.0.113:3000 에서 열면 → ws://192.168.0.113:18300 으로 자동 접속.
// 브라우저에서 window.location.hostname 을 사용하므로, 클라 배포 IP 를 따로 설정할 필요가 없다.
// VITE_GA_HOST 로 명시 override 가능. SSR(window 미존재) 시 127.0.0.1 폴백(실접속은 브라우저에서만 발생).
const DEFAULT_HOST =
  typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "127.0.0.1";

const HOST = env.VITE_GA_HOST ?? DEFAULT_HOST;
const PORT = Number(env.VITE_GA_PORT ?? "18300"); // GameAnvilConfig.json WEB_SOCKET.port

export const GA_CONFIG = {
  host: HOST,
  port: PORT,
  wsUrl: `ws://${HOST}:${PORT}`,

  // 서비스 식별자 (constants.md)
  serviceName: "SplendorGame",
  serviceId: 1,
  subId: 1, // [1,127] — 단일 게임 클라는 1 고정

  userType: "SplendorUser",
  roomType: "SplendorRoom",
  channelId: "", // 채널 미사용(빈 문자열 통일)

  matchingGroup: "SplendorPublic",
  matchingUserCategory: "", // USER_CATEGORY_DEFAULT

  maxPlayers: 4, // 스플렌더 상한
  minPlayers: 2,
} as const;

/** 로컬 개발용 목 네트워크 클라이언트 강제 사용 여부 (VITE_GA_MOCK=1) */
export const USE_MOCK_NET = env.VITE_GA_MOCK === "1" || env.VITE_GA_MOCK === "true";
