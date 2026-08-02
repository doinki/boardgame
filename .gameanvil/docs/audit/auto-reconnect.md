# 자동 재연결 — 설계와 **검증 상태**

작성: 2026-08-02 · ts-client-dev3 (설계·구현)
§3 검증 상태 갱신: 2026-08-02 · client-test-dev2 (회귀 스위트 승격 + 테스트 관점 미커버 경계)
구현: `frontend/src/net/reconnect-controller.ts` · `net/session-claim.ts` ·
`components/games/splendor/reconnect-notice.tsx` (+ `net/gameanvil-client.ts` · `net/session-context.tsx` ·
`net/types.ts` · `store/game-store.ts` · `routes/games/splendor.tsx` 배선)

> **이 문서의 목적은 "무엇이 검증됐고 무엇이 안 됐는지"를 남기는 것이다.**
> 아래 §3 을 읽지 않고 "검증 완료"로 취급하지 말 것.

---

## 1. 왜 웹소켓 라이브러리가 아닌가

사용자 요청은 "웹소켓 라이브러리를 사용하여 재연결"이었지만 **구조적으로 불가능**하다.

1. **주입 지점이 없다.** 커넥터는 소켓을 내부에서 직접 만든다
   (`GameAnvilConnector.connectInternal(url, new TcpSocket())`). `connect(url?)` 은 옵션 객체도
   소켓 팩토리도 받지 않는다. `reconnecting-websocket` 류를 끼워 넣을 자리가 없다.
2. **더 중요한 것 — 소켓만 다시 붙여도 세션은 복구되지 않는다.** GameAnvil 은
   `connect → authentication → createUser → registerProtocol → setMessageCallback → login`
   전 과정을 다시 거쳐야 하고, 룸 복귀는 **로그인 응답의 `roomPayload`** 로 이루어진다.
   라이브러리가 조용히 소켓만 되살리면 **"연결은 됐는데 세션이 없는 좀비 상태"** 가 되어 더 나쁘다.

→ **앱 레이어 컨트롤러**로 구현. **신규 런타임 의존성 0**, 벤더 dist·서버·proto 무변경.

## 2. 핵심 설계

**성공 판정 = "소켓 연결"이 아니라 "로그인 응답 수신 + 스냅샷 반영".**
`client.connectAndLogin()` 이 로그인 응답을 받고 `applyRejoinSnapshot()` 까지 끝난 뒤에 resolve
하므로 **그 Promise 의 정상 종료**를 성공으로 쓴다. F5 세션 복원과 **완전히 같은 경로**라
`outPayload` 복원이 그대로 적용되고, 성공 시 `rejoinSnapshot{applied:[...]}` 가 찍힌다.

**백오프** `[0.5, 1, 2, 4, 8]초`(마지막이 상한) + 지터 ±20%, 마감 **60초**(서버 `userTimeout`;
서버가 준 `reconnectDeadlineEpochMs` 가 있으면 그것 우선). 누적 대기
0.5·1.5·3.5·7.5·15.5·23.5·31.5·39.5·47.5·55.5초. **마감을 넘길 시도는 아예 시작하지 않는다**
— 서버에 유저 객체가 이미 없어 방으로 돌아갈 수 없기 때문이다.

**브라우저 신호**: `offline`→일시정지(마감은 계속 흐름) / `online`·`visibilitychange(visible)`→
남은 대기를 건너뛰고 즉시 1회. 백그라운드 탭은 타이머가 스로틀되므로 visibility 가 실제로 중요하다.
`navigator.onLine` 은 신뢰도가 낮아 **첫 시도를 낭비하지 않기 위한 힌트로만** 쓴다.

### 무한 킥 루프 3중 방어 (이 기능의 최대 위험)

정책이 "브라우저당 한 계정"이라 두 탭이 같은 계정이다. 자동 재연결을 그냥 붙이면
`A 밀려남 → A 재연결(=B 축출) → B 밀려남 → B 재연결(=A 축출) → …` 무한 루프가 된다.

