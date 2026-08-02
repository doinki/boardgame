# 재로그인/세션 승계 실측 기록 (2026-08-02)

> **결론 한 줄: 서버는 F5(재로그인) 경로에서 이미 스냅샷을 보낸다. `SplendorUser.onAfterLogin`은 비워 두는 것이 정답이며, 미검증 갭은 WebSocket 경로 하나뿐이다.**

이 문서는 **잘못된 결론이 반복되는 것을 막기 위해** 남긴다. 실제로 오케스트레이터가 코드 읽기만으로 틀린 근본 원인을 "확정"했고, 서브에이전트가 실측으로 반증했다. 같은 함정이 코드 주석에 남아 있었으므로 주석도 함께 고쳤다(`SplendorUser.onAfterLogin`).

---

## 1. 무엇이 문제로 보였나 (틀린 가설)

증상: 브라우저에서 인게임·대기실 중 **F5를 누르면 세션이 복원되지 않고 약 30초 후 로비로 떨어진다**. 2026-07-26부터 known-issue로 남아 있었다.

틀린 가설(오케스트레이터, 코드 읽기 기반):
- `SplendorUser.onAfterLogin(boolean isRelogined)`의 본문이 주석뿐이고, 그 주석에 `"회차 3: isRelogined && isJoinedRoom 이면 스냅샷 재전송. 회차 1 은 처리 없음."`이라 적혀 있다 → **구현 누락**으로 읽혔다.
- `ReconnectTest`가 `connection().close()` 후 `Thread.sleep(700)`을 하고 재로그인한다 → "브라우저 F5는 옛 연결이 살아 있는 **다른 경로**를 타므로 통합테스트가 버그를 가렸다"고 추론.

**왜 틀렸나**: 그럴듯했지만 **"경로가 다르다"는 것 자체를 관측하지 않았다.** 추론은 관측을 대체할 수 없다.

---

## 2. 측정 방법 (재현 가능)

라이브 인스턴스(pid 12398, 18200/18300)를 건드리지 않기 위해 **`/tmp`에 `server` + `server-test` 사본**을 만들고 **포트 4종을 오프셋**해 격리 인스턴스를 띄웠다. **수정 전 코드 그대로** 측정했다.

| 용도 | 라이브 | 격리 인스턴스 |
|---|---|---|
| ipc | 18000 | **18010** |
| management | 18400 | **18410** |
| TCP (GameHammer) | 18200 | **18210** |
| WebSocket (브라우저) | 18300 | **18310** |

```bash
# /tmp 사본 준비 후 config 포트 4종 변경
./gradlew --no-daemon runMain
./gradlew --no-daemon test --tests '*SessionTakeoverTest*' -Dsplendor.test.port=18210
```

추가 하니스: `Hammer.reloginOnNewConnection(old, 사전구독…)` (+31/-0, 기존 `reconnect()` 무손상).

**측정 시나리오**: 2인 게임을 시작하고 호스트가 공개 카드를 1장 예약(→ 상대 예약 마스킹 검증 대상 생성, 턴은 게스트로) 한 뒤, **게스트가 새 커넥션으로 같은 계정 재로그인**한다. 옛 소켓을 닫는지/닫고 얼마나 기다리는지만 바꿔 스윕했다. 스냅샷은 login 처리 **중** push 되므로 **구독은 login 이전에** 끝내야 유실이 없다.

**포트 4종을 모두 바꿔야 하는 이유**: 하나라도 빠지면 `BindException: Address already in use`로 해당 노드만 죽고 프로세스가 반쯤 뜬다. 특히 `meetEndPoints`를 그대로 두면 **격리 인스턴스가 라이브 클러스터에 합류해 버린다**. 정리는 `pkill -f "<tmp 경로>"` — 경로로 매칭해야 라이브 pid를 건드리지 않는다(`kill <pid>`는 권한 차단됨).

---

## 3. 타이밍 스윕 결과 — 전부 정상 수신

| 재로그인 타이밍 | GameStateNoti | TurnChangedNoti | 상대 PlayerConnectionNoti |
|---|---|---|---|
| **`close()` 안 함 (= F5 가정 경로)** | OK (ROOM_PLAYING) | OK (turn 2) | OK (CONN_CONNECTED) |
| `close()` + **0ms** (×3회) | OK | OK | OK |
| `close()` + 50ms | OK | OK | OK |
| `close()` + 700ms (기존 `ReconnectTest`) | OK | OK | OK |

