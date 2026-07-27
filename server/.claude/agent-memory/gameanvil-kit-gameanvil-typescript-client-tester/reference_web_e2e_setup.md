---
name: web-e2e-setup
description: How to run frontend/ browser E2E against the real GameAnvil server — MCP tool choice, shared-browser concurrency caveat, 2P setup, and Splendor game-board interaction technique
metadata:
  type: reference
---

frontend/ 웹 클라이언트 실서버 E2E 스모크 수행 방법(비자명한 부분만 — 나머지는 config에서 파생 가능).

**브라우저 자동화 도구 선택**: 세션마다 `playwright`/`chrome-devtools` MCP 가용성이 달라진다(한 회차엔 chrome-devtools만, 다음 회차엔 chrome-devtools 연결 끊김+playwright만). 살아있는 쪽을 쓴다.
- **playwright MCP 락**: `mcp-chrome-* in use` 로 실패 시, 락은 이전 세션 잔재일 수 있다. `ps aux|grep ms-playwright-mcp` 로 chrome 프로세스 없고 SingletonLock 없으면 이미 해제됨 → 재시도하면 됨.
- **⚠️ 공유 브라우저 동시성**: 두 브라우저 MCP는 모두 **단일 공유 브라우저**를 쓴다. 다른 테스터/에이전트가 동시에 같은 브라우저를 몰면 내 탭이 그들의 세션(예: 낯선 닉네임 ABC/BCD, 무관한 링크 탭)으로 덮인다. 방어: **고유·식별가능 닉네임**(테스터HOST 등)으로 로그인해 내 세션인지 즉시 확인, 오염되면 탭을 `/`로 navigate해 리셋 후 재구성.
- **다중 플레이어(2P)**: 로그인 식별자 `guestId=guest-${randomUUID()}` 는 **클라 인스턴스마다 랜덤**(localStorage 미저장). 그래서 playwright `browser_tabs new` 로 연 **같은 컨텍스트의 두 탭도 서로 다른 유저**로 잡힌다(격리 컨텍스트 불필요). chrome-devtools면 `new_page({isolatedContext})`.
- **playwright 클릭 타깃**: `target` 은 ref 또는 셀렉터. 안 맞을 때 유용: `button:has-text("...")`, `[role="dialog"] input`, `role=button[name="..."]`.
- **스크린샷 경로**: chrome-devtools take_screenshot 의 workspace root 는 서버 cwd(`/.../board/server`)뿐. 다른 경로는 "Access denied".

**F5 세션 복원(3회차 Phase6, `net/session-storage.ts`)**: nickname+guestId를 **sessionStorage**(탭별 독립, F5 유지·탭 닫으면 소멸)에 저장 → F5 시 같은 guestId로 재로그인 → 서버 rejoin. 로비(/) 진입 시 clearSession. **이 환경 재접속 지연 ~8~10초**(WS+GameAnvil login+rejoin+스냅샷). 빌드 이력:
- persistence만: 인게임 F5 **보드 복원 OK**(~10초), 대기실 F5 "연결 중" 무한 멈춤(RoomInfo 미도착).
- +5초 폴백/단조가드(Phase6): splendor.tsx `useEffect`(phase===connecting && connection===connected → 5s 후 "세션 복원 실패" 토스트+navigate("/")). **이 5초 폴백이 실제 스냅샷(~8초)보다 먼저 발동** → **인게임·대기실 F5 둘 다 ~8초에 로비로 폴백(복원 실패)**. fresh 서버(고스트 0)에서도 재현 → 부하 아님. **인게임 F5가 이전엔 되다가 폴백에 깨진 회귀**. 원인=클라(폴백 타임아웃 너무 짧음 — ≥15~20초로 늘리거나 실제 rejoin-실패 신호로 트리거). 단위 회귀테스트(apply-net-event 단조가드)는 ~8초 실지연 미시뮬로 못 잡음. **테스트/환경 아님.** 로비 F5 → 로비 유지 OK. 신규 로그인(비-rejoin)은 로비 즉시 이동(바운스 없음) OK.
- +30초 백스톱 빌드(폴백 문구 "세션 복원 중…"/"세션 복원 지연"): 폴백 튜닝 자체는 옳음(관대·조기바운스 없음). **그러나 인게임·대기실 F5 둘 다 "세션 복원 중…"이 30초 내내 유지되다 백스톱으로 로비**. 즉 phase가 connecting에서 안 벗어남 → **rejoin 스냅샷이 phase 전환을 못 일으킴**. 5초→30초로 늘려도 복원 안 됨 = "폴백이 짧아서"가 아니라 **스냅샷 자체가 phase를 못 바꿈**. 유력 원인 = **apply-net-event의 단조 전환 가드가 connecting→room/playing을 막음**(가드 없던 persistence-only 빌드에선 인게임 F5가 됐음 → 가드 도입이 회귀). 차선 = 서버가 rejoin 시 스냅샷 미전송. **폴백 타이밍 문제 아님 — 가드/스냅샷 문제로 격상.** 단위(apply-net-event)는 실 rejoin 시퀀스를 안 태워 못 잡음.
- **주의**: 이 세션 도중 Playwright MCP 서버가 완전히 끊겨(모든 `mcp__playwright__*` 소멸) 라이브 재검증 중단됨 → 남은 서브체크(clean 재확인, 스토어/콘솔로 가드-vs-서버 규명)는 미완. **계측 팁**: F5 후 `browser_evaluate`로 `performance.now()`(경과ms)+phase+토스트 폴링 → 즉시리다이렉트(레이스) vs 폴백 구분. 스토어는 window 미노출이라 DOM/토스트/URL로만 관측 가능.

