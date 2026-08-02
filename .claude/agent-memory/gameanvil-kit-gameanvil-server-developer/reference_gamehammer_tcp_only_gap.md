---
name: reference-gamehammer-tcp-only-gap
description: GameHammer 통합 테스트가 원리적으로 못 덮는 영역(TS 커넥터·WS 게이트웨이·클라 store) 과 그 KB SoT
metadata:
  type: reference
---

서버 통합 테스트(GameHammer)가 초록이어도 **브라우저에서 깨질 수 있는 영역**이 정해져 있다.
SoT 는 KB entity `meta.evaluation.cross-sdk-validation-gap`
(`gameanvil_kb_get({id:"meta.evaluation.cross-sdk-validation-gap"})`) — §2 에 위임 경로별로 분류돼 있다.

이 프로젝트에서 특히 걸리는 것:
- **전송 계층 비대칭**: GameHammer 는 **TCP 게이트웨이(18200)** 만 쓴다. 브라우저는
  **WebSocket(18300)**. 두 `connectGroup` 은 설정도 코드 경로도 다르다 → 서버 통합 32/32 초록이
  WS 경로 정상을 의미하지 않는다.
- **§2.1 setMessageCallback 채널 스코프**: Java hammer 의 `setPacketListener` 는 connector/user
  두 채널을 통합 처리해 비대칭이 안 드러난다. TS 커넥터에서만 분리된다
  (`connector.setMessageCallback` vs `user.setMessageCallback`).
- **§2.2 클라 store/phase 상태머신·UI 표시 조건**: hammer actor 는 필드 값만 캡처한다.
  "서버는 보냈는데 화면이 안 바뀐다" 부류는 전부 이 영역.

**How to apply:** 서버가 무엇을 보냈는지 증명했는데 증상이 남아 있으면, 그건 서버 결함이 아니라
이 갭이다. 서버를 더 고치지 말고 위 분류를 근거로 클라/라이브 검증에 넘긴다.
실제 적용 사례: [[project-f5-reconnect-server-side-cleared]].
