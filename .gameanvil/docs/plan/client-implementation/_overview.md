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

## 그래픽 컨셉 반영 (포켓몬 테마 — 전면 전환)

> 규칙·기준의 SSOT는 **[../art-direction.md](../art-direction.md)** 다. 아래는 구현 관점 요약이며, 충돌 시 art-direction.md가 우선한다.
> ⚠️ **제3자 IP 포함 · 내부·개인용 한정 · 공개 배포 금지** (art-direction.md §0).

- **테마 전환**: 이전 "모던 미니멀 럭셔리(다크 + 전역 금색 액센트)"는 폐기. 카드 삽화·귀족·배경·배지 스타일을 포켓몬 톤으로 전환한다. **황금 토큰의 금색만 게임 구성물로서 유지**한다. 다크 우선은 그대로.
- **표현 레이어 한정**: 매핑은 클라 전용이며 `cardId` / `nobleId` 로 `pokemon-mapping.gen.ts` 를 조회한다. **서버·proto·엔진·스토어 무변경**(서버는 포켓몬의 존재를 모른다). 카드 비용/보너스/명성·귀족 요구 조건은 검수 확정값이라 손대지 않는다.
- **색 판독 유지**: 젬 5색 구분은 계속 **젬 색 + 형태/심볼**이 담당한다(`--gem-*` 토큰 유지). 포켓몬 삽화는 보조 정보이며 색 판별의 유일 근거가 되면 안 된다(색각 이상 대응).
- **폴백 필수**: 이미지 누락·로드 실패 시 기존 인라인 SVG `CardGemArt`로 폴백하며 플레이에 지장이 없어야 한다. 이미지 디렉터리를 비운 상태에서도 보드가 정상 렌더되어야 한다.
- **layout shift 0**: 삽화·이름·배경은 #1에서 확정한 `@container` + `cqw` 치수 체계(비용 2행 예약 · 액션 슬롯 예약)를 침범하지 않는다. 이미지 로드 전/후 배지 y 좌표 변화 **0.00px**.
- **에셋·매핑 (생성 완료)**: 매핑은 **`frontend/src/games/splendor/pokemon-mapping.gen.ts`**(`CARD_POKEMON` / `NOBLE_POKEMON` / `GEM_TYPE_THEME` / `GOLD_THEME` + `cardPokemon()` / `noblePokemon()`, 커밋 대상). 이미지는 `frontend/public/pokemon/art/NNN.png` · `sprite/NNN.png`(미커밋). 취득·재생성은 `pnpm gen:pokemon` 1회 실행이며 **빌드·테스트의 필수 선행 조건이 되면 안 된다**(네트워크 없이 빌드·테스트 통과). 고지는 `public/pokemon/ATTRIBUTION.md`.
- **art vs sprite 용도 구분**: 큰 자리는 **`art`**(475px, 평균 137KB — 카드 삽화·귀족 타일·배경), 작은 자리는 **`sprite`**(96px, 평균 0.8KB — **예약 카드 가로 칩**·토큰/뱅크 스트립·패널 보너스 카운트). `sprite`를 96px 넘게 확대하지 않고, 픽셀로 보일 자리는 `image-rendering: pixelated` 를 명시한다. 보드 1화면 전송량 **≤ 3MB**(lazy + `decoding="async"` + 치수 힌트).
- **티어 = 진화 단계**: 카드 삽화는 T1 기본형 → T2 중간형 → T3 최종형이 한 계열로 읽히도록 배정돼 있다(`stage == tier` 보장). UI가 이 관계를 깨는 표현(티어 무관 랜덤 삽화 등)을 하면 안 된다.
- **배경은 기존 테이블 펠트 레이어를 대체·병합**한다(새 레이어 추가 금지): 펠트 z0 → 포켓몬 실루엣 z1 → 스크림 z2.
- **적용 범위 = 스플렌더 게임 화면 한정 (사용자 확정 2026-07-30)**: **006 대기실·007 보드·008 결과는 전면 포켓몬**, **플랫폼 공용 화면(001 로비·002 게임선택·003~005 매칭)과 공용 셸 `__root` 은 중립 다크 유지**. 로비에서는 스플렌더 게임 카드/엠블럼에만 포켓몬을 노출한다. 근거 = 플랫폼 확장성.
- **포켓몬 이름은 화면에 표시하지 않는다 (사용자 확정)**: 카드·귀족·칩에 이름 텍스트 없음(삽화만). **단 `alt`/`aria-label` 에 `nameKo` 를 반드시 넣는다** — 화면 텍스트는 없어도 스크린리더로 카드를 식별할 수 있어야 한다.

## 화면 007 레이아웃 정의 — 테이블 뷰

