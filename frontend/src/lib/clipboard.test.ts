/**
 * CT-I(단위) — 클립보드 복사 폴백 3단 경로(`@/lib/clipboard`).
 *
 * 배경(인도 후 결함 B): `navigator.clipboard` 는 **secure context 전용**이다.
 * `https://` 와 `http://localhost` 에서는 동작하지만, 루트 `start.sh` 로 LAN 공유할 때 실제로 쓰는
 * **`http://192.168.x.x:3000`(= `isSecureContext === false`)** 에서는 `navigator.clipboard` 자체가
 * undefined 이거나 권한 거부로 reject 된다. 방 코드 복사는 상대를 초대하는 유일한 경로라
 * 여기서 막히면 게임을 시작할 수 없다 — 그래서 3단 폴백이 있다.
 *
 * 이 파일이 고정하는 계약:
 *   ① secure context + clipboard API  → writeText 사용
 *   ② clipboard API 부재(LAN 비보안 컨텍스트) → execCommand 폴백
 *   ③ writeText reject(권한/포커스)       → execCommand 폴백
 *   ④ 둘 다 불가                          → "manual" 반환 + 표시 중인 텍스트 자동 선택
 *   ⑤ 폴백에 쓰인 임시 textarea 는 DOM 에 남지 않는다
 *
 * jsdom 기본값 실측: `navigator.clipboard` 부재, `document.execCommand` 부재,
 * `window.isSecureContext === undefined`(= `!== false` 이므로 secure 로 취급).
 * 각 케이스는 필요한 API 만 명시적으로 심어 환경을 재현한다.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { copyText } from "@/lib/clipboard";

const CODE = "ABCDEF";

/** navigator.clipboard 를 심거나(값 지정) 제거한다(undefined) */
function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { value, configurable: true, writable: true });
}

/** window.isSecureContext 를 지정한다(LAN 비보안 컨텍스트 재현) */
function setSecureContext(value: boolean | undefined) {
  Object.defineProperty(window, "isSecureContext", {
    value,
    configurable: true,
    writable: true,
  });
}

/** 화면에 표시 중인 "코드 엘리먼트" 스텁 — 최후 폴백의 선택 대상 */
function mountCodeElement(text = CODE): HTMLElement {
  const el = document.createElement("span");
  el.textContent = text;
  document.body.appendChild(el);
  return el;
}

beforeEach(() => {
  setClipboard(undefined);
  setSecureContext(undefined); // jsdom 기본값 = secure 취급
  delete (document as Partial<Document>).execCommand;
  document.body.innerHTML = "";
  window.getSelection()?.removeAllRanges();
});

afterEach(() => {
  setClipboard(undefined);
  delete (document as Partial<Document>).execCommand;
});

describe("① secure context + clipboard API", () => {
  it("writeText 로 복사하고 \"copied\" 를 반환한다(레거시 경로 미사용)", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand;

    await expect(copyText(CODE)).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith(CODE);
    expect(execCommand).not.toHaveBeenCalled();
  });
});

describe("② navigator.clipboard 부재 → execCommand 폴백", () => {
  it("clipboard API 가 없으면 execCommand(\"copy\") 로 복사한다", async () => {
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand;

    await expect(copyText(CODE)).resolves.toBe("copied");
    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it("clipboard API 가 있어도 isSecureContext===false(LAN IP 접속)면 시도하지 않고 폴백한다", async () => {
    // 실제 결함 조건: http://192.168.x.x:3000 → 비보안 컨텍스트.
    // 콘솔 에러 노이즈를 막기 위해 writeText 를 아예 호출하지 않는 것이 계약이다.
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    setSecureContext(false);
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand;

    await expect(copyText(CODE)).resolves.toBe("copied");
    expect(writeText).not.toHaveBeenCalled();
    expect(execCommand).toHaveBeenCalledWith("copy");
  });
});

describe("③ writeText reject(권한 거부/포커스) → execCommand 폴백", () => {
  it("writeText 가 reject 되면 레거시 경로로 복사하고 \"copied\" 를 반환한다", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    setClipboard({ writeText });
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand;

    await expect(copyText(CODE)).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith(CODE);
    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it("writeText 가 동기 throw 해도 폴백한다(실패 전파 없음)", async () => {
    setClipboard({
      writeText: vi.fn(() => {
        throw new Error("sync throw");
      }),
    });
    document.execCommand = vi.fn(() => true);

    await expect(copyText(CODE)).resolves.toBe("copied");
  });
});

describe("④ 둘 다 불가 → \"manual\" + 텍스트 자동 선택", () => {
  it("execCommand 부재면 \"manual\" 을 반환하고 표시 중인 코드를 선택 상태로 만든다", async () => {
    const el = mountCodeElement();

    await expect(copyText(CODE, el)).resolves.toBe("manual");

    const sel = window.getSelection();
    expect(sel?.rangeCount).toBe(1);
    expect(String(sel)).toBe(CODE); // 사용자가 즉시 ⌘/Ctrl+C 할 수 있는 상태
  });

  it("execCommand 가 false 를 반환해도 \"manual\" + 선택 처리한다", async () => {
    const el = mountCodeElement();
    document.execCommand = vi.fn(() => false);

    await expect(copyText(CODE, el)).resolves.toBe("manual");
    expect(String(window.getSelection())).toBe(CODE);
  });

  it("execCommand 가 throw 해도 실패를 전파하지 않고 \"manual\" 로 수렴한다", async () => {
    const el = mountCodeElement();
    document.execCommand = vi.fn(() => {
      throw new Error("boom");
    });

    await expect(copyText(CODE, el)).resolves.toBe("manual");
    expect(String(window.getSelection())).toBe(CODE);
  });

  it("선택 대상 엘리먼트가 없어도(null) throw 하지 않고 \"manual\" 을 반환한다", async () => {
    await expect(copyText(CODE, null)).resolves.toBe("manual");
  });
});

describe("⑤ 임시 textarea 잔여 없음", () => {
  it("성공 경로(execCommand)에서 textarea 를 DOM 에 남기지 않는다", async () => {
    document.execCommand = vi.fn(() => true);
    await copyText(CODE);
    expect(document.querySelectorAll("textarea")).toHaveLength(0);
  });

  it("실패 경로(manual)와 예외 경로에서도 textarea 를 남기지 않는다", async () => {
    const el = mountCodeElement();
    await copyText(CODE, el); // execCommand 부재 → manual
    document.execCommand = vi.fn(() => {
      throw new Error("boom");
    });
    await copyText(CODE, el); // 예외 경로
    expect(document.querySelectorAll("textarea")).toHaveLength(0);
  });

  it("복사 대상 텍스트가 임시 textarea 에 실제로 담겨 execCommand 가 호출된다", async () => {
    let captured: string | null = null;
    document.execCommand = vi.fn(() => {
      const ta = document.querySelector("textarea");
      captured = ta?.value ?? null;
      return true;
    });

    await copyText(CODE);
    expect(captured).toBe(CODE);
  });
});
