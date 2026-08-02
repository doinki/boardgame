# 커넥터가 서버 푸시를 조용히 버리는 지점 (드롭② / 드롭③)

작성: 2026-08-02 · ts-client-dev3
대상: `frontend/vendor/gameanvil-connector/gameanvil-connector-typescript` **dist 2.2.1** (esm)
관련: `session-takeover-measurement.md`, `prgrs/index.md` 2026-08-02 "후속 과제(기록)"

> **한 줄 결론**: 드롭②는 **실재하며 커넥터 구조상 불가피**하다. 큐도 로그도 예외도 없이 버린다.
> 클라이언트 코드로는 못 막는다. **고칠 수 있는 쪽은 "서버가 언제 보내는가"뿐이다.**
> 조사 중 **같은 성격의 드롭이 한 층 더 있다는 것(드롭③)** 을 새로 발견했다.
>
> **✅ 2026-08-02 브라우저 실측으로 확정됐다. 아래 §0 참조. 이 항목은 종결이며 재조사 불필요하다.**

---

## 0. 확정 — 실측 결과 (2026-08-02, 오케스트레이터 브라우저)

**대기실 F5 · 단일 플레이어**로 관측했다(2탭 불필요). `?netdebug` → `window.__gaDebug`:

| i | t(ms) | event | 내용 |
|---|---|---|---|
| 0 | 307 | `probe:installed` | |
| 1 | **448** | `onCallback` | `boardgame.splendor.RoomInfoNoti` · `hasUserAgent=false` · **`dropped=true`** |
| 2 | **448** | `registerUserAgent` | `subId=1` |
| 3 | 448 | `login` | |
| 4 | 449 | `rejoinSnapshot` | `outPayload` 로 복원 |

**판정: 드롭② 확정.** §3의 판정 기준("`registerUserAgent` 보다 앞선 `onCallback{dropped:true}`")이
그대로 성립한다. 그리고 §1의 **Case A 는 "등록이 진다"** — 폐기·등록·로그인이 **같은 밀리초(448)**에
연달아 일어난다. 푸시가 LoginRes 와 같은 배치로 도착했고, 마이크로태스크 경합에서
`registerUserAgent` 가 다음 `onCallback` 보다 늦었다.

폐기된 것이 하필 **`RoomInfoNoti`** 다 — 과거 F5 실패에서 "WS 프레임은 왔는데 앱 콜백 0회"였던
바로 그 패킷이다. **프레임 도착부터 폐기 지점까지 인과가 끊김 없이 이어진다.**

**대조 확인 (프로브가 두 경로를 정확히 구분한다는 증거)**
- `Pong` — `hasUserAgent=false` 인데 **`dropped=false`**. `subId === 0` 이라 커넥터 스코프
  (`connector.doDispatch`)로 가는 정상 경로이고 유저 에이전트가 필요 없다.
- `ClientStateCheck` — `hasUserAgent=true` + `doDispatch{hasCallback:true}` 로 정상 흐름까지 기록됨.

> Case A 의 승자는 **코드 읽기로 단정하지 않고 관측 대상으로 남겼고, 관측이 답을 줬다.**
> 홉 수를 세어 추론했다면 틀렸을 수 있다. 이 문서를 고칠 사람도 같은 원칙을 지킬 것.

---

## 1. 드롭② — 유저 에이전트 미등록 (`PacketManager.onCallback`)

`Internal/PacketManager.js` `onCallback` (dist 실측, 원문 구조 그대로):

```js
descriptor = GameAnvilProtocolManager.getMessageDescriptor(packet.msgId);
if (!descriptor) { GameAnvilLogger.warn("cannot found callback MessageDescriptor …"); return; }  // ← 여기는 로그가 있다
if (packet.subId !== 0) {
    serviceName = this.connector.users.getServiceName(packet.serviceId);
    userAgent   = this.connector.users.getUserAgent(serviceName, packet.subId);
    if (userAgent) { await userAgent.doDispatch(descriptor, packet); }
    // else → **로그 없음 · 큐 없음 · 예외 없음 · 재시도 없음**
} else {
    await this.connector.doDispatch(descriptor, packet);
}
```

