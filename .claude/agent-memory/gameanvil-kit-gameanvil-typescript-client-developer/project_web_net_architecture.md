---
name: project-web-net-architecture
description: 웹 클라 네트워크 레이어는 NetworkClient 파사드 뒤에 Mock/실 어댑터를 스왑하는 구조
metadata:
  type: project
---

`frontend/src/net/` 네트워크 레이어 구조 (1회차 확정):
- `types.ts` — `NetworkClient` 인터페이스(connectAndLogin/createRoom/joinRoomByCode/quickMatch/cancelMatch/toggleReady/startGame/leaveRoom/disconnect/subscribe) + `NetEvent` 이벤트 union. UI/store는 오직 이 파사드에만 의존(커넥터 세부 미노출).
- `mock-client.ts` — 인메모리 스탠드인(개발/데모/테스트). 봇 자동 준비·봇 호스트 자동 시작 시뮬. 활성 시 MockBanner 노출.
- `gameanvil-client.ts` — 실 커넥터 어댑터 **구현 완료**(2026-07-26). connect(host/port→`/gameAnvil`)→authentication(게스트 guestId, 중복로그인 방지 위해 탭마다 crypto.randomUUID)→new GameAnvilUser(,,subId=1)→setMessageCallback(RoomInfoNoti/GameStartedNoti/ActionRejectedNoti)→login. namedRoom(create/join)·matchRoom(SplendorPublic)·sendUser(EnterRoomReq/PlayerReadyReq/StartGameReq)·leaveRoom. 성공판정 `result.resultCode===0`. 커넥터는 SSR 안전 위해 connectAndLogin 에서 동적 import. int64→String(v).
- `index.ts` — `createNetworkClient()` 팩토리 + `REAL_NET_READY`(현재 **true** → 실 커넥터). `VITE_GA_MOCK=1` 로 Mock 강제 가능.
- 프로토콜 등록: `GameAnvilProtocolManager.registerProtocol(boardgame.splendor)`(FileDescriptor=innermost 네임스페이스) 를 login 전 1회. setMessageCallback 의 MessageDescriptor = 메시지 클래스(`RoomInfoNoti` 등).
- `session-context.tsx` — 클라 생성 + NetEvent→gameStore 배선(React Context).

**Why:** KB MCP 미연결로 실 커넥터를 못 붙였지만, UI/store/proto codegen은 커넥터 비의존이라 파사드 뒤로 격리해 완성·구동·테스트했다. [[project-kb-mcp-and-connector]] 참고.

**How to apply:** 다음 회차에 실 어댑터를 구현할 때 UI는 건드리지 말 것 — `gameanvil-client.ts`만 채우고 `REAL_NET_READY=true`. 도메인 타입은 `src/store/types.ts`(int64→string, enum→문자열 union). 와이어 proto는 `src/net/protocol`(protobufjs)이며 어댑터에서 변환.

**서버 개발자 확정 명세(1회차, 2026-07-26 — 실 어댑터가 반드시 지킬 것):**
1. 닉네임: 서버는 create/join payload 미파싱. 룸 입장 직후 `EnterRoomReq{nickname}`(1~16자)를 sendUser 로 보내야 RoomInfoNoti 반영.
2. 비공개 방코드: 클라가 6자리 코드 생성→그 코드를 namedRoom 이름으로 create, 친구는 같은 코드로 join. 이 클라 코드를 `RoomInfo.joinCode` 로 stamp 해 공유/표시. `RoomInfoNoti.roomCode`(서버 roomId 기반)는 표시용일 뿐 공유 코드 아님. (도메인 `RoomInfo` 에 `joinCode: string|null` 이미 추가됨 — 공개방=null.)
3. 빠른매칭: `matchRoom(matchingGroup=SplendorPublic)` + 취소 UX. joinCode=null.
4. "전원 준비" = **호스트 제외** 전원 준비. UI 이미 반영(호스트=시작 버튼만, 비호스트=준비 토글). 시작 활성 조건: 2~4인 && 비호스트 전원 준비.
5. subId=1 고정. WS ws://127.0.0.1:18300, connect→auth→login.
거부는 `ActionRejectedNoti{errorCode,reason,reqName}` → 토스트(이미 배선됨).

