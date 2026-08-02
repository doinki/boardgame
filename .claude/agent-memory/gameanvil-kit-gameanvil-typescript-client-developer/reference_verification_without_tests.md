---
name: verification-without-tests
description: 테스트 파일을 만들 수 없을 때 — 출고 번들·실모듈을 실제로 실행해 검증하는 하네스 패턴
metadata:
  type: reference
---

이 프로젝트는 **테스트 파일이 테스트 담당 소유**라 클라 개발자는 vitest 파일을 만들 수 없다.
그래도 "코드를 읽어 보니 맞다"로 끝내면 안 된다. 검증된 하네스 패턴 둘:

**① 출고 번들에서 코드를 잘라내 `node:vm` 으로 실행** (`net/config.ts` 접속 주소 해석에 사용)
`pnpm build` 후 `dist/client/assets/*.js` 에서 해당 구간을 문자열로 추출해 환경만 주입하고 돌린다.
**재구현이 아니라 실제 배포될 코드**를 검증한다는 게 핵심. 빌드 타임 치환(`import.meta.env`)의
실제 결과까지 같이 확인된다 — 코드만 읽었으면 `??` 가 빈 문자열을 못 거른다는 것을 놓쳤을 것이다.

**② Vite `ssrLoadModule` + 가상 시계** (`net/reconnect-controller.ts` 백오프/마감 검증에 사용)
```js
const server = await createServer({ configFile: false, root: "<frontend>", server:{ middlewareMode:true }});
const mod = await server.ssrLoadModule("/src/net/reconnect-controller.ts");
installVirtualTimers();   // ⚠️ 모듈 로드 **뒤에** — vite 가 setTimeout().unref() 를 쓴다
```
`setTimeout`/`Date.now`/`Math.random`(지터 고정)을 가상화하면 60초 시나리오가 즉시 끝난다.
`navigator`/`performance` 는 getter-only 라 `Object.defineProperty` 로 덮어야 한다.
vite 서버가 프로세스를 붙잡으므로 **마지막에 `process.exit(0)`** 이 필요하다(없으면 무한 대기).

**How to apply:**
- 하네스는 **repo 밖(/tmp)이나 `.tmp.mjs` 로 만들고 끝나면 지운다.** 단 `/tmp` 에서는 `vite` 를
  import 할 수 없으므로 **frontend 디렉터리 안**에 두고 실행 후 삭제한다.
- **반드시 결함 주입으로 red 를 확인**한다(이 프로젝트 표준). 원복 후 `INJECT` grep 0건 확인.
- **하네스 자체의 버그를 의심하라** — 실제로 `opts.x ?? default` 가 `null` 을 못 걸러 테스트가
  거짓 통과한 적이 있다. 통과 항목도 "왜 통과했는지"가 설명돼야 한다.
- 검증 결과는 **계약으로 정리해 보고**한다 — 테스트 담당이 그대로 vitest 로 옮길 수 있게.
  관련: [[deploy-endpoint-config]] [[reconnect-design]] [[frontend-toolchain]]
