/**
 * CT-B/CT-F(컴포넌트) — **공개(빠른 매칭) 방에는 초대 코드·복사 어포던스가 없다.**
 *
 * ── 왜 이 계약으로 바뀌었나 (되돌리지 말 것) ─────────────────────────────────
 * 예전에는 공개 방에서도 `RoomInfoNoti.roomCode` 를 큰 코드로 보여 주고 복사 버튼을 달았다.
 * 그런데 그 값은 **서버가 roomId 로 만든 표시용 식별자**이지 초대 코드가 아니다.
 * 오케스트레이터 실측(2026-08-02): 빠른 매칭 방의 표시 코드 `0000S2` 를 다른 유저가
 * "코드로 입장"에 넣으면 그 방에 합류하는 게 아니라 **같은 이름의 새 PRIVATE 방이 생성되고
 * 입력한 사람이 호스트가 된다.** 즉 초대 불가능한 코드를 초대 가능한 것처럼 노출하고 있었다.
 *
 * 비공개 방의 `joinCode` 는 성격이 다르다 — 클라가 만들어 `namedRoom` 의 방 이름으로 쓰는 6자라,
 * 같은 이름으로 입장하면 실제로 그 방에 합류한다. 그래서 **비공개 방에만** 코드·복사가 있다.
 *
 * ── 이 파일이 공허해지지 않게 하는 장치 ────────────────────────────────────
 * "없음"을 단정하는 테스트는 선택자가 틀리기만 해도 조용히 통과한다. 그래서 모든 부정형 단정은
 * **같은 선택자가 비공개 방에서는 실제로 찾아내는 것**을 짝으로 확인한다(대조군).
 * 대조군이 깨지면 부정형 단정의 신뢰도가 사라졌다는 뜻이므로 함께 빨개진다.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoomWaiting } from "@/components/games/splendor/room-waiting";
import type { PlayerInfo, RoomInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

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

function mount(over: Partial<RoomInfo>) {
  const room: RoomInfo = {
    roomId: "r-1",
    roomCode: "0003VH",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    hostUserId: "u-host",
    maxPlayers: 4,
    players: [
      player({ userId: "u-host", seat: 0, isHost: true }),
      player({ userId: "u-me", seat: 1 }),
    ],
    ...over,
  };
  return render(
    <RoomWaiting
      room={room}
      myUserId="u-me"
      busy={false}
      onToggleReady={vi.fn()}
      onStart={vi.fn()}
      onLeave={vi.fn()}
    />,
  );
}

/** 공개(빠른 매칭) 방 = 초대 코드가 없는 방. 판별 기준은 `joinCode == null` 이다. */
const PUBLIC_ROOM: Partial<RoomInfo> = { joinCode: null, isPublic: true, roomCode: "0003VH" };
const PRIVATE_ROOM: Partial<RoomInfo> = { joinCode: "ABCDEF", isPublic: false };

