/**
 * CT-D/CT-F(컴포넌트) — **귀족 방문 토스트 1회성** 회귀 가드 (인도 후 발견된 결함 A).
 *
 * ── 결함 재현 원리 ─────────────────────────────────────────────────────────
 * store 의 `nobleVisit` 은 소비(clear)되지 않으므로 방문 이후 계속 non-null 로 남는다(sticky).
 * 예전 토스트 effect 는 deps 에 `players`(스냅샷 파생 참조)를 갖고 있어서, 서버가 `GameStateNoti`
 * 를 보낼 때마다(=턴 전환·액션마다) `applyGameState` 가 game 객체를 통째로 교체 → deps 참조가
 * 바뀌어 effect 가 재실행 → **같은 방문 토스트가 반복 발화**됐다.
 *
 * 기존 테스트가 이 버그를 놓친 이유: `toHaveBeenCalledWith` 만 단정해 **호출 횟수를 보지 않았고**,
 * 렌더 후 `applyGameState` 를 더 흘리지도 않았다. 그래서 이 파일은
 *   (1) 렌더 후 스냅샷을 여러 번 더 흘리고, (2) 항상 `toHaveBeenCalledTimes` 로 횟수를 단정한다.
 *
 * ── 고정 계약 ─────────────────────────────────────────────────────────────
 *  ① 한 번의 방문(seq 고정)은 applyGameState 를 몇 번 흘려도 토스트 **정확히 1회**
 *  ② 새 방문(seq 증가, 같은 귀족·같은 유저라도)은 **다시 발화**(가드가 과하게 막지 않음)
 *  ③ `resetSession` 후 새 게임의 첫 방문도 정상 발화(이전 seq 가드에 먹히지 않음)
 *  ④ StrictMode 이중 실행에서도 1회
 *  ⑤ 획득자 닉네임 조회는 userId 표현(number/string/Long)이 섞여도 성립(개선 C)
 *
 * 실서버/커넥터 무의존: `useNet` 스텁 + `sonner` 목. store 는 실제 액션으로 채운다.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { StrictMode } from "react";
import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { GameBoard } from "@/components/games/splendor/game-board";
import { gameStore } from "@/store/game-store";
import { toUserId } from "@/store/user-id";
import type { GameSnapshot, PlayerInfo } from "@/store/types";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const net = vi.hoisted(() => ({
  takeTokens: vi.fn(async () => {}),
  reserveCard: vi.fn(async () => {}),
  purchaseCard: vi.fn(async () => {}),
  discardTokens: vi.fn(async () => {}),
}));
vi.mock("@/net/session-context", () => ({ useNet: () => net }));

const successToast = vi.mocked(toast.success);

function gp(over: Partial<PlayerInfo> & Pick<PlayerInfo, "userId" | "seat">): PlayerInfo {
  return {
    nickname: over.userId,
    isHost: false,
    isReady: true,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    tokens: {},
    bonuses: {},
    ownedCardIds: [],
    reservedCardIds: [],
    nobleIds: [],
    ...over,
  };
}

function snapshot(over: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    roomId: "r-1",
    state: "playing",
    turnNumber: 5,
    currentTurnUserId: "u-me",
    turnDeadlineEpochMs: 0, // 0 = 타이머 없음 → setInterval 미가동(테스트 결정성)
    finalRound: false,
    bank: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 },
    boardCards: [],
    deckCounts: [30, 20, 10],
    nobles: [],
    players: [
      gp({ userId: "u-me", nickname: "Me", seat: 0 }),
      gp({ userId: "u-bot", nickname: "Bot", seat: 1 }),
    ],
    ...over,
  };
}

/**
 * 서버가 GameStateNoti 를 반복 전송하는 상황 재현.
 * 턴 주체/턴 번호를 바꿔가며 **매번 새로운 game 객체 참조**를 만든다 — 이게 예전 결함의 트리거였다.
 */