- 대기실 상태에서도 `RoomInfoNoti` 정상 수신(`state`는 proto3 기본값이라 생략 = `ROOM_WAITING`). 주의: `RoomInfoNoti.roomCode`는 서버가 roomId로 만드는 **표시용** 코드라 클라가 넘긴 namedRoom 이름과 다르다 — 단정에 쓰지 말 것.
- **login 응답 실측값(raw)**:

  ```
  LoginResult(userId=10, userType=SplendorUser, serviceId=1, channelId=,
              isRelogined=true, roomId=1021, roomName=T00001,
              isMatching=false, payload=…, roomPayload=…, initSync=…)
  ```

  → **`isRelogined=true`와 `roomId`/`roomName`이 이미 실려 온다.**

### 3.1 커넥터별 `LoginResult` 필드 차이 (⚠️ 정밀 구분)

| 필드 | Java GameHammer | TS 커넥터 (`LoginResult.d.ts`) |
|---|---|---|
| `isRelogined` | **실측 관측** (`true`) | 선언됨 |
| `roomId` / `roomName` | **실측 관측** (`1021` / `T00001`) | 선언됨 |
| `isMatching` | **실측 관측** (`false`) | 선언됨 |
| **`isJoinedRoom`** | **필드 자체가 없다** (룸 소속은 `roomId`로 판단) | **선언됨** |

**이 구분이 중요한 이유**: 클라 `gameanvil-client.ts`는 `loginRes.data.isJoinedRoom`을 읽어 `rejoinRoom` 플래그로 넘긴다. 이 필드는 **TS 타입 정의에 존재함만 확인했고 런타임 값은 이번 측정 범위 밖**이다(TCP 측정에는 그 필드가 아예 없다). 만약 WS 런타임에서 `undefined`면 `rejoinRoom`이 `?? false`로 떨어져 **로비 리셋 → "세션 복원 중" 정체**로 이어진다. §6의 클라 조사에서 **가장 먼저 찍어 볼 값**이다.

**해석**: 엔진은 **옛 커넥션이 살아 있어도** 유저를 룸에 재진입시키고 `BaseGameRoom.onRejoinRoom`을 호출한다. 따라서
- `onAfterLogin`이 비어 있는 것은 **원인이 아니다**.
- `close()+sleep(700)`과 `close() 없음`은 **다른 경로가 아니다**(둘 다 `onRejoinRoom`). **700ms가 가리고 있던 것은 없었다.**

---

## 4. KB / jar 교차확인 근거

인용한 KB 항목:
- `meta.server.architecture` / `meta.server.concepts` — 베이스 컨텍스트(Fiber-per-Object, 라이프사이클 페이즈)
- `constraint.server.base-game-user-lifecycle` — 재로그인 = `onCreate → onReLogin → onAfterLogin(true)`
- `recipe.server.base-game-user-impl` — 유저 콜백 전체의 반환값·호출 순서 시맨틱
- **`recipe.server.base-game-user-room-access`** — **BaseGameUser self 라이프사이클 콜백에는 dispatch context가 없어 룸 객체 직접 접근 불가.** `getRoomId()`/`isJoinedRoom()`만 가능. 탈출구는 step5의 **비표준** 패턴(룸이 `onJoinRoom`/`onRejoinRoom`에서 `user.setCurrentRoom(this)` 주입)
- `constraint.server.room-fiber-context` — 룸 API는 룸 Fiber에서만 → `runOnNextMsgLoop` 필요, transfer 직렬화 책임 수반
- `pitfall.server.base-session-relogin-flag-mishandling`
- `meta.evaluation.cross-sdk-validation-gap` — **GameHammer(TCP)와 TS 커넥터(WS)의 검증 비대칭을 SoT로 명시**
- `BaseGameRoom.onRejoinRoom` 문서 — "유저가 재로그인하면서 이 룸으로 자동 재진입할 때 호출"

- `guide.server.2.2.server-impl-config-vm` — config 구조(common/location/match/gateway/game). 격리 config는 `gameanvil_server_config_validate`로도 통과시켰으나 **스키마가 minimal이라 `ipcPort`/`managementPort`는 미검증** — 두 키는 `javap -p com.nhn.gameanvil.config.data.CfgCommon`으로 필드 존재를 확인했다.