descriptor 미발견에는 `warn` 이 있는데 **userAgent 미발견에는 아무것도 없다.** 이 비대칭이
"서버가 안 보냈다"와 "클라가 버렸다"를 구분 불가능하게 만들었고, F5 조사를 절반쯤 늦춘 원인이다.

### 창(window)이 열려 있는 구간 — 정확히 언제인가

| 시점 | 상태 | 룸 스코프 푸시가 도착하면 |
|---|---|---|
| connect 직후 ~ 인증 응답 전 | `serviceIds` 비어 있음 | `getServiceName` 이 **`InvalidServiceId` throw** → `receiveException` → `onException` (조용하지 않다) |
| **인증 응답 처리 후 ~ `registerUserAgent` 실행 전** | serviceId 는 알지만 userAgent 는 없음 | **드롭② — 무음 폐기** |
| `registerUserAgent` 이후 | 정상 | `doDispatch` 로 전달 |

- `addServiceId` 는 **인증 응답**에서 수행된다 (`GameAnvilConnector.js` `authentication` case 1:
  `this.users.reset()` → `for (serviceName in resMsg.serviceIds) this.users.addServiceId(...)`).
- `registerUserAgent` 는 **로그인 응답 처리 중**에야 수행된다 (`GameAnvilUser.js` `login` case 1:
  `if (errorCode == SUCCESS) { … this.userManager.registerUserAgent(this); }`).
- → 무음 폐기 창은 **`authentication()` 완료 ~ `login()` 응답 처리**. 서버가 `onRejoinRoom` 에서
  `sendToClients` 로 푸시하면 정확히 이 창에 들어온다.

### 창의 폭 — "항상 버린다"가 아니라 "같은 배치면 버릴 수 있다"

수신 루프는 하나뿐이다 (`GameAnvilConnector.js` `doDispatchInternal`):

```js
while (connected) {
  internalPacket = await this.parser.getNextMessage();
  if (internalPacket) {
    try { internalPacket.seq > 0 ? packetManager.onReply(p)      // 요청-응답(LoginRes)
                                 : await packetManager.onCallback(p); }  // 서버 푸시(Noti)
    catch (e) { this.receiveException(e); }
  } else if (this.isPacketTimeout()) this.dispose();
  this.sendPing();
}
```

그리고 `Internal/InternalPacketParser.js` `getNextMessage`:

```js
if (this.msgQueue.length > 0) return this.msgQueue.shift();      // 즉시(마이크로태스크만)
for (i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, 50)); if (…) return …; }  // 50ms 폴링
return null;
```

이 두 조각이 창의 성격을 결정한다.

- **Case A — 푸시가 LoginRes 와 같은 배치로 큐에 이미 들어와 있는 경우.**
  `onReply(LoginRes)` 가 `resolve()` 로 `login()` 을 깨우지만 그 재개는 **마이크로태스크**다.
  루프는 곧바로 `getNextMessage()` 로 큐에서 다음 패킷을 꺼내는데 이 역시 마이크로태스크다.
  → **`registerUserAgent` 와 다음 `onCallback` 사이의 마이크로태스크 경합.**
  **✅ 실측 결과 `registerUserAgent` 가 진다**(§0 — 폐기·등록이 같은 448ms). 즉 이 경우 푸시는 폐기된다.
- **Case B — 푸시가 별도 네트워크 이벤트로 나중에 도착하는 경우.**
  `getNextMessage` 가 `setTimeout(50)` 폴링으로 들어가 **매크로태스크 경계**를 만든다.
  그 경계에서 대기 중인 마이크로태스크가 전부 소진되므로 `registerUserAgent` 가 **항상 먼저**
  끝난다. → **드롭 없음.**

즉 위험 구간은 **"서버가 로그인 응답과 사실상 동시에 푸시하는 경우"** 로 좁혀진다.
서버의 `onRejoinRoom` 이 정확히 그 타이밍이다.

---

## 2. 드롭③ — 리스너 미등록 (`InternalPacketDispatcher.doDispatch`) *(신규 발견)*

