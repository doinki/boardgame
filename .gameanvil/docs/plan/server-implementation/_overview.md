# 서버 구현 계획 (GameAnvil 2.2, Java / JDK 25)

## 서비스·패키지

- serviceName: `SplendorGame` · userType: `SplendorUser` · roomType: `SplendorRoom` (SSOT: [../contract/constants.md](../contract/constants.md))
- Java 루트 패키지: `com.nhn.boardgame.splendor`
  - `com.nhn.boardgame.splendor.node` — 게임 노드
  - `com.nhn.boardgame.splendor.user` — 유저
  - `com.nhn.boardgame.splendor.room` — 룸(게임 로직 진입)
  - `com.nhn.boardgame.splendor.room.handler` — 룸 핸들러
  - `com.nhn.boardgame.splendor.match` — 룸 매치메이커
  - `com.nhn.boardgame.splendor.game` — 순수 게임 로직(엔진·상태·카드/귀족 데이터)
  - `com.nhn.boardgame.splendor.protocol` — proto 생성물(`SplendorProtocol`)
- proto SSOT: `server/src/main/proto/protocol.proto`

## 생성할 클래스

| 순서 | 산출물 | 비고 | 회차 |
|---|---|---|---|
| 1 | `Main` + `GameAnvilConfig.json` + `build.gradle`/`settings.gradle` + `logback.xml` | 서버 스켈레톤(템플릿 렌더). Config `game[].serviceName=SplendorGame`, `channelIDs=[""]` | 1 |
| 2 | `protocol.proto` | 계약 메시지 정의(회차 1분: Enter/RoomInfo/Ready/Start/GameStarted/ActionRejected). append-only 확장 | 1 |
| 3 | `SplendorGameNode extends BaseGameNode` `@GameAnvilGameNode(gameServiceName="SplendorGame")` | 노드 등록 | 1 |
| 4 | `SplendorUser extends BaseGameUser` `@GameAnvilUser(gameServiceName="SplendorGame", gameType="SplendorUser")` | 단일 user-type + role 필드(LOBBY/TABLE). 닉네임 보관, `onMatchRoom` 위임 | 1 |
| 5 | `SplendorRoom extends BaseGameRoom<SplendorUser>` `@GameAnvilRoom(gameServiceName="SplendorGame", gameType="SplendorRoom")` | 룸 상태·플레이어·게임엔진 보유. `onCreateRoom/onJoinRoom/onLeaveRoom` 구현 | 1 |
| 6 | `SplendorRoomMatchMaker extends AbstractRoomMatchMaker` `@GameAnvilRoomMatchMaker(loadClass=SplendorRoom.class)` + `RoomMatchInfo`/`RoomMatchForm` | 공개 방 매칭(WAITING·빈 슬롯). `onMatch`/`compare` | 1 |
| 7 | 룸 핸들러: `EnterRoomHandler`, `PlayerReadyHandler`, `StartGameHandler` `@GameRoomMapping(value=*.class)` | 대기실/시작 | 1(Enter/Ready/Start 수신)·2(Start 딜 로직) |
| 8 | `game/` 엔진: `GameState`, `Player`, `Card`, `Noble`, `Deck`, `SplendorEngine`, `CardData`(정적 세트) | 순수 로직(엔진 단위 테스트 대상). 규칙 판정 전부 | 2 |
| 9 | 룸 핸들러: `TakeTokensHandler`, `ReserveCardHandler`, `PurchaseCardHandler`, `DiscardTokensHandler` | 인게임 액션 | 2 |
| 10 | 귀족 판정·승리선/최종 라운드·동점 처리 엔진 확장 + `RematchHandler` | 마감 규칙 | 3 |
| 11 | 재접속 스냅샷 재전송·드롭 처리·턴 타이머(기본 행동 대행) | 라이프사이클 콜백 확장 | 3 |

> 클래스 등록은 Spring component scan + 어노테이션만으로 자동(prototype Bean). `@Configuration/@Bean` 별도 선언 불필요.

## 핸들러·메시지

- Room 스코프(`@GameRoomMapping`): `EnterRoomReq`, `PlayerReadyReq`, `StartGameReq`, `TakeTokensReq`, `ReserveCardReq`, `PurchaseCardReq`, `DiscardTokensReq`, `RematchReq`.
- 매핑·발행 순서·검증 규칙은 [../contract/handlers.md](../contract/handlers.md), 스키마는 [../contract/messages.md](../contract/messages.md) 참조.
- **msgId 고유성**: 동일 Room Dispatcher에서 각 proto 클래스 1회만 매핑(중복 시 기동 실패).
- 브로드캐스트는 `sendToClients(getAllUsers()/getAllUsersUnsafe(), builder)` 한 번으로. 개별 for-each send 금지.

## 매치메이킹 설계

- **빠른 매칭**: 클라 `matchRoom` → `SplendorRoomMatchMaker.onMatch(form, info)`가 `state=WAITING && userCount<maxPlayers` 방을 찾으면 true(입장), 없으면 신규 생성(`onCreateRoom`). 생성 방은 `registerRoomMatch`로 풀 등록, `onJoinRoom/onLeaveRoom`에서 `updateRoomMatch`, 게임 시작/만석 시 풀에서 해제.
- **방 코드**: 클라 `namedRoom(roomName=코드)` → 첫 입장 `onCreateRoom`(호스트, 코드=방이름), 이후 `onJoinRoom`. 비공개는 풀에 등록하지 않음.
- 스플렌더는 매칭으로 즉시 게임을 시작하지 않고 **대기실에서 호스트가 시작**하므로, user-matchmaking(즉시 페어링) 대신 room-matchmaking을 채택한다.

## 동시성·안전 규칙 (준수)

- 룸은 Fiber-per-Room으로 직렬 처리. 룸 상태 필드는 룸 Fiber 컨텍스트에서만 접근.
- 비동기(await) 이후 `getAllUsersUnsafe()` 컬렉션 재사용 금지 → `getAllUsers()` 스냅샷 사용.
- 룸 생성자/초기화 블록에서 `sendToClients`/`getAllUsers` 호출 금지(라이프사이클 phase 밖). `onCreateRoom` 이후에만.
- `BaseGameRoom<SplendorUser>`로 좁힌 제네릭에 다른 user-type 유입 금지(단일 user-type + role 필드로 캐스팅 오류 회피).

## 체크리스트

- [ ] (회차1) 서버 스켈레톤 기동, `GameAnvilConfig.json` 서비스/채널 값이 constants.md와 일치
- [ ] (회차1) proto 1차 컴파일(server) 성공, `SplendorProtocol` 생성
- [ ] (회차1) Node/User/Room/MatchMaker 등록, 방 만들기·코드 입장·빠른 매칭으로 대기실 집결
- [ ] (회차1) 준비/시작 요청 수신 및 `RoomInfoNoti` 브로드캐스트
- [ ] (회차2) 게임 엔진 규칙(토큰/예약/구매/초과반환/보너스 할인/황금) 단위 검증
- [ ] (회차2) 딜·턴 진행·`GameStateNoti`/`TurnChangedNoti` 브로드캐스트
- [ ] (회차3) 귀족 판정·15점 마감·동점 처리·`GameOverNoti`
- [ ] (회차3) 재접속 스냅샷·드롭 대행·턴 타이머
