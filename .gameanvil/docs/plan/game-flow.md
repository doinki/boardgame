# 게임 흐름 — 스플렌더

## 세션 라이프사이클 상태 머신

플랫폼 진입부터 결과까지의 큰 흐름. `Lobby`(게임 선택)에서 스플렌더를 고른 뒤, 방 코드/빠른 매칭 중 하나로 `Room(대기실)`에 모이고, 호스트가 시작하면 인게임으로 진입한다.

```mermaid
stateDiagram-v2
    [*] --> Connecting
    Connecting --> Lobby : connect+auth+login 성공
    Lobby --> Matchmaking : 빠른 매칭 요청(matchRoom)
    Lobby --> RoomWaiting : 방 만들기/코드 입장(namedRoom)
    Matchmaking --> RoomWaiting : 매칭 성공(방 배정)
    Matchmaking --> Lobby : 매칭 취소/실패
    RoomWaiting --> Playing : 호스트 StartGame 승인
    RoomWaiting --> Lobby : 방 나가기(leaveRoom)
    Playing --> Result : GameOverNoti
    Result --> RoomWaiting : 다시 하기(대기실 복귀)
    Result --> Lobby : 방 나가기
    Playing --> Reconnecting : 접속 끊김
    Reconnecting --> Playing : 재접속(snapshot 복원)
    Reconnecting --> Result : 재접속 타임아웃(기권 처리)
```

## 인게임 상태 머신

서버가 소유하는 룸 내부 진행 상태. `game-rules.md`의 진행 단계와 1:1 대응한다.

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Dealing : StartGameReq(호스트, 2~4인)
    Dealing --> Playing : 초기 세팅 완료 → GameStateNoti
    Playing --> MustDiscard : 턴 행동 후 보유 토큰 > 10
    MustDiscard --> Playing : DiscardTokensReq로 10개 이하 정리
    Playing --> Playing : 턴 행동 정산 → 다음 플레이어
    Playing --> Finishing : 어떤 플레이어 명성 ≥ 15 (턴 종료 시)
    Finishing --> Finishing : 남은 플레이어 턴 진행
    Finishing --> Result : 시작 플레이어까지 1바퀴 완료
    Result --> [*]
```

## 플레이어 연결 상태 머신

게스트 닉네임 기반. 재접속은 GameAnvil 재로그인(relogin) 흐름을 사용한다. 서버는 룸을 유지한 채 스냅샷을 재전송한다.

```mermaid
stateDiagram-v2
    [*] --> Connected
    Connected --> Disconnected : 소켓 단절
    Disconnected --> Reconnecting : 클라 재접속(connect+auth+login, isJoinedRoom=true)
    Reconnecting --> Connected : GameStateNoti 스냅샷 수신
    Reconnecting --> Dropped : 재접속 타임아웃 60s
    Dropped --> [*]
```

- **재접속 타임아웃**: 기본 **60초**. 그 안에 재로그인하면 진행 중인 게임에 복귀(현재 상태 스냅샷 수신). 초과 시 해당 플레이어는 드롭 → 기권 처리(회차 3).
- 드롭된 플레이어의 턴이 돌아오면 서버가 기본 행동(가능하면 서로 다른 3색 획득, 불가하면 패스)으로 대행하여 게임을 진행한다.

## 상태 전이 테이블

| 현재 상태 | 이벤트 | 다음 상태 | 사이드이펙트 | 관련 메시지 |
|---|---|---|---|---|
| Connecting | 커넥터 connect+auth+login 성공 | Lobby | 유저 세션 확립, 닉네임 등록 | (GameAnvil 내장 Login) |
| Lobby | 방 만들기 | RoomWaiting(host) | 6자리 코드 생성, 비공개 룸 생성 | `namedRoom` → `onCreateRoom`, `RoomInfoNoti` |
| Lobby | 코드로 입장 | RoomWaiting(guest) | 코드로 룸 조회·입장 | `namedRoom` → `onJoinRoom`, `RoomInfoNoti` |
| Lobby | 빠른 매칭 | Matchmaking | 공개 룸 검색/생성 큐 등록 | `matchRoom` |
| Matchmaking | 매칭 성공 | RoomWaiting | 공개 룸 입장 | `onCreateRoom`/`onJoinRoom`, `RoomInfoNoti` |
| Matchmaking | 취소/실패 | Lobby | 큐 해제 | `matchRoomCancel` / result code |
| RoomWaiting | 플레이어 준비 토글 | RoomWaiting | 준비 상태 갱신·브로드캐스트 | `PlayerReadyReq` → `RoomInfoNoti` |
| RoomWaiting | 호스트 시작(2~4인) | Dealing | 룸을 매칭풀에서 해제, 덱/토큰 세팅 | `StartGameReq` → `GameStartedNoti` |
| Dealing | 세팅 완료 | Playing | 초기 스냅샷 배포, 시작 플레이어 지정 | `GameStateNoti`, `TurnChangedNoti` |
| Playing | 유효 턴 행동 | Playing / MustDiscard | 자원 정산·귀족 판정·턴 진행 | `TakeTokensReq`/`ReserveCardReq`/`PurchaseCardReq` → `GameStateNoti` |
| Playing | 무효 요청 | Playing(불변) | 상태 변경 없음, 요청자에게 거부 통보 | `ActionRejectedNoti` |
| MustDiscard | 초과분 반환 | Playing | 보유 10개로 정리 후 턴 진행 | `DiscardTokensReq` → `GameStateNoti` |
| Playing/Finishing | 턴 종료 시 15점 도달 | Finishing | 최종 라운드 플래그 설정 | `GameStateNoti(finalRound=true)` |
| Finishing | 시작 플레이어까지 1바퀴 완료 | Result | 승자·순위 계산 | `GameOverNoti` |
| Playing | 소켓 단절 | Reconnecting | 룸 유지, 재접속 대기 타이머 시작 | `PlayerConnectionNoti(disconnected)` |
| Reconnecting | 재로그인 성공 | Playing | 스냅샷 재전송 | `GameStateNoti`(해당 유저 대상) |
| Reconnecting | 타임아웃 60s | (게임 진행) | 기권 처리, 잔존 판정 | `PlayerConnectionNoti(dropped)` |
| Result | 다시 하기 | RoomWaiting | 룸 상태 초기화, 준비 리셋 | `RoomInfoNoti` |
| Result | 방 나가기 | Lobby | `leaveRoom`, 룸 정리 | `onLeaveRoom`, `RoomInfoNoti` |

## 화면 전환 요약 (클라)

`Lobby(홈/게임선택) → CreateOrJoin(방 만들기·코드입장) → Matchmaking(대기 오버레이) → RoomWaiting(대기실) → Game(보드) → Result(결과)`

상세 화면 목록·전환도는 [client-implementation/_overview.md](client-implementation/_overview.md) 참조.
