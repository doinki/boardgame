/**
 * userId 정규화 회귀 테스트.
 *
 * 목적 두 가지
 *  1. proto `int64` userId 가 **런타임에 실제로 어떤 JS 타입으로 도착하는지** 실측 고정
 *     (codegen `--no-convert` + `long` 패키지 → Long 객체). 이 전제가 바뀌면 이 테스트가 깨진다.
 *  2. number / string / Long 이 섞여 들어와도 `toUserId`/`sameUserId` 가 동일 판정을 하는지 보장.
 *     (커넥터 로그인 결과의 userId 는 number, proto 필드는 Long → `===` 직접 비교는 항상 false 였다)
 */
import { describe, it, expect } from "vitest";
import { toUserId, sameUserId } from "@/store/user-id";
import { boardgame } from "@/net/protocol";

const { NobleVisitNoti } = boardgame.splendor;

describe("proto int64 userId 의 실제 런타임 표현", () => {
  it("encode→decode 왕복 후 userId 는 number 가 아니라 Long 유사 객체(low/high)로 도착한다", () => {
    const buf = NobleVisitNoti.encode(NobleVisitNoti.create({ userId: 123456, nobleId: 7 })).finish();
    const decoded = NobleVisitNoti.decode(buf);
    // 이 단정이 "왜 === 비교가 실패했는가"의 근거다.
    expect(typeof decoded.userId).toBe("object");
    expect(decoded.userId).toMatchObject({ low: 123456, high: 0 });
    // 원시 비교는 실패하지만…
    expect((decoded.userId as unknown) === 123456).toBe(false);
    // 정규화하면 일치한다.
    expect(sameUserId(decoded.userId, 123456)).toBe(true);
    expect(toUserId(decoded.userId)).toBe("123456");
  });

  it("int32 최대 근처 값도 정밀도 손실 없이 정규화된다(서버 userId 는 항상 int 범위)", () => {
    const big = 2147483647; // Integer.MAX_VALUE
    const decoded = NobleVisitNoti.decode(
      NobleVisitNoti.encode(NobleVisitNoti.create({ userId: big, nobleId: 1 })).finish(),
    );
    expect(toUserId(decoded.userId)).toBe(String(big));
    expect(sameUserId(decoded.userId, String(big))).toBe(true);
  });
});

describe("toUserId / sameUserId", () => {
  it("number·string·bigint·Long 을 같은 십진 문자열로 정규화한다", () => {
    expect(toUserId(42)).toBe("42");
    expect(toUserId("42")).toBe("42");
    expect(toUserId(" 42 ")).toBe("42");
    expect(toUserId(42n)).toBe("42");
    expect(toUserId({ low: 42, high: 0, unsigned: false, toString: () => "42" })).toBe("42");
  });

  it("toString 이 없는 Long 유사 객체도 low/high 로 복원한다", () => {
    const longLike = Object.create(null) as { low: number; high: number };
    longLike.low = 42;
    longLike.high = 0;
    expect(toUserId(longLike)).toBe("42");
  });

  it("null·undefined 는 \"0\"(서버 미지정 기존 동작 유지)", () => {
    expect(toUserId(null)).toBe("0");
    expect(toUserId(undefined)).toBe("0");
  });

  it("서로 다른 표현이 섞여도 동일 판정한다", () => {
    expect(sameUserId(7, "7")).toBe(true);
    expect(sameUserId("7", { low: 7, high: 0, toString: () => "7" })).toBe(true);
    expect(sameUserId(7, 8)).toBe(false);
    expect(sameUserId(null, undefined)).toBe(true);
  });
});