function pushSnapshots(count: number) {
  for (let i = 0; i < count; i++) {
    act(() => {
      gameStore.applyGameState(
        snapshot({
          turnNumber: 6 + i,
          currentTurnUserId: i % 2 === 0 ? "u-bot" : "u-me",
        }),
      );
    });
  }
}

beforeEach(() => {
  gameStore.resetSession();
});

describe("① 같은 방문은 스냅샷을 몇 번 흘려도 1회만 발화", () => {
  it("applyNobleVisit 후 applyGameState 를 5번 더 흘려도 toast.success 는 정확히 1회다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    gameStore.applyNobleVisit("u-bot", 100);
    render(<GameBoard onLeave={vi.fn()} />);

    expect(successToast).toHaveBeenCalledTimes(1);
    expect(successToast).toHaveBeenCalledWith(
      "귀족 방문!",
      expect.objectContaining({ description: expect.stringContaining("Bot") }),
    );

    pushSnapshots(5); // 턴 전환 5회 = game 참조 5번 교체

    expect(successToast).toHaveBeenCalledTimes(1); // ← 결함 시 6회가 된다
  });

  it("렌더 후 도착한 방문도 1회만 발화한다(마운트 이후 수신 경로)", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);
    expect(successToast).not.toHaveBeenCalled();

    act(() => gameStore.applyNobleVisit("u-bot", 100));
    expect(successToast).toHaveBeenCalledTimes(1);

    pushSnapshots(4);
    expect(successToast).toHaveBeenCalledTimes(1);
  });

  it("턴 필드만 갱신하는 TurnChangedNoti 반영에도 재발화하지 않는다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);
    act(() => gameStore.applyNobleVisit("u-bot", 100));

    for (let i = 0; i < 3; i++) {
      act(() =>
        gameStore.applyTurnChanged({
          turnNumber: 10 + i,
          currentTurnUserId: i % 2 === 0 ? "u-bot" : "u-me",
          turnDeadlineEpochMs: 0,
          finalRound: false,
        }),
      );
    }
    expect(successToast).toHaveBeenCalledTimes(1);
  });
});

describe("② 새 방문(seq 증가)은 다시 발화", () => {
  it("같은 유저가 같은 귀족을 다시 방문하면(seq 증가) 2회 발화한다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);

    act(() => gameStore.applyNobleVisit("u-bot", 100));
    pushSnapshots(2);
    expect(successToast).toHaveBeenCalledTimes(1);

    act(() => gameStore.applyNobleVisit("u-bot", 100)); // 동일 userId·nobleId, seq 만 증가
    expect(successToast).toHaveBeenCalledTimes(2);

    pushSnapshots(2);
    expect(successToast).toHaveBeenCalledTimes(2); // 이후 반복 없음
  });

  it("서로 다른 플레이어의 연속 방문은 각각 1회씩 발화하고 획득자를 구분한다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);

    act(() => gameStore.applyNobleVisit("u-bot", 100));
    act(() => gameStore.applyNobleVisit("u-me", 101));

    expect(successToast).toHaveBeenCalledTimes(2);
    expect(successToast.mock.calls[0][1]).toMatchObject({
      description: expect.stringContaining("Bot"),
    });
    expect(successToast.mock.calls[1][1]).toMatchObject({
      description: expect.stringContaining("Me"),
    });
  });
});

