---
name: reference-splendor-ui-verification
description: 인게임 보드 UI를 브라우저로 실측 검증하는 절차 — Mock 으론 "내 턴" 도달 불가라 실서버 2탭이 필요하고, 공유 Playwright 인스턴스는 탭이 날아간다
metadata:
  type: reference
---

스플렌더 **인게임 보드(007)** UI를 실제 렌더로 검증할 때의 경로와 함정.

## Mock 으로는 "내 턴" 보드에 도달할 수 없다
`VITE_GA_MOCK=1` 은 화면 001~006 검증엔 충분하지만 인게임은 막힌다:
- 빠른 매칭 → 봇이 호스트(좌석 0)라 **봇이 선턴**인데, `MockNetworkClient.runBots()` 는
  **내 액션 이후에만** 호출된다 → 내 턴이 오지 않고 교착.
- 방 만들기 → 목은 봇을 넣어주지 않아 2인 미달로 시작 불가.
→ 버튼(구매/예약)이 렌더된 상태를 봐야 하면 **실서버 + 2탭**이 정답.

## 실서버 2탭 절차 (실측 소요 ~2분)
1. 서버: `cd server && JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain`
   → 로그에 `All nodes are ready!!` (약 1분).
2. 클라: `cd frontend && pnpm dev` (**VITE_GA_MOCK 없이** = 실 커넥터). 3000 이 점유면 3001 로 뜬다 — URL 확인 필수.
3. 탭A: 닉네임 → 입장하기 → 방 만들기 → 6자 코드 확보. 탭B: 닉네임 → 코드로 입장 → OTP 채우고
   **다이얼로그 내부**의 '입장하기' 클릭(페이지에 같은 라벨 버튼이 여러 개라 `[role=dialog]` 안에서 찾을 것) → 준비 토글.
4. 탭A(호스트)에서 게임 시작 → 두 탭 모두 보드 렌더. 턴 타이머 60s 라 기다리면 턴이 자동 회전한다
   (내 턴 필요할 때 폴링해서 대기하면 됨).
- 실서버는 **정본 카드 데이터**라 비용 1~4종 카드가 한 화면에 모두 나온다(Mock 은 2~3종만) → 정렬 검증에 필수.

## 공유 Playwright 인스턴스 함정
세션 중 **탭이 조용히 닫히거나 about:blank 로 리셋된다**(외부 동시 사용 간섭). 그래서:
- 셋업 단계는 여러 MCP 왕복으로 쪼개지 말고 **한 번의 `browser_evaluate` 안에서 sleep 으로 이어서** 진행한다.
- `browser_resize` 는 **현재 페이지에만** 적용된다 — 새 탭을 만들면 그 탭은 기본(예: 2560×1323) 크기다.
  측정 전에 `innerWidth/innerHeight` 를 항상 같이 찍어 확인할 것.
- 리셋되면 방 코드가 무효화되니 처음부터 다시. 서버는 살아있으니 재시작 불필요.

## 치수 회귀를 증명하는 방법 (jsdom 으론 불가)
vitest/jsdom 은 레이아웃을 계산하지 않으므로 정렬·무스크롤은 **브라우저 실측**으로만 증명된다. 쓸 만한 패턴:
- 무스크롤: `documentElement.scrollHeight === clientHeight && scrollWidth === clientWidth`.
- 정렬 불변: 카드별 `getBoundingClientRect()` 로 요소 top 을 카드 top 기준 상대값으로 뽑아
  `[...new Set(values)].length === 1` 인지 본다.
- 실데이터에 없는 케이스(비용 5종 등)는 **카드 노드를 clone 해 배지 수만 바꿔 실제 행에 삽입**하고 측정하면
  같은 CSS·같은 컨테이너에서 검증된다(측정 후 remove).

## 사용자 제스처가 필요한 API 는 `browser_click` 으로만 검증된다
`element.click()`(browser_evaluate 안)은 **user activation 이 없는 합성 클릭**이라
`document.execCommand("copy")` 같은 제스처 요구 API 가 조용히 실패한다. 반드시 MCP `browser_click`(신뢰된 클릭)을 쓸 것.
- 비보안 오리진에서는 `navigator.clipboard.readText()` 로 확인할 수 없다 → **붙여넣기 프로브**:
  임시 input 을 만들어 focus 한 뒤 `browser_press_key("ControlOrMeta+v")` → input.value 로 시스템 클립보드 내용을 확인.
- 버튼 상태 피드백(예: "복사됨" 2s 후 리셋)은 MCP 왕복 사이에 사라질 수 있다 → 상태 대신 **결과(클립보드/선택 영역)** 를 검증.

## 서버 턴 타이머(60s)가 턴을 자동 회전시킨다
플레이어가 아무 것도 안 해도 60s 마다 서버가 기본 행동을 하고 턴을 넘긴다. 그래서 한 탭을 열어두면
내 턴/상대 턴 두 상태를 모두 캡처할 수 있다(폴링해서 기다리면 됨). 반대로 오래 방치하면 뱅크가 고갈된
지저분한 상태가 되니, 스크린샷용으로는 **새 게임을 만들어** 찍는 게 낫다.

[[project-splendor-board-layout]] · [[project-lan-secure-context]] · [[reference-frontend-toolchain]]