`javap`(gameanvil-2.2.0-jdk25.jar) 교차확인:

```
com.nhn.gameanvil.node.game.BaseGameUser
  ✗ getRoom()  — 존재하지 않음                     ← KB step3/step4와 일치
  ✓ public final int      getRoomId();
  ✓ public final boolean  isJoinedRoom();
  ✓ public final void     runOnNextMsgLoop(Runnable);
  ✓ public        void    send(Packet);
  ✓ public abstract void  onAfterLogin(boolean);
  ✓ public abstract void  onLoginByOtherConnection(IPayload);
  ✓ public abstract boolean onLoginByOtherDevice(String, IPayload);

com.nhn.gameanvil.node.game.BaseGameRoom
  ✓ public abstract void        onRejoinRoom(TBaseGameUser, IPayload);
  ✓ public final BaseGameUser   getUserByUserId(int);
  ✓ public final void           sendToClients(Collection<? extends BaseGameUser>, Packet);
  ✓ public final void           runOnNextMsgLoop(Runnable);
```

→ **유저 self 콜백에서 룸 객체로 가는 표준 경로는 없다.** (2026-07-26의 "onDisconnect 룸 컨텍스트 불가" 기록과 동일한 제약이며 `onAfterLogin`도 같은 부류다.)

---

## 5. `onAfterLogin`을 구현하지 않기로 한 근거

| | 비용 | 이득 |
|---|---|---|
| 구현 시 | 비표준 룸참조 주입(`setCurrentRoom`) + cross-fiber hop(`runOnNextMsgLoop`) + transfer 직렬화 책임 | **없음** — 스냅샷은 이미 `onRejoinRoom`에서 전송된다. 추가되는 것은 **중복 push**뿐 |

→ **서버 소스 0줄 변경이 정답.** 회귀 방지는 `SessionTakeoverTest`(characterization guard)가 담당한다. 이 테스트는 **수정 전 코드에서 GREEN**이며(RED를 만들 수 없었다는 것 자체가 판정), 이후 `onRejoinRoom`을 손댈 때 조용히 깨지는 것을 막는다.

검증: 통합 **32/32**(기존 30 무손상 + 신규 2, JUnit XML `failures=0 errors=0 skipped=0`), 서버 단위 **23/23**.

---

## 6. 남은 미검증 갭 = WebSocket 경로

- GameHammer는 **TCP(18200)** 전용, 브라우저는 **WS(18300)** 로 `connectGroup`이 다르다.
- 따라서 위 실측은 **"서버가 보낸다"까지만 증명**한다. **브라우저 F5에서 WS 프레임에 스냅파샷이 실제로 도착하는지**는 별도 관측이 필요하다.
- 클라측 관측(2026-08-02): **F5는 "세션 복원 중…"에서 멈추지만, 세션이 밀려난 뒤 [다시 접속]하면 보드가 완전 복원된다.** → **클라 복원 경로(단조 가드·login 플래그 게이팅·스냅샷 반영)는 정상 동작**하며, 고장난 것은 **"기존 세션이 살아 있는 채로 재로그인"하는 경로 하나**다. 두 흐름의 WS 프레임 차분 비교가 다음 단계.

### 6.1 WS 갭의 실제 위치 — 커넥터 디스패치 (KB + 커넥터 소스 교차조사, 2026-08-02)

**클라 관측(확정)**: 대기실 F5 직후 login 응답 `isRelogined=true, isJoinedRoom=true, roomId=8010, roomName="47T93U"` — **`isJoinedRoom`은 정상 도착**(§3.1의 "undefined 용의자" 가설은 **기각**). `window.WebSocket` 래핑 전 프레임 캡처에서 **44바이트 프레임 수신**, 정상 대조군의 `RoomInfoNoti` hex와 동일 구조. 그런데 `setMessageCallback` 래퍼 기준 **앱 콜백 도달 0회**(`notisReachedClient: []`), 리스너는 `login()` 이전 등록.
→ **서버가 보냈고 WS 로 도착했는데 커넥터가 앱 콜백으로 디스패치하지 않는다.**

#### 확정 — 커넥터 소스 근거

