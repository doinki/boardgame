# 계약 — 상수 (Constants)

## Proto Identity (SSOT)

- **protoPackage**:       `boardgame.splendor`
- **javaPackage**:        `com.nhn.boardgame.splendor.protocol`  (`.proto`의 `option java_package`)
- **javaOuterClassname**: `SplendorProtocol`                    (`.proto`의 `option java_outer_classname`)
- 적용 범위: server / client / test 모두 동일 `.proto` (server SSOT) 를 컴파일해 사용.

> `.proto` 상단 선언 예:
> ```proto
> syntax = "proto3";
> package boardgame.splendor;
> option java_package = "com.nhn.boardgame.splendor.protocol";
> option java_outer_classname = "SplendorProtocol";
> ```

## 서비스 식별자 (SSOT — 클라 로그인 · 서버 @어노테이션 · GameAnvilConfig.json 이 글자 그대로 일치해야 함)

| 항목 | 값 | 일치시켜야 하는 곳 |
|------|----|----|
| serviceName | `SplendorGame` | 클라 `new GameAnvilUser(connector, "SplendorGame", subId)` · 서버 `@GameAnvilGameNode/@GameAnvilUser/@GameAnvilRoom(gameServiceName="SplendorGame")` · Config `game[].serviceName` |
| userType | `SplendorUser` | 클라 `login("SplendorUser", channelId, payload)` · 서버 `@GameAnvilUser(gameType="SplendorUser")` |
| roomType | `SplendorRoom` | 클라 `namedRoom/matchRoom(roomType="SplendorRoom", ...)` · 서버 `@GameAnvilRoom(gameType="SplendorRoom")` |
| channelId | `""` (빈 문자열, 채널 미사용) | 클라 `login(..., channelId="")` · Config `game[].channelIDs=[""]` |
| matchingGroup | `SplendorPublic` | 클라 빠른매칭 `matchRoom(..., matchingGroup="SplendorPublic", ...)` · 서버 매치메이커 |
| matchingUserCategory | `""` (USER_CATEGORY_DEFAULT) | 클라 `matchRoom(..., matchingUserCategory="")` · 서버 RoomMatchMaker 기본 카테고리 |

> 이 표의 문자열이 한 곳이라도 어긋나면 로그인/입장/매칭이 조용히 실패한다(채널 mismatch 가 가장 흔함).
> 채널을 쓰지 않으므로 클라 `channelId` 와 Config `game[].channelIDs` 를 **모두 빈 문자열("")로 통일**한다.
> **subId 범위 규칙**: 클라 `GameAnvilUser` 의 `subId` 는 반드시 [1, 127]. 단일 게임 클라는 `subId=1` 고정으로 충분.

### 매칭 모드 매핑 (설계 결정)

| 모드 | 클라 호출 | 서버 콜백 | 룸 등록 |
|---|---|---|---|
| 방 코드(비공개) | `namedRoom("SplendorRoom", <6자리코드>, isParty=false, payload{nickname})` | 첫 입장자 `onCreateRoom`(호스트), 이후 `onJoinRoom` | 매칭풀에 **등록 안 함** |
| 빠른 매칭(공개) | `matchRoom(isCreateRoomIfNotJoinRoom=true, isMoveRoomIfJoinedRoom=false, "SplendorRoom", "SplendorPublic", "", payload{nickname})` | 없으면 `onCreateRoom`, 있으면 `onJoinRoom` | `registerRoomMatch` 로 등록, 시작/만석 시 해제 |

## 디렉토리 표준 (SSOT)

- 게임 루트:   `/Users/nhn/Documents/internal/board`  (= 실행 cwd)
- serverDir:   `server/`        ← build.gradle 위치
- 클라:        `frontend/`      ← 기존 웹 앱 (표준 `client/` 대신 기존 폴더 사용)
- 테스트:      `server-test/`   ← GameHammer 프로젝트
- Proto SSOT:  `server/src/main/proto/protocol.proto`

## 단위 표준

| 차원 | proto 타입 | 단위 | 범위/정밀도 | 비고 |
|------|-----------|------|------------|------|
| 명성 포인트 | `int32` | 점 | 0~약30 | 승리선 15 |
| 토큰 수량 | `int32` | 개 | 0~7 (색별 더미) / 플레이어 보유 0~10(+황금) | 보유 상한 10(황금 포함) |
| 카드/귀족 ID | `int32` | 식별자 | 양의 정수 | 정적 카드 세트 인덱스 |
| 티어 | `int32` (enum `Tier`) | 레벨 | 1~3 | |
| 색상 | enum `GemColor` | - | 6종(황금 포함) | 아래 Enum |
| 타임스탬프 | `int64` | epoch millis (UTC) | - | 턴 마감 `turnDeadlineEpochMs` |
| 턴 번호 | `int32` | 턴 | 1~ | 전체 진행 턴 카운터 |
| 방 코드 | `string` | - | 6자 대문자+숫자 | 예: `A1B2C3` |
| 닉네임 | `string` | - | 1~16자 | 게스트 |

## 공유 상수 / Enum

`.proto` 및 서버·클라 공유 정의 (선언 순서 고정):

```proto
enum GemColor {
  GEM_UNKNOWN  = 0;
  EMERALD      = 1;  // 초록
  SAPPHIRE     = 2;  // 파랑
  RUBY         = 3;  // 빨강
  DIAMOND      = 4;  // 흰색
  ONYX         = 5;  // 검정
  GOLD         = 6;  // 황금(조커) — 토큰 획득 액션 대상 아님
}

enum Tier { TIER_UNKNOWN = 0; TIER_1 = 1; TIER_2 = 2; TIER_3 = 3; }

enum TakeMode { TAKE_UNKNOWN = 0; THREE_DIFFERENT = 1; TWO_SAME = 2; }

enum CardSource { SRC_UNKNOWN = 0; BOARD = 1; RESERVED = 2; }

enum RoomState { ROOM_WAITING = 0; ROOM_DEALING = 1; ROOM_PLAYING = 2; ROOM_FINISHING = 3; ROOM_RESULT = 4; }

enum PlayerConn { CONN_CONNECTED = 0; CONN_DISCONNECTED = 1; CONN_DROPPED = 2; }
```

- 인원별 토큰 초기 수(서버 상수): 2인=각 색 4, 3인=5, 4인=7, 황금 항상 5.
- 공개 카드 슬롯: 티어별 4장. 귀족 공개 수: 인원 + 1.
- 보유 토큰 상한: 10 (초과 시 `MUST_DISCARD`). 예약 상한: 3장. 승리선: 명성 15.
- 턴 제한시간: 기본 60,000 ms (회차 3에서 적용). 재접속 타임아웃: 60,000 ms.
