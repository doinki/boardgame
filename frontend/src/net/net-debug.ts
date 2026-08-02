/**
 * 네트워크 진단 링버퍼 — **개발 모드 + 명시적 opt-in 에서만** 동작한다.
 *
 * ## 왜 남기는가
 * 재로그인(F5) 스냅샷 미복원 조사에서 **"서버가 보냈는가"와 "클라가 처리했는가"를 가르는 데**
 * 매번 같은 계측을 즉석에서 만들어 붙였다(2026-08-02 기준 2회). 그때 결정타는 두 가지였다:
 *   ① 로그인 응답의 실제 값(`isRelogined`/`isJoinedRoom`/`roomId`) — 선언(.d.ts)이 아니라 **런타임 값**
 *   ② 앱 콜백에 **실제로 디스패치된 Noti 목록** — 도착과 처리를 구분하는 유일한 지표
 * 이 둘을 상시로 남겨 두면 다음 조사 때 계측 하네스를 다시 만들 필요가 없다.
 *
 * ## 프로덕션 비용 0
 * `import.meta.env.DEV` 는 프로덕션 빌드에서 `false` 리터럴로 치환되므로 `active()` 가 상수
 * false 가 되고 호출부 본문이 통째로 제거된다(빌드 산출물에 문자열조차 남지 않음 — 검증함).
 * 개발 모드에서도 **기본 OFF** 라 평소 개발에는 아무 영향이 없다.
 *
 * ## 켜는 법
 *   URL 에 `?netdebug` 를 붙이거나  ·  `localStorage['boardgame:netDebug'] = '1'`
 * 읽는 법: 콘솔에서 `window.__gaDebug`
 */

/**
 * 빌드 시점 상수. Vite 가 `import.meta.env.DEV` 를 리터럴(`true`/`false`)로 치환하므로
 * **최상위 `const` 로 받아야** 번들러가 아래 분기를 죽은 코드로 판정해 제거할 수 있다.
 * (모듈 스코프 `let` 캐시를 두면 번들러가 값이 항상 false 임을 증명하지 못해 제거되지 않는다 —
 *  실제로 그렇게 짰다가 프로덕션 번들에 문자열이 남는 것을 확인하고 이 형태로 고쳤다.)
 */
const DEV_BUILD = import.meta.env.DEV;

/** 링버퍼 상한 — 한 세션에서 넘칠 일이 없고, 넘쳐도 최근 것만 남으면 충분하다. */
const MAX_ENTRIES = 300;

/**
 * 진단 이벤트 1건 기록. 비활성일 때는 인자 평가 외에 아무 일도 하지 않는다.
 * (호출부에서 무거운 값을 계산해 넘기지 말 것 — 인자는 항상 평가된다.)
 */
export function netDebug(event: string, data?: Record<string, unknown>): void {
  if (!DEV_BUILD) return;
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    __gaDebug?: Array<Record<string, unknown>>;
    __gaDebugOn?: boolean;
  };
  if (w.__gaDebugOn === undefined) {
    try {
      w.__gaDebugOn =
        new URLSearchParams(window.location.search).has("netdebug") ||
        window.localStorage.getItem("boardgame:netDebug") === "1";
    } catch {
      w.__gaDebugOn = false;
    }
  }
  if (!w.__gaDebugOn) return;
  const buf = (w.__gaDebug ??= []);
  buf.push({ t: Math.round(performance.now()), event, ...data });
  if (buf.length > MAX_ENTRIES) buf.shift();
}
