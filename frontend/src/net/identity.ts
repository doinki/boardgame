/**
 * 계정 정체성(identity) — **브라우저당 하나의 게스트 계정**.
 *
 * 모델: `accountId`(uuid, 불변) + `name`(표시 이름, 변경 가능). 서버는 accountId 로 사용자를
 * 구분하고(`authentication(deviceId=accountId, accountId, "")`), 이름은 룸 입장 시
 * `EnterRoomReq{nickname}` 로만 전달되는 **표시용 값**이다. 즉 **이름을 바꿔도 계정은 그대로다.**
 *
 * ## 왜 localStorage 인가 (이전 결정을 뒤집음)
 * 이전 구현은 sessionStorage 를 썼고 그 근거는 "localStorage 는 여러 탭이 같은 guestId 로
 * 충돌한다"였다. 그 충돌은 사실이지만, **사용자가 '브라우저당 한 계정'을 선택**(2026-08-02)하면서
 * 그것은 회피 대상이 아니라 **의도된 동작**이 됐다. 같은 브라우저의 모든 탭 = 같은 계정이고,
 * 두 탭이 동시에 접속하면 **나중 접속이 이깁니다(최신 승계)** — 쫓긴 탭은 연결 종료 안내를 받는다
 * (`DisconnectReason`). 탭별 오버라이드는 만들지 않는다.
 *
 * 그 대신 sessionStorage 로는 못 하던 것을 얻는다: **탭을 닫았다 다시 열어도 같은 계정**이라
 * 진행 중이던 게임에 재접속할 수 있고, 이름을 다시 입력하지 않아도 된다.
 *
 * SSR 안전(window 가드) · 프라이버시 모드 등 접근 불가 시 메모리 폴백.
 */

/** 플랫폼 스코프 키 — 스플렌더 전용이 아니라 계정이므로 게임 이름을 붙이지 않는다. */
const KEY_ACCOUNT = "boardgame:accountId";
const KEY_NAME = "boardgame:name";

/** 구(舊) sessionStorage 키 — 마이그레이션 원본. 옮긴 뒤 제거한다. */
const LEGACY_KEY_ACCOUNT = "splendor:guestId";
const LEGACY_KEY_NAME = "splendor:nickname";

/**
 * 스토리지에 접근할 수 없을 때(프라이버시 모드·iframe 차단 등) 쓰는 메모리 폴백.
 * 계정이 탭 수명 동안만 유지되지만 **로그인 자체는 성립**한다(에셋 폴백과 같은 철학).
 */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    /* 접근 불가 → 메모리 폴백 */
  }
  return memory.get(key) ?? null;
}

function write(key: string, value: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    /* 접근 불가 → 메모리 폴백 */
  }
  memory.set(key, value);
}

function remove(key: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
  memory.delete(key);
}

/** 구 sessionStorage 값을 한 번만 꺼내 온다(읽고 즉시 지운다). */
function takeLegacy(key: string): string | null {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const v = window.sessionStorage.getItem(key);
    if (v !== null) window.sessionStorage.removeItem(key);
    return v;
  } catch {
    return null;
  }
}

function genUuid(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  // 구형 브라우저 폴백 — 충돌 확률만 낮으면 되는 게스트 식별자다.
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/**
 * 계정 uuid. 없으면 생성·저장한다.
 *
 * **`guest-` 접두사를 유지한다.** 값 자체는 uuid 지만 서버 `accountId` 는 앞으로 실계정 인증이
 * 붙어도 공유될 네임스페이스라, 게스트 계정임을 식별자에 남겨 둔다(로그 판독에도 도움).
 * 기존 저장값도 같은 형식이라 마이그레이션 시 형식이 갈라지지 않는다.
 */
export function getAccountId(): string {
  const existing = read(KEY_ACCOUNT);
  if (existing) return existing;

  // 마이그레이션: 구 sessionStorage 계정이 살아 있으면 그대로 승계한다.
  // (진행 중이던 게임의 재접속 권한을 잃지 않게 한다. 탭을 닫았다면 어차피 없으므로 무해.)
  const legacy = takeLegacy(LEGACY_KEY_ACCOUNT);
  const id = legacy ?? `guest-${genUuid()}`;
  write(KEY_ACCOUNT, id);
  return id;
}

/** 저장된 표시 이름. 없으면 null(로비에서 입력받는다). */
export function loadName(): string | null {
  const name = read(KEY_NAME);
  if (name) return name;
  const legacy = takeLegacy(LEGACY_KEY_NAME);
  if (legacy) {
    write(KEY_NAME, legacy);
    return legacy;
  }
  return null;
}

/** 표시 이름 변경 — **계정(uuid)은 건드리지 않는다.** */
export function saveName(name: string): void {
  write(KEY_NAME, name.trim());
}

/**
 * 계정 자체를 새로 발급(디버그/명시적 초기화용).
 * 일반 흐름에서는 호출하지 않는다 — 로비 진입은 더 이상 계정을 지우지 않는다.
 */
export function resetIdentity(): void {
  remove(KEY_ACCOUNT);
  remove(KEY_NAME);
}