유저 에이전트를 찾아 `doDispatch` 까지 갔어도 한 번 더 조용히 사라질 수 있다:

```js
InternalPacketDispatcher.prototype.doDispatch = function (messageDescriptor, internalPacket) {
    cb = this.packetReceiveCallback.get(messageDescriptor);
    if (!cb) return;            // ← 로그 없음 · 큐 없음
    try { await cb(internalPacket); } catch (e) { …receiveException(e); }
};
```

**현재 우리 앱은 이 지점에 걸리지 않는다.** `gameanvil-client.ts` 가
`registerListeners(user)` → `user.login(...)` 순서라 로그인 전에 콜백이 다 등록되기 때문이다.
**이 순서는 우연이 아니라 계약이다 — 뒤집으면 드롭③이 열린다.** 순서를 바꾸는 변경이 들어오면
증상은 드롭②와 구별 불가능한 "Noti 가 그냥 안 온다"로 나타난다.

---

## 3. 계측 (재현·재확인용 — 결론은 §0에서 이미 확정)

원래의 미지수("Case A 에서 누가 이기는가")는 §0 실측으로 **닫혔다**. 아래는 재현·회귀 확인용이다.

계측은 심어 두었다. **벤더 dist 는 수정하지 않았다** — 재생성 시 사라지고 추적도 안 되므로,
`frontend/src/net/net-debug.ts` 의 `installConnectorProbe(connector)` 가 **런타임 인스턴스의
메서드만** 감싼다. `gameanvil-client.ts` 가 `new GameAnvilConnector()` 직후 `connect()` **전에**
호출한다.

- `packetManager.onCallback` → 매 서버 푸시마다
  `{msgId, msgName, serviceId, subId, serviceName, hasUserAgent, dropped, lookupError}` 기록
- `users.registerUserAgent` → 창이 닫히는 시점 기록 + 그 유저 에이전트의 `doDispatch` 를 감싸
  `{msgId, hasCallback, dropped}` 기록(드롭③)

> ⚠️ **래퍼는 전부 동기다.** 관측 대상이 마이크로태스크 경합이라 래퍼를 `async` 로 만들면
> 틱이 추가돼 **측정이 대상을 바꾼다.** 수정할 일이 있어도 이 성질을 깨지 말 것.

**켜는 법**: URL 에 `?netdebug` 또는 `localStorage['boardgame:netDebug']='1'` → `window.__gaDebug`.

**판정 기준**: 타임라인에서 **`registerUserAgent` 보다 앞선 `onCallback{dropped:true}`** 가
드롭②의 직접 증거다. 재현 절차는 F5(대기실/인게임) — `session-takeover-measurement.md` 참조.

**프로덕션 비용 0** (빌드 산출물 grep 실측):
`installConnectorProbe` 0건 · `__gaProbed` 0건 · `hasUserAgent` 0건 · `probe:installed` 0건 ·
`__gaDebug` 0건 · `netdebug` 0건. (`registerUserAgent`/`doDispatch` 문자열은 dist 에 남지만
`e.prototype.registerUserAgent=function(e){…}` 형태의 **벤더 커넥터 자체 코드**다.)

---

## 4. 결론과 권고

1. **클라이언트로는 못 고친다.** 드롭②를 우회하려면 커넥터 내부 큐를 흉내 내거나
   `onCallback` 을 영구 가로채 직접 디스패치해야 하는데, 둘 다 `@internal` 표면에 의존하는
   비표준 주입이고 커넥터 업그레이드에서 조용히 깨진다. **넣지 않았다.**
2. **고칠 수 있는 쪽은 서버의 전송 시점이다.** 재접속 직후 룸 스코프 브로드캐스트를
   로그인 응답과 같은 배치로 밀어 넣으면 이 창에 정면으로 들어간다.
   F5 는 `outPayload`(= `LoginRes.roomRejoinPayload`) **정본 경로**로 해결됐고, 그 경로는
   로그인 응답 본문에 실려 오므로 애초에 이 창의 영향을 받지 않는다 — 정본 경로가 옳았다는
   또 하나의 근거다.