> 인도 후 개선 #6에서 사용자가 선택한 방향. **실물 보드게임을 위에서 내려다보는 배치**로, 상대는 위 · 나는 아래.
> 아트(삽화·배경)는 이 레이아웃 위계에 **종속**된다. 레이아웃이 먼저 확정되고 아트가 그 위에 얹힌다.

행 구조(위→아래). 전체는 `100dvh` 높이 체인 + 축소 경계마다 `min-h-0`:

| 행 | 내용 | 높이 정책 |
|---|---|---|
| 헤더 | 방 코드·나가기·연결 상태 | 고정 |
| 상대 패널 | 상대 플레이어 카드(보너스·토큰·명성·예약 수), 턴 주체 액티브 강조 | 고정 |
| 공동 목표 라인 | **귀족 타일 가로 배치**(상단 공동 목표) + 턴 정보 + 턴 타이머 | 고정 |
| **카드 그리드** | 3티어 × 4장. **남는 세로 높이를 전부 흡수**하고 티어 간 균등 배분·최대 확대 | `flex-1 min-h-0` |
| 뱅크 스트립 | **토큰 뱅크 가로 스트립**(집어오는 동작 은유) + 내 예약 카드(**가로 칩** — 아트 통합 시 `sprite` 소형 삽화) | 고정 |
| 내 패널 + 액션 바 | 내 보너스·토큰·명성 + 액션 버튼 | 고정. **오버레이 금지 — 레이아웃 행으로 편입**, 버튼 비활성 시에도 높이 예약 |

**제약**
- 액션 바는 절대 오버레이가 되어서는 안 된다(#6의 근본 원인: T1 행 버튼 클리핑). **잘려서 무스크롤 = 실패**로 판정한다.
- 초광폭에서는 `max-width` 로 균형을 잡되 **세로 빈 여백 재발 금지**(하단 여백 ≤ 패딩).
- 턴 인지(#2)는 이 재구성에 통합: 턴 주체 패널 액티브 강조 / 비턴 톤다운, 잔여 초 상시 표시(`tabular-nums` 고정 폭·고정 높이), 임계 구간은 색 + 형태 + 숫자로 이중 표현. 표시 전용이며 **클라가 마감을 판정하지 않는다**(서버 `turnDeadline` 기준).
- 아트 레이어는 z0~z2(배경)에만 존재하고 `pointer-events: none` · `aria-hidden`, 문서 흐름 밖이라 위 높이 체인에 개입하지 않는다. 정보 요소(z3~z6)는 항상 불투명 서피스 위. 상세 위계·대비 기준은 art-direction.md §5.
- 검증 해상도: 1280×800 / 1440×900 / 1920×1080 / 2000×1250 / 2560×1440 × (스크롤 0 · 하단 여백 ≤ 패딩 · T1 버튼 온전 · 액션바 전환 시 불변 · 턴 4상태 동일). **브라우저 MCP 가용 시 스크린샷 필수.**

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
| screen-007-game-board | 인게임 보드 | **테이블 뷰**(상대 위/나 아래): 상대 패널 · 귀족 공동목표 라인 + 턴/타이머 · 카드 그리드(높이 흡수) · 토큰 뱅크 가로 스트립 + 내 예약 · 내 패널 + 액션 바. 상세는 위 "화면 007 레이아웃 정의" | 2(코어)·3(연출/타이머)·인도 후 #6 재구성·#7 포켓몬 테마 |
| screen-008-result | 결과 | 순위·승자·최종 점수·다시 하기/나가기 | 3 |

- 확장성: 게임별 라우트/컴포넌트는 `src/routes/games/<game>/`, `src/components/games/<game>/`로 분리하고, 로비·게임선택·매칭·네트워크 레이어는 공용으로 재사용한다(스플렌더는 `games/splendor`).

## 체크리스트

- [ ] (회차1) proto codegen 파이프라인·커넥터 연결·로그인 성공, 방코드/빠른매칭으로 대기실 도달
- [ ] (회차1) `RoomInfoNoti` 반영(플레이어·준비·호스트·코드), 다크 톤 기본 레이아웃
- [ ] (회차2) `GameStateNoti` 스냅샷 렌더(보드/토큰/카드/플레이어), 4개 액션 전송·서버 확정 반영
- [ ] (회차2) 초과 반환 UI, 예약/구매/황금·할인 표시
- [ ] (회차3) 귀족 연출·턴 타이머·결과 화면·재접속 복원·에러 토스트
- [ ] (인도 후 #6) 007 테이블 뷰 재구성 — 5해상도 스크롤 0 · T1 버튼 온전 · 액션바 레이아웃 편입 (#2 턴 인지 통합)
- [ ] (인도 후 #7) 포켓몬 테마 — 에셋 벤더링 + 매핑 생성(완료), 카드/귀족 삽화, 배경, 폴백. 검수 기준은 [../art-direction.md](../art-direction.md) §7
