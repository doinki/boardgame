# GameAnvil 진행 상태

- 프로젝트: 웹 보드게임 플랫폼 (첫 게임: 스플렌더)
- 클라이언트 플랫폼: Web (TypeScript, 브라우저) — `frontend` 폴더 구조 사용
- 최초 실행일: 2026-07-24

## 회차(iteration)
- 현재 iteration: 3 (마지막 회차)
- 총 회차 수 N: 3 (사용자 승인 완료 2026-07-24)
- 1회차: 완료·중간 인도(2026-07-26). 2회차: 완료·중간 인도(2026-07-26). 3회차: 사용자 진행 지시(2026-07-26).
- 회차 스코프:
  - 1회차: 플랫폼 뼈대 + 접속/로비/매칭2종/대기실 (메시지 1~6, 화면 001~006). 게임 규칙 없음.
  - 2회차: 스플렌더 코어(딜·턴엔진·4액션·초과반환·전체 스냅샷 동기화, 메시지 7~12, 화면 007).
  - 3회차: 귀족·15점 마감·타이브레이크·재접속/드롭·턴타이머·결과화면/다시하기 (메시지 13~16, 화면 008 + 007 보강).

## Phase 진행

| Phase | 이름 | 상태 |
|-------|------|------|
| 시작 시 동작 | 환경점검/진행파악 | 완료 (JDK25 자동 보완 후 공통 점검 통과) |
| 1 | 자기소개 출력 | 완료 |
| 2 | 요구사항 수집 및 저장 | 완료 |
| 3 | 기획 생성 | 완료 (문서 11개, milestones N=3 제안) |
| 4 | 기획 검수 | 완료 (PASS, minor 참고 6건) |
| 5 | 개발 및 테스트 코드 작성/수정 | 1·2·3회차 완료 (서버·클라 개발 + 테스트코드 전부) |
| 6 | 테스트 수행 | 1·2·3회차 완료 (서버 30/30·클라 vitest 153·게임/결과/로비F5 E2E). F5 새로고침 인게임/대기실 복원만 known-issue(후속) |
| 7 | 회차 마감 | 1·2회차 중간 인도 / **3회차 완료 (iteration==N → 최종 인도)** |
| 8 | 최종 인도 | 완료 |

