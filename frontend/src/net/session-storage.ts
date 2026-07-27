/**
 * 세션 지속 — 탭 새로고침(F5) 시 진행 중 게임 복원을 위한 세션 식별자 보관.
 *
 * sessionStorage 사용(탭 새로고침엔 유지, 탭 닫으면 소멸). localStorage 는 여러 탭이
 * 같은 guestId 로 충돌할 수 있어 지양한다. SSR 안전(window 가드).
 *
 * F5 복원 흐름:
 *  1) 최초 로그인 시 nickname/guestId 를 저장.
 *  2) 새로고침 후 부트스트랩이 저장값으로 자동 connectAndLogin → 같은 계정 재로그인 →
 *     서버 onRejoinRoom 스냅샷 → 기존 rejoinRoom 분기가 대기실/보드 복원.
 *  3) 플랫폼 로비(/) 진입 = 세션 이탈 → clearSession.
 */
const KEY_NICK = "splendor:nickname";
const KEY_GUEST = "splendor:guestId";

function store(): Storage | null {
  try {
    return typeof window !== "undefined" && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null; // 프라이버시 모드 등 접근 불가
  }
}

function genId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function loadNickname(): string | null {
  return store()?.getItem(KEY_NICK) ?? null;
}

export function saveNickname(nickname: string): void {
  store()?.setItem(KEY_NICK, nickname);
}

/** 저장된 guestId 재사용(같은 계정 재로그인). 없으면 생성·저장. SSR/불가 시 임시값 */
export function getOrCreateGuestId(): string {
  const s = store();
  if (!s) return `guest-${genId()}`;
  let id = s.getItem(KEY_GUEST);
  if (!id) {
    id = `guest-${genId()}`;
    s.setItem(KEY_GUEST, id);
  }
  return id;
}

/** 세션 식별자 제거 (로비 이탈/로그아웃) */
export function clearSession(): void {
  const s = store();
  s?.removeItem(KEY_NICK);
  s?.removeItem(KEY_GUEST);
}
