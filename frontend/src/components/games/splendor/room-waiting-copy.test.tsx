/**
 * CT-B/CT-F(컴포넌트) — 대기실 방 코드 복사의 **폴백 UX 계약** (개선 B) +
 * 복사 상태 전환 시 **레이아웃 불변** 구조 계약 (개선 E).
 *
 * 배경(인도 후 결함 B): 루트 `start.sh` 로 LAN 공유하면 접속 오리진이 `http://192.168.x.x:3000`
 * = **비보안 컨텍스트(isSecureContext=false)** 라 `navigator.clipboard` 가 없다. 예전에는 이때
 * 버튼이 아무 반응도 하지 않아, 방 코드를 상대에게 전달할 방법이 없었다(=게임 시작 불가).
 *
 * 고정 계약:
 *  ① clipboard API 정상 → "복사됨" + 성공 토스트
 *  ② 비보안 컨텍스트(clipboard 부재) + execCommand 가능 → 조용히 폴백 성공("복사됨" + 토스트)
 *  ③ 폴백까지 전부 불가 → "선택됨" 라벨 + **실행 가능한 안내 문구** + 코드 텍스트 자동 선택,
 *     성공 토스트는 띄우지 않는다(거짓 성공 금지)
 *  ④ 상태가 idle→copied→manual 로 바뀌어도 라벨 폭·안내문 높이 고정 클래스가 유지된다
 *
 * jsdom 기본값: navigator.clipboard 부재 / document.execCommand 부재 / isSecureContext undefined.
 * 각 케이스가 필요한 API 만 심어 환경을 만든다.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { toast } from "sonner";
import { RoomWaiting } from "@/components/games/splendor/room-waiting";
import type { PlayerInfo, RoomInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const successToast = vi.mocked(toast.success);

function player(over: Partial<PlayerInfo> & Pick<PlayerInfo, "userId" | "seat">): PlayerInfo {
  return {
    nickname: over.userId,
    isHost: false,
    isReady: false,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    ...over,
  };
}

function room(over: Partial<RoomInfo> = {}): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    hostUserId: "u-me",
    maxPlayers: 4,
    players: [player({ userId: "u-me", seat: 0, isHost: true })],
    ...over,
  };
}

function mount(over: Partial<RoomInfo> = {}) {
  return render(
    <RoomWaiting
      room={room(over)}
      myUserId="u-me"
      busy={false}
      onToggleReady={vi.fn()}
      onStart={vi.fn()}
      onLeave={vi.fn()}
    />,
  );
}

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { value, configurable: true, writable: true });
}

function setSecureContext(value: boolean | undefined) {
  Object.defineProperty(window, "isSecureContext", { value, configurable: true, writable: true });
}

/** 복사 버튼 클릭 + 폴백 Promise 소진 */
async function clickCopy(title = "방 코드 복사") {
  await act(async () => {
    fireEvent.click(screen.getByTitle(title));
  });
}

/** 복사 라벨(복사 / 복사됨 / 선택됨) */
function copyLabel(): HTMLElement {
  return screen.getByText(/^(복사|복사됨|선택됨)$/);
}

/**
 * 안내 문구 <p> (상태와 무관하게 항상 한 줄).
 * 비공개 방 전용이다 — 공개 방에는 복사 경로가 없어 이 문구가 아예 없다.
 * (예전 대안 `빠른 매칭으로 배정된 방입니다` 는 공개 방 코드 노출과 함께 사라져 제거했다.)
 */
function hintParagraph(): HTMLElement {
  return screen.getByText(/(이 코드를 친구에게 공유하세요|자동 복사가 차단된 환경입니다)/);
}

beforeEach(() => {
  setClipboard(undefined);
  setSecureContext(undefined);
  delete (document as Partial<Document>).execCommand;
  window.getSelection()?.removeAllRanges();
});

afterEach(() => {
  setClipboard(undefined);
  delete (document as Partial<Document>).execCommand;
});

describe("① clipboard API 정상(https / localhost)", () => {
  it("코드를 복사하고 \"복사됨\" 라벨 + 성공 토스트를 보여준다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    mount();

    await clickCopy();

    expect(writeText).toHaveBeenCalledWith("ABCDEF");
    expect(copyLabel().textContent).toBe("복사됨");
    expect(successToast).toHaveBeenCalledWith(
      "방 코드를 복사했습니다",
      expect.objectContaining({ description: "ABCDEF" }),
    );
  });
});