**(a) `setJoinRoom` 가설은 기각.** `dist/types/GameAnvilUser.d.ts:173` 에서 `setJoinRoom(isJoinedRoom, newRoomId)` 은 **`/** @internal */`** 로 표시돼 앱 API 가 아니다(KB `gameanvil_client_lookup` scope=method 결과에도 공개 메서드로 **없다** — 공개된 것은 `setJoinRoomFalse()` 뿐). 게다가 **커넥터가 `login()` 안에서 스스로 호출한다**:

```js
// dist/esm/GameAnvilUser.js — login()
if (resInternalPacket.errorCode == BaseError.ErrorCode.SUCCESS) {
    this.isLoggedIn = true;
    ...
    this.setJoinRoom(isRejoinedRoom, resMsg.rejoinedRoomId);   // ← 커넥터가 직접 복원
    ...
    this.userManager.registerUserAgent(this);                  // ← 이 시점에야 UserManager 등록
}
```
→ **앱이 재로그인 후 `setJoinRoom` 을 맞춰 줄 필요가 없다.**

**(b) 룸 상태는 디스패치를 게이팅하지 않는다.** `InternalPacketDispatcher.doDispatch()` 는 `packetReceiveCallback.get(messageDescriptor)` 조회가 전부이고 `isJoinedRoom`/`roomId` 를 보지 않는다.

**(c) 드롭 지점은 정확히 두 곳이고, 그중 하나는 무음이다.** `Internal/PacketManager.js` `onCallback()`:

```js
descriptor = GameAnvilProtocolManager.getMessageDescriptor(packet.msgId);
if (!descriptor) { GameAnvilLogger.warn("cannot found callback MessageDescriptor ..."); return; }  // 드롭①: 경고 있음
if (packet.subId !== 0) {
    serviceName = this.connector.users.getServiceName(packet.serviceId);
    userAgent   = this.connector.users.getUserAgent(serviceName, packet.subId);
    if (!userAgent) { /* 아무 로그 없이 통과 → 폐기 */ }                                            // 드롭②: 무음
    else await userAgent.doDispatch(descriptor, packet);
} else {
    await this.connector.doDispatch(descriptor, packet);   // subId==0 이면 커넥터 스코프 맵으로 간다
}
```

**드롭②가 증상과 정확히 일치한다** — 프레임은 도착하는데 콜백이 안 불리고 **콘솔에 아무 것도 안 남는다**. 그리고 `registerUserAgent(this)` 는 위 (a) 코드대로 **LoginRes 를 받아 처리한 뒤에야** 실행되므로, **서버가 login 처리 중에 push 한 룸 스코프 패킷은 UserManager 에 유저가 등록되기 전에 도착할 수 있다.** 이는 KB `constraint.client-ts.gameanvil-user-login-prerequisite` 의 서술("login() 은 응답 SUCCESS 시 **UserManager 에 사용자를 등록**하고 isLoggedIn=true 로 전환")과 일치한다.

> ⚠️ **미확정 구간**: 드롭②가 실제 원인인지는 **프레임 도착과 `registerUserAgent` 의 선후**에 달렸고, 이는 마이크로태스크/매크로태스크 타이밍 문제라 **소스 독해만으로 단정할 수 없다.** 확정하려면 `PacketManager.onCallback` 진입 시점에 `users.getUserAgent(serviceName, packet.subId)` 결과를 찍어 **null 인지** 보면 된다(1줄 계측). null 이면 드롭② 확정, non-null 이면 드롭①/`subId` 불일치 쪽을 봐야 한다.

#### KB 조회 결과 요약 (질의 5건)

