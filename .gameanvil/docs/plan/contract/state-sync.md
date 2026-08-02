# 계약 — 상태 동기화 (State Sync)

> **원칙**: 서버가 유일한 상태 소유자(SSOT). 클라이언트는 서버가 보낸 `GameStateNoti` 스냅샷으로 렌더링하며, 로컬에서 게임 규칙을 판정하지 않는다. 스플렌더의 전체 상태(토큰·공개 카드 12장·귀족 3~5장·플레이어 2~4명)는 작으므로 **매 상태 변화마다 전체 스냅샷을 브로드캐스트**하는 방식을 채택한다(델타 동기화 불필요).

## 상태 전이 다이어그램

### 플레이어 상태 전이 (클라 관점)

| 상태 | 진입 | 허용되는 클라 액션 |
|---|---|---|
| `IN_LOBBY` | 로그인 성공 | 방 만들기, 코드 입장, 빠른 매칭 |
| `MATCHING` | 빠른 매칭 요청 | 매칭 취소만 (그 외 API 잠금) |
| `IN_ROOM_WAITING` | 룸 입장 | 준비 토글, (호스트) 시작, 나가기 |
| `IN_GAME_MY_TURN` | 내 턴 시작 | 4개 턴 행동 중 1개, (초과 시) 반환 |
| `IN_GAME_OTHERS_TURN` | 타인 턴 | 관전(입력 잠금), 상태 표시 |
| `IN_RESULT` | GameOverNoti | 다시 하기, 나가기 |

> **매칭 진행 중 API 잠금**: 커넥터는 매칭 중 취소 API 외 호출을 즉시 예외로 막는다. 클라는 매칭 상태에서 취소 버튼만 활성화한다.

### 게임 상태 전이 (서버 판정 → Noti)

`ROOM_WAITING → ROOM_DEALING → ROOM_PLAYING ↔ (MUST_DISCARD) → (ROOM_FINISHING) → ROOM_RESULT`

- 각 전이는 서버가 판정하고 클라는 `RoomInfoNoti`/`GameStartedNoti`/`GameStateNoti`/`TurnChangedNoti`/`GameOverNoti`를 받아 화면을 전환한다.
- **룸 입장 직후 클라 store 초기값**: `state=ROOM_WAITING`, `players=[]`(RoomInfoNoti 수신 전 빈 상태), `bank/boardCards/nobles=[]`, `currentTurnUserId=0`, `myTurn=false`. 첫 `RoomInfoNoti` 수신 시 대기실 렌더 시작.

## 재접속 프로토콜

- 클라는 끊김 감지 시 `connect → authenticate → login` 재수행. 로그인 응답의 `isJoinedRoom=true`(및 `roomId>0`)이면 서버가 룸을 유지 중임을 의미하므로 **로비가 아니라 진행 중 화면으로 복원**한다(로그인 결과의 relogin/joinedRoom/matching 플래그 분기 필수).
- 서버는 재로그인 유저에게 **현재 상태 스냅샷을 재전송**한다:
  - 대기실 단계: `RoomInfoNoti`(플레이어·준비·호스트·코드).
  - 인게임 단계: `GameStateNoti`(전체 보드·전 플레이어 공개 상태 + 본인의 예약 카드 실제 ID) + `TurnChangedNoti`.
- **재전송 스코프**: 스냅샷은 재접속 당사자에게만 보낸다(전체 브로드캐스트 아님). 나머지 유저에겐 `PlayerConnectionNoti(conn=CONNECTED)`로 복귀만 통지.
- 재접속 타임아웃 60초 초과 시 `PlayerConnectionNoti(conn=DROPPED)` 브로드캐스트, 서버가 해당 플레이어 턴을 기본 행동으로 대행(회차 3).

## 액션 피드백 정책

