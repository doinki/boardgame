---
name: reference-frontend-toolchain
description: frontend 웹 클라 툴체인·codegen·검증 게이트 위치
metadata:
  type: reference
---

`frontend/` 웹 클라이언트 (패키지 매니저 **pnpm**, sandbox에선 network 필요 시 `dangerouslyDisableSandbox`):
- 스택: TanStack Start(React 19, **SSR**) + TanStack Router(파일 기반 `src/routes/`, `routeTree.gen.ts`는 vite dev/build가 재생성) + Vite 8 + Tailwind v4 + shadcn(base-lyra/base-ui) + next-themes(다크 우선) + sonner.
- proto codegen: `pnpm gen:proto` (`scripts/gen-proto.mjs`) → **커넥터 호환 포맷**: pbjs(`--force-message --no-verify --no-convert --no-delimited -t static-module --wrap es6`) + 커넥터 `bin/insertCode.js`(FileDescriptor/MessageDescriptor/index 주입) + pbts → `src/net/protocol/splendor.{js,d.ts}`. **protobufjs/protobufjs-cli 는 커넥터와 동일 7.x/1.1.2 로 정렬해야 insertCode 파싱이 맞는다**(8.x/2.6.1 은 주입 실패). acorn/acorn-walk devDep 필요(insertCode). SSOT=`server/src/main/proto/protocol.proto`.
- 커넥터 벤더링: `frontend/vendor/gameanvil-connector/...`, Vite alias + tsconfig path 로 참조(npm dep 아님). `@rinsuki/lz4-ts` 직접 dep.
- 검증 게이트: `pnpm typecheck` + `pnpm build`(client+SSR) + `pnpm gen:proto`. dev: `pnpm dev`(3000).
- **실 서버 실행**: `cd server && JAVA_HOME=/opt/homebrew/opt/openjdk@25 PATH=$JAVA_HOME/bin:$PATH ./gradlew bootRun` → "All nodes are ready!!", WS 게이트웨이 127.0.0.1:18300. (셸에 java 없음 → 홈브루 openjdk@25 사용.)
- 접속 config: `src/net/config.ts` (host/port 127.0.0.1:18300, serviceName=SplendorGame 등 constants.md SSOT). `VITE_GA_HOST/PORT/MOCK` env override.
- 주의: 기존 shadcn 파일 `scroll-area.tsx`에 미사용 React import 있어 `noUnusedLocals`로 typecheck 실패 → 제거함(baseline 이슈였음).