3. **남은 실질 위험** — ⚠️ **가설 · 미검증. 서버 담당 검증 대상.** 단정하지 말 것.

   드롭 창에 들어오는 것이 `onRejoinRoom` 의 `sendToClients` 뿐이라면 **이미 `outPayload` 로
   커버된다**(§0 의 i=4 가 그 증거). 문제는 그 외의 것이다:

   > **가설**: 내 로그인 창(§0 실측 기준 약 0.5초) 동안 **상대가 행동하면** 그 `GameStateNoti`
   > 브로드캐스트도 같은 창에서 폐기될 수 있다. 그런데 내 `outPayload` 스냅샷은 **그 행동 이전
   > 상태**이므로, 잠깐 낡은 보드를 보게 된다.
   >
   > **다만 영향은 유계(bounded)로 보인다** — `GameStateNoti` 는 델타가 아니라 **전체 스냅샷**이라
   > 다음 브로드캐스트 한 번에 자동으로 따라잡는다. 이 "유계" 판단 역시 **추론이며 미검증**이다.

   **확인 방법**: 2탭 구성에서 **한쪽이 F5 하는 동안 다른 쪽이 행동**시킨다. F5 한 탭의
   `window.__gaDebug` 에 `onCallback{msgName:"…GameStateNoti", dropped:true}` 가 찍히는지,
   그리고 화면이 낡은 상태로 남는지 / 다음 행동에 복구되는지를 본다.

   이들은 `outPayload` 로 보낼 수 없다(요청자 전용이 아니라 상대에게 가는 브로드캐스트라서).
   → 대안은 **서버가 재접속 유저 관련 브로드캐스트를 "로그인 응답 직후" 대신 한 틱 뒤에
   보내도록** 하는 것. 서버 담당 판단 영역.
4. **드롭③은 지금 닫혀 있지만 계약으로 명시해야 한다**: `registerListeners()` 는 반드시
   `login()` 앞에서. 회귀 테스트 후보다.

---

## 5. ★ 반복 결함 유형 — **커넥터가 주는 정보를 우리가 버린다**

드롭②·③은 "커넥터가 우리에게 줄 것을 버리는" 문제였다. 그런데 **정반대 방향의 같은 문제**가
2026-08-02 하루에만 **세 번** 나왔다 — 커넥터는 정보를 주는데 **앱이 받지 않고 버리고 있었다.**

| # | 버린 것 | 그래서 생긴 (틀린) 결론 | 실제 |
|---|---|---|---|
| 1 | `LoginResult.roomPayload` 를 안 읽음 | "서버가 재접속 스냅샷을 안 보낸다" | 서버는 보냈다(보낼 준비가 돼 있었다). 정본 경로를 안 읽고 있었다 |
| 2 | `onSessionClose(_u, resultCode)` 의 코드를 뭉갬 | "중복 로그인을 구분하려면 서버·proto 변경이 필요하다" | 커넥터가 2032/2040 을 이미 넘겨주고 있었다 → **클라 1분기로 끝** |
| 3 | `onDisconnect(resultCode, payload)` 를 `() => {}` 로 받음 | **"클라는 밀려남과 네트워크 끊김을 구분할 수 없다"** | 구분 정보가 오고 있었다. 안 읽었을 뿐 |

**공통 구조**: 콜백/응답의 **일부 인자만** 쓰고 나머지를 버린다 → 그 정보가 없다고 결론짓는다 →
"서버를 고쳐야 한다"는 방향으로 조사가 흘러간다. 세 번 다 **실제로는 클라가 읽기만 하면 됐다.**

**그래서 앞으로 할 것**:
- 커넥터 콜백을 배선할 때 **`.d.ts` 의 전체 시그니처를 먼저 확인**한다. 인자를 생략하는 것은
  자유지만, **"그 정보가 없다"고 결론 내리기 전에는 반드시 시그니처를 본다.**
- 응답 객체(`LoginResult` 등)도 마찬가지 — **쓰지 않는 필드가 무엇인지** 한 번은 훑는다.
- "이건 서버가 안 준다/못 준다"는 결론은 **커넥터 표면을 다 읽었을 때만** 성립한다.
