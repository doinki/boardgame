# 계약 — 핸들러 (Handlers)

> GameAnvil 2.2 매핑 규약: 핸들러는 `@GameRoomMapping`(룸 스코프) / `@GameUserMapping`(유저 스코프) / `@GameNodeMapping`(노드 스코프) 로 등록하며, 각 매핑의 `value = <ProtoMessage>.class`로 msgId가 파생된다.
> **동일 Dispatcher(Node/Room/User) 내에서 msgId는 고유해야 한다.** 같은 proto 클래스를 두 핸들러에 매핑하면 기동 시 `ExceptionInInitializerError`로 즉시 실패한다.
> 스플렌더는 룸 안에서 모든 게임 진행이 이루어지므로 **대부분 Room 스코프 핸들러**로 처리한다.

## 핸들러 매핑

| 메시지 | 핸들러 위치 | 처리 내용 | 응답/후속 |
|---|---|---|---|
| `EnterRoomReq` | Room (`@GameRoomMapping`) | 닉네임 등록/갱신 | `RoomInfoNoti` 브로드캐스트 |
| `PlayerReadyReq` | Room | 준비 상태 토글 | `RoomInfoNoti` 브로드캐스트 |
| `StartGameReq` | Room | 호스트·인원(2~4)·준비 검증 → 매칭풀 해제 → 덱/토큰 딜 | `GameStartedNoti` → `GameStateNoti` + `TurnChangedNoti` |
| `TakeTokensReq` | Room | 턴/합법성 검증 → 토큰 정산 → 초과 판정 | 성공: `GameStateNoti`(+필요 시 MustDiscard 플래그) / 실패: `ActionRejectedNoti` |
| `ReserveCardReq` | Room | 턴/예약<3 검증 → 예약 + 황금 획득 → 초과 판정 | 성공: `GameStateNoti` / 실패: `ActionRejectedNoti` |
| `PurchaseCardReq` | Room | 턴/지불 가능 검증 → 구매·보너스 갱신 → 귀족 판정 → 승리선 판정 | 성공: `GameStateNoti`(+`NobleVisitNoti`) / 실패: `ActionRejectedNoti` |
| `DiscardTokensReq` | Room | MustDiscard·요청자·수량 검증 → 반환 → 턴 진행 | 성공: `GameStateNoti` / 실패: `ActionRejectedNoti` |
| `RematchReq` | Room | 결과 상태에서 룸 초기화 | `RoomInfoNoti`(state=ROOM_WAITING) |

> `EnterRoomReq`/`PlayerReadyReq`/`RematchReq`가 유저 스코프로 더 자연스러우면 `@GameUserMapping`으로 옮길 수 있으나, 룸 상태를 변경·브로드캐스트하므로 **Room 스코프 유지 권장**. 룸 접근이 필요한 유저 핸들러는 `user.getRoom()` 등으로 룸 컨텍스트를 획득한다.

### GameAnvil 내장 콜백(핸들러 아님) — 룸/유저 라이프사이클

| 콜백 | 위치 | 처리 |
|---|---|---|
| `onCreateRoom(user, in, out)` | Room | 방 최초 생성(호스트). 방 코드/공개여부 세팅, 호스트=user, 좌석0 배정. 공개 방이면 `registerRoomMatch` |
| `onJoinRoom(user, in, out)` | Room | 입장 허용 판정. 정원(4)·상태(WAITING) 검증, 좌석 배정, 닉네임 등록 |
| `onMatchRoom` / RoomMatchMaker `onMatch` | MatchMaker | 공개·WAITING·빈 슬롯 있는 방 매칭. 없으면 신규 생성 |
| `onLeaveRoom(user)` | Room | 좌석 해제, 호스트 이탈 시 승계, 진행 중이면 연결상태 처리 |
| `onDisconnect` / `onReLogin` | User/Room | 접속 끊김·재로그인. 재접속 시 스냅샷 재전송 |

## 행동 계약 (Behavior Contract)

### 이벤트 발행 순서

**게임 시작 (`StartGameReq` 처리)**
1. 검증 통과 → 룸 상태 `ROOM_DEALING`.
2. 공개 방이면 매칭풀에서 룸 해제(더 이상 매칭 유입 없음).
3. 덱 셔플·토큰 세팅·좌석순 시작 플레이어 결정.
4. `GameStartedNoti` 브로드캐스트(클라 화면 전환 트리거).
5. 룸 상태 `ROOM_PLAYING` → `GameStateNoti`(초기 스냅샷) 브로드캐스트.
6. `TurnChangedNoti`(turn=1, 시작 플레이어) 브로드캐스트.

