# 클라이언트 구현 개요 (Web / TypeScript)

> 이 프로젝트의 클라이언트는 **Unity가 아니라 Web(TypeScript)** 이다. 기존 `frontend/` 앱을 사용한다. (표준 템플릿의 UI Toolkit/UXML/USS 지침은 해당 없음.)

## UI 시스템 / 스택

- **TanStack Start (React 19) + TanStack Router** — 파일 기반 라우팅(`src/routes/`).
- **Vite 8**, **TypeScript 6**.
- **Tailwind CSS v4** + **shadcn/ui**(style: base-lyra, `@base-ui/react` 기반) + **lucide-react** 아이콘 + **Inter variable** 폰트.
- 토스트 `sonner`, 방 코드 입력 `input-otp`/`cmdk`, 테마 `next-themes`(**다크 우선**).
- 경로 alias `@/components`, `@/lib`, `@/hooks` 등 기존 컨벤션 준수. UI 컴포넌트는 `src/components/ui`(shadcn) 재사용.
- 테스트: **Vitest + @testing-library/react (jsdom)**.
- 네트워킹: **GameAnvil TypeScript Connector + protobufjs**(회차 1에서 의존성 추가).

## 그래픽 컨셉 반영 (모던 미니멀 럭셔리)

- 다크 베이스 배경 + **금색(gold) 액센트**, 은은한 soft shadow로 깊이감. 다크 우선(라이트도 톤 유지).
- 여백 넉넉한 카드 UI. 보석 5색은 채도 있는 젬 컬러로 명확히 구분(EMERALD/SAPPHIRE/RUBY/DIAMOND/ONYX + GOLD).
- Tailwind 테마 토큰으로 색/그림자/라운드 정의(예: `--gem-*`, `--gold`, 카드 elevation). 아이콘/질감 에셋은 `public/`에 배치, 컴포넌트에서 참조.
- 컴포넌트 단위로 접근성(대비·포커스 링) 유지, 현재 턴/본인 강조는 금색 테두리·배지로 표현.

## 프로젝트 구성 (구현 단계 순서)

프로젝트 초기화 → 커넥터/proto 도입 → Network 레이어 → 메시지 리스너 → 프로토콜 검증 → 상태 store → 화면(라우트) 구현.

| 단계 | 산출물 | 비고 | 회차 |
|---|---|---|---|
| 1 | 의존성 추가(GameAnvil TS Connector, protobufjs) + `protoc` npm script | `.proto`(server SSOT) → `src/protocol/*.{js,d.ts}` 생성 파이프라인 | 1 |
| 2 | `src/net/connection.ts` — connect→authenticate→login 래퍼 | 라이프사이클 순서 강제, 게스트 닉네임 payload | 1 |
| 3 | `src/net/protocol.ts` — `registerProtocol`/`addProtocol` 등록, `PacketFactory` | 인증 응답 후 protocolId hydrate | 1 |
| 4 | `src/net/listeners.ts` — `user.setMessageCallback(descriptor, cb)` 등록(모든 Noti) | RoomInfo/GameState/TurnChanged/... → EventBus/store 반영 | 1~3 |
| 5 | `src/store/` — 세션/룸/게임 상태(store) | 서버 스냅샷을 SSOT로 반영, 로컬 규칙 판정 없음 | 1~3 |
| 6 | 매칭/룸 액션 래퍼: `createRoomByCode`, `joinRoomByCode`(namedRoom), `quickMatch`(matchRoom), `leave` | result code·`isCancel` 분기 처리 | 1 |
| 7 | 화면 라우트 구현(아래 화면 목록) | shadcn 컴포넌트 조합 | 1~3 |
| 8 | 인게임 액션 전송: `sendUser(TakeTokens/Reserve/Purchase/Discard)` | 방식 B(서버 확인) 피드백 | 2~3 |

## 화면 흐름도

```mermaid
graph LR
    lobby[screen-001-lobby] --> select[screen-002-game-select]
    select --> create[screen-003-create-room]
    select --> join[screen-004-join-by-code]
    select --> match[screen-005-matchmaking]
    create --> room[screen-006-room-waiting]
    join --> room
    match --> room
    room --> game[screen-007-game-board]
    game --> result[screen-008-result]
    result --> room
    result --> lobby
```

## 공통 모듈

| 모듈 | 역할 |
|---|---|
| `NetworkManager` (`src/net/connection.ts`) | 커넥터 연결·인증·로그인·재접속(login 결과의 joinedRoom/relogin/matching 분기) |
| `ProtocolManager` (`src/net/protocol.ts`) | proto 등록/패킷 생성 |
| `ListenerRegistry` (`src/net/listeners.ts`) | 서버 Noti 콜백 → store 반영 |
| `GameStore` (`src/store/`) | 세션/룸/게임 상태(SSOT 미러) |
| `Toast`(sonner) | 에러 코드·거부 사유 사용자 알림 |
| `ThemeProvider`(next-themes) | 다크 우선 테마 |

## 화면 목록

| 화면 ID | 이름 | 설명 | 회차 |
|---|---|---|---|
| screen-001-lobby | 로비/홈 | 닉네임 입력, 접속 상태, 플랫폼 진입 | 1 |
| screen-002-game-select | 게임 선택 | 수록 게임 카드(현재 스플렌더 1종), 확장 대비 그리드 | 1 |
| screen-003-create-room | 방 만들기 | 코드 생성·표시·공유(비공개 방) | 1 |
| screen-004-join-by-code | 코드 입장 | `input-otp`로 6자리 코드 입력 | 1 |
| screen-005-matchmaking | 빠른 매칭 대기 | 매칭 진행/취소(취소 API만 허용), 스피너 | 1 |
| screen-006-room-waiting | 대기실 | 플레이어 목록·준비 토글·호스트 시작·코드 표시 | 1 |
| screen-007-game-board | 인게임 보드 | 토큰 더미·티어별 공개 카드·귀족·플레이어 패널·예약/구매·턴 타이머 | 2(코어)·3(연출/타이머) |
| screen-008-result | 결과 | 순위·승자·최종 점수·다시 하기/나가기 | 3 |

- 확장성: 게임별 라우트/컴포넌트는 `src/routes/games/<game>/`, `src/components/games/<game>/`로 분리하고, 로비·게임선택·매칭·네트워크 레이어는 공용으로 재사용한다(스플렌더는 `games/splendor`).

## 체크리스트

- [ ] (회차1) proto codegen 파이프라인·커넥터 연결·로그인 성공, 방코드/빠른매칭으로 대기실 도달
- [ ] (회차1) `RoomInfoNoti` 반영(플레이어·준비·호스트·코드), 다크/금색 럭셔리 톤 기본 레이아웃
- [ ] (회차2) `GameStateNoti` 스냅샷 렌더(보드/토큰/카드/플레이어), 4개 액션 전송·서버 확정 반영
- [ ] (회차2) 초과 반환 UI, 예약/구매/황금·할인 표시
- [ ] (회차3) 귀족 연출·턴 타이머·결과 화면·재접속 복원·에러 토스트
