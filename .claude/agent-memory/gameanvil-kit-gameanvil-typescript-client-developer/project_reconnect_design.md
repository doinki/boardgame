---
name: reconnect-design
description: 자동 재연결은 앱 레이어 컨트롤러 — 라이브러리 주입 불가, 성공 판정은 로그인+스냅샷, 킥 루프 3중 방어
metadata:
  type: project
---

자동 재연결은 `net/reconnect-controller.ts`(+ `net/session-claim.ts`) 의 **앱 레이어 컨트롤러**다.
웹소켓 재연결 라이브러리는 **쓸 수 없다.**

**Why:**
- 커넥터가 소켓을 내부에서 직접 만든다(`connectInternal(url, new TcpSocket())`) — **주입 지점이 없다.**
- 더 중요한 것: **소켓만 다시 붙여도 세션은 복구되지 않는다.** `connect→auth→createUser→
  registerProtocol→setMessageCallback→login` 전 과정 + 로그인 응답 `roomPayload` 가 있어야 룸 복귀다.
  라이브러리가 조용히 소켓만 되살리면 "연결됐지만 세션 없는 상태"가 되어 더 나쁘다.

**How to apply:**
- **성공 판정은 "소켓 연결"이 아니라 "로그인 응답 + 스냅샷 반영"** — `connectAndLogin()` Promise 의
  정상 종료가 그 신호다(F5 복원과 같은 경로).
- **`displaced` 에서는 절대 자동 재연결하지 않는다.** 같은 브라우저 두 탭이 서로를 무한히
  쫓아낸다. 방어 3중: ① 서버 사유 코드 ② **형제 탭 클레임**(localStorage + `storage` 이벤트,
  tabId 는 sessionStorage 라 F5 무영향) ③ flapping 검출(붙자마자 또 끊김 2회).
- **모호한 `dropped` 의 기본값은 재연결 ON.** 해법은 재연결을 끄는 게 아니라 킥을 탐지하는 것이다.
- 백오프 `[0.5,1,2,4,8]s` + 지터 ±20%, 마감 **60초(서버 `userTimeout`)**. **마감을 넘길 시도는
  아예 시작하지 않는다** — 서버에 유저가 없어 방 복귀가 불가능하다.
- **`SessionProvider` 의 `client.subscribe()` 는 하나만 건다** — 파사드 인터페이스가 다중 구독자를
  보장하지 않는다(실제 어댑터는 `Set` 이지만 계약이 아니고, 테스트 페이크는 하나만 보관한다).
  관련: [[connector-silent-drops]] [[identity-model]]
