---
name: layout-regression-suite
description: frontend/layout-tests/ 치수 회귀 스위트의 설계 결정과, 그걸 만들며 알아낸 브라우저 실측 함정들
metadata:
  type: reference
---

`frontend/layout-tests/`(= `pnpm test:layout`)는 jsdom 이 못 재는 픽셀 계약을 실제 Chrome 으로
재는 스위트다. 만들면서 확인한, 다시 알아내기 비싼 사실들:

- **렌더 경로**: 프로덕션 `vite.config.ts` 를 상속한 별도 config 가 모듈 해석 단계에서
  `src/net/gameanvil-client.ts` → 테스트 픽스처로 바꿔치기한다. 목(`VITE_GA_MOCK`)을 쓰지 않는
  이유는 `MockBanner` 가 셸에 한 줄을 더해 **가용 높이가 달라지기** 때문. 셸·라우트·`GameBoard`
  는 프로덕션 그대로여서 높이 체인을 그대로 잰다. 서버·3000·3001 미사용(전용 3099).
- **Vite 플러그인 순서 함정**: `mergeConfig` 는 플러그인을 뒤에 붙이는데, TanStack devtools 도
  `enforce:"pre"` 라 먼저 돌며 JSX 에 `data-tsd-source` 를 주입한다. 원문 기준 문자열 치환을
  하려면 `merged.plugins` 를 직접 조립해 **맨 앞**에 꽂아야 한다.
- **측정 안정화**: `animate-fade-up`(0.5s translateY)·가변 폰트 비동기 로드 때문에 초기 측정이
  흔들린다(1280×800 에서 보드 스크롤러가 일시적으로 +10px). `document.fonts.ready` 대기 +
  스크롤량까지 포함한 키가 **두 번 연속 동일**할 때만 확정하면 flaky 0.
- **선택자는 구조로**: 카드는 구매 버튼에서 거슬러 올라가 찾는다(버튼→액션슬롯→정보컬럼→카드루트).
  `aspect-ratio: 3/4` 로 찾으면 "카드를 고정 px 로 되돌리는" 회귀에서 카드를 **못 찾아** 엉뚱한
  이유로 실패한다. 카드 그리드 행 = "가장 높은 행"(흡수 행 계약)으로 잡으면 예약 칩 구매 버튼이
  섞이지 않는다.
- **"카드 간 편차 0" 만으로는 못 잡는 회귀가 있다**: 모든 카드가 *똑같이* 밀리거나 붕괴하면
  편차는 0 그대로다. 그래서 상태 간 비교(L4 액션바 ON/OFF, L5b 턴 전환, L8 예약칩)와
  붕괴 하한(L11 카드 ≥100px)을 따로 뒀다.
- **프로덕션 파일을 되돌리지 않고 red 확인하는 법**: `layout-tests/reverts.ts` 에 결함 6종을
  정의하고 **Vite transform 단계에서 메모리 안에서만** 원문을 치환한다(`--revert <name>`,
  `pnpm test:layout:guard`). 디스크 무변경이라 [[concurrent-agent-file-edits]] 환경에서 안전하고,
  패턴이 안 맞으면 빌드가 실패해 가드 무효화를 놓치지 않는다.
- **prettier 주의**: `.prettierrc` 는 `semi:false / printWidth:80` 인데 실제 소스 95개 파일이
  그걸 안 지킨다(`pnpm check` 는 이미 전면 실패 = 게이트 아님). 그대로 `prettier --write` 하면
  내 파일만 주변과 다른 스타일이 된다 → 주변 코드에 맞춰 `--no-config --semi --print-width 100`
  으로 포맷했다.
- **의존성 0**: Playwright 대신 시스템 Chrome 을 CDP 로 몬다(`layout-tests/cdp.mjs`,
  Node 내장 WebSocket). lockfile churn 을 안 만들고 브라우저 다운로드도 없다.
  선례: `scripts/board-measure.mjs`(실서버 의존판).
