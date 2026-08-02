/**
 * CT-D/CT-I(단위) — **네트워크 경계에서의 userId 정규화** 회귀 가드 (개선 C).
 *
 * 배경: proto 의 userId 계열 8개 필드는 모두 `int64` 이고 codegen 이 `--no-convert` 라
 * protobufjs 는 이를 **Long 객체**로 디코드한다(실측: `user-id.test.ts`). 반면 커넥터 로그인 결과의
 * userId 는 `number` 다. 도메인(`store/types.ts`)은 userId 를 **string 하나로만** 취급하기로 했으므로,
 * 변환은 **어댑터(`@/net`) 한 곳에서** 끝나야 한다. 여기서 새는 필드가 하나라도 있으면
 * 턴 주체 판정·닉네임 조회·플레이어 매칭·순위·연결 배지가 조용히 깨진다.
 *
 * 이 파일은 **실제 proto 메시지를 encode→decode 한 뒤** 어댑터의 Noti 매퍼에 그대로 통과시켜,
 * 나온 도메인 이벤트의 userId 계열이 전부 `string` 인지 확인한다(목 객체가 아니라 실제 wire 표현).
 *
 * 매퍼(`onGameState` 등)는 커넥터 콜백으로만 호출되는 private 메서드라 공개 API 가 없다.
 * 커넥터 없이 검증하기 위해 런타임 접근(TS private 은 컴파일 타임 제약)으로 직접 호출한다.
 */
import { describe, it, expect } from "vitest";
import { GameAnvilNetworkClient } from "@/net/gameanvil-client";
import { boardgame } from "@/net/protocol";
import { applyNetEvent } from "@/net/apply-net-event";
import { gameStore } from "@/store/game-store";
import { toUserId } from "@/store/user-id";
import type { NetEvent } from "@/net/types";

const {
  GameStateNoti,
  RoomInfoNoti,
  TurnChangedNoti,
  NobleVisitNoti,
  PlayerConnectionNoti,
  GameOverNoti,
  GameStartedNoti,
} = boardgame.splendor;

const ME = 1001;
const BOT = 1002;

/** 매퍼 직접 호출용 런타임 뷰(private 메서드는 TS 제약이라 런타임엔 존재한다) */
type NotiMappers = Record<string, (msg: unknown) => void>;

/** 클라이언트를 만들고 emit 되는 도메인 이벤트를 수집한다 */
function harness() {
  const client = new GameAnvilNetworkClient();
  const events: NetEvent[] = [];
  client.subscribe((e) => events.push(e));
  return { mappers: client as unknown as NotiMappers, events };
}

/** encode→decode 왕복: 실제 wire 표현(int64 → Long)을 만든다 */
// 메서드 축약 시그니처(bivariant)여야 protobufjs 정적 타입(encode(message: GameStateNoti))을
// 받을 수 있다. 함수 프로퍼티 표기(strict contravariant)로 바꾸면 타입 에러가 난다.
/* eslint-disable @typescript-eslint/method-signature-style */
function roundtrip<
  T extends { encode(m: object): { finish(): Uint8Array }; decode(b: Uint8Array): unknown },
>(type: T, payload: object): unknown {
  /* eslint-enable @typescript-eslint/method-signature-style */
  return type.decode(type.encode(payload).finish());
}

/** 객체 트리에서 userId 로 끝나는(또는 userId 배열) 값들을 모은다 */
function collectUserIdValues(node: unknown, out: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const v of node) collectUserIdValues(v, out);
    return out;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (/userid$/i.test(k) || /^seatOrder$/.test(k)) {
        if (Array.isArray(v)) out.push(...v);
        else out.push(v);
      } else {
        collectUserIdValues(v, out);
      }
    }
  }
  return out;
}

