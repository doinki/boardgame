# 계약 — 에러 코드 (Error Codes)

> 두 계층을 구분한다.
> 1. **GameAnvil 내장 result code** — connect/auth/login/createRoom/joinRoom/matchRoom/leaveRoom 등 내장 오퍼레이션의 결과. 커넥터가 `Result.resultCode`로 전달한다(예: `MATCH_ROOM_FAIL_*`, `CREATE_ROOM_FAIL_*`, `LOGIN_FAIL_*`). 아래 표는 이를 재정의하지 않으며, 클라 처리 지침만 명시한다.
> 2. **게임 도메인 커스텀 에러 코드** — 게임 액션 거부 시 `ActionRejectedNoti.errorCode`로 전달하는 값. 아래에서 정의한다.

## 코드 체계

- `1xxx` 세션/입장(내장 result code 매핑 참고용)
- `2xxx` 대기실/시작
- `3xxx` 인게임 액션 검증
- `4xxx` 상태/기타

커스텀 코드는 `proto`에 상수(또는 enum)로도 노출하되, 값 안정성을 위해 아래 숫자를 고정한다.

## 에러 코드 목록 (커스텀 — ActionRejectedNoti)

| 코드 | 이름 | 발생 조건 | 관련 메시지 | 클라 처리 |
|---|---|---|---|---|
| 2001 | `ERR_NOT_HOST` | 호스트 아닌 유저가 시작 요청 | StartGameReq | 토스트, 시작 버튼은 호스트만 노출 |
| 2002 | `ERR_NOT_ENOUGH_PLAYERS` | 2인 미만에서 시작 | StartGameReq | 토스트("2명 이상 필요") |
| 2003 | `ERR_NOT_ALL_READY` | 전원 준비 전 시작 | StartGameReq | 토스트, 미준비 인원 하이라이트 |
| 2004 | `ERR_ROOM_FULL` | 정원(4) 초과 입장 | (onJoinRoom 거부) | 로비로, 토스트 |
| 2005 | `ERR_ROOM_NOT_JOINABLE` | 진행 중 방 입장 시도 | (onJoinRoom 거부) | 로비로, 토스트 |
| 3001 | `ERR_NOT_YOUR_TURN` | 현재 턴 아님 | 모든 인게임 액션 | 입력 잠금 유지, 마지막 스냅샷 표시 |
| 3002 | `ERR_INVALID_TOKEN_SELECTION` | 서로 다른 3색 규칙 위반(중복/황금/개수) | TakeTokensReq | 선택 초기화, 규칙 안내 |
| 3003 | `ERR_TWO_SAME_NOT_ALLOWED` | 같은 색 2개인데 더미<4 또는 다색 지정 | TakeTokensReq | 선택 초기화, 규칙 안내 |
| 3004 | `ERR_BANK_INSUFFICIENT` | 더미에 해당 색 부족 | TakeTokensReq | 선택 초기화 |
| 3005 | `ERR_RESERVE_LIMIT` | 예약 3장 초과 | ReserveCardReq | 예약 비활성화 |
| 3006 | `ERR_CARD_NOT_FOUND` | 대상 카드/덱 없음(이미 소진·잘못된 ID) | Reserve/Purchase | 스냅샷 재동기화 |
| 3007 | `ERR_CANNOT_AFFORD` | 할인·황금 반영 후에도 지불 불가 | PurchaseCardReq | 구매 버튼 비활성화, 안내 |
| 3008 | `ERR_INVALID_PAYMENT` | payment 명세가 카드 비용과 불일치(과지불/색 오류) | PurchaseCardReq | 지불 UI 재계산 |
| 3009 | `ERR_INVALID_DISCARD` | 반환 후 10개가 아니거나 미보유 토큰 반환 | DiscardTokensReq | 반환 선택 재조정 |
| 4001 | `ERR_INVALID_STATE` | 현재 룸 상태에서 허용되지 않는 요청 | 모든 요청 | 스냅샷 재동기화, 화면 상태 정정 |
| 4002 | `ERR_INTERNAL` | 서버 내부 오류(예외) | 모든 요청 | 토스트, 재시도 안내 |

## 내장 result code 클라 처리 지침 (요약)

| result code(예) | 상황 | 클라 처리 |
|---|---|---|
| `LOGIN_FAIL_*` | 로그인 실패 | 닉네임/재시도 안내, 로비 유지 |
| `CREATE_ROOM_FAIL_ALREADY_JOINED_ROOM` | 이미 방에 있음 | 현재 방으로 복귀 |
| `MATCH_ROOM_FAIL_IN_PROGRESS` | 이미 매칭 중 | 매칭 대기 UI 유지, 취소만 허용 |
| `MATCH_ROOM_FAIL_CONTENT` | 컨텐츠 거부(방 없음/조건 불일치 후 생성 실패 등) | 재시도 또는 방 만들기 유도 |
| `MATCH_ROOM_FAIL_MATCHED_ROOM_DOES_NOT_EXIST` | 매칭 직후 방 소멸 | 매칭 재시도 |
| `*TIMEOUT` / `SYSTEM_ERROR` | 타임아웃·서버 오류 | 토스트, 로비 복귀 |

> `MatchResult`는 성공·취소를 같은 콜백으로 전달하므로 클라는 반드시 `isCancel`을 먼저 확인한 뒤 `roomId`를 사용한다(취소를 방 입장으로 오인 금지).