| 질문 | 답 |
|---|---|
| TS 커넥터 **재로그인 복구 절차 정본**이 있는가 | **없다.** `recipe.client-ts.gameanvil-user-login-room-flow` 는 최초 로그인 흐름만 다룬다. 재로그인 후 앱이 해야 할 일을 규정한 recipe 는 KB 에 부재. |
| `setJoinRoom` 계약 / 미호출 시 드롭되는가 | **앱 호출 대상이 아니다**(`@internal`, 커넥터가 자체 호출). 드롭 원인 아님 — 위 (a)(b). |
| 룸 스코프 라우팅 조건 | 유저 로컬 룸 상태와 **무관**. `msgId→descriptor` 와 `(serviceId, subId)→userAgent` 두 조회에만 의존 — 위 (c). |
| `meta.evaluation.cross-sdk-validation-gap` §2.1 이 설명하는가 | **부분적.** §2.1 은 `connector.setMessageCallback` vs `user.setMessageCallback` **스코프 혼동**이고 우리 앱은 이미 user 스코프를 쓴다 → 시나리오는 불일치. 다만 §2.1 의 핵심 주장("**Java hammer 는 두 채널을 통합 처리해 비대칭이 드러나지 않는다**")이 **왜 서버 통합 32/32 가 이걸 못 잡았는지**를 그대로 설명한다. |
| `pitfall.client-ts.login-result-reconnect-state-unchecked` 가 이 증상인가 | **아니다(이름만 비슷).** 이 항목은 **UI 복원 누락**이고, 본문이 오히려 *"방 안의 다른 유저가 보내는 메시지나 게임 이벤트가 유저 A 클라이언트에게 **지속적으로 전달된다**"* 라고 **도달을 전제**한다. 우리 증상은 "도달했는데 디스패치 안 됨"이라 계층이 다르다. (다만 `isRelogined→isJoinedRoom→isMatching` 분기 권고 자체는 우리 클라가 이미 따르고 있다.) |

### 6.2 ★ 확정 — 엔진이 설계한 재접속 채널은 `onRejoinRoom` 의 **`outPayload`** 이고, 우리는 그것을 비워 뒀다

**구조적 사실(양쪽 끝 모두 비어 있음)**

| | 상태 |
|---|---|
| 서버 `SplendorRoom.onRejoinRoom(user, **outPayload**)` | `outPayload` 를 쓰는 코드 **0건** (시그니처에만 등장). 대신 `sendToClients(List.of(user), …)` 로 별도 push |
| 클라 `frontend/src` | `roomPayload` / `roomRejoinPayload` 를 읽는 코드 **0건** |

**KB 근거 (인용)**

1. `api.server.2.2.BaseGameRoom#onRejoinRoom` —
   > "유저가 재로그인하면서 이 룸으로 자동 재진입할 때 호출되는 콜백. … 일반 입장과 달리 별도의 join 요청 페이로드 없이 진행되며, **outPayload 로 클라이언트에 룸 상태를 재전송한다**."

2. `recipe.server.base-game-room-impl` **step 8** —
   > "`onRejoinRoom(user, outPayload)`: **재로그인 시 해당 룸으로 자동 재진입할 때 호출** … 보통 **클라이언트가 받아야 할 룸 현재 상태 스냅샷을 `outPayload` 에 채워 보낸다** (보드/점수/턴 정보 등)"

   → **표준 절차가 `outPayload` 를 채우는 것이다.** 우리 구현은 이 단계를 건너뛰었다.

3. `recipe.server.out-payload-vs-broadcast-reach` — 두 경로는 **대체재가 아니라 도달 범위가 다르다**:
   > step 2: 요청자에게만 응답이 필요하면 `outPayload` 에 `add(...)` — **요청 클라 한 명에게만 전달**
   > step 3: 이미 룸에 있는 **다른 멤버**에게도 알림이 필요하면 `sendToClients(...)` 를 **추가로** 호출 — "outPayload 만으로는 다른 멤버에게 도달하지 않음"
   > step 4: "클라이언트 측에서 `setPacketListener(...)` 로 등록한 큐는 **`sendToClients` 경로만 수신** — **outPayload 페이로드는 별도의 콜백에서 파싱해야 도달**"

   → 재접속 당사자용 스냅샷은 **login 응답에 실려 오므로 리스너 큐가 아니라 로그인 응답 파싱으로 읽어야 한다.** 그 지점이 정확히 `LoginResult.roomPayload` 다.

4. 클라측 정본 절차 — `pitfall.client-ts.login-result-reconnect-state-unchecked` 의 `correct_alternative`:
   ```typescript
   if (loginResult.isRelogined) {
     if (loginResult.isJoinedRoom) {
       restoreRoomUI(loginResult.roomId, loginResult.roomName, loginResult.roomPayload);  // ← roomPayload 소비
     } else if (loginResult.isMatching) { restoreMatchingUI(); } else { showLobby(); }
   } else { showLobby(); }
   ```
   Payload 해석은 `recipe.client-ts.payload-multi-packet-recipe` step 6–7:
   > "`responsePayload.getPacket(MyProtoMessage)` 를 호출하여 ByteArrayPacket 조회; 해당 메시지가 없으면 null 반환" → "`MyProtoMessage.decode(packet.toUint8Array())` 를 호출하여 typed 메시지로 역직렬화"

