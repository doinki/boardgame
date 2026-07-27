/**
 * CT-D(단위) — GameStore 상태 전이(SSOT 미러).
 * 근거: contract/state-sync.md(서버 스냅샷 반영, 로컬 규칙 판정 없음), game-flow.md(세션 단계).
 *
 * RoomInfoNoti/GameStartedNoti/ActionRejectedNoti 등 네트워크 이벤트가 반영될 때의
 * store 상태 전이(phase/room/matching/lastRejected)를 검증한다.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { gameStore } from "@/store/game-store";
import type { PlayerInfo, RoomInfo, RoomStateName } from "@/store/types";

function makePlayer(over: Partial<PlayerInfo> = {}): PlayerInfo {
  return {
    userId: "u-me",
    nickname: "Me",
    seat: 0,
    isHost: true,
    isReady: false,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    ...over,
  };
}

function makeRoom(state: RoomStateName, players: PlayerInfo[] = [makePlayer()]): RoomInfo {
  return {
    roomId: "r-1",
    roomCode: "SERVER",
    joinCode: "ABCDEF",
    isPublic: false,
    state,
    hostUserId: players.find((p) => p.isHost)?.userId ?? players[0]?.userId ?? "u-me",
    maxPlayers: 4,
    players,
  };
}

beforeEach(() => {
  gameStore.resetSession();
});

describe("초기 상태", () => {
  it("connecting/idle 로 시작한다", () => {
    const s = gameStore.getState();
    expect(s.phase).toBe("connecting");
    expect(s.connection).toBe("idle");
    expect(s.room).toBeNull();
    expect(s.matching).toBe(false);
  });

  it("SSR 서버 스냅샷은 항상 초기값이다", () => {
    gameStore.setMyUserId("u-me");
    expect(gameStore.getServerState().myUserId).toBe("");
  });
});

describe("연결/로그인 이벤트", () => {
  it("setConnection 이 연결 상태를 갱신한다", () => {
    gameStore.setConnection("connecting");
    expect(gameStore.getState().connection).toBe("connecting");
    gameStore.setConnection("connected");
    expect(gameStore.getState().connection).toBe("connected");
  });

  it("setMyUserId 가 로그인 userId 를 확립한다", () => {
    gameStore.setMyUserId("u-42");
    expect(gameStore.getState().myUserId).toBe("u-42");
  });
});

describe("applyRoomInfo (RoomInfoNoti 반영)", () => {
  it("waiting 룸은 phase=room 으로 전환하고 매칭을 해제한다", () => {
    gameStore.setMatching(true);
    gameStore.applyRoomInfo(makeRoom("waiting"));
    const s = gameStore.getState();
    expect(s.phase).toBe("room");
    expect(s.matching).toBe(false);
    expect(s.room?.roomId).toBe("r-1");
  });

  it("playing/dealing 룸은 phase=playing 으로 전환한다", () => {
    gameStore.applyRoomInfo(makeRoom("playing"));
    expect(gameStore.getState().phase).toBe("playing");
    gameStore.applyRoomInfo(makeRoom("dealing"));
    expect(gameStore.getState().phase).toBe("playing");
  });

  it("result 룸은 phase=result 로 전환한다", () => {
    gameStore.applyRoomInfo(makeRoom("result"));
    expect(gameStore.getState().phase).toBe("result");
  });

  it("플레이어 목록/좌석/준비/호스트/코드를 미러링한다", () => {
    const players = [
      makePlayer({ userId: "u-host", nickname: "Host", seat: 0, isHost: true, isReady: false }),
      makePlayer({ userId: "u-me", nickname: "Me", seat: 1, isHost: false, isReady: true }),
    ];
    gameStore.applyRoomInfo(makeRoom("waiting", players));
    const room = gameStore.getState().room;
    expect(room?.players).toHaveLength(2);
    expect(room?.hostUserId).toBe("u-host");
    expect(room?.players[1]?.isReady).toBe(true);
    expect(room?.joinCode).toBe("ABCDEF");
    expect(room?.roomCode).toBe("SERVER");
  });
});

describe("게임 시작/퇴장 전이", () => {
  it("enterPlaying (GameStartedNoti) 은 phase=playing 으로 전환한다", () => {
    gameStore.applyRoomInfo(makeRoom("waiting"));
    gameStore.enterPlaying();
    expect(gameStore.getState().phase).toBe("playing");
  });

  it("leaveToLobby 는 룸/매칭/거부를 비우고 로비로 복귀한다", () => {
    gameStore.applyRoomInfo(makeRoom("waiting"));
    gameStore.setRejected({ errorCode: 1, reason: "거부", reqName: "StartGameReq" });
    gameStore.leaveToLobby();
    const s = gameStore.getState();
    expect(s.room).toBeNull();
    expect(s.matching).toBe(false);
    expect(s.phase).toBe("lobby");
    expect(s.lastRejected).toBeNull();
  });
});

describe("거부/에러/매칭 플래그", () => {
  it("setRejected 가 마지막 거부를 저장/해제한다 (ActionRejectedNoti)", () => {
    gameStore.setRejected({ errorCode: 7, reason: "호스트만 시작", reqName: "StartGameReq" });
    expect(gameStore.getState().lastRejected?.reqName).toBe("StartGameReq");
    gameStore.setRejected(null);
    expect(gameStore.getState().lastRejected).toBeNull();
  });

  it("setMatching 이 매칭 진행 플래그를 토글한다", () => {
    gameStore.setMatching(true);
    expect(gameStore.getState().matching).toBe(true);
    gameStore.setMatching(false);
    expect(gameStore.getState().matching).toBe(false);
  });

  it("setError 가 사용자 노출 에러를 저장한다", () => {
    gameStore.setError("네트워크 오류");
    expect(gameStore.getState().error).toBe("네트워크 오류");
  });
});

describe("resetSession", () => {
  it("모든 상태를 초기값으로 되돌린다", () => {
    gameStore.setMyUserId("u-1");
    gameStore.applyRoomInfo(makeRoom("playing"));
    gameStore.resetSession();
    const s = gameStore.getState();
    expect(s.myUserId).toBe("");
    expect(s.room).toBeNull();
    expect(s.phase).toBe("connecting");
  });
});

describe("구독(subscribe) 알림", () => {
  it("상태 변경 시 리스너를 호출하고, 해제 후에는 호출하지 않는다", () => {
    let calls = 0;
    const unsub = gameStore.subscribe(() => {
      calls += 1;
    });
    gameStore.setConnection("connected");
    expect(calls).toBe(1);
    unsub();
    gameStore.setConnection("error");
    expect(calls).toBe(1);
  });
});
