---
name: web-e2e-server-run
description: Commands/ports to bring up the GameAnvil server + Vite dev server for frontend E2E, and the connector alias fact
metadata:
  type: reference
---

frontend E2E 를 위한 서버·dev 기동 파라미터(2.2, splendor 보드게임).

- **서버 기동**: `JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home` 로 `server/`에서 `./gradlew runMain` (main=`com.nhn.boardgame.splendor.Main`). 로그 `server/log/gameanvil-*.log`, stdout 에 `All nodes are ready!!` 뜨면 준비 완료(~15s). 종료는 TaskStop; 잔존 시 `pkill -f com.nhn.boardgame.splendor.Main`.
- **WebSocket 포트 18300** (`GameAnvilConfig.json` WEB_SOCKET). 클라 접속 `ws://127.0.0.1:18300`. 서비스 SplendorGame/serviceId 1.
- **dev 서버**: `frontend/`에서 `pnpm dev` → `http://localhost:3000`. 게임 라우트 `/games/splendor`(로비 `/`에서 닉네임 입력+게임 선택 시 이동).
- **실 커넥터 연동 조건**: `src/net/index.ts` `REAL_NET_READY=true` 이고 `VITE_GA_MOCK` 미설정이면 실 `gameanvil-connector`(벤더링 `frontend/vendor/...`, `vite.config.ts` alias) 로 실서버 접속. 목 강제는 `VITE_GA_MOCK=1`.

**Why**: 실서버 E2E 는 이 두 프로세스가 모두 떠야 성립. **How to apply**: E2E 스모크 전 server→dev 순서로 기동, 끝나면 둘 다 정리.

관련: 브라우저 자동화/2P 구성은 [[web-e2e-setup]].
