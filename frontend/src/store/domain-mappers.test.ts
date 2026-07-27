/**
 * CT-D/CT-I(단위) — 와이어 enum(number) → 도메인 문자열 union 매핑.
 * 근거: contract/constants.md(RoomState/PlayerConn/GemColor), contract/state-sync.md(도메인 미러).
 *
 * 커넥터 어댑터가 proto enum 을 UI 가독 union 으로 변환하는 계약을 고정한다.
 * (int64 → string 변환은 어댑터 책임이며, 도메인 타입이 string id 를 요구함을 함께 확인.)
 */
import { describe, it, expect } from "vitest";
import {
  toRoomStateName,
  toPlayerConnName,
  toGemColorName,
} from "@/store/types";
import type { PlayerInfo } from "@/store/types";
import { RoomState, PlayerConn, GemColor } from "@/net/protocol";

describe("toRoomStateName", () => {
  it("각 RoomState enum 을 대응 union 으로 매핑한다", () => {
    expect(toRoomStateName(RoomState.ROOM_WAITING)).toBe("waiting");
    expect(toRoomStateName(RoomState.ROOM_DEALING)).toBe("dealing");
    expect(toRoomStateName(RoomState.ROOM_PLAYING)).toBe("playing");
    expect(toRoomStateName(RoomState.ROOM_FINISHING)).toBe("finishing");
    expect(toRoomStateName(RoomState.ROOM_RESULT)).toBe("result");
  });

  it("null/undefined/미지 값은 안전 기본값 waiting 으로 폴백한다", () => {
    expect(toRoomStateName(null)).toBe("waiting");
    expect(toRoomStateName(undefined)).toBe("waiting");
    expect(toRoomStateName(999)).toBe("waiting");
  });
});

describe("toPlayerConnName", () => {
  it("각 PlayerConn enum 을 대응 union 으로 매핑한다", () => {
    expect(toPlayerConnName(PlayerConn.CONN_CONNECTED)).toBe("connected");
    expect(toPlayerConnName(PlayerConn.CONN_DISCONNECTED)).toBe("disconnected");
    expect(toPlayerConnName(PlayerConn.CONN_DROPPED)).toBe("dropped");
  });

  it("null/미지 값은 connected 로 폴백한다", () => {
    expect(toPlayerConnName(null)).toBe("connected");
    expect(toPlayerConnName(undefined)).toBe("connected");
  });
});

describe("toGemColorName", () => {
  it("각 GemColor enum 을 대응 union 으로 매핑한다", () => {
    expect(toGemColorName(GemColor.EMERALD)).toBe("emerald");
    expect(toGemColorName(GemColor.SAPPHIRE)).toBe("sapphire");
    expect(toGemColorName(GemColor.RUBY)).toBe("ruby");
    expect(toGemColorName(GemColor.DIAMOND)).toBe("diamond");
    expect(toGemColorName(GemColor.ONYX)).toBe("onyx");
    expect(toGemColorName(GemColor.GOLD)).toBe("gold");
  });

  it("GEM_UNKNOWN/null 은 null 을 반환한다", () => {
    expect(toGemColorName(GemColor.GEM_UNKNOWN)).toBeNull();
    expect(toGemColorName(null)).toBeNull();
    expect(toGemColorName(undefined)).toBeNull();
  });
});

describe("도메인 타입 계약(int64 → string)", () => {
  it("PlayerInfo 의 식별자 필드는 string 이다(정밀도 안전)", () => {
    // 서버 int64 userId 를 커넥터가 string 으로 stamp 하는 계약.
    const player: PlayerInfo = {
      userId: "9007199254740993", // Number.MAX_SAFE_INTEGER 초과 값도 안전
      nickname: "Alice",
      seat: 0,
      isHost: true,
      isReady: false,
      conn: "connected",
      prestige: 0,
      mustDiscard: false,
    };
    expect(typeof player.userId).toBe("string");
    expect(player.userId).toBe("9007199254740993");
  });
});