1. **서버 사유 코드** — `displaced`/`session-closed` 면 자동 재시도 **0회**.
2. **형제 탭 클레임** (`session-claim.ts`) — 킥 루프는 **본질적으로 같은 브라우저 안의 문제**라
   서버를 거치지 않고 판정할 수 있다. 로그인 성공 시
   `localStorage['boardgame:sessionClaim'] = {tabId, at}` 를 남기고, 끊긴 탭은 "방금(15초 내)
   다른 tabId 가 가져갔나"를 확인해 재연결을 포기한다. `storage` 이벤트는 **쓴 탭이 아니라 다른
   탭에서** 발화하므로 **내 소켓이 끊기기 전에 이미 알고 있다**(이벤트를 놓쳐도 값을 직접 읽어
   재확인 — 이중 안전). `tabId` 는 **sessionStorage** 기반이라 **F5 해도 같은 탭**이다.
3. **flapping 검출** — "붙자마자(10초 내) 또 끊김"이 킥 루프의 지문이다. 정상 네트워크 복구는
   붙으면 유지되지만 밀려남 경합은 성공 직후 다시 끊긴다. 2회째에 중단.
   **다른 브라우저·다른 기기**에서 밀려나는 경우까지 잡는 마지막 그물.

**모호한 `dropped` 의 기본값은 재연결 ON.** WS 에서 사유 코드가 안 오면 모든 끊김이 `dropped` 라
OFF 로 두면 기능이 아예 동작하지 않는다. **해법은 재연결을 끄는 것이 아니라 킥을 탐지하는 것**이고,
위 2·3번이 그 탐지이며 어떤 경우에도 60초 마감이 종료를 보장한다.

---

## 3. ⚠️ 검증 상태 — **정식 회귀 스위트 통과 / 라이브 3항목 + 배선층 미검증**

### ✅ 검증됨 — 정식 회귀 스위트 68항목 (2026-08-02, client-test-dev2)
구현 당시의 임시 하네스(Vite `ssrLoadModule` 28항목)는 **삭제됐고**, 같은 범위를 **`pnpm test` 에
상시 포함되는 vitest 계약으로 승격**했다. 임시 하네스는 한 번 돌고 사라지지만 이쪽은 매 실행마다
회귀를 막는다.

| 파일 | 건수 | 무엇을 |
|---|---|---|
| `src/net/reconnect-controller.test.ts` | 35 | 계약 1~8 (백오프·마감·신호·루프 1개·클레임·flapping) |
| `src/net/disconnect-reason.test.ts` | 19 | 계약 9 (resultCode → reason 매핑) |
| `src/components/games/splendor/reconnect-notice.test.tsx` | 14 | 계약 10 (치수 고정·수동 경로) |

**가상 시계**: `vi.useFakeTimers()`(setTimeout + `Date.now()`) + `Math.random()` **0.5 고정**.
지터 공식상 `jittered(base) = base − 0.2b + 0.5·0.4b = base` 로 **정확히 상쇄**되므로 백오프 수열을
근사치가 아니라 **정확한 값** `[500,1500,3500,7500,15500,23500,31500,39500,47500,55500]` 으로 단정한다.
고정값 단정이 취약해지지 않도록 **지터 극단(random 0 / 0.999999)에서도 마감 초과 시도 0** 을 별도로 건다.

**계약 9 를 커넥터 없이 검증하는 법**: `connectAndLogin()` 이
`this.ga ??= await import("gameanvil-connector")` 로 모듈을 **캐시 필드**에 담는 점을 이용해 그 필드에
가짜 모듈을 미리 심는다. 콜백은 `connect()` **보다 먼저** 설치되므로 로그인을 실패시켜도
`onDisconnect`/`onSessionClose` 는 이미 붙어 있고, **실제 매핑 코드가 그대로 실행된다**(실 소켓 0).

**결함 주입 red 4회**(전부 sha256 원복 확인, 프로덕션 순변경 0):

| 제거한 방어 | red |
|---|---|
| ① `displaced`/`session-closed` 가드 | 2건 |
| ⑦ 형제 탭 클레임 가드 | **1건 — 대조군 4종은 초록 유지** |
| ⑧ flapping 검출 | 1건 |
| ⑨ `onDisconnect` 의 resultCode 무시(예전 상태로 회귀) | 4건 |

