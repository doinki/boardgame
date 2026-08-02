/**
 * userId 정규화 회귀 테스트.
 *
 * 목적 두 가지
 *  1. proto `int64` userId 가 **런타임에 실제로 어떤 JS 타입으로 도착하는지** 실측 고정
 *     (codegen `--no-convert` + `long` 패키지 → Long 객체). 이 전제가 바뀌면 이 테스트가 깨진다.
 *  2. number / string / Long 이 섞여 들어와도 `toUserId`/`sameUserId` 가 동일 판정을 하는지 보장.
 *     (커넥터 로그인 결과의 userId 는 number, proto 필드는 Long → `===` 직접 비교는 항상 false 였다)
 *  3. **미상(unknown) userId 가 절대 서로 같다고 판정되지 않는지** 보장.
 *     예전 계약(`null`/`undefined` → `"0"`)에서는 `sameUserId(null, undefined) === true` 라서,
 *     로그인 응답에 userId 가 없으면 userId 없는 플레이어·빈 좌석이 "나"로 판정될 수 있었다.
 */
import { describe, it, expect } from "vitest";
import { toUserId, sameUserId, isKnownUserId, UNKNOWN_USER_ID } from "@/store/user-id";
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

  it("미상 입력은 UNKNOWN_USER_ID(\"\") — \"0\" 으로 뭉개지 않는다", () => {
    expect(UNKNOWN_USER_ID).toBe("");
    expect(toUserId(null)).toBe(UNKNOWN_USER_ID);
    expect(toUserId(undefined)).toBe(UNKNOWN_USER_ID);
    expect(toUserId("")).toBe(UNKNOWN_USER_ID);
    expect(toUserId("   ")).toBe(UNKNOWN_USER_ID);
    expect(toUserId(Number.NaN)).toBe(UNKNOWN_USER_ID);
    expect(toUserId(Number.POSITIVE_INFINITY)).toBe(UNKNOWN_USER_ID);
    expect(toUserId({ nope: 1 })).toBe(UNKNOWN_USER_ID); // "[object Object]"
    // 미상은 실제 id "0" 과 구별된다(정규화 결과가 서로 다르다).
    expect(toUserId(0)).toBe("0");
    expect(toUserId(null)).not.toBe(toUserId(0));
  });

  it("isKnownUserId 는 미상만 false 로 판정한다", () => {
    expect(isKnownUserId(toUserId(7))).toBe(true);
    expect(isKnownUserId(toUserId(0))).toBe(true);
    expect(isKnownUserId(toUserId(null))).toBe(false);
    expect(isKnownUserId(toUserId(undefined))).toBe(false);
  });

  it("서로 다른 표현이 섞여도 동일 판정한다", () => {
    expect(sameUserId(7, "7")).toBe(true);
    expect(sameUserId("7", { low: 7, high: 0, toString: () => "7" })).toBe(true);
    expect(sameUserId(7, 8)).toBe(false);
  });

  /**
   * 이 블록이 이 파일의 **핵심 계약**이다. 느슨하게 만들지 말 것.
   * 미상끼리 같다고 판정하면 `myUserId` 미확립 상태에서 userId 없는 플레이어·빈 좌석이
   * "나"로 판정된다(좌석 강조·YOU 배지·"내 턴" 전부 이 비교 하나에 걸려 있다).
   */
  describe("미상 userId 는 무엇과도 — 미상끼리도 — 같지 않다", () => {
    const UNKNOWNS: unknown[] = [null, undefined, "", "   ", Number.NaN, { nope: 1 }];

    it("미상 × 미상 = false (모든 조합)", () => {
      for (const a of UNKNOWNS) {
        for (const b of UNKNOWNS) {
          expect(sameUserId(a, b)).toBe(false);
        }
      }
    });

    it("미상 × 정상 id = false (양방향)", () => {
      for (const u of UNKNOWNS) {
        expect(sameUserId(u, 1001)).toBe(false);
        expect(sameUserId(1001, u)).toBe(false);
        expect(sameUserId(u, "1001")).toBe(false);
        expect(sameUserId("1001", u)).toBe(false);
        // 스토어 초기값(myUserId: "")과의 비교 — 로그인 전에는 누구도 "나"가 아니다.
        expect(sameUserId(u, "")).toBe(false);
      }
    });

    it("빈 좌석(player?.userId === undefined) 은 미상 myUserId 와도 '나'가 아니다", () => {
      // room-waiting 의 `seats` 배열과 같은 모양(빈 좌석은 null). 배열을 거쳐야 TS 가
      // null 리터럴로 좁히지 않아 실제 호출부(`sameUserId(player?.userId, myUserId)`)와 같아진다.
      const seats: ({ userId?: string } | null)[] = [null];
      const emptySeat = seats[0];
      const myUserIdWhenLoginGaveNoId = toUserId(undefined);
      expect(sameUserId(emptySeat?.userId, myUserIdWhenLoginGaveNoId)).toBe(false);
    });

    it("정상 id 는 기존대로 자기 자신과 같다(가드가 과잉 차단하지 않는다)", () => {
      expect(sameUserId(0, 0)).toBe(true); // "0" 은 미상이 아니라 실제 값이다
      expect(sameUserId(0, "0")).toBe(true);
      expect(sameUserId(1001, 1001)).toBe(true);
      expect(sameUserId(" 1001 ", 1001)).toBe(true);
    });
  });
});
