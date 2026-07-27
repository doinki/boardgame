/**
 * CT-A/CT-I(단위) — net 파사드의 순수 헬퍼: 방 코드 생성, 닉네임 검증, NetError.
 * 근거: client-implementation(6자리 코드), contract(닉네임 게스트 로그인).
 */
import { describe, it, expect } from "vitest";
import { generateRoomCode, isValidNickname, NetError } from "@/net/types";

describe("generateRoomCode", () => {
  const ALLOWED = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const FORBIDDEN = ["O", "0", "I", "1", "L"];

  it("항상 6자리 코드를 생성한다", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateRoomCode()).toHaveLength(6);
    }
  });

  it("허용 문자집합만 사용하고 혼동 문자(O/0/I/1/L)를 배제한다", () => {
    for (let i = 0; i < 500; i++) {
      const code = generateRoomCode();
      for (const ch of code) {
        expect(ALLOWED).toContain(ch);
        expect(FORBIDDEN).not.toContain(ch);
      }
    }
  });

  it("연속 호출이 매번 동일하지 않다(무작위성)", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateRoomCode()));
    // 50회 중 다수가 서로 다른 값이어야 한다(충돌 가능성은 극히 낮음).
    expect(codes.size).toBeGreaterThan(40);
  });
});

describe("isValidNickname (1~16자)", () => {
  it("빈 문자열/공백만은 거부한다", () => {
    expect(isValidNickname("")).toBe(false);
    expect(isValidNickname("   ")).toBe(false);
  });

  it("경계값: 1자 허용, 16자 허용, 17자 거부", () => {
    expect(isValidNickname("a")).toBe(true);
    expect(isValidNickname("a".repeat(16))).toBe(true);
    expect(isValidNickname("a".repeat(17))).toBe(false);
  });

  it("앞뒤 공백을 제거한 길이로 판정한다", () => {
    expect(isValidNickname("  Alice  ")).toBe(true);
    // trim 후 16자면 통과
    expect(isValidNickname(`  ${"a".repeat(16)}  `)).toBe(true);
  });
});

describe("NetError", () => {
  it("메시지와 result code 를 보존하고 Error 를 상속한다", () => {
    const err = new NetError("로그인 실패", 42);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(NetError);
    expect(err.name).toBe("NetError");
    expect(err.message).toBe("로그인 실패");
    expect(err.resultCode).toBe(42);
  });

  it("result code 는 선택적이다", () => {
    const err = new NetError("코드 없는 오류");
    expect(err.resultCode).toBeUndefined();
  });
});