describe("② 비보안 컨텍스트(LAN IP 접속) → execCommand 폴백", () => {
  it("clipboard API 가 없어도 폴백으로 복사되면 \"복사됨\" + 성공 토스트다", async () => {
    document.execCommand = vi.fn(() => true);
    mount();

    await clickCopy();

    expect(copyLabel().textContent).toBe("복사됨");
    expect(successToast).toHaveBeenCalledTimes(1);
  });

  it("isSecureContext=false 면 clipboard API 를 아예 시도하지 않고 폴백한다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    setSecureContext(false); // http://192.168.x.x:3000
    document.execCommand = vi.fn(() => true);
    mount();

    await clickCopy();

    expect(writeText).not.toHaveBeenCalled();
    expect(copyLabel().textContent).toBe("복사됨");
  });

  it("writeText 가 reject(권한 거부) 되어도 폴백해서 복사된다", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("NotAllowedError")) });
    document.execCommand = vi.fn(() => true);
    mount();

    await clickCopy();

    expect(copyLabel().textContent).toBe("복사됨");
    expect(successToast).toHaveBeenCalledTimes(1);
  });
});

describe("③ 폴백 전부 불가 → 수동 복사 안내(거짓 성공 금지)", () => {
  it("\"선택됨\" 라벨 + 안내 문구 + 코드 자동 선택, 성공 토스트는 없다", async () => {
    mount(); // clipboard·execCommand 모두 부재

    await clickCopy();

    expect(copyLabel().textContent).toBe("선택됨");
    expect(hintParagraph().textContent).toMatch(/자동 복사가 차단된 환경입니다/);
    expect(hintParagraph().textContent).toMatch(/⌘\/Ctrl\+C/); // 실행 가능한 안내
    expect(String(window.getSelection())).toBe("ABCDEF"); // 즉시 손으로 복사 가능
    expect(successToast).not.toHaveBeenCalled(); // 복사되지 않았는데 성공이라 하지 않는다
  });

  /**
   * ⚠️ 여기 있던 `공개 방(roomCode)도 동일하게 수동 복사 경로로 안내한다` 는 **폐기된 계약**이다.
   * 되돌리지 말 것.
   *
   * 공개(빠른 매칭) 방의 `roomCode` 는 초대에 쓸 수 없는 서버 표시용 식별자다(실측: 그 코드로
   * "코드로 입장"하면 합류가 아니라 새 방이 생긴다). 사용자 승인 하에 공개 방에서 코드·복사
   * 어포던스를 통째로 제거했으므로, **폴백 UX 를 검증할 복사 경로 자체가 존재하지 않는다.**
   * 이 파일이 지키는 폴백 계약(①~④)은 이제 비공개 방 전용이다.
   */
  it("공개 방에는 복사 경로가 없으므로 폴백 UX 도 존재하지 않는다", async () => {
    mount({ joinCode: null, isPublic: true, roomCode: "PUB123" });

    expect(screen.queryByTitle(/복사/)).toBeNull();
    expect(screen.queryByText(/^(복사|복사됨|선택됨)$/)).toBeNull();
    // 자동 복사 차단 안내는 "복사를 시도했을 때"만 의미가 있다 → 공개 방에는 나오지 않는다.
    expect(document.body.textContent ?? "").not.toMatch(/자동 복사가 차단된 환경입니다/);
    expect(successToast).not.toHaveBeenCalled();
  });

  it("폴백 과정에서 만든 임시 textarea 가 화면에 남지 않는다", async () => {
    mount();
    await clickCopy();
    expect(document.querySelectorAll("textarea")).toHaveLength(0);
  });
});

describe("④ 상태 전환에도 레이아웃 불변 (구조 계약)", () => {
  it("라벨 컨테이너의 고정 폭 클래스가 idle/copied/manual 에서 모두 유지된다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    mount();

    const idleWrap = copyLabel().parentElement?.className ?? "";
    expect(idleWrap).toContain("w-[4.5rem]"); // 폭 고정 → "복사 → 복사됨" 전환에도 밀림 없음
    expect(idleWrap).toContain("shrink-0");

    await clickCopy();
    expect(copyLabel().textContent).toBe("복사됨");
    expect(copyLabel().parentElement?.className).toBe(idleWrap); // 컨테이너 클래스 불변
  });

  it("안내 문구는 상태와 무관하게 한 줄 높이 고정 클래스를 유지한다", async () => {
    mount();
    const before = hintParagraph().className;
    expect(before).toContain("h-4");
    expect(before).toContain("leading-4");

    await clickCopy(); // manual 로 전환 → 더 긴 문구
    expect(hintParagraph().textContent).toMatch(/자동 복사가 차단된 환경입니다/);
    expect(hintParagraph().className).toBe(before); // 높이 고정 유지 → 아래 좌석 카드가 밀리지 않음
  });

  it("복사 상태가 바뀌어도 코드 텍스트 자체의 폰트/자간 클래스는 그대로다", async () => {
    mount();
    const code = screen.getByText("ABCDEF");
    const before = code.className;
    await clickCopy();
    expect(screen.getByText("ABCDEF").className).toBe(before);
  });
});
