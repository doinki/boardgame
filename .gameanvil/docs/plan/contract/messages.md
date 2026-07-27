# 계약 — 메시지 (Messages)

> **범위 구분**
> - **GameAnvil 내장 오퍼레이션**(connect / authenticate / login / namedRoom / matchRoom / leaveRoom 등)은 커넥터·엔진이 처리하며 **커스텀 proto 메시지가 아니다.** 부가 데이터는 각 오퍼레이션의 `IPayload`(클라)↔`payload`(서버 콜백)로 전달한다.
> - 아래 목록은 **게임 도메인 커스텀 메시지**(`protocol.proto`에 정의, `sendUser/requestUser`·룸 `sendToClients`로 송수신)만 기재한다.
> - **proto 메시지는 선언 순서 = msgId index**. 신규 메시지는 **파일 끝에 append-only**로만 추가한다. 아래 순번은 `.proto` 선언 순서다.

## 메시지 목록

| # | 메시지 | 분류 | 방향 | delivery | 회차 | 설명 |
|---|---|---|---|---|---|---|
| 1 | `EnterRoomReq` | Req | C→S | 1회성 | 1 | 룸 입장 직후 닉네임 등록·룸 스냅샷 요청 (namedRoom/matchRoom payload로 대체 가능, 명시 요청용) |
| 2 | `RoomInfoNoti` | Noti | S→C | 상태변화 시 | 1 | 대기실/룸 스냅샷: 플레이어 목록·호스트·코드·공개여부·룸상태·준비상태 |
| 3 | `PlayerReadyReq` | Req | C→S | 1회성 | 1 | 준비 상태 토글 |
| 4 | `StartGameReq` | Req | C→S | 1회성 | 1(수신)/2(로직) | 호스트가 게임 시작 요청 (2~4인·전원 준비 검증) |
| 5 | `GameStartedNoti` | Noti | S→C | 1회성 | 1(전이)/2(딜) | 게임 시작 알림(대기실→인게임 화면 전환 트리거) |
| 6 | `ActionRejectedNoti` | Noti | S→C | 1회성(요청자만) | 1 | 요청 거부 통보(에러 코드·사유). 상태 불변 |
| 7 | `GameStateNoti` | Noti | S→C | 상태변화 시(턴/액션 정산마다 전체 스냅샷) | 2 | 인게임 전체 상태 스냅샷(보드·토큰·카드·귀족·플레이어별 상태·현재 턴) |
| 8 | `TakeTokensReq` | Req | C→S | 1회성 | 2 | 토큰 획득(THREE_DIFFERENT/TWO_SAME) |
| 9 | `ReserveCardReq` | Req | C→S | 1회성 | 2 | 개발 카드 예약(+황금 1) |
| 10 | `PurchaseCardReq` | Req | C→S | 1회성 | 2 | 개발 카드 구매(지불 명세 포함) |
| 11 | `DiscardTokensReq` | Req | C→S | 1회성 | 2 | 10개 초과 시 반환 |
| 12 | `TurnChangedNoti` | Noti | S→C | 상태변화 시(턴 전환마다) | 2 | 현재 턴 플레이어·턴 번호·마감 시각(경량 이벤트, 애니메이션/타이머용) |
| 13 | `NobleVisitNoti` | Noti | S→C | 이벤트 발생 시 | 3 | 귀족 방문 획득 이벤트(연출용) |
| 14 | `PlayerConnectionNoti` | Noti | S→C | 상태변화 시 | 3 | 플레이어 접속/이탈/드롭 상태 변화 |
| 15 | `GameOverNoti` | Noti | S→C | 1회성 | 3 | 게임 종료: 승자·순위·최종 점수·종료 사유 |
| 16 | `RematchReq` | Req | C→S | 1회성 | 3 | 결과 화면에서 대기실 복귀(다시 하기) |

> **delivery 해설**
> - `GameStateNoti`는 **주기 전송이 아니라 상태 변화(턴 행동 정산·턴 전환·재접속 스냅샷) 시점에만** 전체 스냅샷을 브로드캐스트한다. 클라는 자체 타이머로 상태를 폴링하지 않는다. 다만 턴 제한시간 카운트다운은 `turnDeadlineEpochMs`(절대시각)를 받아 **클라 로컬 타이머**로 표시한다(회차 3).
> - `RoomInfoNoti`도 상태 변화(입장·퇴장·준비·호스트 변경) 시에만 전송한다.
> - `ActionRejectedNoti`는 요청을 보낸 **당사자에게만** 전송한다(브로드캐스트 아님).

## 메시지 필드 스키마

> 아래는 설계 계약이다. 실제 `.proto`는 서버 개발 회차에서 이 순서대로 작성하며, 이후 회차는 파일 끝에 append 한다. 카드/보드 상세는 `GameStateNoti` 스냅샷에 포함된다.

### 공용 서브 메시지

