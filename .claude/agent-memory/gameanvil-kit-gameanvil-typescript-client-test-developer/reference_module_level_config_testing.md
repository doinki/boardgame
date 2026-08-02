---
name: module-level-config-testing
description: 모듈 로드 시점에 확정되는 값(GA_CONFIG 등)을 vitest 에서 환경별로 테스트하는 법
metadata:
  type: reference
---

`src/net/config.ts` 의 `GA_CONFIG` 처럼 **모듈 최상위에서 `import.meta.env` 와 `window.location` 을
읽어 한 번 확정되는 값**은 케이스마다 다시 import 해야 테스트할 수 있다.

```ts
vi.resetModules();
vi.stubEnv("VITE_GA_HOST", value);        // undefined 를 넘기면 변수 삭제
vi.stubGlobal("window", { location: { hostname, protocol } });
const cfg = (await import("@/net/config")).GA_CONFIG;
// afterEach: vi.unstubAllEnvs() + vi.unstubAllGlobals() + vi.restoreAllMocks()
```

- **`window` 는 통째로 스텁한다.** jsdom 의 `location` 은 `[Unforgeable]` 이라
  `Object.defineProperty(window, "location", …)` 가 던진다. 대상 모듈이 `window` 외의 DOM 을
  안 쓰면 이 방법이 안전하다(config.ts 는 import 가 0개다).
- **SSR(window 미존재) 케이스는 `null` 로 표현한다.** 헬퍼 기본값이 있는 파라미터에
  `undefined` 를 넘기면 **기본값이 다시 적용돼** SSR 이 재현되지 않는다(실제로 이걸로 한 번 틀렸다).
- `vi.stubEnv` 는 `process.env` 와 `import.meta.env` 를 함께 바꾼다 — Vite 소스에서 그대로 보인다.
- 콘솔 경고 계약은 `vi.spyOn(console, "error"/"warn").mockImplementation(() => {})` 로 잡는다.
  "폴백했다"만 보지 말고 **"사유를 남겼다"** 까지 단정해야 조용한 실패를 막는다.
- 반대 방향(과잉 차단)도 같이 단정한다: 빈 문자열은 무시하되 `"  10.0.0.9  "` 는 trim 되어 살아남고,
  유효 포트는 경고 없이 통과해야 한다.
