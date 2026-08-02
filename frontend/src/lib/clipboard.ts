/**
 * 클립보드 복사 — 보안 컨텍스트 밖(LAN IP 접속 등)에서도 최대한 복사되게 하는 공용 유틸.
 *
 * 배경(결함): `navigator.clipboard` 는 **secure context 전용**이다. `https://` 와 `http://localhost`
 * 는 되지만 `http://192.168.x.x:3000`(루트 `start.sh` 로 LAN 공유 시 실제로 쓰는 경로)에서는
 * `navigator.clipboard` 자체가 undefined 이거나 권한 거부로 reject 된다. 방 코드는 상대를 초대하는
 * 핵심 경로라 여기서 막히면 게임을 시작할 수 없다.
 *
 * 3단 전략:
 *  1. `navigator.clipboard.writeText()` (secure context)
 *  2. 레거시 `document.execCommand("copy")` — 화면 밖 textarea 를 만들어 선택 후 복사
 *  3. 둘 다 실패 → 표시 중인 코드 엘리먼트의 텍스트를 **자동 선택**해 사용자가 즉시 ⌘/Ctrl+C 할 수 있게 하고
 *     "manual" 을 돌려준다(호출부가 안내 문구를 띄운다).
 *
 * 사용자 제스처 보존: 이 함수는 **클릭 핸들러에서 동기적으로 호출**해야 하며, 내부에서도 await 이전에
 * writeText 를 즉시 호출한다(제스처 컨텍스트 유지). 호출부에서 `await` 뒤에 부르면 실패할 수 있다.
 */
export type CopyResult = "copied" | "manual";

/** 화면에 표시된 엘리먼트의 텍스트를 선택 상태로 만든다(사용자가 직접 복사 가능하게) */
function selectElementText(el: HTMLElement | null | undefined): void {
  if (!el || typeof window === "undefined") return;
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  } catch {
    /* 선택 실패는 치명적이지 않다 — 안내 문구만 남는다 */
  }
}

/** 레거시 복사(execCommand). 성공하면 "copied", 실패하면 텍스트를 선택해 두고 "manual" */
function legacyCopy(text: string, selectTarget?: HTMLElement | null): CopyResult {
  if (typeof document === "undefined") return "manual";
  const ta = document.createElement("textarea");
  ta.value = text;
  // 화면 밖 + 스크롤/줌 유발 방지 (readOnly 여도 iOS 에서 선택 가능)
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "0";
  ta.style.left = "-9999px";
  ta.style.opacity = "0";
  ta.style.pointerEvents = "none";
  document.body.appendChild(ta);
  let ok = false;
  try {
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = typeof document.execCommand === "function" && document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    ta.remove();
  }
  if (ok) return "copied";
  selectElementText(selectTarget);
  return "manual";
}

/**
 * 텍스트를 클립보드에 복사한다. 실패하지 않고 항상 결과를 돌려준다("copied" | "manual").
 * @param selectTarget 최후 폴백에서 사용자가 직접 복사할 수 있게 선택해 줄 엘리먼트(표시 중인 코드 등)
 */
export function copyText(text: string, selectTarget?: HTMLElement | null): Promise<CopyResult> {
  if (typeof navigator === "undefined") return Promise.resolve("manual");
  const clip = navigator.clipboard;
  // isSecureContext 가 false 로 확정된 경우엔 시도조차 하지 않고 바로 폴백(콘솔 에러 노이즈 방지)
  const secure = typeof window === "undefined" || window.isSecureContext !== false;
  if (clip && typeof clip.writeText === "function" && secure) {
    try {
      return clip.writeText(text).then(
        () => "copied" as const,
        () => legacyCopy(text, selectTarget), // 권한 거부/포커스 문제 → 레거시 폴백
      );
    } catch {
      return Promise.resolve(legacyCopy(text, selectTarget));
    }
  }
  return Promise.resolve(legacyCopy(text, selectTarget));
}