describe("공개 방: 복사 어포던스가 존재하지 않는다", () => {
  it("복사 버튼(role=button, 이름에 '복사')이 없다 — 비공개 방에서는 같은 선택자가 찾아낸다", () => {
    const publicView = mount(PUBLIC_ROOM);
    expect(screen.queryByRole("button", { name: /복사/ })).toBeNull();
    publicView.unmount();

    // 대조군: 선택자가 유효하다는 증거. 이게 깨지면 위 단정은 공허하다.
    mount(PRIVATE_ROOM);
    expect(screen.queryByRole("button", { name: /복사/ })).not.toBeNull();
  });

  it("title 에 '복사' 가 들어간 요소가 없다 — 비공개 방에서는 같은 선택자가 찾아낸다", () => {
    const publicView = mount(PUBLIC_ROOM);
    expect(screen.queryByTitle(/복사/)).toBeNull();
    publicView.unmount();

    mount(PRIVATE_ROOM);
    expect(screen.queryByTitle(/복사/)).not.toBeNull();
  });

  it("복사 상태 라벨(복사/복사됨/선택됨)이 아예 렌더되지 않는다", () => {
    mount(PUBLIC_ROOM);
    expect(screen.queryByText(/^(복사|복사됨|선택됨)$/)).toBeNull();
  });

  it("방 번호 텍스트가 select-all(원클릭 전체선택) 대상이 아니다", () => {
    mount(PUBLIC_ROOM);
    // 방 번호는 보여 주되(문의·신고용) "집어가라"는 신호를 주지 않는다.
    const shown = screen.getByText(/0003VH/);
    expect(shown.className).not.toContain("select-all");
    expect(shown.className).toContain("select-none");
    // 화면 어디에도 select-all 요소가 없다 = 복사를 유도하는 어포던스 0
    expect(document.querySelectorAll("[class*='select-all']")).toHaveLength(0);
  });

  it("초대 코드처럼 보이는 큰 글씨 코드가 없다(비공개 방의 3xl tracking 스타일)", () => {
    const publicView = mount(PUBLIC_ROOM);
    expect(document.querySelectorAll("[class*='tracking-[0.3em]']")).toHaveLength(0);
    publicView.unmount();

    // 대조군: 비공개 방에는 그 스타일의 코드가 실제로 있다.
    mount(PRIVATE_ROOM);
    expect(document.querySelectorAll("[class*='tracking-[0.3em]']").length).toBeGreaterThan(0);
  });
});

describe("공개 방: 안내가 실행 가능해야 한다", () => {
  it("초대 불가 사실 + 대안(방 만들기)을 함께 알려 준다", () => {
    mount(PUBLIC_ROOM);
    const body = document.body.textContent ?? "";
    // 문구 전문을 박지 않는다 — 카피가 다듬어져도 계약(사실 + 대안)만 유지되면 통과해야 한다.
    expect(body).toMatch(/코드로 초대할 수 없/);
    expect(body).toMatch(/방 만들기/);
  });

  it("표시되는 방 번호에는 '초대 코드가 아니다' 라는 설명이 붙어 있다", () => {
    mount(PUBLIC_ROOM);
    const shown = screen.getByText(/0003VH/);
    expect(shown.getAttribute("title") ?? "").toMatch(/초대 코드가 아닙니다/);
  });

  it("PUBLIC 배지로 방 종류가 드러난다(빠른 매칭으로 배정된 방임을 알 수 있다)", () => {
    const publicView = mount(PUBLIC_ROOM);
    expect(screen.getByText("PUBLIC")).toBeTruthy();
    expect(screen.queryByText("PRIVATE")).toBeNull();
    // "비공개 방을 여세요" 안내와 겹치지 않게, 방 종류는 배지로 판정하고
    // 본문에서는 '빠른 매칭' 이라는 공개 방 고유 단서만 확인한다.
    expect(document.body.textContent ?? "").toMatch(/빠른 매칭/);
    publicView.unmount();

    mount(PRIVATE_ROOM);
    expect(screen.getByText("PRIVATE")).toBeTruthy();
    expect(screen.queryByText("PUBLIC")).toBeNull();
  });
});

describe("공개/비공개 분기 기준은 joinCode 다", () => {
  it("isPublic=false 라도 joinCode 가 null 이면 공개 방 취급(복사 없음)", () => {
    // 서버가 isPublic 을 어떻게 채우든, **공유 가능한 코드가 있느냐**가 유일한 판단 근거다.
    // 여기서 isPublic 을 보게 되돌리면 "코드가 없는데 복사 버튼이 뜨는" 상태가 재발한다.
    mount({ joinCode: null, isPublic: false, roomCode: "0003VH" });
    expect(screen.queryByTitle(/복사/)).toBeNull();
    expect(document.body.textContent ?? "").toMatch(/코드로 초대할 수 없/);
  });

  it("isPublic=true 라도 joinCode 가 있으면 비공개 방 취급(복사 가능)", () => {
    mount({ joinCode: "ZZZZZZ", isPublic: true });
    expect(screen.queryByTitle(/복사/)).not.toBeNull();
    expect(screen.getByText("ZZZZZZ")).toBeTruthy();
  });
});
