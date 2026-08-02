/**
 * 세션 소유권 클레임 — **같은 브라우저의 다른 탭이 세션을 가져갔는지**를 로컬에서 판정한다.
 *
 * ## 왜 필요한가 (자동 재연결의 최대 위험)
 * 정책이 **"브라우저당 한 계정"** 이라 같은 브라우저의 두 탭은 같은 계정이고, 나중에 로그인한
 * 쪽이 이깁니다(최신 승계). 여기에 **자동 재연결을 그냥 붙이면 무한 킥 루프**가 된다:
 *
 *   탭A 밀려남 → A 자동 재연결(=B를 쫓아냄) → B 밀려남 → B 자동 재연결(=A를 쫓아냄) → …
 *
 * 서버 사유 코드(`displaced`)로 막는 것이 1차 방어지만, **그 코드가 WS 경로에서 실제로 오는지가
 * 미검증**이다(`gameanvil-client.ts` 주석 참조). 코드가 안 오면 밀려남이 평범한 소켓 끊김과
 * 똑같이 보이고, 루프가 그대로 열린다.
 *
 * 그런데 이 위험은 **본질적으로 같은 브라우저 안의 문제**다 — 그리고 같은 브라우저 안이라면
 * 서버를 거치지 않고 `localStorage` 로 직접 알 수 있다. 각 탭이 로그인에 성공할 때마다
 * "내가 세션을 가져갔다"고 클레임을 남기면, 끊긴 탭은 **"방금 형제 탭이 가져갔구나"** 를
 * 스스로 판정해 재연결을 포기할 수 있다. 서버 변경도, 새 의존성도 필요 없다.
 *
 * ## 왜 `storage` 이벤트도 보는가
 * `storage` 이벤트는 **값을 쓴 탭이 아니라 다른 탭들**에서 발화한다. 덕분에 형제 탭이 로그인한
 * 사실을 **내 소켓이 끊기기도 전에** 알 수 있어, 끊김 이벤트가 왔을 때 이미 판정이 끝나 있다.
 * (이벤트를 놓쳐도 아래 `wasDisplacedBySibling()` 이 값을 직접 읽어 재확인하므로 이중 안전이다.)
 *
 * SSR 안전(window 가드) · 스토리지 접근 불가 시 조용히 비활성(재연결 자체는 계속 동작).
 */

/** 플랫폼 스코프 키 — 계정과 같은 네임스페이스(`identity.ts` 참조). */
const KEY_CLAIM = "boardgame:sessionClaim";

/** 탭 식별자 보관 키. **sessionStorage** 라 F5 해도 같은 탭으로 유지된다(새 탭만 새 id). */
const KEY_TAB = "boardgame:tabId";

/**
 * "형제 탭이 방금 가져갔다"로 볼 시간 창.
 *
 * 밀려남은 **다른 탭의 로그인이 원인**이므로 그 로그인과 내 끊김 사이 간격은 왕복 1회 수준이다.
 * 로컬 실측에서 로그인 전체가 0.5초 정도였으므로 15초는 충분히 넉넉하다.
 * 반대로 너무 길게 잡으면 "한참 전에 다른 탭을 썼다" 만으로 정상 재연결까지 막게 된다.
 */
const SIBLING_WINDOW_MS = 15_000;

interface Claim {
  tabId: string;
  at: number;
}

/** 이벤트로 미리 감지한 형제 클레임 시각(ms). 없으면 0. */
let observedSiblingAt = 0;
let listening = false;

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage ?? null;
  } catch {
    return null; // 프라이버시 모드 등 — 조용히 비활성
  }
}

function genId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

let cachedTabId: string | null = null;

/** 이 탭의 식별자. sessionStorage 기반이라 **F5 로는 바뀌지 않는다**(같은 탭 = 같은 id). */
export function getTabId(): string {
  if (cachedTabId) return cachedTabId;
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      const existing = window.sessionStorage.getItem(KEY_TAB);
      if (existing) return (cachedTabId = existing);
      const id = genId();
      window.sessionStorage.setItem(KEY_TAB, id);
      return (cachedTabId = id);
    }
  } catch {
    /* 접근 불가 → 메모리 id */
  }
  return (cachedTabId = genId());
}

function parseClaim(raw: string | null): Claim | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Claim>;
    if (typeof v?.tabId !== "string" || typeof v?.at !== "number") return null;
    return { tabId: v.tabId, at: v.at };
  } catch {
    return null;
  }
}

/**
 * **로그인에 성공했을 때** 호출한다 — "이 탭이 세션을 가져갔다"를 기록한다.
 * 다른 탭들에는 `storage` 이벤트로 즉시 전파된다.
 */
export function claimSession(): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(KEY_CLAIM, JSON.stringify({ tabId: getTabId(), at: Date.now() } satisfies Claim));
  } catch {
    /* 용량 초과 등 — 클레임이 없으면 판정만 못 할 뿐 재연결은 동작한다 */
  }
}

/**
 * 형제 탭의 클레임을 실시간 감시한다(앱 시작 시 1회). 반환값을 호출하면 해제된다.
 * 여러 번 불러도 리스너는 하나만 붙는다.
 */
export function watchSiblingClaims(): () => void {
  if (typeof window === "undefined" || listening) return () => {};
  listening = true;
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY_CLAIM) return;
    const claim = parseClaim(e.newValue);
    // 내가 쓴 값은 이 탭에 이벤트로 오지 않지만, 방어적으로 한 번 더 거른다.
    if (!claim || claim.tabId === getTabId()) return;
    observedSiblingAt = claim.at;
  };
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    listening = false;
  };
}

/**
 * **지금 끊긴 것이 "형제 탭이 세션을 가져갔기 때문"인가?**
 *
 * 판정 근거 둘을 OR 로 본다(하나를 놓쳐도 다른 하나가 잡는다):
 *  ① `storage` 이벤트로 미리 관측한 형제 클레임
 *  ② 저장된 클레임을 지금 직접 읽어 본 결과 — 주인이 내가 아니고 시간 창 안
 *
 * `true` 면 **자동 재연결을 하지 않는다.** 내가 다시 붙으면 방금 들어온 탭을 쫓아내고,
 * 그 탭이 또 되받아치는 무한 루프가 시작되기 때문이다.
 */
export function wasDisplacedBySibling(now: number = Date.now()): boolean {
  if (observedSiblingAt > 0 && now - observedSiblingAt < SIBLING_WINDOW_MS) return true;

  const s = storage();
  if (!s) return false;
  let claim: Claim | null = null;
  try {
    claim = parseClaim(s.getItem(KEY_CLAIM));
  } catch {
    return false;
  }
  if (!claim) return false;
  if (claim.tabId === getTabId()) return false; // 마지막 클레임이 나 → 형제가 가져간 게 아니다
  return now - claim.at < SIBLING_WINDOW_MS;
}

/** 재연결에 성공했거나 세션을 새로 시작할 때 — 관측 상태를 초기화한다. */
export function resetSiblingObservation(): void {
  observedSiblingAt = 0;
}

/** 테스트/진단용 — 현재 저장된 클레임. */
export function readClaim(): Claim | null {
  const s = storage();
  if (!s) return null;
  try {
    return parseClaim(s.getItem(KEY_CLAIM));
  } catch {
    return null;
  }
}