**직렬화 형식 (API 확정)**

- 서버 `IPayload.add` 오버로드 4종(`javap` 확인): `add(Packet)` / `add(GeneratedMessage.Builder)` / `add(GeneratedMessage)` / `add(Base.Payload)`. `BaseGameUser.onSnapshot` KB 예시가 Builder 형태를 쓴다 — `outPayload.add(snap)`.
- Payload 는 **패킷 컬렉션**이라 여러 메시지를 실을 수 있다 → 진행 중이면 `GameStateNoti` + `TurnChangedNoti`, 대기실/결과면 `RoomInfoNoti`.
- 클라 `Payload.getPacket(descriptor): Packet`(`dist/types/Payload.d.ts`) → null 검사 → `decode(packet.toUint8Array())`.

**⚠️ 설계 주의 — 기존 `sendToClients` 를 제거하면 안 된다**

1. **상대에게 보내는 `PlayerConnectionNoti(CONN_CONNECTED)` 는 `outPayload` 로 갈 수 없다** — outPayload 는 요청자 한 명 전용(recipe step 2·3). 이 브로드캐스트는 `sendToClients` 로 유지해야 한다.
2. **`ReconnectTest`·`SessionTakeoverTest` 는 `sendToClients` 경로(리스너 큐)를 단정한다.** outPayload 로 "옮기면" 통합 4건이 깨진다.
→ 따라서 권장 형태는 **가법**: `outPayload` 를 채우고 **기존 `sendToClients` 는 그대로 둔다.** 클라는 단조 가드가 있어 중복 스냅샷에 안전하며(2026-08-02 확인), 서버 통합 테스트도 무손상으로 유지된다.

### 6.3 수정 적용 결과 — 와이어 실측 (2026-08-02 18:33)

`SplendorRoom.onRejoinRoom` 에 `outPayload.add(...)` 를 **가법으로** 추가했다(기존 `sendToClients` 유지). 격리 인스턴스 + GameHammer 로 `LoginRes.roomRejoinPayload` 도착을 실측했다.

**클라 파싱 계약 (실측값)**

| 상황 | 패킷 수 | msgId | 메시지 | 크기 |
|---|---|---|---|---|
| **진행 중**(ROOM_PLAYING/FINISHING/RESULT) | **2** | `2056` | `boardgame.splendor.GameStateNoti` | 473 B |
| | | `2061` | `boardgame.splendor.TurnChangedNoti` | 12 B |
| **대기실**(ROOM_WAITING) | **1** | `2049` | `boardgame.splendor.RoomInfoNoti` | 44 B |

- msgId 규칙: `2048 + (proto 선언 순서 - 1)` — RoomInfoNoti 선언 2번째 → 2049, GameStateNoti 9번째 → 2056, TurnChangedNoti 14번째 → 2061.
- 순서 의존 금지: 클라는 `payload.getPacket(descriptor)` 로 **descriptor 조회**해서 꺼낸다(순번 가정 X).
- `GameStateNoti` 는 당사자용 `buildGameStateFor(userId)` 라 **상대 예약 카드 ID 마스킹(0)이 payload 경로에서도 유지**된다(회귀 테스트로 고정).

> 📌 **교차 확인**: 대기실 `RoomInfoNoti` 가 **44 B** 인데, 클라 담당이 F5 직후 WS 에서 캡처한 프레임도 **44 바이트**였다. 즉 그 프레임은 `sendToClients` 로 나간 `RoomInfoNoti` 가 맞았고, **서버는 보냈으나 커넥터가 디스패치하지 않았다**는 §6.1 의 판정이 크기 수준에서 재확인된다.

**회귀 가드 (red 실증)**: `SessionTakeoverTest` 에 payload 경로 단정 2건을 추가했다. **수정 전 서버에서 정확히 그 2건만 실패**하고(`"로그인 응답 payload 에 GameStateNoti 가 실려야 한다 ==> expected: <true> but was: <false>"`) 기존 승계 2건은 통과했다 — 이 분리 자체가 **변경이 가법임**(sendToClients 경로 무손상)의 증거다. 수정 후 **통합 34/34**.

