/**
 * CT-B/CT-F(컴포넌트) — 대기실(room-waiting).
 * 근거: client-implementation(screen-006-room-waiting), game-rules/state-sync(전원 준비 = 호스트 제외 전원).
 *
 * 호스트 시작 버튼 활성 조건(2~4인 + 비호스트 전원 준비), 비호스트 준비 토글,
 * 공유 코드 복사(**비공개 방에만 존재**), 나가기를 검증한다.
 *
 * 공개(빠른 매칭) 방에는 초대 코드도 복사 버튼도 없다 — 자세한 근거와 계약은
 * `room-waiting-public.test.tsx` 및 아래 "공유 코드 복사" describe 의 주석 참조.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { RoomWaiting } from "@/components/games/splendor/room-waiting";
import type { PlayerInfo, RoomInfo } from "@/store/types";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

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

function room(over: Partial<RoomInfo> & Pick<RoomInfo, "players" | "hostUserId">): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    maxPlayers: 4,
    ...over,
  };
}

function baseProps() {
  return {
    myUserId: "u-me",
    busy: false,
    onToggleReady: vi.fn(),
    onStart: vi.fn(),
    onLeave: vi.fn(),
  };
}

beforeEach(() => {
  // navigator.clipboard 스텁 (jsdom 미제공)
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

describe("호스트 시각: 게임 시작 버튼 활성 조건", () => {
  it("혼자(1인)면 시작 버튼이 비활성화된다", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-me",
      players: [player({ userId: "u-me", seat: 0, isHost: true })],
    });
    render(<RoomWaiting {...props} room={r} />);
    const btn = screen.getByRole("button", { name: /게임 시작/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.getByText(/2인 이상 필요/)).toBeTruthy();
  });

  it("2인 + 비호스트 전원 준비면 시작 버튼이 활성화되고 클릭 시 onStart 호출", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-me",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true }),
        player({ userId: "u-guest", seat: 1, isReady: true }),
      ],
    });
    render(<RoomWaiting {...props} room={r} />);
    const btn = screen.getByRole("button", { name: /게임 시작/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(props.onStart).toHaveBeenCalled();
  });

  it("게스트가 아직 준비 전이면 시작 버튼이 비활성화된다", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-me",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true }),
        player({ userId: "u-guest", seat: 1, isReady: false }),
      ],
    });
    render(<RoomWaiting {...props} room={r} />);
    const btn = screen.getByRole("button", { name: /게임 시작/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});

describe("비호스트 시각: 준비 토글", () => {
  it("준비 스위치를 켜면 onToggleReady(true) 를 호출한다", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-host",
      players: [
        player({ userId: "u-host", seat: 0, isHost: true }),
        player({ userId: "u-me", seat: 1, isReady: false }),
      ],
    });
    render(<RoomWaiting {...props} room={r} />);
    fireEvent.click(screen.getByRole("switch", { name: /준비/ }));
    expect(props.onToggleReady).toHaveBeenCalledWith(true);
  });
});

describe("공유 코드 복사", () => {
  it("비공개 방은 joinCode 를 클립보드에 복사한다", async () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-me",
      joinCode: "ABCDEF",
      isPublic: false,
      players: [player({ userId: "u-me", seat: 0, isHost: true })],
    });
    render(<RoomWaiting {...props} room={r} />);
    fireEvent.click(screen.getByTitle("방 코드 복사"));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ABCDEF");
  });

  /**
   * ⚠️ 여기 있던 `공개 방은 roomCode(서버 표시 식별자)를 복사한다` 는 **폐기된 계약**이다.
   * 되돌리지 말 것 — 아래가 그 근거다.
   *
   * 공개(빠른 매칭) 방의 `roomCode` 는 서버가 roomId 로 만든 **표시용 식별자**이지 초대 코드가
   * 아니다. 오케스트레이터 실측(2026-08-02): 그 값을 다른 유저가 "코드로 입장"에 넣으면 합류가
   * 아니라 **같은 이름의 새 PRIVATE 방이 생성되고 입력한 사람이 호스트가 된다.**
   * 즉 예전 구현은 초대 불가능한 코드를 초대 가능한 것처럼 노출했고, 사용자 승인 하에 제거됐다.
   *
   * 대체 계약은 아래 한 줄 + `room-waiting-public.test.tsx`(공개 방 UI 전체)에 있다.
   */
  it("공개 방에는 복사 어포던스가 없다 (초대 불가 코드를 초대 가능한 것처럼 노출 금지)", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-host",
      joinCode: null,
      isPublic: true,
      roomCode: "PUB123",
      players: [
        player({ userId: "u-host", seat: 0, isHost: true }),
        player({ userId: "u-me", seat: 1 }),
      ],
    });
    render(<RoomWaiting {...props} room={r} />);
    expect(screen.queryByTitle(/복사/)).toBeNull();
    expect(screen.queryByRole("button", { name: /복사/ })).toBeNull();
    // 방 번호 자체는 남아 있어도 된다(문의·신고용). 복사를 유도하지만 않으면 된다.
    expect(screen.getByText(/PUB123/)).toBeTruthy();
  });
});

describe("나가기", () => {
  it("나가기 클릭 시 onLeave 를 호출한다", () => {
    const props = baseProps();
    const r = room({
      hostUserId: "u-me",
      players: [player({ userId: "u-me", seat: 0, isHost: true })],
    });
    render(<RoomWaiting {...props} room={r} />);
    fireEvent.click(screen.getByRole("button", { name: /나가기/ }));
    expect(props.onLeave).toHaveBeenCalled();
  });
});
