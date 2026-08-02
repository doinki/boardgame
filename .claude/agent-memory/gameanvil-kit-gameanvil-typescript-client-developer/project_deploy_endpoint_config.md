---
name: deploy-endpoint-config
description: 접속 주소는 config.ts 가 host/port/useSsl 로 분해 — wsUrl 은 소비처 없음, 빈 env 는 미설정 취급
metadata:
  type: project
---

브라우저 접속 주소의 정본은 `frontend/src/net/config.ts` 이고, 실제 연결은
`gameanvil-client.ts` 가 `connector.host` / `connector.port` / `connector.useSsl` **세 값**으로 만든다.
`GA_CONFIG.wsUrl` 은 **진단 표시용이며 소비처가 없다** — 여기만 고치면 아무것도 안 바뀐다.

**Why:** HTTPS 배포에서 `useSsl = false` 하드코딩이 mixed content 차단을 일으켰다.
`wsUrl` 이 접속에 쓰인다고 착각하면 엉뚱한 곳을 고치게 된다.

**How to apply:**
- 커넥터는 URL 을 `` `${useSsl?'wss':'ws'}://${host}:${port}/gameAnvil` `` 로 만든다 —
  **경로는 커넥터가 붙이고 포트는 항상 삽입된다.** 그래서 "포트 없는 주소"는 스킴 기본 포트
  (wss=443/ws=80)로 채워 넣으면 된다. WHATWG URL 이 기본 포트를 제거하므로 와이어는 동일하다.
- **`VITE_*` 는 빌드 타임 치환**이라 런타임 환경변수로 못 바꾼다 → 도메인 변경 시 **이미지 재빌드**.
  `docker-compose.yml` 이 `environment:` 가 아니라 `build.args:` 로 넘기는 이유가 이것이다.
- **빈 문자열 env 를 `??` 로 거르면 안 된다.** docker-compose/Dockerfile 이 미설정 변수도
  `""` 로 넘겨 번들에 박히는데, `??` 는 null/undefined 만 걸러 `""` 가 폴백을 이긴다 →
  `connector.host = ""` → 커넥터가 `ArgumentNullException('host')`. `envStr()` 헬퍼를 쓸 것.
- **폴백 스킴은 페이지 프로토콜에서 파생**한다(http→ws / https→wss). http 페이지에서는 결과가
  종전과 동일해 **로컬·LAN 자동 접속이 무회귀**다. LAN 자동 접속(`window.location.hostname`)은
  실사용 경로이므로 절대 회귀시키지 말 것.
  관련: [[lan-secure-context]] [[reference-frontend-toolchain]]