- **방식 B(서버 확인 후 표시)를 기본**으로 한다. 인게임 액션은 낙관적 예측(방식 A) 없이 서버의 `GameStateNoti`를 받아 상태를 갱신한다 — 규칙 판정이 서버 권위이므로 예측/롤백보다 서버 확정이 안전하고 단순하다.
- 즉시성이 중요한 **입력 피드백(버튼 눌림·선택 하이라이트)**만 로컬에서 즉시 표현하되, 실제 자원 변화는 스냅샷 반영 시점에 렌더한다.

| 액션 | 피드백 방식 | 비고 |
|---|---|---|
| 토큰 선택(클릭) | A (로컬) | 선택 하이라이트만. 확정은 서버 |
| 토큰 획득 결과 | B | `GameStateNoti`로 더미/보유 갱신 |
| 카드 예약/구매 | B | 스냅샷으로 카드 이동·명성·보너스 갱신 |
| 초과 반환 선택 | A (로컬) | 반환 후보 표시, 확정은 서버 |
| 귀족 방문 | B | `NobleVisitNoti` 연출 후 스냅샷 확정 |
| 턴 전환/타이머 | B(+로컬 타이머) | `TurnChangedNoti`의 `turnDeadlineEpochMs` 절대시각으로 로컬 카운트다운 |
| 요청 거부 | B | `ActionRejectedNoti` → 토스트 + 선택 초기화 |

## 룸 입장 snapshot

- 신규 입장자에게 기존 멤버 정보를 전달하는 계약은 `RoomInfoNoti.players`(전체 플레이어 목록)로 충족한다. `onJoinRoom` 처리 완료 후 **전체 룸에** 갱신된 `RoomInfoNoti`를 브로드캐스트하면, 신규 입장자도 자신과 기존 멤버를 함께 받는다.
- 인게임 중 재접속자에게는 `GameStateNoti.players`가 동일 역할(전 플레이어 공개 상태)을 한다.

## 서버 push 채널 스코프

- 게임 진행 push(`GameStateNoti` 등)는 **룸 컨텍스트에서 `sendToClients(getAllUsers()/getAllUsersUnsafe(), ...)`** 로 전송한다(룸 스코프 브로드캐스트).
- 유저 개별 push(`ActionRejectedNoti`, 재접속 스냅샷)는 **해당 유저의 user-context send**로 전송한다.
- **클라 리스너 등록 위치**: 게임 도메인 메시지 콜백은 `GameAnvilUser.setMessageCallback(descriptor, cb)` 에 등록한다(유저 세션으로 수신). 인증/커넥션 레벨 메시지가 필요하면 `GameAnvilConnector.setMessageCallback` 사용. 스플렌더의 모든 커스텀 Noti는 **user 레벨 리스너**로 수신한다.
- **주의**: `getAllUsersUnsafe()` 반환 컬렉션은 비동기 await 경계를 넘겨 재사용하지 말 것(퇴장/입장으로 무효화). await가 뒤따르면 `getAllUsers()` 스냅샷 사용.

## 좌표계·카메라·입력 원점

> 스플렌더는 2D 카드/토큰 보드로, 픽셀 좌표계/카메라 개념이 없다. 웹 DOM 레이아웃으로 렌더한다.

| 항목 | 값 | 비고 |
|------|-----|------|
| 렌더 방식 | 반응형 DOM 레이아웃(그리드/플렉스), 논리적 좌석 배치 | canvas/카메라 없음 |
| 입력 원점 | 논리 엔티티 클릭(토큰 색·카드 ID·귀족 ID) | 좌표가 아닌 ID 기반 |
| 좌석 배치 | **테이블 뷰**: 본인=하단 고정, 상대는 좌석 순서대로 상단 배치 | 상세는 [client-implementation/_overview.md](../client-implementation/_overview.md) "화면 007 레이아웃 정의" |
| 자기 플레이어 식별 | 본인 패널 하단 고정 + "YOU" 라벨 + 강조 테두리(테마 액센트 색) | `currentTurnUserId==myUserId`면 "내 턴" 배지. 턴 주체는 패널 액티브 강조/비턴 톤다운 |
