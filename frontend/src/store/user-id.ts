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
 *
 * **미상(unknown) 처리 — 여기가 이 모듈의 두 번째 계약이다.**
 * 값을 알 수 없을 때(null/undefined/빈 문자열/NaN/정규화 불가 객체)는 `UNKNOWN_USER_ID`(`""`)로 둔다.
 * 예전에는 `"0"` 으로 뭉갰는데, 그러면 **미상끼리 서로 같다고 판정**된다:
 *   `toUserId(null) === toUserId(undefined) === "0"` → `sameUserId(null, undefined) === true`
 * 이 성질은 조용히 위험하다. 로그인 응답에 userId 가 없어 `myUserId` 가 미상인 상태에서
 * userId 없는 플레이어(또는 빈 좌석)를 만나면 **남을 "나"로 판정**한다 — 좌석 강조·본인 배지·
 * 턴 주체("내 턴") 같은 판정이 전부 그 비교 하나에 걸려 있다.
 * 그래서 표현을 `""` 로 바꾸는 데서 그치지 않고 **`sameUserId` 가 미상을 절대 같다고 하지 않게** 한다
 * (`""` 로만 바꾸면 `"" === ""` 로 여전히 같아진다 — 표현 변경만으로는 못 막는다).
 * 스토어 초기값도 `myUserId: ""` 라서, 로그인 전에는 어떤 플레이어도 "나"가 아니게 된다.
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
 * **미상 userId 의 표준 표현.** 서버가 값을 안 줬거나 정규화할 수 없는 경우.
 * 어떤 실제 userId 와도 같지 않아야 하므로 `sameUserId` 가 이 값을 항상 불일치로 취급한다.
 * (스토어의 `myUserId` 초기값과 같은 `""` 라 "로그인 전 = 미상"이 자연히 성립한다.)
 */
export const UNKNOWN_USER_ID = "";

/** 정규화된 userId 가 실제 값인지(= 미상이 아닌지). */
export function isKnownUserId(id: string): boolean {
  return id !== UNKNOWN_USER_ID;
}

/**
 * userId → 십진 문자열. **알 수 없으면 `UNKNOWN_USER_ID`(`""`)** — `"0"` 으로 뭉개지 않는다.
 * 미상이 되는 입력: null/undefined, 공백뿐인 문자열, NaN/Infinity, 문자열화가 불가능하거나
 * `"[object Object]"` 로만 되는 객체.
 * 지원 입력: number, string, bigint, Long(객체), toString 이 있는 임의 객체.
 */
export function toUserId(v: unknown): string {
  if (v == null) return UNKNOWN_USER_ID;
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") {
    return Number.isFinite(v) ? String(Math.trunc(v)) : UNKNOWN_USER_ID;
  }
  if (typeof v === "bigint") return v.toString();
  if (isLongLike(v)) {
    // Long 은 보통 toString 을 갖는다. 없거나 쓸 수 없으면 low/high 로 직접 복원(32bit 2의 보수).
    const s = safeString(v);
    if (s !== null && s !== "[object Object]" && s !== "") return s;
    const combined = (BigInt(v.high) << 32n) | BigInt(v.low >>> 0);
    return combined.toString();
  }
  const s = safeString(v);
  return s === null || s === "[object Object]" ? UNKNOWN_USER_ID : s.trim();
}

/**
 * userId 동일성 비교 — 서로 다른 표현(number/string/Long)이 섞여도 올바르게 판정한다.
 *
 * **미상은 어느 쪽이든 항상 false.** 미상끼리도 false 다("모른다"는 "같다"가 아니다).
 * 이 가드가 없으면 `myUserId` 미확립 상태에서 userId 없는 플레이어·빈 좌석이 "나"로 판정된다.
 */
export function sameUserId(a: unknown, b: unknown): boolean {
  const ida = toUserId(a);
  if (!isKnownUserId(ida)) return false;
  return ida === toUserId(b);
}