**후속 과제로 남긴 것 (2026-08-02 종결 시점)**: KB 에 "`sendToClients` 로 보낸 패킷이 **login 처리 중에는 클라 디스패치되지 않는다**"고 명시한 constraint/pitfall 은 **없다.** 즉 "우리 push 가 왜 버려지는가"의 기계적 원인은 여전히 §6.1 의 드롭②(무음) 가설이며 1줄 계측으로 확정해야 한다. 다만 **어느 쪽이든 `outPayload` 를 채우는 것이 KB 가 규정한 정본이므로, 그 수정은 드롭② 확정 여부와 무관하게 정당하다.**

#### 엔진이 제공하는 또 다른 경로 — `snapshot()` / `onSnapshot`

커넥터에 **`GameAnvilUser.snapshot(payload?)`** 가 있다(`dist/types/GameAnvilUser.d.ts:345`, *"현재 유저의 스냅샷 정보를 요청 / **재접속 등 유저의 모든 정보를 갱신해야 할 필요가 있을 때 사용**"*). 서버 짝은 `BaseGameUser.onSnapshot(payload, outPayload)` 이고 KB `recipe.server.base-game-user-impl` step13 이 *"재접속 후 클라이언트가 상태 동기화를 요청할 때 호출, 현재 게임 상태를 outPayload 에 세팅"* 이라고 규정한다.

**이 경로는 login 완료 후 앱이 명시적으로 호출하므로 위 레이스를 원천적으로 피한다**(요청-응답이라 push 유실 자체가 없다). 현재 우리 서버의 `onSnapshot` 은 비어 있다.

> **주의 — §5 결론과의 관계**: §5 의 "`onAfterLogin` 구현 불필요"는 그대로 유효하다. 그러나 **드롭②가 확정되면**, 서버측에 `onSnapshot` 구현이 **필요해질 수 있다**(클라가 login 후 `snapshot()` 을 호출하는 설계로 갈 경우). 이는 `onAfterLogin` push 와 달리 **중복이 아니라 유일한 전달 경로**가 된다. 단, `onSnapshot` 도 BaseGameUser self 콜백이라 §4.2 의 룸 접근 제약을 똑같이 받으므로 설계 검토가 선행돼야 한다. **드롭② 확정 전에는 착수하지 말 것.**

---

## 7. 부수 확인 — 중복 로그인 통보

- 서버측(TCP 실측): 엔진이 밀려나는 세션에 **네이티브로** `_ForceCloseSessionNoti(errorCode=FORCE_CLOSE_BY_NEW_CONNECTION)`를 보낸다. GameHammer 로그 원문:

  ```
  WARN com.nhn.gamehammer._handler._ForceCloseSessionNoti --
    _ForceCloseSessionNoti: errorCode=FORCE_CLOSE_BY_NEW_CONNECTION serviceId=1 subId=1 accountId=acc-…
  ```

  TS 커넥터는 이를 `ResultCodeSessionClose.SESSION_CLOSE_BY_NEW_CONNECTION = 2040`("같은 계정 정보로 새로운 로그인 요청")으로 노출하며, 콜백 시그니처 `onSessionClose(gameAnvilUser, resultCode, payload)`가 **resultCode를 이미 전달한다**.
- 부수 효과(테스트 작성 시 주의): 승계가 일어나면 **옛 `TestUser` 핸들이 무효**가 되어 `userId()`가 "login을 하지 않아 userId를 알 수 없습니다" 예외를 던진다 → 비교용 userId는 **승계 이전에 캡처**해야 한다. 이것 자체가 "옛 세션이 실제로 강제 종료된다"의 방증이다.
- 클라측 관측: **밀려난 탭에는 `onSessionClose`가 아니라 `onDisconnect`가 온다** → 클라 신호만으로는 "밀려남"과 "네트워크 끊김"을 구분할 수 없다.
- **두 관측은 계층이 달라 양립 가능**하다(서버는 보내지만 WS/커넥터 계층에서 소켓 종료로만 표면화될 가능성). **WS 프레임에 `_ForceCloseSessionNoti`가 도착하는지 관측으로 갈라야 한다.** 도착하면 서버 변경 없이 `reason:"displaced"` 배선이 가능하다(클라에 구조가 이미 준비돼 있음).
- **결론: 서버·proto 변경 불필요.**

---

## 8. 테스트 하니스 재실행 특성 (같은 성격의 실측)

