# server-test — GameHammer V2 서버 테스트 (누적: 회차1 로비/매칭 + 회차2 게임코어 + 회차3 귀족·승패·엣지)

GameAnvil 스플렌더 서버(`../server`)를 **GameHammer V2**(테스트/부하 클라이언트)로 검증하는 독립 프로젝트다.
proto 는 서버와 **동일한 단일 SSOT**(`../server/src/main/proto/protocol.proto`)를 `srcDir` 로 공유한다.
회차별 테스트는 **누적(회귀 세트)**으로 보존한다.

## 회차 1 검증 범위 (접속/매칭/대기실 흐름)

| 파일 | TC | 검증 |
|---|---|---|
| `SessionBootstrapTest` | TC1 | connect+authentication→login(게스트) 성공, userId/serviceId/userType/channelId 일치 |
| `RoomLifecycleTest` | TC2 | 방코드(namedRoom) 생성 + 다른 유저 코드 입장 → RoomInfoNoti 에 2명·닉네임·좌석 반영 |
| `MatchmakingTest` | TC3 | 빠른매칭(matchRoom, SplendorPublic) 2인 → 같은 공개 방 매칭 |
| `ReadyStartFlowTest` | TC4/TC5 | PlayerReadyReq→RoomInfoNoti(ready), StartGameReq(정상)→GameStartedNoti(seatOrder) 브로드캐스트 |
| `StartRejectTest` | TC6/TC7 | 시작 거부: 2001(비호스트)/2002(인원부족)/2003(미준비)/4001(이미 시작) → ActionRejectedNoti(요청자만) |

## 회차 2 검증 범위 (게임 코어 — 딜/4액션/초과반환/턴. 귀족·승패는 회차 3)

| 파일 | 검증 |
|---|---|
| `GameDealTest` | 딜 후 GameStateNoti: PLAYING·turn1·선턴(seat0), 토큰더미(2인 5색×4+황금5), 보드 12장(티어별 4), 덱[36/26/16], 귀족 3, 플레이어 초기값 |
| `TakeTokensTest` | THREE_DIFFERENT 성공 / TWO_SAME 성공 / 중복·황금 3002 / 다색 TWO_SAME 3003 / 내 턴 아님 3001 |
| `TurnProgressionTest` | 성공 액션 → TurnChangedNoti(다음 좌석), 상대 턴 액션 양방향 3001 |
| `ReserveCardTest` | 공개/덱top 예약 + 황금 1, 보드 리필/덱 감소, 예약 3장 초과 3005 |
| `PurchaseCardTest` | 자원 0 구매 3007 / 미존재 카드 3006 / 비용 모아 구매 성공(소유·명성·보너스·토큰 소진·턴 진행) |
| `DiscardTokensTest` | 보유>10 → MUST_DISCARD, 반환 전 액션 4001, 잘못된 반환 3009, 정확 반환 후 턴 진행 |

## 회차 3 검증 범위 (귀족/승패/재접속/타이머/다시하기 — 통합 = Noti 리스너)

| 파일 | 검증 |
|---|---|
| `TurnTimerTest` | turnDeadlineEpochMs(절대시각)가 GameStateNoti/TurnChangedNoti 에 실림(60초 실측은 지양, 값 존재 검증) |
| `DropGameOverTest` | 인게임 이탈 → PlayerConnectionNoti(DROPPED) + GameOverNoti(OPPONENTS_LEFT), 잔존자 rank1 승 |
| `RematchTest` | 결과 상태 RematchReq → RoomInfoNoti(ROOM_WAITING, 준비 리셋) / 진행 중 RematchReq → 4001 |
| `ReconnectTest` | 소켓 단절 → 동일 계정 재로그인 → onRejoinRoom 스냅샷 재전송(상대 예약 ID 마스킹=0) + 상대에 PlayerConnectionNoti(CONNECTED) |

> **엔진 self-check 로 커버(통합 미작성)**: 귀족 자동방문(NobleVisitNoti가 GameStateNoti보다 먼저)·명성 15점
> 게임 종료(PRESTIGE_15)·finalRound·동점 타이브레이크는 통합으로는 도달 비용이 과도(귀족 8~9장·15점은 수십 턴)해
> 서버 엔진 self-check(15/15)로 커버됨을 근거로 대표 케이스만 통합 검증. 드롭 경유 GameOver/랭킹/승자 판정은 통합으로 검증함.

에러코드는 `../.gameanvil/docs/plan/contract/error-codes.md` 기준(엔진 `SplendorEngine.ERR_*` = 3001~3009/4001).
검증은 **요청-응답 reply 가 아니라 서버 push Noti 를 리스너로 수신**
(`GameAnvilConnector.setPacketListener(descriptor, Consumer<Packet>)`)해 `Packet.toProtoBufferMessage(parser)`
로 파싱하는 방식이다(기획 pitfall 준수).

