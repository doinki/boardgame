---
name: connector-silent-drops
description: TS 커넥터는 서버 푸시를 두 지점에서 로그 없이 버린다 — registerUserAgent 전 / 리스너 미등록
metadata:
  type: project
---

GameAnvil TS 커넥터(vendor dist 2.2.1)에는 **서버 푸시가 로그·큐·예외 없이 사라지는 지점이 둘** 있다.
정본: `.gameanvil/docs/audit/connector-silent-packet-drops.md`.

- **드롭②** `Internal/PacketManager.js` `onCallback` — `subId !== 0` 인데 `getUserAgent` 가 null 이면 그냥 버린다.
  같은 함수의 descriptor 미발견에는 `warn` 이 있는데 여기엔 없다(**비대칭**).
  무음 창 = **`authentication()` 완료(serviceId 등록) ~ `login()` 응답 처리(`registerUserAgent`)**.
- **드롭③** `Internal/InternalPacketDispatcher.js` `doDispatch` — `packetReceiveCallback` 에 없는
  descriptor 도 그냥 버린다. 우리 앱은 `registerListeners()` 를 `login()` **앞**에 두어 막고 있다.

**Why:** F5 조사에서 "서버 미전송 vs 클라 미처리"를 가르는 데 두 번이나 시간을 잃었다.
이 두 지점이 그 모호함의 기계적 원인이다.

**How to apply:**
- **`registerListeners()` 는 반드시 `login()` 앞** — 순서를 뒤집는 변경은 드롭③을 여는 것이고,
  증상이 드롭②와 구별 불가능해진다.
- 드롭②는 **`getNextMessage()` 가 `msgQueue` 에서 즉시 꺼내는 경우(=LoginRes 와 같은 배치)에만**
  경합이 된다. 별도 네트워크 이벤트로 오면 `setTimeout(50)` 폴링이 매크로태스크 경계를 만들어
  `registerUserAgent` 가 항상 이긴다. → "항상 버린다"고 말하지 말 것.
- **클라로 못 고친다.** 우회는 `@internal` 표면 주입이라 커넥터 업그레이드에서 조용히 깨진다.
  고칠 수 있는 쪽은 **서버의 전송 시점**이다. `outPayload` 정본 경로는 이 창의 영향을 안 받는다.
- 계측은 `net-debug.ts` 의 `installConnectorProbe()` 에 이미 있다(`?netdebug` → `window.__gaDebug`).
  **래퍼를 `async` 로 만들지 말 것** — 관측 대상이 마이크로태스크 경합이라 틱이 추가되면 측정이
  대상을 바꾼다. 벤더 dist 는 절대 직접 수정하지 않는다(재생성 시 소실·추적 불가).
  관련: [[web-net-architecture]] [[browser-measurement-recipes]]