⑦에서 **정확히 1건만** 빨개진 것이 중요하다 — 가드를 제거했을 때 그 가드가 지키던 것만 실패하고
대조군(오래된 클레임·내 클레임·클레임 없음·깨진 JSON)은 초록으로 남았으므로, **단정이 과잉 범위를
잡고 있지 않음**이 함께 증명된다.

> **부정형 단정은 전부 대조군과 짝지어져 있다.** "재시도 0회"는 컨트롤러가 통째로 죽어도 통과하므로,
> 모든 0회 단정 옆에 "같은 하네스로 `dropped` 를 흘리면 실제로 재시도한다"를 붙였다.
> 과잉 차단 방지도 같은 원칙으로 짝지었다 — 인접 코드 8종·문자열 `"2032"` → `dropped`,
> 클레임 경계 15,001ms 는 막지 않음, `reason: null` 도 재시도.

### ❌ 미검증 — 라이브 3항목 (**브라우저 MCP 부재**)
2026-08-02 시점에 chrome-devtools·playwright MCP 가 **오케스트레이터 세션에서도 등록 해제**되어
아래를 아무도 실행하지 못했다. 도구 복구 시 **가장 먼저 할 일**이다.

| | 항목 | 기대 | 회귀 스위트가 대신 잡아 주는 것 / **못 잡는 것** |
|---|---|---|---|
| ⓐ | 서버를 잠깐 끊었다 살린다 | 자동 복구 + `rejoinSnapshot{applied:[...]}` | 루프의 **판정·스케줄**은 고정됨. **`connectAndLogin` 자체를 목으로 대체**하므로 그 함수가 실제 재로그인·룸 복귀에 성공하는지는 범위 밖 — "성공 판정 = Promise 정상 종료"라는 **계약만** 고정한다 |
| ⓑ | **두 탭으로 `displaced` 유발** | **무한 킥 루프 없음**, 밀려난 탭이 자동 재시도 0회 | 클레임을 `localStorage` 값으로 심어 **직접 읽기 경로**(`wasDisplacedBySibling` 근거 ②)는 고정됨. **`watchSiblingClaims()` 의 `storage` 이벤트 경로(근거 ①)는 미검증** — 형제 탭의 이벤트가 내 끊김보다 **먼저** 도착하는지는 실제 두 탭에서만 확인된다 |
| ⓒ | 재연결 화면 카운트다운 | 매초 숫자가 바뀌어도 **layout shift 0** | 치수 고정 **클래스가 상태 전환에도 유지되는지**까지 고정됨(대기↔시도중, 온·오프라인, 12초→1초). **픽셀 불변은 미측정** — jsdom 은 레이아웃을 계산하지 않고, `layout-tests/` 는 보드 전용이라 재연결 화면(`Centered` 경로)은 그 하네스의 측정 대상이 아니다 |

`?netdebug` 로 켜면 `reconnect:start/attempt/success/fail/skip/wake/paused/deadline` 이
`window.__gaDebug` 타임라인에 남는다.

### ❌ 미확정 — **WS 경로에서 2032/2040 이 실제로 오는가**
커넥터 `onDisconnect(resultCode, payload)` 는 두 경로로 불린다(dist 실측):
`receiveSocketOnDisconnected()` → 항상 `SOCKET_DISCONNECT(2100)` /
`receiveForceDisconnect(resultCode, payload)` → **서버가 보낸 사유 그대로**(2032·2040 등).
그리고 `ResultCodeDisconnect` 와 `ResultCodeSessionClose` 는 **같은 숫자를 쓴다**(d.ts 실측).

**WS 경로에서 이 코드가 실제로 도착하는지는 관측되지 않았다.** 다만 구조가 **이중 안전**이다:
- **오면** → 방어 1번이 즉시 정확히 막는다(사유도 UI 에 단정적으로 표시된다).
- **안 오면** → 종전과 동일하게 `dropped` 로 보이고, **방어 2번(형제 탭 클레임)이 대신 막는다.**
→ **어느 쪽이든 회귀가 없다.** ⓑ 실측 시 `__gaDebug` 의 `onDisconnect{resultCode, displaced}` 를
함께 보면 이 항목도 같이 확정된다.