`HammerTestBase.uniqueRoomCode()`가 JVM-run 내에서만 유니크해 **run 사이 방 코드가 충돌**했다(실제로 측정을 두 번 오염시켰다). run-salt 4자 + 시퀀스 2자로 교체(`+24/-2`, 시그니처·호출부 8곳 무변경).

같은 서버에 연속 실행 실측:

| 실행 | 결과 |
|---|---|
| RUN #1 (fresh 서버) | **32/32** |
| RUN #2 (직후 연속) | **31/32** — `MatchmakingTest` 1건만 실패 |
| RUN #3 (75초 갭 후) | **32/32** |

**남은 1건의 원인은 방 코드가 아니다.** `matchRoom()`(빠른매칭)은 방 이름이 없어 salt를 붙일 대상이 없고, 이전 run의 공개 방이 `userTimeout`(60s) 동안 WAITING·빈 슬롯으로 **매칭 풀에 잔류**하면 2차 run의 첫 유저가 그 방에 매칭돼 `isCreated()==true` 단정이 깨진다. RUN #3이 75초 갭 후 통과한 것이 이 가설의 검증이다.

→ 재실행 취약면이 **스위트 전체 → `MatchmakingTest` 1건**으로 축소. `isCreated()` 단정은 `onCreateRoom`·`registerRoomMatch` 경로를 지키는 의미 있는 검사이므로 **완화하지 않는다**.

### 8.1 남은 1건도 해소 — teardown 명시적 퇴장·로그아웃 (최종)

`userTimeout` 잔류는 **비정상 종료 대비 장치**다. 소켓만 닫으면 그 경로를 타지만, **명시적으로 `leaveRoom()` → `logout()` 을 호출하면** 방이 비어 즉시 소멸하고 매칭 등록도 함께 해제된다(빈 룸은 엔진이 자동 삭제).

`Hammer.close()` 가 커넥터를 닫기 **전에** 발급한 모든 `TestUser` 에 대해 `releaseQuietly()`(= `leaveRoom` → `logout`, 실패 전부 무시)를 호출하도록 했다. 승계·강제 종료로 이미 무효인 핸들에도 호출되므로 예외는 전부 삼킨다.

**실측 (동일 서버, 갭 없이 연속 실행)**

| | RUN #1 | RUN #2 | RUN #3 |
|---|---|---|---|
| **teardown release 적용** | **32/32** | **32/32** | **32/32** |
| **대조군: release 제거**(소켓만 닫던 옛 동작) | 32/32 | **31/32** — `MatchmakingTest` 실패 | — |

대조군은 `/tmp` 격리 사본에서만 수행했고(프로젝트 파일 무변경), 종료 후 `diff -r` 로 사본 == 실소스 IDENTICAL 을 확인했다. **이 대조가 "release 가 원인"임을 증명한다** — 적용/미적용만 바꿨을 때 RUN #2 의 결과가 갈린다.

**결론**: `isCreated()` 단정을 **그대로 유지한 채**(커버리지 손실 0) 스위트가 **연속 재실행 안전**해졌다. "fresh 서버 1회 실행 권장" 제약은 이제 없다. 부가 비용은 run 당 약 1초(26~27s 유지).

---

## 9. 이 문서를 읽는 사람에게

`SplendorUser.onAfterLogin`이 비어 있는 것을 보고 **"구현 누락 버그"라고 결론내지 마라.** 그렇게 결론냈다가 실측으로 뒤집힌 전례가 있다(2026-08-02). 재확인이 필요하면 §2의 재현 절차를 그대로 돌려라 — 약 3분이면 된다.

**"회차 N" 잔재 주석의 위험도 판정 기준**: 이 프로젝트에는 `"회차 2에서 구현"`, `"회차 3"` 같은 이력 주석이 여러 곳에 남아 있는데 **대부분 무해하다**(실제로 구현된 것의 이력 설명이라 사실과 어긋나지 않음). **위험한 것은 오직 "미래형/과제형 주석 + 빈 본문" 조합**이다 — 읽는 사람이 "아직 안 만든 것"으로 읽기 때문이다. 2026-08-02 오진의 방아쇠가 정확히 그 조합(`onAfterLogin`)이었다. 해당 조합은 `SplendorUser`의 `onAfterLogin`·`onSnapshot`·`onLoginByOtherConnection` 3곳을 정리해 해소했다. **무해한 이력 주석까지 대량 수정하지 마라** — diff 만 커지고 리뷰가 어려워진다.