describe("GameStateNoti → gameState 이벤트", () => {
  it("wire 의 int64 userId(Long) 가 도메인에서 십진 문자열로 정규화된다", () => {
    const { mappers, events } = harness();
    const decoded = roundtrip(GameStateNoti, {
      roomId: 7,
      state: 2,
      turnNumber: 5,
      currentTurnUserId: ME,
      turnDeadlineEpochMs: 0,
      finalRound: false,
      deckCounts: [30, 20, 10],
      players: [
        { userId: ME, nickname: "Me", seat: 0 },
        { userId: BOT, nickname: "Bot", seat: 1 },
      ],
    });

    mappers.onGameState(decoded);

    expect(events).toHaveLength(1);
    const ev = events[0];
    if (ev.type !== "gameState") throw new Error("expected gameState event");
    expect(ev.game.currentTurnUserId).toBe("1001");
    expect(typeof ev.game.currentTurnUserId).toBe("string");
    expect(ev.game.players.map((p) => p.userId)).toEqual(["1001", "1002"]);
    expect(ev.game.players.every((p) => typeof p.userId === "string")).toBe(true);
  });

  it("정규화 결과는 로그인 userId(number)와 **plain === 로** 일치한다(턴 주체 판정의 전제)", () => {
    const { mappers, events } = harness();
    mappers.onGameState(
      roundtrip(GameStateNoti, {
        roomId: 7,
        state: 2,
        turnNumber: 1,
        currentTurnUserId: ME,
        players: [{ userId: ME, nickname: "Me", seat: 0 }],
      }),
    );
    const ev = events[0];
    if (ev.type !== "gameState") throw new Error("expected gameState event");

    const myUserId = toUserId(ME); // 커넥터 로그인 결과(number)를 같은 규칙으로 정규화
    expect(ev.game.currentTurnUserId === myUserId).toBe(true);
    expect(ev.game.players.find((p) => p.userId === myUserId)?.nickname).toBe("Me");
  });

  it("gameState 이벤트 안의 어떤 userId 도 number/Long 으로 남지 않는다(누출 스캔)", () => {
    const { mappers, events } = harness();
    mappers.onGameState(
      roundtrip(GameStateNoti, {
        roomId: 7,
        state: 2,
        turnNumber: 1,
        currentTurnUserId: BOT,
        players: [
          { userId: ME, nickname: "Me", seat: 0 },
          { userId: BOT, nickname: "Bot", seat: 1 },
        ],
      }),
    );
    const ids = collectUserIdValues(events[0]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(typeof id).toBe("string");
  });
});

describe("나머지 userId 보유 Noti 도 동일하게 정규화", () => {
  it("RoomInfoNoti: hostUserId + players[].userId", () => {
    const { mappers, events } = harness();
    mappers.onRoomInfo(
      roundtrip(RoomInfoNoti, {
        roomId: 7,
        roomCode: "ABCDEF",
        isPublic: true,
        state: 0,
        hostUserId: ME,
        maxPlayers: 4,
        players: [
          { userId: ME, nickname: "Me", seat: 0, isHost: true },
          { userId: BOT, nickname: "Bot", seat: 1 },
        ],
      }),
    );
    const ev = events[0];
    if (ev.type !== "roomInfo") throw new Error("expected roomInfo event");
    expect(ev.room.hostUserId).toBe("1001");
    expect(ev.room.players.map((p) => p.userId)).toEqual(["1001", "1002"]);
  });

  it("TurnChangedNoti: currentTurnUserId", () => {
    const { mappers, events } = harness();
    mappers.onTurnChanged(
      roundtrip(TurnChangedNoti, {
        turnNumber: 9,
        currentTurnUserId: BOT,
        turnDeadlineEpochMs: 1_712_345_678_000,
        finalRound: true,
      }),
    );
    const ev = events[0];
    if (ev.type !== "turnChanged") throw new Error("expected turnChanged event");
    expect(ev.currentTurnUserId).toBe("1002");
    // 같은 int64 라도 시각은 number 로 변환된다(비교 키가 아니므로 표현이 다르다).
    expect(typeof ev.turnDeadlineEpochMs).toBe("number");
    expect(ev.turnDeadlineEpochMs).toBe(1_712_345_678_000);
  });

  it("NobleVisitNoti: userId (귀족 토스트 닉네임 조회 키)", () => {
    const { mappers, events } = harness();
    mappers.onNobleVisit(roundtrip(NobleVisitNoti, { userId: BOT, nobleId: 3 }));
    const ev = events[0];
    if (ev.type !== "nobleVisit") throw new Error("expected nobleVisit event");
    expect(ev.userId).toBe("1002");
    expect(ev.nobleId).toBe(3);
  });

  it("PlayerConnectionNoti: userId (연결 배지 매칭 키)", () => {
    const { mappers, events } = harness();
    mappers.onPlayerConnection(
      roundtrip(PlayerConnectionNoti, {
        userId: BOT,
        conn: 1,
        reconnectDeadlineEpochMs: 1_712_345_678_000,
      }),
    );
    const ev = events[0];
    if (ev.type !== "playerConnection") throw new Error("expected playerConnection event");
    expect(ev.userId).toBe("1002");
    expect(typeof ev.reconnectDeadlineEpochMs).toBe("number");
  });

  it("GameOverNoti: ranking[].userId (결과 순위 매칭 키)", () => {
    const { mappers, events } = harness();
    mappers.onGameOver(
      roundtrip(GameOverNoti, {
        reason: "PRESTIGE_15",
        ranking: [
          { userId: ME, nickname: "Me", rank: 1, prestige: 15, ownedCards: 12, isWinner: true },
          { userId: BOT, nickname: "Bot", rank: 2, prestige: 11, ownedCards: 10 },
        ],
      }),
    );
    const ev = events[0];
    if (ev.type !== "gameOver") throw new Error("expected gameOver event");
    expect(ev.result.ranking.map((r) => r.userId)).toEqual(["1001", "1002"]);
  });

  it("GameStartedNoti: seatOrder(repeated int64) 전체", () => {
    const { mappers, events } = harness();
    mappers.onGameStarted(
      roundtrip(GameStartedNoti, { roomId: 7, playerCount: 2, seatOrder: [ME, BOT] }),
    );
    const ev = events[0];
    if (ev.type !== "gameStarted") throw new Error("expected gameStarted event");
    expect(ev.seatOrder).toEqual(["1001", "1002"]);
    expect(ev.seatOrder.every((id) => typeof id === "string")).toBe(true);
  });
});

describe("store 반영까지 — 턴 주체 판정 (경계 → store)", () => {
  it("wire(Long) → 어댑터 → store 를 거쳐도 내 턴 판정이 성립한다", () => {
    gameStore.resetSession();
    const { mappers, events } = harness();
    mappers.onGameState(
      roundtrip(GameStateNoti, {
        roomId: 7,
        state: 2,
        turnNumber: 3,
        currentTurnUserId: ME,
        players: [
          { userId: ME, nickname: "Me", seat: 0 },
          { userId: BOT, nickname: "Bot", seat: 1 },
        ],
      }),
    );

    gameStore.setMyUserId(toUserId(ME)); // 로그인 경로(number)와 동일한 정규화
    applyNetEvent(events[0]);

    const s = gameStore.getState();
    expect(s.game).not.toBeNull();
    expect(s.game?.currentTurnUserId).toBe(s.myUserId); // 내 턴
    expect(s.game?.players.find((p) => p.userId === s.myUserId)?.nickname).toBe("Me");

    // 상대 턴으로 바뀌면 판정도 뒤집힌다(정규화가 한쪽만 되어 있으면 둘 다 false 가 된다).
    const h2 = harness();
    h2.mappers.onTurnChanged(
      roundtrip(TurnChangedNoti, { turnNumber: 4, currentTurnUserId: BOT, turnDeadlineEpochMs: 0 }),
    );
    applyNetEvent(h2.events[0]);
    expect(gameStore.getState().game?.currentTurnUserId).toBe("1002");
    expect(gameStore.getState().game?.currentTurnUserId === gameStore.getState().myUserId).toBe(
      false,
    );

    gameStore.resetSession();
  });
});