**KB 교차확인(팀 리드, 2026-07-26) — 확정 사실:**
- 빠른매칭 취소 = `leaveRoom()`이 정식. `matchRoom`(룸 매칭)엔 취소 전용 API 없음(matchUserCancel/matchPartyCancel은 유저/파티 매칭 전용, 무관). 룸 매칭은 "빈 방 입장/없으면 생성 후 대기(호스트)"라 이미 방 안 → 취소=leaveRoom. 현재 구현/UX(대기 오버레이=취소만) 정합. ✅
- `constraint.client-ts.match-in-progress-api-lock`(매칭 중 취소 API만 허용)은 유저/파티 매칭에만 적용, matchRoom엔 해당 없음.

**회차 2 (인게임, 2026-07-26 완료):**
- 메시지 7~12 + CardView/NobleView codegen(선언순 index 8~15). facade에 `takeTokens/reserveCard/purchaseCard/discardTokens` 추가(1회차 시그니처 유지+추가만). 실 어댑터: `sendUser(TakeTokensReq/ReserveCardReq/PurchaseCardReq/DiscardTokensReq)` + `setMessageCallback(GameStateNoti/TurnChangedNoti)` → store. Mock: 딜/턴/봇자동/토큰·예약·구매·초과반환 시뮬(테스트용).
- 도메인: `GameSnapshot`(bank/boardCards/deckCounts/nobles/players/turn) + `CardInfo`/`NobleInfo`/`TokenMap`. store `applyGameState`/`applyTurnChanged`. `PlayerInfo` 인게임 필드(tokens/bonuses/ownedCardIds/reservedCardIds/nobleIds)는 **optional** 로 둠(테스트 개발자 1회차 픽스처 비파괴). 목 내부는 `GamePlayer`(Required)로 정규화.
- 화면 007 보드: 턴배너·플레이어패널·귀족·3티어×4카드(구매/예약)·토큰뱅크(3다른/2같은 선택 트레이)·초과반환 모달. 지불가능 미리보기는 클라 계산(canAfford), 실제 payment는 비워 보내 서버 표준지불. **예약 카드 상세는 GameStateNoti에 없어(ID만)**, 보드에서 본 CardView를 클라 캐시(`seen` ref)로 해소; 덱상단 예약은 face-down.
- PurchaseCardReq: `source=board`(cardId>0) / `reserved`. 예약=`ReserveCardReq{source=BOARD, cardId>0}` 또는 덱상단 `{cardId=0, deckTier}`.
- **실 서버 스모크 검증**: 2인 방생성/코드입장/준비/시작 → GameStartedNoti→GameStateNoti로 **보드 완전 렌더**(실 딜 데이터: bank 2인=각4+황금5, 3티어×4 카드 cost/bonus/prestige, 귀족3, 덱 16/26/36) 확인. (게임 액션 click 왕복은 MCP 브라우저 크래시로 미완 — send 플MB은 1회차 검증 메시지와 동일 경로 + Mock 커버.)

**회차 3 (귀족·승패·엣지, 2026-07-26 완료):**
- 메시지 append: NobleVisitNoti(16)/PlayerConnectionNoti(17)/GameOverNoti(18)/RematchReq(19)/ResultRow(20). facade에 `rematch()` 추가(시그니처 유지+추가만). 어댑터: setMessageCallback(NobleVisit/PlayerConnection/GameOver) + sendUser(RematchReq).
- 도메인: `GameResult{ranking:ResultRowInfo[],reason}`, `NobleVisit{userId,nobleId,seq}`. store: `result`/`nobleVisit`/`reconnectDeadlines` + `applyGameOver`/`applyNobleVisit`/`applyPlayerConnection`. applyRoomInfo(state=waiting)=다시하기 복귀 시 game/result 정리.
- UI: 결과화면 008(ResultScreen: 순위표·승자·reason·다시하기/나가기), 귀족 방문 sonner 토스트, 턴 타이머(turnDeadlineEpochMs→로컬 카운트다운, useTurnCountdown), 연결 배지(PlayerPanel: 접속끊김/이탈), finalRound 배너. 예약카드 상대 마스킹(본인만 상세, seen 캐시).
- Mock: rematch(대기실 복귀), checkNobles(보너스 충족→NobleVisitNoti), checkGameOver(prestige≥15→GameOverNoti, 간소화). 승패 판정은 실서버 권위.
- **검증**: gen:proto/typecheck/build ✅ + SSR 라우트 200. 브라우저 E2E(한 판 끝까지 승패→결과)는 MCP 브라우저 다운으로 미실행 — Phase6 테스터 담당(team-lead 지침).