> **딜 랜덤성 대응**: 딜은 `new Random()` 셔플이라 보드 카드/비용이 매 게임 랜덤이다. 테스트는 카드 ID/비용을
> 하드코딩하지 않고 `GameStateNoti` 를 읽어(`Snap`) 관측된 상태 기반으로 액션한다.
> **브로드캐스트 레이스 대응**: `GameStateNoti` 는 방 전체 브로드캐스트라 상대 액션 스냅샷도 내 커넥션에 온다.
> 단일 관측자(host) 커넥션의 **지속 구독 큐**(`TestUser.subscribe/next`)에서 액션당 1건씩 순서대로 소비해
> 상대 브로드캐스트와 내 결과가 섞이지 않게 한다(일회성 리스너 레이스 제거).

## GameHammer V2 사용 방식 (vthread 직선 흐름)

```
GameAnvilConnector.registerProtocol(SplendorProtocol.getDescriptor());   // static, 1회
GameAnvilConnector conn = new GameAnvilConnector();
conn.connectAndAuthentication(host, port, accountId, pw, deviceId, payload);  // connect+auth 결합, 블로킹 Result
GameAnvilUser user = conn.createUser("SplendorGame"/*serviceName*/, subId);
user.login("SplendorUser"/*userType*/, ""/*channelId*/, payload);            // 블로킹 Result<LoginResult>
user.namedRoom("SplendorRoom", code, false, payload);                        // Result<NamedRoomResult>
user.matchRoom("SplendorRoom", "SplendorPublic", "", true, false, p1, p2);   // Result<MatchRoomResult>
user.sendToUserAsync(EnterRoomReq/PlayerReadyReq/StartGameReq);              // 커스텀 게임 메시지 송신
conn.setPacketListener(RoomInfoNoti.getDescriptor(), pkt -> ...);           // 서버 push Noti 수신
```
- 모든 엔진 오퍼레이션은 **블로킹**으로 `com.nhn.gamehammer.common.Result<T>` 반환 → `isSuccess()`/`value()`.
- `createUser` 첫 인자는 **serviceName**("SplendorGame"), `login` 첫 인자는 **userType**("SplendorUser").
- 지원 계층: `Hammer`(커넥터 발급), `TestUser`(세션/룸/Noti 래퍼), `Notis`(Packet→proto), `TestConfig`.

## 실행 (tester)

서버가 먼저 떠 있어야 한다:
```bash
# 1) 서버 기동 (별도 셸)
cd ../server && JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain
#    "All nodes are ready!!" 로그 + 18200/18300 오픈 확인

# 2) 테스트 실행
cd ../server-test && JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew test
#    호스트/포트 override: -Dsplendor.test.host=127.0.0.1 -Dsplendor.test.port=18200
```
컴파일만 확인: `./gradlew compileTestJava`.

설정값(`src/test/resources/test-config.properties`)은 서버 `GameAnvilConfig.json`·기획 constants.md 와
글자 그대로 일치: serviceId=1, serviceName=SplendorGame, userType=SplendorUser, roomType=SplendorRoom,
channelId="", matchingGroup=SplendorPublic, TCP 포트 18200.

## 의존성

- **GameHammer V2**: `com.nhn.gamehammer:gamehammer:2.2.0-v20260722-jdk25` (사내 Nexus releases repo — `build.gradle` 참조). JDK 25 필수. V1 의 Scenario DSL/Tester.Builder 는 폐기됨.
- protobuf-java **4.34.1** (gamehammer V2 정합). 서버 protoc(4.28.3)와 wire 호환(proto3 안정).
- JUnit Jupiter 5.10.

## 실행 결과 (작성 시점 스모크)

로컬 서버(127.0.0.1:18200) 기동 후 `./gradlew test` → **30/30 PASSED**
(회차1 9 + 회차2 16 + 회차3 5). V2 클라이언트 ↔ V2 서버 end-to-end 누적 검증 완료.

> **반복 실행 유의**: 서버 config `userTimeout=60000` 이라 유저 객체가 60초 잔류한다. 계정 ID 는 JVM 실행별
> salt 로 유니크하게 만들어 계정 충돌은 회피했으나, **동일 서버 인스턴스에 60초 내 반복 실행**하면 잔류 유저/룸/
> 턴타이머 누적으로 느려질 수 있다. **테스터는 fresh 서버 1회 실행**을 권장(표준 플로우).

## 유의점

- **서버 기동 필수**: 미기동 시 connectAndAuthentication 단계에서 실패.
- **인증**: 회차 1 서버 onLogin 은 게스트를 무조건 성공(별도 인증 없음). authenticate 는 임의 계정으로 성공.
- **매칭 타이밍**: `MatchmakingTest` 는 `registerRoomMatch` 비동기 전파를 위해 유저1 생성 후 500ms 대기(환경에 맞춰 조정 가능).
- **Noti 유실 방지**: 모든 Noti 수신은 트리거 액션 **이전에** `expect(...)`(setPacketListener) 후 send 순서.