**턴 행동 성공 (Take/Reserve/Purchase 공통)**
1. 자원 정산·보너스/명성 갱신.
2. (Purchase 한정) 보너스 갱신 후 귀족 방문 판정 → 부여 시 `NobleVisitNoti` **먼저** 브로드캐스트.
3. 보유 토큰 > 10 → 해당 플레이어 `mustDiscard=true`, 룸 하위상태 `MUST_DISCARD`. 이 경우 **턴을 넘기지 않고** `GameStateNoti` 브로드캐스트 후 종료(다음은 `DiscardTokensReq` 대기).
4. 초과 없음 → 승리선 판정(턴 종료 시 15점↑이면 `finalRound=true`) → 다음 플레이어로 턴 이동.
5. `GameStateNoti`(갱신 스냅샷) 브로드캐스트 → 이어서 `TurnChangedNoti` 브로드캐스트.
6. 최종 라운드 종료 조건 충족 시 4~5 대신 `GameOverNoti` 브로드캐스트 후 룸 상태 `ROOM_RESULT`.

**초과 반환 (`DiscardTokensReq`)**: 검증 → 반환 → `mustDiscard=false` → (귀족/승리선 판정) → 턴 이동 → `GameStateNoti` → `TurnChangedNoti`.

> 브로드캐스트는 `IRoomContext.sendToClients(getAllUsers(), builder)` 로 수행한다. **비동기 await 이후 이터레이션이 필요하면 `getAllUsers()`(스냅샷)** 를, await 없는 즉시 전송이면 `getAllUsersUnsafe()` 를 사용한다. for-each 개별 send 금지(한 번의 `sendToClients`로 전송).

### 입력 검증 규칙

| 요청 | 검증 | 실패 코드 |
|---|---|---|
| 공통 | 요청자가 현재 턴 플레이어인가(인게임 액션) | `ERR_NOT_YOUR_TURN` |
| 공통 | 룸 상태가 요청을 허용하는가 | `ERR_INVALID_STATE` |
| `StartGameReq` | 요청자=호스트, 2~4인, 전원 준비 | `ERR_NOT_HOST` / `ERR_NOT_ENOUGH_PLAYERS` / `ERR_NOT_ALL_READY` |
| `TakeTokensReq` THREE_DIFFERENT | 서로 다른 색(≤3), 각 색 더미≥1, 황금 미포함 | `ERR_INVALID_TOKEN_SELECTION` / `ERR_BANK_INSUFFICIENT` |
| `TakeTokensReq` TWO_SAME | 단일 색, 해당 더미≥4, 황금 아님 | `ERR_TWO_SAME_NOT_ALLOWED` |
| `ReserveCardReq` | 예약<3, 대상 카드/덱 유효 | `ERR_RESERVE_LIMIT` / `ERR_CARD_NOT_FOUND` |
| `PurchaseCardReq` | 대상 유효, 할인·황금 반영 지불 가능, payment 무결성 | `ERR_CARD_NOT_FOUND` / `ERR_CANNOT_AFFORD` / `ERR_INVALID_PAYMENT` |
| `DiscardTokensReq` | mustDiscard=true & 요청자 일치, 반환 후 정확히 10개 | `ERR_INVALID_STATE` / `ERR_INVALID_DISCARD` |

- 무효 요청은 **상태를 변경하지 않고** 요청자에게 `ActionRejectedNoti`만 전송. 다른 플레이어에게 브로드캐스트하지 않는다.
- payment가 비어 있으면 오류가 아니라 서버가 표준 지불(황금 최소 사용)로 산정한다(`error-codes.md` 참조).

### 메시지 빈도 제한

- 인게임 액션은 **자기 턴에 1회**만 유효하므로 자연히 제한된다(턴이 아니면 거부).
- `PlayerReadyReq`/`EnterRoomReq`는 남용 방지를 위해 룸 상태 `ROOM_WAITING`에서만 처리, 과도 호출은 무시(최신값만 반영).
- 별도의 rate limit 타이머는 두지 않는다(턴 게이트로 충분). 턴 타이머 만료 시 서버가 기본 행동을 대행한다(회차 3).
