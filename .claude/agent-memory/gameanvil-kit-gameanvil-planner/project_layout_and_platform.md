---
name: project-layout-and-platform
description: 이 board 프로젝트의 GameAnvil 파이프라인 경로/클라 플랫폼이 기본값과 다른 점 (비자명 gotcha)
metadata:
  type: project
---

이 프로젝트(웹 보드게임 플랫폼, 첫 게임=스플렌더)의 GameAnvil 파이프라인 경로·플랫폼은 gameanvil-kit 기본값과 다르다.

- `.gameanvil/` 는 **레포 루트 `/Users/nhn/Documents/internal/board/.gameanvil/`** 에 있다. gameanvil-planner 시스템 프롬프트의 기본 경로(`board/frontend/.gameanvil/`)는 **틀렸다** — `frontend/.gameanvil/`는 비어 있음. 팀 리드가 준 경로가 정답.
- 클라이언트는 **Unity가 아니라 Web(TypeScript)** 이며, 표준 템플릿의 `client/` 대신 **기존 `frontend/` 앱**(TanStack Start + React 19 + Vite8 + Tailwind v4 + shadcn/base-ui)을 사용한다 → typescript-client 계열 에이전트가 담당(Unity 아님).
- 서버 `server/`, 서버 테스트 `server-test/` 는 신설 예정. Proto SSOT: `server/src/main/proto/protocol.proto`.

**Why:** 시스템 프롬프트의 하드코딩 경로가 실제 레이아웃과 어긋나 있어, 그대로 따르면 빈 디렉터리에 산출물을 쓰게 된다.
**How to apply:** 이 프로젝트에서 plan/req 경로는 항상 `board/.gameanvil/docs/...` 를 쓰고, 클라 작업은 Web/TS 기준으로 판단한다. 확신이 안 서면 파일시스템으로 `.gameanvil` 위치를 먼저 확인.
