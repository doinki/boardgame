---
name: browser-measurement-recipes
description: 브라우저 실측 레시피 — 대비/휘도 픽셀 측정, layout shift 0 증명, 결과화면 도달법
metadata:
  type: reference
---

레이아웃·대비 주장은 브라우저 실측으로만 증명된다(jsdom 은 레이아웃을 계산하지 않는다). 재사용 레시피:

**대비/휘도 픽셀 측정** — 이 환경엔 sharp/pngjs/PIL 이 **없다**. 대신
스크린샷을 `frontend/public/_measure/` 로 복사 → 페이지에서 same-origin 이라 canvas 가 오염되지 않음 →
`getImageData` 로 WCAG 상대휘도 계산. **끝나고 `public/_measure/` 반드시 삭제.**
텍스트 대비는 대상 rect 안 휘도의 상위 5%(글리프) vs 하위 5%(배경) 비율로 잡으면 안정적이다.

**layout shift 0 증명** — 애니메이션이나 타이밍에 기대지 말고 **모든 `img.src` 를 없는 경로로 바꿔
onError 를 강제**한 뒤 기하값을 재측정해 diff 0 을 보인다. "로드 전 = 로드 실패 = 에셋 없음"이
전부 같은 DOM 이므로 한 번에 3가지를 증명한다.

**결과 화면(008) 도달** — 15점까지 플레이할 필요 없다. **2탭 중 호스트가 게임 중 나가기** →
서버가 `OPPONENTS_LEFT` 로 게임을 끝내고 게스트 탭에 진짜 GameOverNoti 가 온다.
(스토어 강제 주입보다 낫다: 실서버 푸시가 계속 들어와 phase 를 'playing' 으로 덮어쓴다.
정 필요하면 Vite dev 에서 `await import('/src/store/game-store.ts')` 로 스토어에 직접 접근은 가능하다.)

**2인 플레이 검증 (2026-08-02 이후 필수)** — 계정이 **브라우저(=origin+context)당 하나**라
같은 컨텍스트의 2탭은 **같은 계정**이 되어 2인 테스트가 불가능하다(뒤 탭이 앞 탭을 쫓아낸다).
두 가지 격리 수단이 실증됐다:
- **chrome-devtools MCP `new_page({isolatedContext:"이름"})`** — 진짜 별도 브라우저 컨텍스트. 권장.
- **origin 분리**: `localhost:3000` vs `127.0.0.1:3000` — localStorage 완전 격리, 둘 다 secure context.
  (Playwright MCP 처럼 컨텍스트 분리가 없는 도구에서 쓰는 우회책.)
같은 계정의 2번째 탭을 여는 것은 **중복 로그인(쫓김) 테스트**용으로 쓴다.

**WS 프레임 관측 (전송 계층 vs 클라 처리 가르기)** — chrome-devtools `navigate_page({initScript})` 로
`window.WebSocket` 을 감싸 송수신 프레임을 hex+ascii 로 캡처한다. **크기만으로 판정하지 말고
"정상 동작하는 경로"를 대조군으로 같이 캡처해 hex 구조를 대조**하라(예: `12 06` roomCode +
UTF-8 닉네임 필드가 보이면 RoomInfoNoti). 여기에 `setMessageCallback` 래퍼로 **앱 콜백 도달 수**를
함께 세면 "WS 도착 O / 앱 처리 X" 를 분리 증명할 수 있다 — 이 조합이 2026-08-02 F5 원인을 확정했다.
상시 계측은 `src/net/net-debug.ts`(dev 전용, `?netdebug`) 에 남겨 뒀으니 다시 만들지 마라.

**`import.meta.env.DEV` 로 죽은 코드 제거할 때** — 모듈 스코프 `let` 캐시를 두면 번들러가
"항상 false"를 증명하지 못해 **프로덕션 번들에 그대로 남는다**. 최상위 `const DEV_BUILD =
import.meta.env.DEV` 로 받고 함수 첫 줄에서 early-return 해야 제거된다. **제거됐다고 주장하기 전에
`grep -ro "<마커>" dist/` 로 client·server 번들 둘 다 확인하라**(양성 대조 문자열도 같이 세서
grep 자체가 동작함을 보일 것). 실제로 첫 구현이 제거되지 않은 채였다.

**주의** — dev 서버 포트는 **3000**(`package.json` 의 `vite dev --port 3000`), 3001 아님.
Vite dev 에서 `await import('/src/store/game-store.ts')` 로 스토어를 읽을 때, **그 파일을 방금
편집했다면 HMR 이 버전 쿼리를 붙여 새 인스턴스를 만들기 때문에 앱과 다른 모듈을 잡는다**
(초기 state 가 그대로 나오면 이걸 의심). 그럴 땐 DOM 을 직접 읽어라.
턴 타이머 60s 라 탭을 방치하면 턴이 넘어가고, 오래 두면 세션이 로비로 튕겨 측정이 무효가 된다.
측정은 내 턴 확인 직후 한 번에 몰아서 한다. 관련: [[splendor-ui-verification]] [[pokemon-art-layer]]
