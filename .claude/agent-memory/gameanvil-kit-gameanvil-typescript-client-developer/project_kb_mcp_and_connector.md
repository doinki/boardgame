---
name: project-kb-mcp-and-connector
description: GameAnvil TS 커넥터 도입 방식·SDK 좌표·연결 경로 함정. KB MCP는 이 서브에이전트 세션에선 끝내 미연결이었고 SDK 타입정의로 검증함
metadata:
  type: project
---

GameAnvil TypeScript 커넥터(`gameanvil-connector` 2.2.1) 도입 완료(2026-07-26, 1회차).

- **SDK 좌표**: https://static.toastoven.net/prod_gameanvil/files/v2_2/gameanvil-connector-typescript.zip (공개 CDN, HTTP 200). 공개 npm 미배포. KB `meta.downloads` 가 원래 SSOT.
- **도입 방식**: `frontend/vendor/gameanvil-connector/gameanvil-connector-typescript/` 에 벤더링. **npm(file:) 의존은 쓰지 말 것** — pnpm 이 매 실행마다 재링크(churn)해 `pnpm run` 사전 deps-check(`runDepsStatusCheck`)가 간헐 실패한다. 대신 **Vite `resolve.alias` + tsconfig `paths`** 로 `gameanvil-connector` → `dist/esm/index.js`(런타임) / `dist/types/index.d.ts`(타입) 매핑. 런타임 의존 `@rinsuki/lz4-ts` 는 프런트 직접 dep 로 추가.
- **연결 경로 함정(중요)**: `connector.connect(fullUrl)` 에 전체 URL 을 넘기면 경로 없이 그대로 써서 게이트웨이가 핸드셰이크를 RESET 한다. **host/port/useSsl 필드를 세팅하고 `connect()`(무인자) 호출**하면 커넥터가 GameAnvil 기본 WS 경로 `/gameAnvil` 을 자동으로 붙인다. 이게 정답.
- **KB MCP**: 이 서브에이전트 세션에서는 복구 후에도 ToolSearch 로 도구가 끝내 로드되지 않았다(메인 환경에선 됨 — MCP 연결은 세션별). 그래서 커넥터 API/result code/콜백은 **SDK 자체 타입정의(dist/types)로 검증**했다(추측 아님, 권위 있는 근거). 다음에도 KB 미연결이면 SDK 타입정의가 1차 근거다. [[project-web-net-architecture]] 참고.
