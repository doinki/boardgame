---
name: project-lan-secure-context
description: 이 프로젝트는 start.sh 로 LAN IP 접속(http://192.168.x.x)해서 다른 기기와 플레이하는 사용 방식이 실제로 있다 → secure-context 전용 웹 API 는 항상 폴백이 필요하다
metadata:
  type: project
---

이 프로젝트는 루트 `start.sh` 로 서버+클라를 띄우고 **다른 기기에서 LAN IP(`http://10.x.x.x:3000`)로 접속**해
같이 플레이하는 사용 방식이 실제로 존재한다(사용자가 그렇게 쓴다).

**Why:** `http://` + IP 는 **secure context 가 아니다**. 실측(2026-07-30, Chrome):
`window.isSecureContext === false`, `navigator.clipboard === undefined`. 그래서 clipboard·geolocation·
notification·서비스워커 등 secure-context 전용 API 는 localhost 개발 중엔 잘 되다가 **LAN 접속에서만 실패**한다.
방 코드 복사 결함(#4)이 정확히 이 경로였다(에러 토스트만 뜨고 초대가 불가능 → 게임 시작 자체가 막힘).

**How to apply:** 이런 API 를 쓸 때는 반드시 (1) 기능 감지 + (2) 레거시 폴백 + (3) 그래도 안 되면
사용자가 직접 할 수 있는 상태 제공(텍스트 자동 선택 + 안내) 3단으로 짠다. 클립보드는
`src/lib/clipboard.ts`(`copyText`) + `src/hooks/use-copy-to-clipboard.ts` 에 이미 구현돼 있으니 재사용할 것.
검증도 localhost 만 보고 끝내지 말고 **LAN 오리진에서 한 번 확인**한다
(방법: [[reference-splendor-ui-verification]] 의 붙여넣기 프로브).