```proto
// 색별 토큰 수량 맵을 표현하는 반복 필드 원소
message TokenAmount {
  GemColor color  = 1;   // 색
  int32    amount = 2;   // 개수
}

message PlayerPublic {
  int64  userId       = 1;   // GameAnvil userId
  string nickname     = 2;   // 1~16자
  int32  seat         = 3;   // 좌석 순번(0-base, 턴 순서)
  bool   isHost       = 4;
  bool   isReady      = 5;   // 대기실 준비 여부
  PlayerConn conn     = 6;   // 접속 상태
  int32  prestige     = 7;   // 명성 점수
  repeated TokenAmount tokens   = 8;   // 보유 토큰(황금 포함)
  repeated TokenAmount bonuses  = 9;   // 색별 보너스(구매 카드 색 누적) — 할인에 사용
  repeated int32 ownedCardIds   = 10;  // 구매 확정 카드 ID
  repeated int32 reservedCardIds= 11;  // 예약 카드 ID (본인에게만 실제 ID, 타인에겐 마스킹 가능)
  repeated int32 nobleIds       = 12;  // 획득 귀족 ID
  bool   mustDiscard  = 13;  // MUST_DISCARD 대상 여부
}

message CardView {
  int32   cardId    = 1;
  Tier    tier      = 2;
  GemColor bonus    = 3;   // 제공 보너스 색
  int32   prestige  = 4;   // 명성(0~5)
  repeated TokenAmount cost = 5;  // 구매 비용(색별)
}

message NobleView {
  int32 nobleId   = 1;
  int32 prestige  = 2;   // 항상 3
  repeated TokenAmount requirement = 3;  // 색별 요구 보너스 수
}
```

### EnterRoomReq
```proto
message EnterRoomReq {
  string nickname = 1;   // 게스트 닉네임(1~16자). namedRoom/matchRoom payload에 실어도 됨
}
```

### RoomInfoNoti
```proto
message RoomInfoNoti {
  int64  roomId    = 1;
  string roomCode  = 2;   // 6자리(비공개 방). 공개 방도 표시용 코드 부여
  bool   isPublic  = 3;   // 빠른매칭으로 생성된 공개 방 여부
  RoomState state  = 4;
  int64  hostUserId= 5;
  int32  maxPlayers= 6;   // 4 고정(스플렌더 상한)
  repeated PlayerPublic players = 7;  // 좌석 순
}
```

### PlayerReadyReq
```proto
message PlayerReadyReq { bool ready = 1; }
```

### StartGameReq
```proto
message StartGameReq {}   // 호스트만 유효. 인원/준비 검증은 서버
```

### GameStartedNoti
```proto
message GameStartedNoti {
  int64 roomId       = 1;
  int32 playerCount  = 2;
  repeated int64 seatOrder = 3;  // 좌석순 userId (턴 순서)
}
```

### ActionRejectedNoti
```proto
message ActionRejectedNoti {
  int32  errorCode  = 1;   // error-codes.md
  string reason     = 2;   // 사람 읽는 사유(디버그/토스트)
  string reqName    = 3;   // 거부된 요청 메시지명(예: "PurchaseCardReq")
}
```

### GameStateNoti  (전체 스냅샷)
```proto
message GameStateNoti {
  int64  roomId              = 1;
  RoomState state            = 2;
  int32  turnNumber          = 3;
  int64  currentTurnUserId   = 4;
  int64  turnDeadlineEpochMs = 5;   // 0이면 제한 없음
  bool   finalRound          = 6;   // 15점 도달로 마지막 라운드 진행 중
  repeated TokenAmount bank  = 7;   // 공용 토큰 더미(황금 포함)
  repeated CardView boardCards = 8; // 공개 개발 카드(티어별 4장)
  repeated int32 deckCounts  = 9;   // [티어1, 티어2, 티어3] 잔여 덱 수
  repeated NobleView nobles  = 10;  // 공개 귀족
  repeated PlayerPublic players = 11;
}
```

### TakeTokensReq
```proto
message TakeTokensReq {
  TakeMode mode = 1;
  repeated GemColor colors = 2;  // THREE_DIFFERENT: 서로 다른 색들 / TWO_SAME: 같은 색 1개(2개 획득)
}
```

### ReserveCardReq
```proto
message ReserveCardReq {
  CardSource source = 1;  // BOARD(공개 카드) 또는 덱 상단
  int32 cardId      = 2;  // BOARD일 때 대상 카드
  Tier  deckTier    = 3;  // 덱 상단 예약일 때 티어(cardId=0)
}
```

### PurchaseCardReq
```proto
message PurchaseCardReq {
  CardSource source = 1;   // BOARD 또는 RESERVED
  int32 cardId      = 2;
  repeated TokenAmount payment = 3;  // 색별 지불(황금 포함). 비우면 서버가 표준 지불(황금 최소)로 산정
}
```

### DiscardTokensReq
```proto
message DiscardTokensReq {
  repeated TokenAmount tokens = 1;  // 반환할 토큰(합계 = 초과분)
}
```

### TurnChangedNoti
```proto
message TurnChangedNoti {
  int32 turnNumber          = 1;
  int64 currentTurnUserId   = 2;
  int64 turnDeadlineEpochMs = 3;
  bool  finalRound          = 4;
}
```

### NobleVisitNoti
```proto
message NobleVisitNoti {
  int64 userId  = 1;
  int32 nobleId = 2;
}
```

### PlayerConnectionNoti
```proto
message PlayerConnectionNoti {
  int64 userId       = 1;
  PlayerConn conn    = 2;
  int64 reconnectDeadlineEpochMs = 3;  // DISCONNECTED일 때 재접속 마감시각
}
```

### GameOverNoti
```proto
message GameOverNoti {
  repeated ResultRow ranking = 1;  // 순위 정렬
  string reason = 2;               // "PRESTIGE_15" / "OPPONENTS_LEFT" 등
}
message ResultRow {
  int64  userId    = 1;
  string nickname  = 2;
  int32  rank      = 3;   // 1=승, 공동승은 동일 rank
  int32  prestige  = 4;
  int32  ownedCards= 5;   // 동점 타이브레이크 표시
  bool   isWinner  = 6;
}
```

### RematchReq
```proto
message RematchReq {}   // 결과 화면에서 대기실 복귀 요청
```
