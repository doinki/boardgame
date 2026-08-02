---
name: frontend-test-env-facts
description: frontend vitest 환경의 실측 사실 — jsdom 미제공 API, 커넥터 매퍼 접근법, lint 기준선
metadata:
  type: reference
---

`frontend`(vitest 4 + jsdom 28) 환경에서 매번 재확인하기 비싼 실측 사실들:

- **jsdom 기본값**: `navigator.clipboard` 없음, `document.execCommand` 없음,
  `window.isSecureContext === undefined`(= 코드가 `!== false` 로 판정하면 secure 로 취급).
  Selection API 는 동작한다(`range.selectNodeContents` → `String(getSelection())` 로 선택 텍스트 확인 가능).
- **레이아웃 계산 없음** → 픽셀·좌표 단정 불가. 구조/클래스/인라인 style 예약값 비교만 가능.
- **커넥터 없이 Noti 매퍼 검증 가능**: `new GameAnvilNetworkClient()` 는 연결 없이 생성되고,
  `onGameState`/`onRoomInfo` 등 private 매퍼를 런타임 캐스트로 직접 호출해 emit 이벤트를 수집할 수 있다.
  proto 메시지를 `encode→decode` 왕복시키면 int64 가 실제 Long 객체로 도착해 **wire 표현 그대로** 검증된다.
- **lint 은 게이트가 아니다**: 2026-07-30 기준 `npx eslint src` 가 이미 149 problems(에러 138)로
  기존 테스트 파일들도 `as HTMLButtonElement` 같은 패턴에서 동일 룰 위반이 있다.
  게이트는 `pnpm typecheck` + `pnpm test`. 새 파일에서 쉽게 없앨 수 있는 위반만 정리하고 넘어간다.
- **타이머 flaky 이력**이 있어(과거 `input-otp` 내부 setTimeout) fake timers 는 테스트 파일에서
  `afterEach` 로 `vi.clearAllTimers()` + `vi.useRealTimers()` 를 확실히 복원한다.
  `setup.ts` 의 전역 `cleanup()` 은 Vitest 기본 스택 순서상 테스트 파일 afterEach **뒤에** 돈다.
