/**
 * userId 정규화 — **비교·조회 키로 쓰는 userId 의 단일 표준 표현(십진 문자열)**.
 *
 * 배경: proto 의 userId 계열 필드는 전부 `int64` 이고 codegen 은 `--no-convert` 라
 * 런타임 타입이 **`number | Long`(protobufjs 는 `long` 패키지가 있으면 Long 객체로 디코드)** 이다.
 * 반면 커넥터 로그인 결과의 userId 는 평범한 `number` 다. 이 둘을 `===` 로 직접 비교하면
 * 타입이 달라 **항상 false** 가 되어 닉네임 조회·턴 주체 판정("내 턴")·본인 강조가 조용히 깨진다.
 *
 * 서버측 보장(서버 담당 조사): GameAnvil 2.2 의 userId 는 엔진 API·라우팅 키가 모두 `int` 이므로
 * 값은 항상 int32 범위 → JS `Number`(안전 정수 2^53)로 **정밀도 손실 없이** 표현된다.
 * 즉 문제가 되는 건 값의 폭이 아니라 **표현 타입 불일치**뿐이며, 그래서 여기서 표현을 통일한다.
 *
 * 정책: 어떤 형태로 와도 `toUserId()` 로 십진 문자열로 정규화하고, 비교는 `sameUserId()` 로 한다.
 * 산발적으로 `String(x)`/`Number(x)` 를 흩뿌리지 말 것 — 네트워크 어댑터 경계에서 한 번 정규화하고
 * 도메인(`store/types.ts`)은 `string` 만 취급한다.
 */

/** protobufjs 의 Long 유사 객체(low/high/unsigned) */
interface LongLike {
  low: number;
  high: number;
  unsigned?: boolean;
}

function isLongLike(v: unknown): v is LongLike {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as LongLike).low === "number" &&
    typeof (v as LongLike).high === "number"
  );
}

/** String(v) 이 던질 수 있는 값(프로토타입 없는 객체 등)까지 안전하게 문자열화 */
function safeString(v: unknown): string | null {
  try {
    return String(v);
  } catch {
    return null;
  }
}

/**
 * userId → 십진 문자열. null/undefined 는 `"0"`(서버가 값을 안 준 경우의 기존 동작 유지).
 * 지원 입력: number, string, bigint, Long(객체), toString 이 있는 임의 객체.
 */
export function toUserId(v: unknown): string {
  if (v == null) return "0";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return Number.isFinite(v) ? String(Math.trunc(v)) : "0";
  if (typeof v === "bigint") return v.toString();
  if (isLongLike(v)) {
    // Long 은 보통 toString 을 갖는다. 없거나 쓸 수 없으면 low/high 로 직접 복원(32bit 2의 보수).
    const s = safeString(v);
    if (s !== null && s !== "[object Object]" && s !== "") return s;
    const combined = (BigInt(v.high) << 32n) | BigInt(v.low >>> 0);
    return combined.toString();
  }
  const s = safeString(v);
  return s === null || s === "[object Object]" ? "0" : s.trim();
}

/** userId 동일성 비교 — 서로 다른 표현(number/string/Long)이 섞여도 올바르게 판정한다. */
export function sameUserId(a: unknown, b: unknown): boolean {
  return toUserId(a) === toUserId(b);
}
