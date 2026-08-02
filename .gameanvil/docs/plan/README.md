# 웹 보드게임 플랫폼 — 스플렌더 (Splendor)

여러 보드게임을 담는 **웹 보드게임 플랫폼**과 그 첫 수록작 **스플렌더(2~4인)**의 설계 산출물 진입점. 플랫폼(로비·게임 선택·매칭)은 재사용 가능하게 설계하고, 이번 범위의 1차 목표는 스플렌더 완성이다.

## 개요

- **장르/핵심 메카닉**: 턴제 카드/토큰 수집(엔진 빌딩). 보석 토큰으로 개발 카드를 사고 보너스를 누적해 명성 15점에 먼저 도달.
- **한 줄 설계 방향**: 게임 로직은 **GameAnvil 서버 권위(server-authoritative)**로 처리하고, 웹 클라이언트는 렌더링·입력·상태표시만 담당한다. 매칭은 **방 코드(비공개) + 빠른 매칭(공개)** 둘 다 지원한다.
- **확장성**: 게임을 모듈처럼 추가할 수 있도록, 서버는 게임별 GameAnvil 서비스(serviceName)로 분리하고, 클라는 게임별 라우트·컴포넌트로 분리하며 공용 로비·매칭·네트워크 레이어를 재사용한다.
- **그래픽 컨셉**: **포켓몬 테마(전면 전환)** — 개발 카드 삽화·귀족(1·2세대 전설 10마리)·토큰 타입·배경까지 포켓몬 톤. 포켓몬은 **순수 표현 레이어**로 규칙·카드 데이터에 영향이 없다. ⚠️ **제3자 IP 포함 · 내부·개인용 한정 · 공개 배포 금지** → [art-direction.md](art-direction.md)

## 설계 문서 목차

- 기획
  - [game-rules.md](game-rules.md) — 게임 규칙·상태 모델·턴 행동·승패 판정 (서버 권위)
  - [game-flow.md](game-flow.md) — 세션/인게임/연결 상태 머신·상태 전이·화면 전환
  - [art-direction.md](art-direction.md) — **그래픽/아트 SSOT (포켓몬 테마)**: 젬 색↔타입 매핑·티어 배정 규칙·귀족 전설 확정표·배경/가독성 기준·에셋 규격·IP 고지
- 계약 (`contract/`)
  - [messages.md](contract/messages.md) — 메시지 목록·필드 스키마·delivery 패턴
  - [handlers.md](contract/handlers.md) — 핸들러 매핑·행동 계약·발행 순서·검증 규칙
  - [constants.md](contract/constants.md) — Proto Identity·서비스 식별자·디렉토리·단위·공유 Enum (SSOT)
  - [error-codes.md](contract/error-codes.md) — 게임 액션 에러 코드 정의
  - [state-sync.md](contract/state-sync.md) — 상태 동기화·재접속·액션 피드백 정책·룸 snapshot
- 구현 계획
  - [server-implementation/_overview.md](server-implementation/_overview.md) — GameAnvil 서버 클래스·핸들러 계획
  - [client-implementation/_overview.md](client-implementation/_overview.md) — Web(TypeScript) 클라이언트 화면·모듈 계획
- 메타
  - [milestones.md](milestones.md) — 점진적 개발 회차 분할 (제안)
  - `server/src/main/proto/protocol.proto` — Proto SSOT (회차별 append-only 확장)

## 동시 접속 규모

- 초기 목표는 소규모(내부 시연/테스트 수준). 룸당 2~4인, 동시 수십~수백 세션을 상정.
- 룸은 GameAnvil Fiber-per-Room으로 격리되어 룸 단위로 수평 확장 가능. 대규모 트래픽 튜닝은 범위 외.

## 기술 스택

- **서버**: GameAnvil 2.2 (Java, JDK 25), Gradle. server-authoritative 게임 로직.
- **클라이언트**: **Web (TypeScript)** — 기존 `frontend/` 사용.
  - TanStack Start (React 19) + TanStack Router, Vite 8, TypeScript 6
  - Tailwind CSS v4, shadcn/ui(base-lyra, `@base-ui/react` 기반), lucide-react, Inter variable
  - 토스트 `sonner`, 코드 입력 `input-otp`/`cmdk`, 테마 `next-themes`(다크 우선)
  - 네트워킹: GameAnvil TypeScript Connector + protobufjs (회차 1에서 도입)
  - 테스트: Vitest + @testing-library/react (jsdom)
- **서버 테스트**: GameHammer 2.2 (Java) — `server-test/`.

## 디렉토리 (SSOT는 [contract/constants.md](contract/constants.md))

- 게임 루트: `/Users/nhn/Documents/internal/board` (실행 cwd)
- 서버: `server/` (신설, build.gradle 위치)
- 클라: `frontend/` (기존 웹 앱 — 표준 템플릿의 `client/` 대신 기존 폴더 사용)
- 서버 테스트: `server-test/`

## 빌드·실행

- 서버: `cd server && ./gradlew build` → `./gradlew run` (GameAnvilConfig.json 기반 기동). 상세는 서버 구현 계획 참조.
- 클라: `cd frontend && pnpm dev` (Vite dev, 포트 3000). 빌드 `pnpm build`, 테스트 `pnpm test`, 타입체크 `pnpm typecheck`.
- 프로토콜: `server/src/main/proto/protocol.proto`를 SSOT로 삼아 서버(Java)·클라(TS)·테스트가 동일 정의를 공유한다. **메시지는 선언 순서가 msgId index이므로 append-only로만 확장**한다.