**재접속 자동 복귀 (완료, KB pitfall.client-ts.login-result-reconnect-state-unchecked 회피):**
- `loggedIn` NetEvent에 `rejoinRoom`(=isJoinedRoom)·`matching`(=isMatching) 플래그 추가. 실 어댑터는 LoginResult에서, Mock은 인스턴스에 room/game/matchTimer 존재 여부로 판정 후 스냅샷 재전송(서버 onRejoinRoom 모사).
- session-context `loggedIn` 핸들러 분기: matching→phase matchmaking(+matching true) / rejoinRoom→phase "connecting" 유지(이어 오는 RoomInfoNoti/GameStateNoti 가 RoomState→phase 로 대기실/보드 결정) / 그 외→lobby. **라우트 bootstrap의 강제 setPhase("lobby") 제거**(핸들러가 결정). facade 시그니처 불변.
- 검증: 임시 vitest로 Mock 재접속(기존 room 재로그인→rejoinRoom:true+roomInfo 재전송 / 신규→lobby) 확인 후 삭제. 정식 유닛테스트는 클라 테스트 개발자 담당.
- 커넥터 config 불변식: `packetTimeoutMillis > pingIntervalMillis`(기본 5000>3000 OK).
- **세션 지속(F5 복원, 완료)**: `net/session-storage.ts`(sessionStorage, SSR 가드) — nickname/guestId 지속. 실 어댑터가 `getOrCreateGuestId()`(없을 때만 생성, 있으면 재사용)로 인증 → F5 새로고침=콜드스타트여도 같은 계정 재로그인 → 서버 onRejoinRoom → rejoinRoom 분기 복원. 라우트 부트스트랩: store nickname 없으면 `loadNickname()`로 복구해 자동 connectAndLogin(로비 리다이렉트 안 함). 플랫폼 로비(/) 진입 시 `clearSession()`(세션 이탈). localStorage 아님(멀티탭 guestId 충돌 회피). 유닛 확인: guestId 재사용 안정 / clear 후 신규.
- **대기실 F5 멈춤 버그 근본수정(완료)**: 증상=대기실 F5 시 "연결 중"에 영구 정지(인게임 F5는 정상). 근본원인=**레이스**: 서버 onRejoinRoom 의 RoomInfoNoti 가 `await user.login()` 도중 소켓 수신→applyRoomInfo 가 phase="room" 설정, 직후 `loggedIn` 핸들러가 rejoinRoom 분기에서 **무조건 setPhase("connecting")** 로 덮어써 정지(대기실은 이후 추가 Noti 없음). 인게임은 GameStateNoti 가 loggedIn 뒤 도착하는 타이밍이라 우연히 정상이었음. **수정**: loggedIn rejoin 분기에서 이미 room/game/result 스냅샷이 있으면 phase 를 덮어쓰지 않음(단조 전환). 이벤트→store 배선을 `net/apply-net-event.ts`(순수 함수 `applyNetEvent`)로 추출해 SessionProvider 와 유닛테스트 공용(레이스 순서 결정적 재현 가능). 안전장치: 라우트에서 connecting+connected 5s 지속 시 로비 폴백(무한 멈춤 방지).
- **잔여**: 소켓 드롭 감지 후 자동 connectAndLogin 재호출하는 auto-reconnect 루프(트리거)는 미구현. 복귀 분기 로직 + F5 세션 지속 + 대기실 레이스 수정은 완료.
