/**
 * CT-A/CT-B/CT-C/CT-D(facade) — MockNetworkClient 파사드 계약.
 *
 * 실 서버에 의존하지 않고 NetworkClient 파사드(connect/login/createRoom/joinByCode/
 * quickMatch/cancel/ready/start/leave)가 기대 NetEvent 를 방출하는지 검증한다.
 * facade 시그니처 기준이므로 REAL_NET_READY 값과 무관하게 안정적이다.
 * 근거: game-flow.md(세션/룸/매칭 흐름), contract/messages.md(EnterRoom/RoomInfo/Ready/Start/GameStarted/ActionRejected).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MockNetworkClient } from "@/net/mock-client";
import { NetError } from "@/net/types";
import type { NetEvent } from "@/net/types";
import type { RoomInfo } from "@/store/types";

const MY_ID = "u-me";

let client: MockNetworkClient;
let events: NetEvent[];

function lastRoom(): RoomInfo | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.type === "roomInfo") return e.room;
  }
  return undefined;
}

beforeEach(() => {
  vi.useFakeTimers();
  client = new MockNetworkClient();
  events = [];
  client.subscribe((e) => events.push(e));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("connectAndLogin (세션 부트스트랩)", () => {
  it("connecting → connected → loggedIn(u-me) 순서로 방출한다", async () => {
    const p = client.connectAndLogin("Alice");
    await vi.advanceTimersByTimeAsync(400);
    await p;

    expect(events.map((e) => e.type)).toEqual(["connection", "connection", "loggedIn"]);
    expect(events[0]).toMatchObject({ type: "connection", state: "connecting" });
    expect(events[1]).toMatchObject({ type: "connection", state: "connected" });
    expect(events[2]).toMatchObject({ type: "loggedIn", userId: MY_ID });
  });

  it("잘못된 닉네임은 NetError 로 거부한다(이벤트 방출 없음)", async () => {
    await expect(client.connectAndLogin("")).rejects.toBeInstanceOf(NetError);
    expect(events).toHaveLength(0);
  });
});

describe("createRoom (비공개 방 만들기)", () => {
  it("호스트=나 인 waiting 룸 roomInfo 를 방출하고 공유 코드를 반환한다", async () => {
    const p = client.createRoom();
    await vi.advanceTimersByTimeAsync(250);
    const { roomCode } = await p;

    const room = lastRoom();
    expect(room).toBeDefined();
    expect(room?.isPublic).toBe(false);
    expect(room?.state).toBe("waiting");
    expect(room?.players).toHaveLength(1);
    expect(room?.players[0]?.userId).toBe(MY_ID);
    expect(room?.players[0]?.isHost).toBe(true);
    expect(room?.players[0]?.seat).toBe(0);
    expect(room?.hostUserId).toBe(MY_ID);
    // 반환된 공유 코드 = 룸의 joinCode(친구 공유용). roomCode(서버 표시 식별자)와 별개.
    expect(roomCode).toHaveLength(6);
    expect(room?.joinCode).toBe(roomCode);
  });
});

describe("joinRoomByCode (코드로 입장)", () => {
  it("6자리가 아니면 NetError 로 거부한다", async () => {
    await expect(client.joinRoomByCode("ABC")).rejects.toBeInstanceOf(NetError);
  });

  it("기존 호스트가 있는 방에 비호스트(좌석1)로 입장하고 joinCode 를 stamp 한다", async () => {
    const p = client.joinRoomByCode("abcdef");
    await vi.advanceTimersByTimeAsync(400);
    await p;

    const room = lastRoom();
    expect(room?.players).toHaveLength(2);
    const me = room?.players.find((pl) => pl.userId === MY_ID);
    const host = room?.players.find((pl) => pl.userId === room.hostUserId);
    expect(me?.isHost).toBe(false);
    expect(me?.seat).toBe(1);
    expect(host?.userId).not.toBe(MY_ID);
    expect(room?.joinCode).toBe("ABCDEF"); // 대문자 정규화
    expect(room?.isPublic).toBe(false);
  });
});

describe("quickMatch / cancelMatch (빠른 매칭)", () => {
  it("매칭 시작 후 일정 시간 뒤 공개 룸 roomInfo 를 방출한다", async () => {
    await client.quickMatch();
    expect(events.some((e) => e.type === "roomInfo")).toBe(false); // 아직 배정 전

    await vi.advanceTimersByTimeAsync(1800);
    const room = lastRoom();
    expect(room?.isPublic).toBe(true);
    expect(room?.joinCode).toBeNull(); // 공개 방은 공유 코드 없음
    expect(room?.players.some((p) => p.userId === MY_ID)).toBe(true);
  });

  it("취소하면 이후 룸이 배정되지 않는다", async () => {
    await client.quickMatch();
    await client.cancelMatch();
    await vi.advanceTimersByTimeAsync(3000);
    expect(events.some((e) => e.type === "roomInfo")).toBe(false);
  });
});

describe("toggleReady (준비 토글)", () => {
  it("내 준비 상태를 반영한 roomInfo 를 방출한다", async () => {
    const cp = client.createRoom();
    await vi.advanceTimersByTimeAsync(250);
    await cp;
    events.length = 0;

    await client.toggleReady(true);
    const room = lastRoom();
    expect(room?.players.find((p) => p.userId === MY_ID)?.isReady).toBe(true);
  });
});

describe("startGame 거부 가드 (ActionRejectedNoti)", () => {
  it("비호스트가 시작하면 거부 통보를 방출한다", async () => {
    const p = client.joinRoomByCode("ABCDEF");
    await vi.advanceTimersByTimeAsync(400);
    await p;
    events.length = 0;

    await client.startGame();
    const rejected = events.find((e) => e.type === "actionRejected");
    expect(rejected).toBeDefined();
    if (rejected?.type === "actionRejected") {
      expect(rejected.rejected.reqName).toBe("StartGameReq");
      expect(rejected.rejected.reason).toContain("호스트");
    }
  });

  it("호스트라도 인원이 부족하면(1인) 거부 통보를 방출한다", async () => {
    const p = client.createRoom();
    await vi.advanceTimersByTimeAsync(250);
    await p;
    events.length = 0;

    await client.startGame();
    const rejected = events.find((e) => e.type === "actionRejected");
    expect(rejected).toBeDefined();
    if (rejected?.type === "actionRejected") {
      expect(rejected.rejected.reason).toContain("2인");
    }
  });
});

describe("게임 시작 (GameStartedNoti)", () => {
  it("전원 준비 시 gameStarted 를 좌석 순 seatOrder 와 함께 방출한다", async () => {
    const p = client.joinRoomByCode("ABCDEF");
    await vi.advanceTimersByTimeAsync(400);
    await p;
    events.length = 0;

    // 내가 준비 → 봇 호스트 준비 → 자동 시작 (mock 데모 흐름)
    await client.toggleReady(true);
    await vi.advanceTimersByTimeAsync(900 + 700);

    const started = events.find((e) => e.type === "gameStarted");
    expect(started).toBeDefined();
    if (started?.type === "gameStarted") {
      expect(started.playerCount).toBe(2);
      // 좌석 순: 호스트(seat0) → 나(seat1)
      expect(started.seatOrder[started.seatOrder.length - 1]).toBe(MY_ID);
      expect(started.seatOrder).toHaveLength(2);
    }
  });
});

describe("leaveRoom (방 나가기)", () => {
  it("leftRoom 을 방출한다", async () => {
    const p = client.createRoom();
    await vi.advanceTimersByTimeAsync(250);
    await p;
    events.length = 0;

    await client.leaveRoom();
    expect(events.some((e) => e.type === "leftRoom")).toBe(true);
  });
});

describe("subscribe 해제", () => {
  it("구독 해제 후에는 이벤트를 받지 않는다", async () => {
    const local: NetEvent[] = [];
    const unsub = client.subscribe((e) => local.push(e));
    unsub();
    const p = client.connectAndLogin("Bob");
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(local).toHaveLength(0);
  });
});