**결과화면·재접속(3회차)**: 15점 도달은 수십 턴이라 비현실 → **인게임 중 한 명이 방을 나가면(또는 새로고침으로 이탈) 서버가 GameOver(OPPONENTS_LEFT)** 를 보내 남은 클라에 결과화면(008: "게임 종료 / 상대 이탈로 종료 / 승자 / 순위표")이 뜬다(이탈 후 수~수십초 지연). 결과화면 **"다시 하기"** → RematchReq → **같은 방 대기실 복귀**(코드 유지, 게임 시작 대기). ⚠️ **브라우저 전체 새로고침(F5)은 진행 보드로 복원되지 않고 로비("/")로 감** — 스토어 무지속 + guestId 랜덤이라 닉네임/식별자 소실 → 라우트가 `!nickname` → `/` 리다이렉트. 진짜 재접속(WS 드롭→커넥터 자동 재접속→isJoinedRoom rejoinRoom→보드 복원)은 페이지 유지 상태의 WS 재연결 경로이며 단위테스트(`session-context-reconnect`)로 커버 — Playwright MCP엔 offline 토글 툴이 없어 브라우저로는 직접 유발 어려움. 인게임 **턴 타이머(60s 카운트다운)** 도 렌더됨.

**게임보드 상호작용(2회차 인게임)**: 뱅크 젬 버튼은 DOM에 alt/텍스트가 없다(SVG, 텍스트는 개수 숫자뿐). 안정적 방법: `browser_evaluate`로 버튼을 DOM 순서대로 `data-e2e`로 태깅 후 그 셀렉터로 클릭. 뱅크 순서 = GEM_ORDER(다이아·사파이어·에메랄드·루비·오닉스·황금). 카드 `구매`/`예약` 버튼은 **내 턴에만 렌더**(canAct). **한 턴=한 액션**(획득/예약/구매 중 하나). 초과 반환 다이얼로그는 **보유>10** 시 유발(획득으로 넘기면 나타남), 스테퍼의 홀수 index 버튼이 `+`. 트레이 문구 매칭 시 뱅크 안내문("...서로 다른 3색/같은 색 2개...")과 혼동 주의 — `가져오기` 버튼 컨테이너 텍스트로 판별.

**Why**: 매 회차 E2E에서 도구 가용성·동시성·셀렉터·게임규칙 제약으로 시간 낭비 쉬움. **How to apply**: 실서버 게임액션 E2E 시 살아있는 MCP 선택→고유닉으로 내 세션 확인→탭2개로 2P→젬/카드 버튼은 evaluate 태깅으로 클릭→액션마다 GameStateNoti 재렌더+턴전환을 양쪽 탭에서 검증.

관련: 서버 기동은 [[web-e2e-server-run]] 참조.
