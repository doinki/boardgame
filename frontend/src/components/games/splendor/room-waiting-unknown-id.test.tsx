/**
 * CT-I(에러·엣지, 컴포넌트) — **미상 userId 가 게스트 목록을 무너뜨리지 않는다** (fail-safe).
 *
 * ── 무엇이 위험한가 ─────────────────────────────────────────────────────────
 * 대기실은 게스트를 **부정형 필터**로 고른다: `players.filter(p => !sameUserId(p.userId, hostUserId))`.
 * 부정형이라 "같다"는 오판이 곧 **목록에서 사라짐**이 된다. 그리고 시작 조건이
 * `guests.length > 0 && guests.every(isReady)` 라서, 준비 안 한 사람이 목록에서 빠지면
 * **아직 준비하지 않은 플레이어가 있는데 호스트의 시작 버튼이 활성화된다.**
 *
 * 예전 정규화는 미상 userId 를 전부 `"0"` 으로 뭉갰다:
 *   `toUserId(null) === toUserId(undefined) === "0"` → `sameUserId(null, undefined) === true`
 * 즉 서버가 `hostUserId` 를 안 준 판에서 userId 없는 플레이어가 **호스트로 오인**돼 게스트
 * 목록에서 빠졌다. 지금은 `sameUserId` 가 미상을 절대 같다고 하지 않는다("모른다"는 "같다"가 아니다).
 *
 * ── 왜 유닛(`user-id.test.ts`)만으로 부족한가 ───────────────────────────────
 * 그 파일은 `sameUserId` 자체의 36조합을 지킨다. 하지만 화면이 실제로 안전한지는
 * **부정형 필터가 그 성질에 올바르게 기대고 있는지**에 달렸다. 컴포넌트가 `sameUserId` 대신
 * `===`/`String()` 비교로 돌아가거나, 필터를 긍정형으로 바꾸면 유닛은 초록인 채 화면만 깨진다.
 * 그래서 **"준비 안 한 사람이 있으면 시작 불가"** 라는 결과를 컴포넌트 레벨에서 고정한다.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoomWaiting } from "@/components/games/splendor/room-waiting";
import type { PlayerInfo, RoomInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

/**
 * userId 를 의도적으로 미상(null/undefined/"")으로 둘 수 있게 느슨한 타입을 받는다.
 * `Omit` 이 필요하다 — `Partial<PlayerInfo>` 의 `userId?: string` 과 교차하면 `null` 이 막힌다.
 * (도메인 타입은 `string` 이 맞다. 여기서 뚫는 건 "서버/어댑터가 계약을 어겼을 때"를 재현하기 위해서다.)
 */
function player(
  over: Omit<Partial<PlayerInfo>, "userId"> & { userId: unknown; seat: number },
): PlayerInfo {
  return {
    nickname: typeof over.userId === "string" && over.userId ? over.userId : "이름미상",
    isHost: false,
    isReady: false,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    ...over,
  } as PlayerInfo;
}