**회귀 스위트가 대신 잡아 주는 것**: "**오면** `displaced` 로 매핑된다"는 완전히 고정됐다
(2032·2040 → `displaced`, 2100·인접 8종·문자열 `"2032"`·인자 없음 → `dropped`).
즉 미확정으로 남은 것은 **"실제로 오는가"** 하나뿐이고, **"오면 올바르게 처리되는가"** 는 확정됐다.

### ❌ 미검증 — **배선층(`session-context.tsx`)** ← 계약 목록에 없던 갭
회귀 스위트는 `ReconnectController` 의 **메서드를 직접 호출**해 검증한다. 따라서 그 위에서
메서드를 **불러 주는 배선**은 빈 구간으로 남는다:

- `window` 의 `online`/`offline`, `document` 의 `visibilitychange` 리스너가 실제로 등록·해제되는지
  (→ `wake("online")`/`sleep()`/`wake("visible")` 호출로 이어지는지)
- 구독 하나 안에서 **`applyNetEvent` 먼저 → 컨트롤러 나중** 순서가 지켜지는지
  (컨트롤러가 store 를 읽을 때 최신 상태를 보게 하는 계약)
- `connection: "error"` → `noteDisconnected(reason)`, `loggedIn` → `noteLoggedIn()` 배선
- 언마운트 시 `dispose()` + 리스너 해제

컨트롤러 내부(신호를 받은 뒤의 행동)는 전부 고정돼 있으므로, 여기가 끊기면 **"컨트롤러는
멀쩡한데 아무도 깨우지 않는"** 형태로 실패한다. 라이브 ⓐ·ⓑ 가 이 구간을 함께 덮는다
(도구 복구 전까지는 이 배선이 미검증이라는 사실 자체를 인지하고 있을 것).

---

## 4. 회귀 테스트 계약 (테스트 담당 소유) — **10건 전부 구현됨**

> 2026-08-02 기준 아래 10건은 §3 의 68항목으로 **전부 구현·통과**한다.
> 항목별 실제 파일은 §3 표 참조. 계약을 바꾸려면 **왜 폐기되는지를 테스트 주석에 남기고**
> 반대 계약으로 교체할 것(삭제 금지 — 되돌림 방지).


1. `displaced`/`session-closed` → 자동 재시도 **0회** + `giveUp("displaced")`
2. `dropped` → 백오프 0.5/1.5/3.5/7.5/15.5…초 누적(지터 고정 시), 마감 넘긴 시도 없음
3. `online`·`visible` 이 남은 대기를 건너뛴다 / `offline` 중 시도 0회
4. 마감 초과 → 중단 + `giveUp("deadline")`, 서버 제공 마감이 있으면 그것 우선
5. 끊김 연타에도 **루프 1개**
6. 성공 시 상태 초기화(status null) + 세션 클레임 기록
7. **형제 탭 클레임(15초 내·다른 tabId) → 재시도 0회** / 오래된 클레임·내 클레임은 정상 재연결
8. flapping 2회째 중단
9. **`onDisconnect(2032|2040)` → `reason: "displaced"` 매핑**
10. `ReconnectNotice` 구조: 카운트다운 `w-[2ch]`+`tabular-nums`, 상태 줄 `h-5`, 마감 줄 `h-4`,
    "지금 다시 시도"가 대기 중에도 활성

(7·9 가 핵심 — 킥 루프 방어의 두 축이다.)

### 후속 과제 (결함 아님, 기록용)
- `retryNow()` 는 `active` 일 때만 동작한다 → **`giveUp` 이후에는 무반응**이다. 현재 UI 는 포기 시
  재연결 화면을 내리므로 도달하지 않지만, "포기 후에도 재시도 버튼 유지"로 UI 가 바뀌면 이 경로가
  필요해진다.
- `start()` 의 `this.shortLivedCount = this.shortLivedCount;` 는 "유지" 의도를 밝힌 자기 대입 no-op.
  동작 무해라 **현행 유지**(2026-08-02 결정). 린터가 잡으면 그때 정리한다.