## 재개 지점 (RESUME)
- 위치: **Phase 7 완료 후 일시 정지. 다음 = Phase 5, 3회차(iteration 3 / N=3, 마지막 회차)**.
- 상태: 1·2회차 완료·인도. 2회차 산출물을 사용자가 직접 확인 중(사용자가 "멈추고 직접 확인 후 진행" 선택). 2026-07-26 정지.
- 사용자 확인용 실행법: 서버 `cd server && JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain` → 클라 `cd frontend && pnpm dev`(http://localhost:3000). 2탭으로 방 만들기/코드 입장 또는 빠른매칭 → 게임 시작 → 보드/4액션 플레이.
- 재개 시 할 일(사용자가 "재개/3회차 진행" 지시하면):
  1. index.md·agntids.md 읽어 상태 복원. iteration을 3으로 증가 기록.
  2. milestones.md 3회차 스코프 확정: 귀족 자동판정·15점 마감+최종 라운드+동점 처리·재접속/드롭·턴 타이머·결과 화면 008·다시하기. proto 메시지 13~16(NobleVisit/PlayerConnection/GameOver/Rematch).
  3. 개발 순서 서버→클라(codegen)→테스트코드 병렬, 그 후 Phase 6 누적 테스트 → Phase 8 최종 인도.
  4. 3회차 반영 권장(검수/서버 메모): onRejoinRoom 재접속 스냅샷(per-user, 예약카드 마스킹 가능), finalRound state 전이 확정, onLogin isRelogined/isJoinedRoom/isMatching 분기, turnDeadline 타이머. (선택)CardData 공식 수치 교체.
- 원칙: 회차 스코프 밖·이전 회차 산출물 보존, proto append-only(13~16, 기존 불변). 개발자/테스터는 agntids.md의 기존 에이전트 재개.

## 로그
- 2026-07-27: 스플렌더 100vh 무스크롤 재구성 완료 — splendor 라우트 main만 flex/overflow-hidden 바운드(헤더는 flex-1 흡수, 전역 미적용), 보드=고정행(턴/플레이어/귀족)+티어영역 flex-1 min-h-0(카드 aspect-[3/4] h-full 로 가용높이 스케일), 우측 사이드바(뱅크/예약)+max-w-[1600px] 중앙정렬. index.tsx/__root.tsx 미변경(로비 스크롤 유지). typecheck/build OK, vitest 153/153. 치수분석 1280×800/1440×900/1920×1080 무스크롤(넘치면 카드 축소). 브라우저 스크린샷만 MCP 미복구로 미확인.
- 2026-07-27: [UX] 스플렌더 게임 화면 스크롤 제거 요청 — 데스크탑 전용, **100vh 고정·overflow 없음**, 좌우 여백으로 균형. **스플렌더에 한해** 적용(플랫폼 로비/게임선택은 기존 유지). 클라 개발자에 위임(game-board/ splendor 라우트).
- 2026-07-27: 정본 CardData 교체 완료·검증 — CardData.java를 정본 스플렌더 90장+귀족10장으로 하드코딩(3개 독립 재현본 교차검증, 자기색 비용 허용, 잘못된 단순화 제거, 엔진/proto 불변). 엔진 self-check 15 + CardDataTest 5 = 20/20. main 스팟체크: ID대역 40/30/20=90·귀족10(앞서 91/12는 팩토리 정의 오탐)·티어3 단색7/자기색 랜드마크 확인. **서버 테스터 누적 30/30 PASS(회귀 없음, Purchase/Reserve 포함, fresh 서버·JUnit XML 교차검증).**
- 2026-07-27: 카드 젬 아트 완료 — card-view.tsx에 인라인 SVG CardGemArt(파셋 폴리곤, 명암=opacity, defs/filter/animation 미사용→경량·SSR안전), 색=보너스(GEM_VAR), 티어=명도/광택 차등(T1 0.62/T2 0.82/T3 1.0), 하단 from-card 페이드로 정보 가독성 유지, 신규 의존성 0. typecheck/build OK, 누적 vitest 153/153 통과. 브라우저 스크린샷만 MCP 미복구로 미확인(렌더 sanity로 대체).
- 2026-07-27: [개선] 카드 이미지 추가 요청 — 공식 아트는 저작권/외부의존 불가 → **테마형 젬 아트(자체 SVG/CSS, 보너스색·티어 기반)**를 card-view에 추가(클라 전용, 서버 CardData 교체와 병렬). 자체완결(외부 CDN 없음)·럭셔리 톤·카드 정보 유지.
- 2026-07-27: [인도 후 개선 요청] 사용자 확인 — 카드 데이터가 공식 아님(대표 세트), 셔플은 정상(new Random 매 게임, SplendorEngine.deal Collections.shuffle 확인). "안 섞여 보임"의 원인=대표 데이터 저다양성. 사용자 승인 → **CardData를 실제 공식 스플렌더 90장+귀족 10장으로 교체** 지시(엔진/proto 불변, CardData만). 교체 후 서버 self-check+GameHammer 재검증, 클라 렌더 확인. + start.sh(루트 LAN 실행 스크립트) 추가, .gitignore 서버/클라 포괄 재작성 + build/.gradle/log 언트래킹 완료.
- 2026-07-26: **사용자 결정 — "최종 인도 진행(F5는 후속)".** F5 새로고침 재접속 복원은 알려진 후속 과제로 문서화(현재 30s 후 로비 복귀, 멈춤·크래시 아님; 서버 rejoin은 GameHammer로 검증됨). 나머지 완성 게임 최종 인도. iteration==N(3)이므로 Phase 7 완료→Phase 8 최종 인도.
  - **알려진 후속 과제**: ① F5 새로고침 인게임/대기실 복원(브라우저 중복로그인 relogin 경로 onRejoinRoom 푸시 확인 필요, 브라우저 MCP 복구 후 마무리) ② CardData 공식 수치화(대표 세트→공식, CardData만 교체) ③ 상대 예약카드 마스킹 상시 적용(현재 rejoin 스냅샷만) ④ 소켓드롭 자동 재접속 루프.
- 2026-07-26: 최종 게이트 재검증 — vitest 153/exit0/typecheck OK, 조기 바운스 제거 확인. 그러나 **F5 복원 여전히 실패**(인게임·대기실 둘 다 phase가 connecting에 30s 갇힘→백스톱 로비). 5s→30s로도 안 됨=타이밍 아님.
- 2026-07-26: [오케스트레이터 코드 진단] applyNetEvent/session-context/부트스트랩 로직 정상(스냅샷 도달 시 phase 전환, 유닛 153 증명). F5 시 connection=connected는 store 반영되나(구독 살아있음) phase는 connecting 갇힘 → **rejoin 시 스냅샷(RoomInfo/GameState) 이벤트가 클라에서 emit 안 됨**이 핵심. 서버측 rejoin 스냅샷 전송은 GameHammer ReconnectTest(클린 재로그인)로 통과하나, **브라우저 F5=옛 세션 생존 중(60s) 동일계정 중복로그인** 경로라 이 경로에서 onRejoinRoom 스냅샷 푸시 여부를 런타임 로그로 확인 필요. **그런데 브라우저 MCP(Playwright/chrome-devtools) 전부 단절→라이브 재현·검증 불가**. F5 재접속 복원만 미해결(그 외 전부 완성·검증). req.md 재접속="가능 범위 내". → 사용자에 진행 방식 문의.
- 2026-07-26: 폴백 교정 — splendor.tsx 고정 5s 폴백 제거 → login 플래그 분기(isJoinedRoom/isMatching=false→즉시 로비 / true→스냅샷 대기 유지), 연결오류 신호(onDisconnect/onSessionClose→error 화면), 30s 관대 백스톱, "세션 복원 중…" 문구. typecheck/build OK, apply-net-event 로직 불변(유닛 4/4 유지). 라이브 F5는 그 세션 브라우저 미복구로 미실행→테스터 재검증. → 클라 테스터 최종 라이브 F5 3케이스 재검증 지시.
- 2026-07-26: 최종 F5 재검증 — vitest 153/5회 exit0/typecheck OK(flaky 재발0). 그러나 **라이브 F5 복원 회귀**: 인게임·대기실 둘 다 "세션 복원 실패→로비". 원인=이번에 추가한 splendor.tsx **5초 폴백이 실제 재접속+스냅샷 지연(~8~10s)보다 먼저 발동**해 복원 가로챔(이전 정상이던 인게임 F5까지 회귀). 레이스는 단조가드로 이미 해결됨 → 폴백이 과도. 교정 지시: 고정 5s 타이머 폐기, **login 결과 플래그 게이팅**(isJoinedRoom/isMatching=false→즉시 로비 / true→스냅샷 대기, 최후 안전은 ≥20~30s 또는 연결오류 신호만). 재검증 필요.
- 2026-07-26: rejoin 레이스 영구 회귀 테스트 추가 — apply-net-event.test.ts 6개(핵심: roomInfo(room)→loggedIn{rejoin} 순서에서 phase "room" 유지) → **누적 153/153, 5회 연속 exit0, typecheck0**. 근본수정 제거 시 즉시 실패하는 가드. → 클라 테스터 라이브 F5 3케이스 재검증 지시.
- 2026-07-26: 대기실 F5 멈춤 근본 수정 — **원인=레이스**: loggedIn이 await login 후 emit되는데 rejoin RoomInfoNoti가 login await 중 도착해 phase="room" 세팅 → 직후 loggedIn rejoin 분기가 무조건 setPhase("connecting")로 덮어씀 → 대기실 영구 정지(인게임은 GameStateNoti가 loggedIn 뒤라 우연히 회피). 수정: rejoin 분기 단조 전환(스냅샷 phase 있으면 connecting skip), 배선을 순수함수 net/apply-net-event.ts로 추출, 라우트 5s 무응답 로비 폴백. 결정적 유닛 4/4, typecheck/build OK. 라이브 F5는 MCP 브라우저 다운으로 미실행→테스터 재검증 + 영구 회귀 테스트 추가 지시.
- 2026-07-26: flaky 해결 — join-by-code-dialog/play-menu 테스트에 vi.useFakeTimers+clearAllTimers(input-otp 내부 setTimeout이 teardown 후 발화하던 것 차단). pnpm test 5회 연속 exit0 + 147 통과, typecheck0. 프로덕션 무수정.
- 2026-07-26: F5 재검증 — 회귀 없음(vitest 147 유지, typecheck OK). **인게임 F5 ✅ 보드 복원**, **로비 F5 ✅ 유지**. **대기실 F5 ❌ "서버에 연결하는 중…" 15s+ 멈춤(신규 결함)**. 근본원인 조사: 서버 onRejoinRoom은 대기실/결과 시 RoomInfoNoti 전송함(SplendorRoom.java 181~184 확인), 클라 applyRoomInfo도 room.state→phase 매핑함(game-store.ts 115~127 확인) → 테스터 추정("서버 미전송")과 달리 전달/리스너 타이밍 등 미묘 이슈 의심 → 클라 개발자에 진단+근본수정 지시(+무한 connecting 방지 안전장치). **flaky(저심각)**: join-by-code-dialog input-otp setTimeout이 jsdom teardown 후 발화→6회 중 1회 exit 비0(어세션 항상 147통과)→client-test-developer에 타이머 정리 지시.
- 2026-07-26: 클라 세션 지속 보완 완료 — net/session-storage.ts 신설(sessionStorage: getOrCreateGuestId 재사용·nickname 저장·clearSession, SSR 가드), 실 어댑터가 저장 guestId로 인증(F5=같은 계정 재로그인), 부트스트랩(/games/splendor) 저장 nickname 복구·자동 재로그인(로비 리다이렉트 안 함), 로비(/) 진입 시 clearSession. typecheck/build + 유닛 2/2 통과. F5 시 isJoinedRoom→rejoin 분기로 보드/대기실 복원, 60s 초과·로비 이탈 시 로비. 잔여(스코프밖): auto-reconnect 루프(트리거) 미구현. → 클라 테스터 재검증(누적 vitest 회귀 + F5 E2E) 지시.
- 2026-07-26: 클라 테스터 3회차 — 누적 vitest 147/147 + typecheck/build 통과. E2E: 결과화면008(상대이탈 GameOver→순위/승자) ✅, 다시하기(대기실 복귀) ✅, 턴 타이머 렌더 ✅. **재접속 F5**: 새로고침 시 로비 이동·보드 미복원 관찰 — 원인=클라 세션 무지속(nickname/guestId persist 없음)+랜덤 guestId → 콜드스타트로 rejoin 분기 미도달. rejoin 분기·서버 스냅샷 자체는 단위(session-context-reconnect)/통합(ReconnectTest)로 검증됨. → **마무리 지시**: sessionStorage에 nickname+guestId 지속(F5 시 같은 계정 재로그인→기존 rejoin 분기로 보드 복원). 재접속 3회차 스코프 완성.
- 2026-07-26: **서버 테스터 3회차 누적 완수 — 30/30 PASS**(회귀 25 + 신규 5[TurnTimer/DropGameOver/Rematch2/Reconnect], fresh 서버 1회 실측, JUnit XML failures=0, 포트/프로세스 정리). 회귀 손상 없음.
- 2026-07-26: 클라 테스트코드 3회차 완수 — 34 신규(game-result/mock-rematch/session-context-reconnect/session-context-events, result-screen/game-board-endgame 컴포넌트) + 1·2회차 113 보존 = **누적 147/147 통과 + typecheck 통과**. 재접속 분기·결과화면·귀족토스트·타이머·연결배지 커버. 실서버 무의존. → Phase 5(3회차) 완료, Phase 6(3회차 누적 테스트) 시작.
- 2026-07-26: 서버 테스트 3회차 완수 — 통합 5개 추가(TurnTimer/DropGameOver/Rematch2/Reconnect) + 1·2회차 25 보존 → **fresh 서버 라이브 누적 30/30 PASSED**. 회귀 자동 포착·수정(GameDealTest turnDeadline 0→>0, 타이머 도입 정합). 커버 경계: 귀족 자동방문·15점 종료·동점은 통합 비용 과도→엔진 self-check 15/15로 커버(통합은 드롭→GameOver 대표). 재접속 스냅샷 상대 예약 마스킹=0 확인. **운영: userTimeout 60s 유저 잔류→테스터 fresh 서버 1회 실행 권장**(계정ID JVM salt 적용).
- 2026-07-26: 3회차 클라 재접속 분기 완결 — loggedIn 이벤트에 rejoinRoom/matching 플래그, session-context 분기(matching→매칭UI / rejoinRoom→로비 리셋 안 하고 서버 스냅샷이 phase 결정 / else 로비), 라우트 강제 setPhase("lobby") 제거. Mock 재접속 스냅샷 재전송. typecheck/build/gen:proto 통과, Mock 복원 2/2. 잔여(스코프밖): 소켓드롭 감지 자동 재접속 루프(트리거)—req.md "가능 범위 내" 초과라 미구현, 분기 로직은 완료. → 클라 테스트코드 3회차 재개.
- 2026-07-26: 3회차 클라 1차 — gen:proto(17~21), 결과화면008(순위/승자/공동승/reason/다시하기), 귀족 UI+NobleVisit 토스트, 턴 타이머 카운트다운(≤10s 강조), 연결 배지(PlayerConnection), finalRound 배너, 상대 예약 마스킹, facade rematch+신규 Noti 배선(시그니처 유지). typecheck/build/gen:proto + dev SSR 200. **잔여 지시**: 재접속 자동 복귀 분기(로그인 isRelogined/isJoinedRoom/isMatching→진행중 세션 복원, pitfall.client-ts.login-result-reconnect-state-unchecked)—3회차 스코프라 마무리 지시함. 브라우저 E2E(승패→결과)는 MCP 브라우저 다운으로 미실행→Phase6 테스터 이관.
- 2026-07-26: 3회차 서버 완료 — proto 17~21 append(NobleVisit/PlayerConnection/GameOver/RematchReq/ResultRow, 1~16 불변), 귀족 자동판정(NobleVisit→GameState 순서), 15점 마감+최종라운드+동점 타이브레이크(GameOver ranking), 재접속 onRejoinRoom per-user 스냅샷(상대 예약 마스킹), 드롭 onLeaveRoom+PlayerConnectionNoti(1명 잔류=OPPONENTS_LEFT승), 턴 타이머 60s(turnDeadline·세대가드·만료 시 기본행동), RematchReq(RESULT→대기실). Config userTimeout 60000. 엔진 self-check 15/15, compileJava+generateProto exit0, 부팅 OK. 설계메모: DISCONNECTED 전이는 미브로드캐스트(2.2 onDisconnect 룸컨텍스트 불가, 클라 소켓감지로 표시)/정규 브로드캐스트는 예약 마스킹 미적용(단일 sendToClients)/CardData 대표세트 유지. → 클라 개발(codegen+결과008+귀족/타이머/재접속 UI)+서버 테스트(누적) 병렬 재개.
- 2026-07-26: **2회차 중간 인도 완료.** 사용자가 잠시 정지→직접 확인 후 "이제 3회차 진행" 지시 → iteration=3(마지막)로 증가, Phase 5 복귀. 3회차 스코프: 귀족 자동판정·15점 마감+최종 라운드+동점 처리·재접속(onRejoinRoom per-user 스냅샷)/드롭(PlayerConnectionNoti)·턴 타이머(turnDeadline)·결과 화면 008·다시하기. proto 메시지 13~16(NobleVisit/PlayerConnection/GameOver/Rematch, 실제 msgId는 17~20 append-only). CardData 공식 수치 교체는 미요청→대표 세트 유지. 1·2회차 산출물 보존.
- 2026-07-26: **클라 테스터 2회차 완수** — 누적 vitest 113/113 + typecheck + build 통과, **게임액션 E2E 5종(3색·2동색·예약+황금·구매·초과반환) 실서버 양쪽 클라 재렌더/턴 전환 Playwright 검증**(chrome-devtools 끊김→playwright). 회귀 없음. 환경 참고: 공유 Playwright 브라우저에 외부 동시 접속 간섭 있었으나 고유 닉네임으로 재구성해 완주(단일 공유 인스턴스 동시사용 주의). → Phase 6(2회차) 완료, Phase 7(2회차 중간 인도) 진입.
- 2026-07-26: **서버 테스터 2회차 누적 완수 — 25/25 PASS**(회귀 1회차 9 + 신규 2회차 16, cleanTest 라이브 실측, JUnit XML 교차검증 failures=0, 포트/프로세스 정리). 회귀 손상 없음.
- 2026-07-26: 2회차 클라 테스트코드 완수 — 43 신규(store game-state/mappers, mock 인게임 액션, session-context 인게임, game-board/discard-dialog/player-panel 컴포넌트) + 1회차 70 보존 = **누적 113/113 통과 + typecheck 통과**. 실서버 무의존. → Phase 5(2회차) 완료, Phase 6(2회차 테스트 수행) 시작.
- 2026-07-26: 2회차 클라 완수 — gen:proto(7~12+CardView/NobleView), 보드007(스냅샷 렌더: 턴배너/플레이어패널/귀족/3티어×4카드/토큰더미/내 예약), 4액션(토큰획득·예약+황금·구매[할인·황금대체 미리보기]·초과반환모달), facade 게임액션 추가(Mock+실 both, 1회차 시그니처 유지), store GameSnapshot/applyGameState/applyTurnChanged(1회차 픽스처 보존). typecheck/build/gen:proto 통과. **실서버 2인 스모크로 딜→GameStateNoti 보드 렌더 검증**. ⚠️ 게임 액션 클릭 왕복 스모크는 MCP 브라우저(chrome-devtools 연결끊김/playwright 크래시)로 미완 — Phase6 클라 테스터에서 브라우저 복구 시 재시도(서버25/25+동일 send 플러밍+Mock 클라테스트로 간접 커버). → 클라 테스트코드 2회차 재개.
- 2026-07-26: 서버 테스트 2회차 완수 — 게임코어 16개 추가(GameDeal/TakeTokens6/TurnProgression2/ReserveCard3/PurchaseCard3/DiscardTokens1) + 1회차 9개 보존. Noti 리스너 검증, 관측기반(랜덤 딜 대응), 브로드캐스트 레이스 수정(단일 관측자 지속 구독 큐). **라이브 누적 25/25 PASSED**. 미커버: 3004(더미소진, 초기엔 재현불가), 귀족/마감/재접속(3회차).
- 2026-07-26: [2회차 서버 참고] msgId 실제값=9~16(문서 7~12; 1회차 서브메시지가 7·8 점유, append-only 1~8 불변, 이름기반 codegen이라 호환). **후속 추적**: ① CardData가 공식 스플렌더 수치와 1:1 아님(대표 세트, 장수/규칙 정확, CardData만 교체하면 공식화 — 3회차/사용자 요청 시) ② 예약 카드 ID 마스킹 미적용(단일 GameStateNoti라 상대 예약 노출 → per-player 스냅샷 필요, 3회차 후보). turnDeadline/finalRound=0/false(3회차 타이머·마감).
- 2026-07-26: 2회차 서버 개발 완료 — proto 메시지 7~12 append(GameStateNoti/TakeTokens/Reserve/Purchase/Discard/TurnChanged)+CardView/NobleView(1~6·기존 파일 보존), game/ 엔진(Card/CardData/GameState/Gem/Noble/Player/SplendorEngine), SplendorRoom에 핸들러 8~11 배선(이벤트순서 GameStarted→PLAYING→GameState→TurnChanged, 턴/상태 게이트·초과반환·황금대체·보너스할인). compileJava+generateProto BUILD SUCCESS(exit0). → 클라 개발(codegen+보드007)+서버 테스트코드(누적) 병렬 재개.
- 2026-07-26: **1회차 중간 인도 완료.** 사용자 "바로 2회차 이어서 진행" 선택 → iteration=2로 증가, Phase 5 복귀. 2회차 스코프: 스플렌더 코어(딜·턴엔진·4액션[3색/2동색/예약+황금/구매 할인·황금대체]·10개 초과반환·전체 스냅샷 GameStateNoti), 메시지 7~12(GameState/TakeTokens/ReserveCard/PurchaseCard/DiscardTokens/TurnChanged), 화면 007 보드. 귀족·15점 마감은 3회차. 1회차 산출물 보존·proto append-only 엄수. 개발 순서 서버→클라→테스트.
- 2026-07-26: 클라 테스트 설정 보완 완료 — vitest.config.ts에 gameanvil-connector alias 추가 + session-context.test.tsx는 vi.mock으로 createNetworkClient→MockNetworkClient 주입(REAL_NET_READY 무관, 브라우저 전용 커넥터 jsdom 미로드). **vitest 70/70 통과 + typecheck 통과**(프로덕션 코드 무수정). → **Phase 6 완료(전부 그린), Phase 7 1회차 마감 진입.**
- 2026-07-26: 클라 테스터 수행 — typecheck/build 통과, **실서버 E2E 스모크 전 흐름 통과**(비공개방·빠른매칭·나가기 동기화, chrome-devtools MCP; playwright는 프로파일 락). vitest 66/70(4 미실행: session-context.test.tsx suite 로드 실패 — vitest.config.ts에 gameanvil-connector alias 누락, 제품 아닌 테스트 설정 결함). → client-test-developer에게 alias 보완+재실행(70/70) 지시.
- 2026-07-26: **서버 테스터 수행 완수 — 9/9 PASS**(TC1~7, 라이브 서버 백그라운드 기동 후 cleanTest로 캐시 없이 실측, 포트/프로세스 정리). 환경 이슈 없음.
- 2026-07-26: KB 교차확인(main 환경) — 룸매칭 취소 시맨틱 검증. matchRoom엔 취소 전용 API 없음(matchUserCancel/matchPartyCancel은 유저/파티 매칭 전용). 룸매칭은 방에 있는 상태라 취소=leaveRoom()이 정식 → 클라 구현 정확, 검수 minor#5 "룸매칭 취소 API 재확인" 해소. (회차3 대비 메모: onLogin isRelogined/isJoinedRoom/isMatching 분기 필요, config packetTimeout>pingInterval 불변식.)
- 2026-07-26: 웹 클라 실 커넥터 어댑터 완수 — SDK zip 벤더링(vite alias+tsconfig paths, file: dep churn 회피), 동적 import(SSR 안전), protobufjs 7.x/pbts+커넥터 insertCode codegen, gameanvil-client.ts 실호출(connect[/gameAnvil 경로]→auth(게스트)→createUser(SplendorGame,subId1)→registerProtocol→setMessageCallback→login(SplendorUser,"") / namedRoom(6자코드) / matchRoom(SplendorPublic) / EnterRoomReq / PlayerReady / StartGame). REAL_NET_READY=true. **실서버 2인 스모크 전 흐름 통과**. typecheck/build/gen:proto 통과. facade 시그니처 유지. (해당 서브에이전트 세션은 KB 툴 미로드라 커넥터 API를 SDK dist/types로 검증). → **Phase 5 완료, Phase 6(테스트 수행) 시작.**
- 2026-07-26: 서버 테스트 완수 — GameHammer V2로 전면 재작성(2.2.0-v20260722-jdk25; v20260511은 Nexus 404라 정정), V1 폴백 폐기. server-test/ 독립 프로젝트, proto SSOT srcDir 공유. **라이브 서버 기동 후 ./gradlew test 9/9 PASSED**(TC1~7). V2 방식: registerProtocol→connectAndAuthentication→createUser(serviceName,subId)→login(userType,channelId) / sendToUserAsync / setPacketListener+toProtoBufferMessage(Noti 리스너 검증).
- 2026-07-26: 클라 테스트코드 작성 완수 — vitest 10파일/70테스트 통과 + typecheck 통과(Mock/facade/store/component, 실서버 무의존). vitest.config.ts를 vite.config.ts와 분리(SSR 플러그인 회피). 실행은 Phase6 client-tester 담당.
- 2026-07-26: 개발자 1차 보고(둘 다 KB 복구 직전 폴백 상태). server-test: server-test/ 별도 프로젝트에 5개 테스트(TC1~7 connect/room/match/ready·start/reject) 작성·컴파일 성공, gamehammer 2.1.0-jdk11 폴백. client: codegen(protobufjs)·store·화면001~006·럭셔리테마 완성, Mock Playwright 전 흐름 통과, 실 어댑터는 TODO(REAL_NET_READY=false). → KB 복구 반영해 client는 실 커넥터 완성, server-test는 gamehammer 2.2.0-jdk25 교체 지시. 클라 테스트 개발자(client-test-developer) 스폰(Mock/facade 기준 Vitest).
- 2026-07-26: **KB 복구** — 사용자 VPN 연결로 KB MCP(10.146.215.155:7811) 도달 정상(meta.downloads 조회 성공). 커넥터 좌표 확보: TS 커넥터 zip=https://static.toastoven.net/prod_gameanvil/files/v2_2/gameanvil-connector-typescript.zip (HTTP200), GameHammer V2=com.nhn.gamehammer:gamehammer:2.2.0-v20260511-jdk25 (사내 Nexus https://nexus.nhnent.com/content/repositories/releases/, HTTP200, vthread+Netty·V1 Scenario DSL 폐기). client-developer/server-test-developer에게 커넥터·GameHammer 실호출부까지 완성 지시. (커넥터 API는 KB 조회로만, 추측 금지)
- 2026-07-26: 사용자 결정 — "커넥터 제외 부분만 먼저 진행". 내부망 복구 후 커넥터 SDK 도입 + net 어댑터 실호출부 마무리. (KB 복구 확인 시 client-developer/server-test-developer에게 커넥터·GameHammer 실호출부 이어서 지시)
- 2026-07-26: **블로커** — GameAnvil KB MCP(http://10.146.215.155:7811/mcp, 내부망) 도달 불가(패킷 100% 손실). 이 KB가 TS 커넥터 SDK 다운로드 좌표·커넥터 API의 유일 SSOT라, net 어댑터 실호출부 구현 불가. 서버는 로컬 gradle 캐시로 영향 없음. 대응: 클라 개발자는 커넥터 비의존 부분(codegen/store/화면001~006/테마/facade) 선행, 커넥터 어댑터는 TODO 격리. 사용자에게 내부망/VPN 복구 요청. (서버 테스트 GameHammer도 동일 KB 의존 가능성 있어 주시)
- 2026-07-26: 서버 1회차 완수 보고(빌드·codegen·부팅 All nodes ready 검증). 서버 설계 결정(클라 반영 전달 완료):
  · 핸들러는 SplendorRoom 내부 @GameRoomMapping(별도 핸들러 클래스 대신).
  · 닉네임은 EnterRoomReq로 수신(create/join payload 미파싱).
  · 방코드=클라 생성 6자 코드를 namedRoom 이름으로 create/join. 서버 RoomInfoNoti.roomCode는 표시용 식별자.
  · StartGame "전원 준비"=호스트 제외 전원. userTimeout=5000(재접속60s는 회차3), channelIDs=[[""]], subId=1 권장.
  · MCP config validator는 인프라 타임아웃으로 미실행 → 서버 정상 부팅으로 대체 검증.
- 2026-07-26: 재개. server-developer가 API 오류(ENOTFOUND)로 중단되어 산출물(server/·proto) 미생성 확인 → 재시도 지시. 루트 draft-private-contract/platform-game.md는 우리 기획과 다른 아키텍처(iframe 허브) 문서라 무시(삭제 안 함).
- 2026-07-24: 최초 실행. 공통 사전점검에서 JDK 25 미검출 → openjdk@25(Homebrew) 설치 + .zshrc에 JAVA_HOME/PATH 등록 → 재점검 통과.
- 2026-07-24: 요구사항 확정(스플렌더/Web/방코드+빠른매칭/모던 미니멀 럭셔리) → req.md 저장.
- 2026-07-24: planner 기획 문서 11개 생성, milestones N=3 제안.
- 2026-07-24: plan-evaluator 검수 PASS. 개발 시 반영할 유의점:
  · 서버 테스트는 Noti 리스너 기반 검증(요청-응답 reply 아님).
  · @GameRoomMapping 핸들러 반환타입 void/Packet/GeneratedMessage/Builder만.
  · proto append-only(회차별 msgId 불변), 기존 메시지 사이 삽입 금지.
  · serviceName=SplendorGame/userType=SplendorUser/roomType=SplendorRoom/channelId="" 를 클라·서버·Config 3곳 글자 그대로 통일.
  · minor 문서 정정(회차3 반영 권장): onReLogin→onRejoinRoom, finalRound state 전이 여부 확정, 세션/인게임 상태머신 주석, 드롭 후 복귀 규칙, 룸매칭 취소 API 재확인, 귀족 다수충족 자동부여(의도적 단순화).