function mount(
  over: Omit<Partial<RoomInfo>, "hostUserId"> & { hostUserId: unknown; players: PlayerInfo[] },
) {
  const room = {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state: "waiting",
    maxPlayers: 4,
    ...over,
  } as RoomInfo;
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

const startButton = () => screen.getByRole("button", { name: /게임 시작/ }) as HTMLButtonElement;

describe("hostUserId 가 미상일 때 — 준비 안 한 플레이어를 숨기지 않는다", () => {
  /**
   * 이 케이스가 옛 결함의 정확한 재현이다.
   * 옛 정규화: `sameUserId(null, null) === true` → X 가 호스트로 오인돼 게스트에서 제외
   *            → guests = [나(준비됨), B(준비됨)] → 전원 준비 → **시작 가능**
   * 현재 계약: 미상은 서로 같지 않다 → X 가 게스트로 남음 → X 미준비 → **시작 불가**
   */
  it("hostUserId=null + userId 없는 미준비 플레이어가 있으면 시작할 수 없다", () => {
    mount({
      hostUserId: null,
      players: [
        player({ userId: "u-me", seat: 0, isHost: true, isReady: true }),
        player({ userId: null, seat: 1, isReady: false }), // ← 준비 안 함. 숨겨지면 안 된다
        player({ userId: "u-b", seat: 2, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(true);
  });

  it("hostUserId=undefined 여도 같다 (미상 표현이 달라도 결과가 같아야 한다)", () => {
    mount({
      hostUserId: undefined,
      players: [
        player({ userId: "u-me", seat: 0, isHost: true, isReady: true }),
        player({ userId: undefined, seat: 1, isReady: false }),
        player({ userId: "u-b", seat: 2, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(true);
  });

  it('hostUserId="" 와 userId="" 조합도 서로 같다고 보지 않는다', () => {
    mount({
      hostUserId: "",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true, isReady: true }),
        player({ userId: "", seat: 1, isReady: false }),
        player({ userId: "u-b", seat: 2, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(true);
  });

  it("미상 표현이 섞여도(host=null vs player=undefined) 같다고 보지 않는다", () => {
    mount({
      hostUserId: null,
      players: [
        player({ userId: "u-me", seat: 0, isHost: true, isReady: true }),
        player({ userId: undefined, seat: 1, isReady: false }),
        player({ userId: "u-b", seat: 2, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(true);
  });
});

describe("게스트의 userId 가 미상일 때 — 호스트로 오인해 제외하지 않는다", () => {
  it("hostUserId 는 정상인데 게스트 userId 가 미상이면, 그 게스트의 준비 상태가 반영된다", () => {
    const view = mount({
      hostUserId: "u-me",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true }),
        player({ userId: null, seat: 1, isReady: false }), // 미상 게스트, 미준비
      ],
    });
    expect(startButton().disabled).toBe(true);
    view.unmount();

    // 반대 방향(과잉 차단 방지): 그 미상 게스트가 준비하면 정상적으로 시작 가능해야 한다.
    mount({
      hostUserId: "u-me",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true }),
        player({ userId: null, seat: 1, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(false);
  });
});

describe("정상 userId 는 과잉 차단되지 않는다 (fail-safe 가 기능을 막으면 안 된다)", () => {
  it("모든 id 가 정상이고 게스트 전원 준비면 시작 가능하다", () => {
    mount({
      hostUserId: "u-me",
      players: [
        player({ userId: "u-me", seat: 0, isHost: true }),
        player({ userId: "u-b", seat: 1, isReady: true }),
      ],
    });
    expect(startButton().disabled).toBe(false);
  });

  it("숫자/문자 표현이 섞인 정상 id 도 같은 사람으로 본다 (호스트가 게스트로 중복 계산되지 않음)", () => {
    // 커넥터 경계에서 정규화가 누락돼 number 가 흘러도 화면이 깨지지 않아야 한다.
    mount({
      hostUserId: 1001 as unknown as string,
      players: [
        player({ userId: "1001", seat: 0, isHost: true }), // 호스트 = 게스트 목록에서 제외돼야 함
        player({ userId: "u-b", seat: 1, isReady: true }),
      ],
    });
    // myUserId="u-me" 라 나는 호스트가 아니다 → 비호스트 화면(시작 버튼 없음)
    expect(screen.queryByRole("button", { name: /게임 시작/ })).toBeNull();
    // 대신 호스트 배지가 1001 좌석에만 붙는지로 "같은 사람" 판정을 확인한다.
    expect(screen.getAllByText("호스트")).toHaveLength(1);
  });
});

describe("좌석 카드: myUserId 가 미상이면 아무도 '나'가 아니다", () => {
  it("로그인 전(myUserId='')에 userId 없는 플레이어가 YOU 로 표시되지 않는다", () => {
    render(
      <RoomWaiting
        room={
          {
            roomId: "r-1",
            roomCode: "SERVER",
            joinCode: "ABCDEF",
            isPublic: false,
            state: "waiting",
            hostUserId: "u-host",
            maxPlayers: 4,
            players: [
              player({ userId: "u-host", seat: 0, isHost: true }),
              player({ userId: null, seat: 1 }),
            ],
          } as unknown as RoomInfo
        }
        myUserId="" // 로그인 응답에 userId 가 없었던 상태
        busy={false}
        onToggleReady={vi.fn()}
        onStart={vi.fn()}
        onLeave={vi.fn()}
      />,
    );
    expect(screen.queryByText("YOU")).toBeNull();
  });
});