describe("③ resetSession 후 새 게임의 첫 방문", () => {
  it("세션 리셋 뒤 새 게임에서 방문하면 이전 seq 가드에 막히지 않고 발화한다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);

    act(() => gameStore.applyNobleVisit("u-bot", 100));
    expect(successToast).toHaveBeenCalledTimes(1);

    act(() => gameStore.resetSession()); // 연결 해제/로그아웃 → nobleVisit null
    act(() => {
      gameStore.setMyUserId("u-me");
      gameStore.applyGameState(snapshot({ turnNumber: 1 }));
    });
    act(() => gameStore.applyNobleVisit("u-bot", 100));

    expect(successToast).toHaveBeenCalledTimes(2);
    pushSnapshots(3);
    expect(successToast).toHaveBeenCalledTimes(2);
  });

  it("다시하기 복귀(대기 상태 RoomInfoNoti)로 nobleVisit 이 정리된 뒤에도 새 방문이 발화한다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);
    act(() => gameStore.applyNobleVisit("u-bot", 100));
    expect(successToast).toHaveBeenCalledTimes(1);

    act(() =>
      gameStore.applyRoomInfo({
        roomId: "r-1",
        roomCode: "SERVER",
        joinCode: null,
        isPublic: true,
        state: "waiting", // 대기 상태 = game/result/nobleVisit 정리
        hostUserId: "u-me",
        maxPlayers: 4,
        players: [gp({ userId: "u-me", nickname: "Me", seat: 0, isHost: true })],
      }),
    );
    act(() => gameStore.applyGameState(snapshot({ turnNumber: 1 })));
    act(() => gameStore.applyNobleVisit("u-bot", 100));

    expect(successToast).toHaveBeenCalledTimes(2);
  });
});

describe("④ StrictMode 이중 실행", () => {
  it("StrictMode 에서 effect 가 두 번 실행돼도 토스트는 1회다", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    gameStore.applyNobleVisit("u-bot", 100);

    render(
      <StrictMode>
        <GameBoard onLeave={vi.fn()} />
      </StrictMode>,
    );

    expect(successToast).toHaveBeenCalledTimes(1);
    pushSnapshots(3);
    expect(successToast).toHaveBeenCalledTimes(1);
  });
});

describe("⑤ 획득자 닉네임 조회 — userId 혼합 표현(개선 C)", () => {
  /** protobufjs Long 유사 객체(int64 필드의 실제 런타임 표현) */
  const long = (v: number) => ({ low: v, high: 0, unsigned: false, toString: () => String(v) });

  it("로그인 userId=number / 스냅샷 userId=Long / 방문 userId=string 이 섞여도 닉네임을 찾는다", () => {
    // 경계(@/net)에서 toUserId 로 정규화된 뒤 도메인에 들어오는 실제 파이프라인을 재현한다.
    const myId = toUserId(1001); // 커넥터 로그인 결과 = number
    const botId = toUserId(long(1002)); // proto int64 = Long 객체
    const visitorId = toUserId("1002"); // 다른 메시지에서 string 으로 도착

    gameStore.setMyUserId(myId);
    gameStore.applyGameState(
      snapshot({
        currentTurnUserId: myId,
        players: [
          gp({ userId: myId, nickname: "Me", seat: 0 }),
          gp({ userId: botId, nickname: "Bot", seat: 1 }),
        ],
      }),
    );
    render(<GameBoard onLeave={vi.fn()} />);

    act(() => gameStore.applyNobleVisit(visitorId, 100));

    expect(successToast).toHaveBeenCalledTimes(1);
    // 정규화가 깨지면 조회 실패 → 폴백 "플레이어" 가 들어간다.
    expect(successToast.mock.calls[0][1]).toMatchObject({
      description: expect.stringContaining("Bot"),
    });
    expect(successToast.mock.calls[0][1]).not.toMatchObject({
      description: expect.stringContaining("플레이어"),
    });
    // 같은 정규화 규칙이 본인 강조에도 적용된다(패널에 내 닉네임 렌더).
    expect(screen.getByText("Me")).toBeTruthy();
  });

  it("스냅샷에 없는 userId 로 방문이 오면 폴백 문구로 1회만 발화한다(크래시 없음)", () => {
    gameStore.setMyUserId("u-me");
    gameStore.applyGameState(snapshot());
    render(<GameBoard onLeave={vi.fn()} />);

    act(() => gameStore.applyNobleVisit("u-unknown", 100));

    expect(successToast).toHaveBeenCalledTimes(1);
    expect(successToast.mock.calls[0][1]).toMatchObject({
      description: expect.stringContaining("플레이어"),
    });
  });
});
