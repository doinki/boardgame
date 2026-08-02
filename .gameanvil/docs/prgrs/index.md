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

## 재개 지점 (RESUME) — 2026-07-30 정지 (최신)

> **상태: Phase 8(최종 인도) 완료 후 "인도 후 개선(post-delivery)" 단계. iteration 3 / N=3 유지(새 회차 만들지 않음).**
> 2026-07-30 사용자 지시로 일시 정지(토큰 만료 대비). 아래 순서대로 재개하면 된다.

### 재개 시 첫 3가지
1. `index.md`(이 파일) + `agntids.md` 읽기. **구 세션 에이전트는 SendMessage로 재개 불가**(2026-07-30 실증) → **동일 역할 에이전트를 새로 스폰하고 프롬프트로 컨텍스트를 복원**시켜라(`.gameanvil/docs/` + 해당 소스 디렉터리를 읽게 함).
2. 정지 시점 보고 미수신분 확인: `ts-client-dev`(#7 진행도·미회신 3건), `client-test-dev`(A~F 진행도), `planner`(문서 마무리). **보고가 안 오면 산출물을 직접 검증**하는 방식이 이번 세션에서 잘 작동했다(git status + 스크립트 검증).
3. 작업 트리 상태 확인: `git status`, `cd frontend && pnpm typecheck && pnpm build && pnpm test`(기대 153+), `server/`는 `JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew test`(기대 23/23).

### ✅ 2026-08-02 갱신 — 아래 1~4번은 **전부 완료**됐다
> **#7 아트 통합 완료·승인**(대비 1.71→5.04, 로드 2.02MB, layout shift 0 증명) / **F 치수 회귀 스위트 완료**(75단정·결함주입 6/6 red·devDependency 0) / **후속 2건 완료**(타이머 대비 7.10→13.27, ≤5s 링 오정보 제거) / **planner 문서 마무리 완료**(한글명 전수 대조 0불일치). 상세는 2026-08-02 로그 3건 참조.
> **게이트 현황(오케스트레이터 직접 실측)**: typecheck exit0 / `pnpm test` **241/241** / `pnpm test:layout` **75/75**(quick 37/37 18.3s) / 서버 통합 30/30.
>
> **사용자 판단 3건 — 2026-08-02 전부 결정 완료:**
> 1. **귀족 전설 배정 = 현행 유지**(사용자 결정, 기획 권고 채택). 자동 규칙 배정 그대로. 나중에 전승 기준으로 바꾸려면 `art-direction.md` §3.5 **예외 고정표 10행**만 추가하면 되고(결정성 유지), **화면 코드 변경 0 — 생성물 `NOBLE_POKEMON` 매핑만 바뀐다**(`NobleChip`이 `noblePokemon(nobleId)`로만 조회). 단 §5.2에 따라 **배경 실루엣도 함께 바뀐다**(의도된 연동, 추가 다운로드 0). 현재 귀족 칩은 요구 색 조건을 삽화와 분리된 열에 두어 어떤 전설이 배정돼도 판독 불변.
> 2. **코드 포맷 = 현행 유지**(사용자 결정). `.prettierrc`(semi:false/printWidth:80)와 실제 `src/` 95개 파일이 불일치해 **`pnpm check`는 게이트가 아니다**. 신규 코드는 주변 스타일(semi, width 100)에 맞추는 것이 실질 관행. 나중에 정리하려면 **설정을 실코드에 맞추는 쪽이 diff가 작다**.
> 3. **git 인덱스 정리 완료**(사용자 승인 후 `git add -A` 실행). 검증: 스테이징된 `turn-indicator.tsx` **179줄**(구 131줄) + `text-foreground/90` + `remainingArcPath` 포함, `card-view.tsx` 링 강화 포함, **미스테이징 잔여 0**. **커밋은 하지 않음**(HEAD `b37f53c` 그대로) — 커밋 시점·메시지는 사용자 결정. 인덱스가 구버전으로 남았던 원인은 미상(훅 또는 선스테이징 추정)이며, 에이전트들에게는 `git add`·커밋 금지를 계속 지시해 둠.
>
> **미처리로 남은 실제 항목은 아래 5번의 결함 1건뿐이다**(미상 userId `"0"` 정규화 — 실피해 없음). 나머지 2건(`CostSlots` 주석 드리프트 / ≤5s 링 비율)은 해소됐다.
>
> 로컬 실행: GameAnvil `server/`에서 `./gradlew runMain`(18200+18300), 프론트 `pnpm -C frontend dev` → **http://localhost:3000**(`package.json`이 `--port 3000`. 이전 기록의 3001은 옛 값).

### (이력) 정지 시점의 남은 작업 (우선순위 순)
1. **#7 포켓몬 아트 통합** ← *착수 직후 정지. 여기서 재개.*
   - 정본: `.gameanvil/docs/plan/art-direction.md`(8섹션 스펙, §2 색↔타입 / §5 배경 레이어+§5.3 측정가능 가독성 기준 / §6 에셋규격 / §7 검수기준), 매핑 정본 `frontend/src/games/splendor/pokemon-mapping.gen.ts`, 에셋 `frontend/public/pokemon/{art,sprite}/`(재생성 `pnpm gen:pokemon`).
   - **사용자 확정**: ① 테마 범위=**스플렌더 게임 화면(대기실·보드·결과)만**, 플랫폼 공용(로비·게임선택·매칭·`__root`)은 중립 다크 유지(로비 스플렌더 카드/엠블럼만 포켓몬). 근거=플랫폼 확장성 ② 카드에 **이름 표시 안 함(삽화만)**, 단 `alt`/`aria-label`에 `nameKo` 넣기.
   - **최우선 제약**: 카드 **보너스 색을 포켓몬 타입으로 추론하게 만들지 말 것**(명시적 색 테두리·배지 유지). 비용배지·명성·타이머 대비 실측(§5.3). **삽화 로드 전/후 layout shift 0**. 배경은 위계 최하위(기존 테이블 펠트 레이어 대체·병합). 90장 전부 로드 금지(art=카드·배경·귀족 / sprite=칩·토큰). 예약 가로 칩에 소형 sprite 추가.
2. **클라 테스트 정식화 — A~E 완료(241 그린, red 확인 2회). 남은 것은 F뿐.**
   - **F 브라우저 치수 회귀 스위트** (사용자 승인 완료, 미착수). **재개 시 첫 작업 = Mock 기반 보드 렌더 경로 확보**(테스트 전용 진입점 + 결정적 카드 픽스처 — 비용 1~4종이 한 화면에 동시 존재해야 함). 실서버·3001 미사용, 별도 `pnpm test:layout`으로 분리, devDependency 추가 허용(런타임 의존성은 0 유지), **되돌림 시 빨간지 확인 필수**.
   - F가 필요한 이유(테스트 담당 확인): jsdom은 레이아웃을 계산하지 않아 **카드 2배 확대 / 하단 여백 6px / 액션바 ON·OFF 시 카드 위치 불변 / T1 버튼 가시성 / 무스크롤 / 해상도별 카드 스케일 — 어느 것도 자동 가드가 없다.** 되돌려도 vitest는 초록. E는 "슬롯 높이 동일", "액션바 조상 체인에 absolute/fixed 없음", "3티어×4슬롯 유지" 같은 **구조 대리 지표**만 고정한다.
3. **planner 문서 마무리** — 한글명 전수 대조(생성물 `nameKo`가 정본. `req.md` "프리저"→**"프리져"** 등), 확정 2건을 §8에서 확정으로 이동, #5 크레딧·NOTICE 최종안, milestones 영향 판단.
4. 아트 통합 후 **회귀 재검증**: 클라 vitest(현재 **241**) + 치수 회귀 스위트 + (카드 데이터를 또 손대면) `server/` 단위 23 + `server-test/` 통합 30.
5. **테스트 작성 중 발견된 미처리 결함 3건** (2026-07-30 정지 시점 미수정):
   - **[낮음·잠재] `toUserId(null)===toUserId(undefined)==="0"`** → `sameUserId(null, undefined)`가 true. `room-waiting.tsx` 좌석이 `sameUserId(player?.userId, myUserId)`를 쓰는데, 로그인 응답에 userId가 없어 `myUserId`가 `"0"`이 되면 **userId 없는 플레이어/빈 좌석이 "나"로 판정**될 수 있다(현재 SeatCard가 null 조기 반환해 실피해 없음). **미상 id를 `""`로 두면 구조적으로 차단** — 채택 판단 필요.
   - **[문서 드리프트] `card-view.tsx` `CostSlots` 함수 주석이 코드와 불일치**: 주석은 "항상 2행분(COST_H) 예약 + content-start"인데 실제 코드는 **1행 nowrap**(상단 상수 주석은 최신). #6에서 1행으로 바꿀 때 함수 주석만 남은 것. → 주석 정정.
   - **[설계 확인] `≤5s`에서 링이 `strokeDasharray="4 3"` 고정**이라 **잔여 비율 정보가 사라진다**(숫자는 남음). 위급 표현 의도로 계약화됐으나, "몇 초 남았는지 알기 쉽게"가 원래 요구였으므로 **점선을 유지하면서 잔여 비율도 함께 표현하는 쪽으로 개선 권장**.

### 로컬 실행 (사용자 확인용)
- GameAnvil: `server/` 에서 `JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain` (18200 TCP + **18300 WS 동일 프로세스**)
- 프론트: `frontend/` 에서 `pnpm dev` → **http://localhost:3001** (실 커넥터 모드). 멀티플레이는 **탭 2개** 필요(방 만들기→6자 코드 입장 또는 빠른매칭).
- 정지 시점에 둘 다 기동 상태였음(GameAnvil pid 41746, dev pid 84355). 재개 시 재기동 필요할 수 있음.

### 함정·교훈 (재개 시 반드시 인지)
- **카드 비용 인자 순서**: `CardData.card(...)`는 `(id,tier,bonus,pv, onyx,sapphire,emerald,ruby,diamond)` = **black,blue,green,red,white**. white-first로 착각하면 색이 어긋난다.
- **포켓몬 한글명은 PokeAPI `names[ko]`가 정본.** 기억으로 적으면 틀린다(오케스트레이터가 "홍수몬"·"프리저"를 실제로 틀렸다). 문서·코드 모두 생성물 `nameKo` 대조.
- **집계 지표는 색 교환 오류를 못 잡는다**(카드 305 사례). 카드 데이터 회귀의 유일한 기계적 방어선 = `CardDataTest` 대칭 불변식 3종. `server-test/`(통합)에는 없다.
- **레이아웃 성과에 자동 가드가 아직 없다**(실브라우저 실측으로만 증명). F 작업이 그 갭을 메우는 것. 그 전까지 "테스트 초록"이 레이아웃 정상을 의미하지 않는다.
- **소유권 규칙**: 프로덕션 코드=클라 개발자 / **테스트 파일=test-developer 단독**(예외: 이미 존재하는 `user-id.test.ts`) / **GameAnvil 서버(18200+18300 단일 프로세스)=클라 개발자**, 테스터는 테스트 구간만 점유 후 반납.
- **`kill <pid>`는 권한 차단, `pkill -f`는 통과**(비대칭). 라이브 서버 교체 시 사용자 개입 필요. **권한 설정 변경은 사용자 결정 사항이며 에이전트 요청으로 바꾸지 않는다.**
- 서브에이전트가 **보고 없이 프로덕션을 수정한 사례 있음**(userId 정규화) → `git status`로 주기적 확인.

### (이력) 2026-07-26 시점 재개 지점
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
- 2026-08-02: **★ F5 세션 복원 — 해결 완료. 오케스트레이터 브라우저 실측으로 대기실·인게임 모두 확정.**
  · **대기실 F5**: `roomPayload.packets: ["boardgame.splendor.RoomInfoNoti"]` / `rejoinSnapshot: {applied:["RoomInfoNoti"], failed:[]}` / **화면 완전 복원**(방 코드·좌석·호스트 표시까지)
  · **인게임 F5**: `packets: ["GameStateNoti","TurnChangedNoti"]` / `applied: ["GameStateNoti","TurnChangedNoti"], failed: []` / **보드 완전 복원**(카드·귀족·플레이어 패널, 턴 1 내 턴, **타이머 22s로 이어짐**)
  · 검증 환경: chrome-devtools **격리 컨텍스트 2개**(`f5verify`/`f5verify2`)로 2인 구성 → 비공개 방 `KUECN5` 생성·코드 입장·준비·게임 시작 → F5. dev :3000(Vite 캐시 클린), GameAnvil pid 66032(outPayload 수정본).
  · **마지막 원인 = 클라의 `this` 유실**: `const decode = pkt.toProtoBufferMessage; decode(descriptor)` 로 **prototype 메서드를 분리 호출**해 `this.buffer` 접근에서 TypeError → **빈 `catch`가 삼켜** `applied: []`만 남았다. `probeRoomPayload`는 `pkt.getMsgName?.()` 정상 메서드 호출이라 성공했고, **그 비대칭이 원인을 가리켰다**(같은 payload·같은 `getPacket`, 호출 방식만 달랐다). 수정=메서드 호출 복원 + **실패 사유를 `failed[]`에 모아 `console.warn`으로 노출**(무음 실패 금지).
  · 교훈: **삼키는 catch가 진단을 절반 늦췄다.** 일부 실패를 건너뛰는 정책은 타당하나 **사유를 지우면 안 된다.**
  · **부수 관측(후속 과제)**: **빠른 매칭 방의 표시 코드로는 친구가 합류할 수 없다.** 그 코드는 서버가 roomId로 만든 표시용이라, 다른 유저가 "코드로 입장"하면 **같은 이름의 새 방이 생성**된다(실측: 표시 코드 `0000S2` 입력 → 새 PRIVATE 방 생성·본인이 호스트). 그런데 화면에는 코드와 **복사 버튼이 그대로 노출**된다 → 오해 유발. 비공개 방(namedRoom)은 정상 동작. **UX 결함 후보로 기록**(빠른 매칭 방에서는 코드·복사를 숨기거나, 초대 가능한 코드를 별도 제공).
- 2026-08-02: **F5 세션 복원 — 근본 원인 확정 + 양쪽 수정 완료, 최종 실측만 남음(서버 재기동 권한 차단)**
  · **확정 원인**: 재접속 스냅샷의 **정본 경로는 `onRejoinRoom(user, outPayload)` → `LoginRes.roomRejoinPayload` → 클라 `LoginResult.roomPayload`** 인데 **양쪽 끝이 모두 비어 있었다**(서버 outPayload 미사용 / 클라 roomPayload 미독). 서버는 대신 `sendToClients`로 우회 푸시했고, 그 패킷은 커넥터가 `registerUserAgent`를 끝내기 **전(LoginRes 처리 중)** 도착해 `PacketManager.onCallback`이 유저 에이전트를 못 찾아 **무음 폐기**한다. KB 근거: `api.server.2.2.BaseGameRoom#onRejoinRoom`("outPayload 로 룸 상태를 재전송"), `recipe.server.base-game-room-impl` step8, **`recipe.server.out-payload-vs-broadcast-reach` step4**("클라 리스너 큐는 sendToClients 경로만 수신, outPayload는 별도 파싱해야 도달").
  · **서버 수정(18:30, 가법)**: `outPayload.add` 3곳 추가 + 기존 `sendToClients` 5곳 전부 유지(상대 `PlayerConnectionNoti`는 요청자 전용 outPayload로 갈 수 없고, 통합 4건이 그 경로를 단정). **진짜 RED 확인** — 수정 전 서버에서 신규 2건만 정확한 사유로 실패, 기존 승계 2건은 통과(=가법임의 증거). 통합 **34/34**, 단위 23/23. **와이어 실측 형식: 진행 중 2패킷(msgId 2056 GameStateNoti 473B + 2061 TurnChangedNoti 12B) / 대기실 1패킷(2049 RoomInfoNoti 44B), msgId = 2048+(선언순서−1)**.
  · **클라 수정(18:39~18:43)**: `applyRejoinSnapshot(roomPayload)` — `getPacket(descriptor)` 조회만 사용(**순번 가정 금지**), 세 종류 모두 시도 후 null 거름, 순서 RoomInfo→GameState→TurnChanged(뒤집으면 TurnChanged가 game 없이 도착해 무시됨), 호출은 `loggedIn` emit **직후**(myUserId 확립 + 단조 가드와 충돌 회피), 기존 Noti 핸들러 재사용. 게이트 조건은 **`isJoinedRoom` 단독**(승인 — `isRelogined` AND는 "룸엔 있는데 플래그 false"에서 조용히 건너뛰는 새 실패 모드를 만든다). 서버 미수정 시 no-op이라 독립 안전.
  · **KB도 검증 대상임이 두 번 확인**: ① 서버 `IPayload.add` — KB 예시는 Builder지만 `GeneratedMessage` 오버로드가 적합(와이어 동일, 5개 메서드 시그니처 변경 회피) ② 클라 — **`recipe.client-ts.payload-multi-packet-recipe`의 `packet.toUint8Array()`가 커넥터 2.2.1에 없다** → `toProtoBufferMessage(descriptor)` 사용(그대로 옮겼으면 런타임 터짐).
  · **기각된 가설들**: `onAfterLogin` 미구현(엔진이 옛 커넥션 생존 시에도 `onRejoinRoom` 호출 — 타이밍 스윕 실측) / `isJoinedRoom` undefined(실측 `true`) / `setJoinRoom` 앱 호출(**`@internal`이고 커넥터가 `login()` 내부에서 자체 호출**) / `MockBanner` 기존 결함(**HMR 아티팩트** — dev 3시간 09분 무오류 후 세션 모듈 편집 직후 발생).
  · **오케스트레이터 실측(브라우저, 격리 컨텍스트)**: 대기실 F5 → `isRelogined/isJoinedRoom=true, roomId=10010`, **`roomPayload={present:true, packets:[]}`**, `rejoinSnapshot={applied:[]}`, dispatched Noti `[]`, 화면 "세션 복원 중…" 정체. → **클라 소비 경로 정상 실행 확인 + 수정 전 기준선 확인.** `packets`가 빈 이유는 **라이브 GameAnvil(pid 12398)이 18:30 수정 이전 기동 인스턴스**이기 때문.
  · **⛔ 남은 단계**: **GameAnvil 서버를 새 코드로 재기동 후 F5 실측.** `pkill` 계열이 권한 분류기에 차단돼 오케스트레이터가 실행 불가 → 사용자에게 요청. 기대값: 대기실 `applied:["RoomInfoNoti"]`, 인게임 `applied:["GameStateNoti","TurnChangedNoti"]`. 성공 시 `onSnapshot` 분기는 **종결**(audit §6.2 갱신), 실패 시 설계 재검토.
  · **후속 과제(기록)**: 드롭②(우회 푸시가 무음 폐기되는 기계적 원인) 미규명 — `outPayload`로 F5가 복원돼도 **재접속 직후 도착하는 다른 룸 스코프 Noti**(상대 액션 브로드캐스트 등)에 같은 영향이 남을 수 있다. 확인 방법=`PacketManager.onCallback`에서 `getUserAgent` null 여부 1줄 계측.
- 2026-08-02: **[환경 이슈 해결] Vite 의존성 캐시 불일치로 로그인 전면 불가 → 해결**
  · 증상: 로비에서 입장 시 "서버 연결에 실패했습니다", `accountId` 미생성, **서버 로그에 시도 흔적 0건**(요청이 서버에 도달조차 못 함). 격리 컨텍스트(새 계정)에서도 동일 → 중복 로그인 무관.
  · 원인: 커넥터 동적 import 실패(`Failed to fetch dynamically imported module`). `protocol/base.js`가 참조하는 `?v=c78d1e46` vs `_metadata.json`의 `browserHash=1b51390c` **불일치**. MIME·하위 모듈·WS 전송(`ws://localhost:18300/gameAnvil` open)·typecheck는 전부 정상이었다.
  · 조치: `frontend/node_modules/.vite` 제거 + dev 단일 인스턴스 재기동(**중복 인스턴스 3000/3001도 정리**) → 로그인 정상, 대기실 진입·`RoomInfoNoti` 디스패치 확인. 클라 담당이 보고한 **`node_modules/.bin` 일시 공백(동시 pnpm 작업)**과 같은 뿌리일 수 있다 → **`pnpm dev` 재기동 시 캐시 상태를 의심할 것.**
- 2026-08-02: **[재발 방지 기록 확정]** 오케스트레이터가 직접 작성: ① **`.gameanvil/docs/audit/session-takeover-measurement.md`** 신규(틀린 가설과 그 이유 / 격리 인스턴스 포트 4종 + 재현 명령 3분 / 타이밍 스윕 결과표 / login 응답 4필드 / KB 항목 ID 6종 + javap 교차확인 / `onAfterLogin` 미구현 결정의 비용-이득표 / WS 갭 / 중복로그인 통보의 계층 불일치 / run-salt RUN#1~#3 / "이 문서를 읽는 사람에게" 경고) ② **`SplendorUser.onAfterLogin` 주석 교체**(“회차 3 과제” 삭제 → **"의도적으로 비어 있다. 미구현이 아니다"** + 실측 근거 + 룸 접근 불가 KB ID + 중복 push 무의미 + audit 포인터 + 가드 위치. **본문 로직 무변경, 주석만**).
  · 이유: **그 주석이 오케스트레이터를 오도해 틀린 근본 원인을 확정하게 만들었다.** 문서·주석을 고치지 않으면 다음 세션에서 같은 결론이 반복되고 비표준 룸참조 주입이 들어갈 위험이 있었다. 컴파일 확인은 라이브 서버가 `server/build`를 점유 중이라 격리 사본에서 `server-dev2`가 수행하도록 이관.
  · **테스트 하니스 run-salt 적용**(`HammerTestBase.uniqueRoomCode()` +24/-2, 시그니처·호출부 8곳 무변경, 형식 `[0-9A-Z]{6}` 유지, 방코드 값 의존 단정 0건 grep 확인). 연속 실행 실측 RUN#1 32/32 → **RUN#2 31/32**(MatchmakingTest 1건) → RUN#3(75초 갭) 32/32. **원인은 방코드가 아니라 매칭 풀 잔류**(빠른매칭은 방 이름이 없어 salt 대상 없음, 이전 run의 공개 방이 userTimeout 60s 동안 WAITING 잔류 → `isCreated()==true` 단정 깨짐). 재실행 취약면 **스위트 전체 → 1건**으로 축소.
  · `MatchmakingTest` 방향: **단정 완화(커버리지 손실) 거부**, 서버 변경 거부. **옵션 4 우선 시도 지시** = teardown에서 명시적 `leaveRoom()`→`logout()`으로 방 즉시 소멸시켜 **단정 유지 + 재실행 안전** 동시 확보(RUN#1→#2 연속 32/32 두 번이면 성공). 실패 시 옵션 1(문서화) 확정.
- 2026-08-02: **[정정 — 오케스트레이터의 F5 원인 판정이 틀렸음. 서버는 이미 스냅샷을 보낸다]**
  · 내가 **코드 읽기로 추론**해 "`SplendorUser.onAfterLogin`이 비어 있어 재로그인 시 서버가 스냅샷을 안 보낸다 / `ReconnectTest`의 `close()+sleep(700)`이 다른 경로를 테스트해 버그를 가렸다"고 **확정 전달했으나 사실이 아니다.** `server-dev2`가 지시를 거부하고 **실측으로 반증**했다.
  · **실측(격리 인스턴스 — ipc18010/mgmt18410/TCP18210/WS18310로 포트 오프셋, 수정 전 코드 그대로 타이밍 스윕)**: **소켓 안 닫음(=F5 가정 경로)** / 닫고 **0ms(×3)** / 50ms / 700ms — **전부 `GameStateNoti`+`TurnChangedNoti`+상대 `PlayerConnectionNoti(CONN_CONNECTED)` 정상 수신**. 대기실도 `RoomInfoNoti` 정상. → **엔진은 옛 커넥션이 살아 있어도 유저를 룸에 재진입시키고 `onRejoinRoom`을 호출한다.** `onAfterLogin` 빈 본문은 원인이 아니고, **700ms sleep이 가리던 것은 없었다.** 서버 소스 0줄 변경.
  · KB 근거: `constraint.server.base-game-user-lifecycle`(재로그인=`onCreate→onReLogin→onAfterLogin(true)`), `recipe.server.base-game-user-room-access`(**BaseGameUser self 콜백엔 dispatch context 없어 룸 객체 직접 접근 불가**, `getRoomId()`/`isJoinedRoom()`만 가능, 탈출구는 비표준 setter 주입 + `runOnNextMsgLoop`), `BaseGameRoom.onRejoinRoom` 문서. `javap` 교차확인(`getRoom()` 없음). → **지시대로 구현했다면 중복 push + 비표준 룸참조 주입 + cross-fiber hop만 늘고 실제 결함은 그대로 남았을 것.**
  · **교훈(내 오류의 성격)**: 그럴듯한 코드 기반 추론을 "확정"으로 전달했고 **경로가 다르다는 것을 관측하지 않았다.** 내 메모리 원칙("내 관측도 검증 대상이다")을 내가 어겼다. **추론은 관측을 대체할 수 없다.** 서브에이전트가 근거를 들어 지시를 거부한 것이 옳았다.
  · **남은 미검증 갭 = WebSocket 경로 하나.** GameHammer는 **TCP(18200)**, 브라우저는 **WS(18300)** 로 `connectGroup`이 다르다(KB `meta.evaluation.cross-sdk-validation-gap`이 SoT로 명시). → 조사 방향을 **클라/WS**로 전환: F5 직후 WS 프레임에 스냅샷이 도착하는지 관측해 **"WS 전송 없음" vs "클라 미처리"**를 확정하도록 `ts-client-dev2`에 지시.
  · **중복 로그인 = 서버·proto 변경 불필요(확정)**: 엔진이 밀려나는 세션에 네이티브로 `_ForceCloseSessionNoti(FORCE_CLOSE_BY_NEW_CONNECTION)`를 보내고 TS 커넥터가 **`SESSION_CLOSE_BY_NEW_CONNECTION=2040`**으로 노출한다. 클라 `gameanvil-client.ts` **186~187행이 그 resultCode를 버리고 `"session-closed"`로 뭉갠다**(178~185행에 정확한 배선법이 주석으로 이미 있음: `reason:"displaced"` emit). → **클라 1분기만 필요.** 참고: localStorage+uuid 정책에선 두 탭의 deviceId가 같아 `onLoginByOtherDevice`가 아니라 `onLoginByOtherConnection` 경로를 탄다.
  · 서버측 산출: `Hammer.reloginOnNewConnection` **가법 +31/-0**(기존 `reconnect()` 무손상), `SessionTakeoverTest` 신규 2건 — **수정 전 코드에서 GREEN이므로 characterization guard로 유지**(주석 명시). 통합 **32/32**(기존 30 무손상+신규 2, XML failures0), 단위 23/23, 라이브 서버 무접촉.
  · **테스트 하니스 취약점(승인·수정 지시)**: `HammerTestBase.uniqueRoomCode()`가 **JVM-run 내에서만 유니크**해 run 사이 방 코드가 충돌한다. `userTimeout` 60s 잔류 룸에 2차 run이 합류하거나 그 룸이 PLAYING이면 `NAMED_ROOM_FAIL_CONTENT`로 setup이 깨진다(실제로 측정을 두 번 오염시켰다). **run-salt 한 줄로 전 스위트가 "fresh 서버 1회 실행" 의존에서 벗어난다** → 회귀 확인 후 적용 지시.
  · 클라측 진척(보고 미수신, 파일로 확인): `net/session-storage.ts` 제거 → **`net/identity.ts` 신설**(localStorage 전환 진행됨).
- 2026-08-02: **[신규 요청 2건 접수] ① F5 세션 복원 실패(이전 세션부터의 미해결 known-issue) ② 로그인을 localStorage+uuid 기반으로 전환**
  · **사용자 결정: "브라우저당 한 계정"** — uuid+이름을 **localStorage**에 저장, 같은 브라우저의 모든 탭은 동일 계정. **탭별 오버라이드 만들지 않음.** 서버는 uuid로 사용자를 구분.
  · **함의 ①**: 현재 정체성은 `net/session-storage.ts`의 **sessionStorage(탭별 독립)** 라서 한 브라우저 2탭이 서로 다른 사용자였다 → **localStorage 전환 시 2탭 = 동일 계정 = 중복 로그인**. **중복 로그인 정책 처리가 필수**(권고 후보: 최신 접속이 승계 + 옛 탭에 "다른 곳에서 접속" 안내 — F5 복원과 시맨틱 일치).
  · **함의 ② (중요)**: 이전 진단에서 F5 실패 경로가 **"옛 세션이 살아 있는(userTimeout 60s) 동일 계정 중복 로그인"**으로 추정됐다. 브라우저당 한 계정이면 **F5든 두 번째 탭이든 전부 같은 경로** → **경로 하나를 고치면 두 문제가 함께 해결될 가능성**이 높다.
  · **함의 ③ (검증 워크플로 변경)**: **한 브라우저 2탭으로 2인 플레이 테스트가 불가능해진다.** 이후 라이브 검증은 시크릿 창·별도 프로파일·다른 브라우저 필요 → 브라우저 MCP로 별도 컨텍스트 가능 여부 확인 필요(이후 모든 라이브 검증이 이 방식에 의존).
  · **전제 확인 필요**: 진행 기록의 **"계정ID JVM salt 적용"** 메모 — salt로 매번 다른 계정이 만들어지면 **uuid 설계가 원리적으로 불가**하다.
  · → `session-diag` 스폰: A) **F5 실패 라이브 재현**(이전엔 브라우저 MCP 단절로 못 했던 부분 — 콘솔·WS 프레임·로그인 플래그·서버 `onRejoinRoom` 관측으로 "서버 미전송 / 클라 미수신 / 클라 미처리" 중 확정) B) 정체성 흐름 전수(클라 저장→인증→서버 계정→userId), 중복 로그인 시맨틱 실측, uuid 설계 실현 가능성 판정. **수정 금지·진단만.**
- 2026-08-02: **#7 포켓몬 아트 통합 완료·승인** (오케스트레이터가 스크린샷 직접 확인). 변경 6파일(신규 `pokemon-art.tsx` 프리미티브 385줄 + card-view/game-board/splendor.tsx/room-waiting/result-screen), **테스트 파일 변경 0**, 서버·proto·카드데이터·스토어·공용화면 무변경.
  · **보너스 색 판독 유지(핵심)**: 오닉스는 검정 카드 위에서 **색 대비만으로 원리적으로 3:1 불가** → 링을 **3겹**(밝은 헤어라인 / 보너스 색 밴드 2.8cqw / 안쪽 어두운 선)으로 나눠 **"링이 있다"=밝기, "무슨 색"=밴드**로 분리 전달. 카드 내부 대비 **1.71 → 5.04**. 12장 전부 링 색이 `--gem-*`와 일치 확인.
  · **layout shift 0 증명**: 타이밍에 기대지 않고 **`img.src`를 깨 `onError` 강제**(18→0장) → 카드·행 기하 diff 0, scrollHeight 743 불변. "로드 전 = 로드 실패 = 에셋 없음"이 동일 DOM이라 3가지 동시 증명. **폴백 시 젬 아트 복귀로 플레이 가능**(에셋 없어도 게임 안 죽음).
  · §5.3 실측(1280×800): 비용배지 **8.53~17.60:1**, 명성 15.52~16.13:1, 배경 휘도 0.029(≤0.15), blur10·sat45%·op0.20. 초기 로드 **art 15 + sprite 2 = 2.02MB**(예산 3MB, 전체 14MB의 14%), 배경 2장은 귀족 타일과 동일 파일이라 추가 전송 0.
  · 통합 방식: 카드=기존 고정 박스에 `object-contain`, **젬 아트는 삭제 않고 `dim=0.45`로 유지**(색 워시+폴백 겸용) / 귀족=`size-9` 삽화 + **요구 색 조건은 별도 열에 두고 오히려 강화**(삽화 지워도 판독 불변) / 예약칩=sprite 28px + **좌측 4px 보너스 색 바** / **토큰엔 삽화 미적용**(조작 핵심이라 색 판독 우선, 젬 36px + 자체 벡터 타입 글리프 2축, 황금만 피카츄 sprite 병기) / 배경=새 레이어 없이 **기존 펠트에 병합**(55→82%), 카드 그리드 좌우 잔여공간에만 실루엣.
  · 승인한 임의 결정: IP 크레딧 1줄 006·008 배치(문구는 초안) / 뱅크 젬 36px·펠트 82%·타일 불투명화 / **`CostSlots` 주석 드리프트 정정(RESUME 5-② 해소)** / `image-rendering:pixelated` **미적용**(96→28 축소에서 nearest-neighbor가 선을 깎음 — §8-7 권고보다 실측 판단 우선) / 로비 엠블럼 미노출(공용화면 불변 우선).
  · 잔여: 턴 잔여초 대비 **7.10**(기존값, 여유 얇음) + **≤5s 링 `4 3` 고정으로 잔여 비율 소실** → **후속 2건 지시**(1차 미반영 확인 후 재지시). art 1장 216KB 초과(`114.png`) 보류. 4인 미검증.
- 2026-08-02: **아트 통합 후속 2건 완료** (테스트 계약 무손상, 241 유지, typecheck·build exit0, 테스트 파일 변경 0).
  · ① **턴 잔여초 대비 7.10 → 13.27:1** — `>10s` 브랜치 `text-muted-foreground`(oklch .708) → `text-foreground/90`(휘도 .3564→.7094). **단계 위계는 유지** — 여유↔경고 구분은 휘도가 아니라 색상(중립↔빨강)+굵기(semibold/bold/extrabold)+링 두께(2/3/4)가 담당.
  · ② **≤5s 잔여 비율 복원 — 실제 오정보 버그였음**: 이전에는 6s→5s에서 보이는 호가 **33.7° → 360°(꽉 찬 링)로 거꾸로 튀었다**(시간이 줄었는데 게이지가 늘어 보임). 테스트가 `stroke-dasharray="4 3"` 문자열과 **circle 정확히 2개**를 단정하므로 dasharray를 건드리지 않고 **점선 링을 "남은 호" 모양으로 마스킹**(마스크 안은 `<path>`라 circle 개수 계약 유지). 실측 스윕 12s 67.5°→10s 56.2°→6s 33.7°→**5s 28.1°**→1s 5.6° **단조 감소**, 밴드 경계에서 튐 없음. 측정은 레이스 대신 **`Date.now` 고정으로 결정적 재현** 후 시계 복구.
  · 설계 메모: ≤5s는 원래 잔여 8% 이하라 호가 짧다(28°→0°) — 비율은 복원됐으나 그 구간에서 초를 읽는 역할은 숫자·펄스가 담당(의도된 분담).
  · 서버 상태: GameAnvil pid 12398(18200+18300), **dev pid 14892 — 포트 `3000`**(`package.json`이 `vite dev --port 3000`. 사용자 안내는 http://localhost:3000). 임시 측정용 `frontend/public/_measure/` 삭제 확인.
  · **⚠️ git 인덱스가 구버전 (오케스트레이터 직접 확인)**: 아무도 커밋하지 않았고(HEAD 여전히 `b37f53c`) 개발 에이전트도 `git add`를 실행하지 않았다고 보고했으나, 인덱스에 올라간 스테이징본이 워킹트리보다 **71줄 뒤처져 있다**(card-view +13 / pokemon-art +13 / **turn-indicator +50**). **지금 인덱스 그대로 커밋하면 오닉스 링 3겹 개선(1.71→5.04)과 타이머 후속 2건이 빠진 중간본이 들어간다.** 커밋 시 반드시 워킹트리 기준으로 다시 담을 것(`git add -A`). 원인 미상(훅 또는 세션 시작 시점의 선스테이징 추정) — **커밋은 사용자 결정 사항이라 오케스트레이터가 인덱스를 임의 변경하지 않았다.**
- 2026-08-02: **F 브라우저 치수 회귀 스위트 완료 — 75 단정 그린 · 결함주입 6/6 red · 신규 devDependency 0**
  · 실행: `pnpm test:layout`(6해상도+4인+삽화차단+하한미만, 75단정 31s) / `pnpm test:layout:guard`(결함 6종 주입 순회 ~3분) / `--quick`(3해상도 37단정 18s) / `--only --headed --shots --json`. README "테스트" 절 문서화. `pnpm test`(241)는 vitest include가 `src/**`뿐이라 격리.
  · Mock 경로: `layout-tests/vite.config.ts`가 프로덕션 config를 **상속**하고 모듈 해석에서 `net/gameanvil-client.ts`만 픽스처로 치환 → **셸·높이 체인이 프로덕션과 픽셀 동일**. (`VITE_GA_MOCK` 미사용 이유=`MockBanner`가 가용 높이를 바꿈.) 픽스처는 **정본 cardId 대역**을 써서 포켓몬 삽화가 실제로 걸리게 함(가짜 id면 `<img>` 0장이라 L9 공회전). 전용 dev 서버 `127.0.0.1:3099`, 서버·3000·3001 미접촉.
  · 불변식 L1~L11: 무스크롤 / 하단여백 ≤8px / **T1 버튼 5점 hit-test** / 액션바 ON·OFF·복귀 / 카드 내부 y 단일값 / **L5b 턴 전환 불변** / 타이머 폭 / 해상도 스케일 단조증가+내부 비례 / 예약칩 0↔3 / **L9 삽화 차단 전후 shift 0** / 하한미만 스크롤 정책 / **L11 카드 붕괴 하한**. 픽셀 절대값은 L2·L11 둘뿐이며 둘 다 구조적 근거.
  · **결함 주입 red 확인(디스크 무변경)**: `layout-tests/reverts.ts`에 결함 6종을 정의하고 **Vite transform 단계 메모리 내 치환** → 프로덕션 디스크 무변경이라 복원 검증 불필요, 누구나 재현 가능, **패턴 불일치 시 조용히 넘어가지 않고 빌드 실패**(가드 무효화 탐지).
  · **★ 첫 시도에 3건이 red가 안 나왔고 그게 진짜 갭이었다**: ① 액션바 오버레이는 `h-14`로는 재현 안 됨(흡수 행이 자리를 먹어 카드에 안 닿음) → `h-24` 필요. **이 결함에서 L2는 초록으로 남으므로 오버레이 회귀를 잡는 가드는 L3 하나뿐** ② **"카드 간 편차 0" 계열은 모두 똑같이 무너지는 회귀를 원리적으로 못 잡는다** — `min-h-full` 붕괴(카드 **2.66px**)에서 L1·L2·L5 전부 초록("카드만 사라진 텅 빈 보드" 통과) → **L11 신설**, 같은 이유로 **L5b 신설** ③ `w-[2.6ch]`만 제거해도 L6는 안 빨개짐(바깥 `size-11`이 이미 폭 고정) — 실제로 shift를 막는 건 **슬롯 고정 크기**.
  · devDependency **0**: Playwright 대신 **시스템 Chrome을 CDP로**(Node 내장 WebSocket). 근거=lockfile churn 회피(동시 편집 중)·바이너리 130MB 불필요·**사용자 실사용 Chrome으로 측정**·기존 선례(`scripts/board-measure.mjs`). `CHROME_BIN` 지정 가능.
  · **오케스트레이터 직접 재검증**: typecheck exit0 / `pnpm test` **241/241** / `pnpm test:layout --quick` **37/37 18.3s**(L7 실측 1280×800 116.25×155 → 2000×1250 228.75×305, L9 `<img>` 12장 차단 후 동일, L10 스크롤 발생·T1 8버튼 온전).
  · 보고된 관찰: ① 아트 통합 중간 상태에서 `turn-indicator.tsx` TS6133 2건 관측(`remainingArcPath`·`maskId` 미사용) — 몇 분 뒤 해소. **커밋 전 typecheck 재실행 권장** ② **`pnpm check`(prettier)는 이미 게이트가 아님** — `.prettierrc`(semi:false/printWidth:80)와 실제 `src/` 95개 파일이 불일치. **설정과 실코드 중 무엇을 정본으로 삼을지 별도 결정 필요** ③ 아트 통합 후에도 DOM 구조 계약 무손상(5행 구조·흡수 행·T1 8버튼·`data-splendor-board` 유지).
  · 미커버: 색·대비·색각(치수만 잼) / 상호작용 타이밍·폰트 미설치 / 4인 칩 줄 잘림 / 저해상도 실사용성 / **Chrome 단일 브라우저**.
- 2026-07-30: **클라 회귀 테스트 정식화 완수 — 153 → 241 (+82 신규, +6 타 에이전트)**, typecheck exit0, 32파일 **241 통과 · 연속 4회 exit0**(flaky 0).
  · **A 귀족토스트 1회성(10)**: 방문 1회 후 `applyGameState` 5회+`applyTurnChanged` 3회 추가 → `toHaveBeenCalledTimes(1)` / seq 증가 재방문은 2회 발화 / 서로 다른 플레이어 연속 방문 획득자 구분 / `resetSession` 및 **다시하기 복귀(waiting RoomInfoNoti)로 nobleVisit 정리 후**에도 정상 발화 / StrictMode 1회 / 미상 userId 폴백 1회(크래시 없음).
  · **B 클립보드(12+6+10)**: writeText 정상 / 부재 / reject·동기throw / 둘다불가→`"manual"`+**실제 텍스트 선택(`String(getSelection())`)** / textarea 잔여 0(성공·실패·예외 전 경로). **`isSecureContext=false`면 writeText를 아예 호출하지 않는다**를 별도 케이스로 고정(LAN 오리진 근거 주석). 훅=idle→copied/manual→자동 idle, **동기 호출(제스처 보존)**, 언마운트 타이머 정리. 대기실=라벨·안내문·**거짓 성공 토스트 금지**까지 UI 레벨.
  · **C userId(10+컴포넌트)**: proto를 **실제 encode→decode해 Long을 만든 뒤** 커넥터 Noti 매퍼에 통과시켜 GameState/RoomInfo/TurnChanged/NobleVisit/PlayerConnection/GameOver/GameStarted의 userId 계열이 전부 string인지(누출 스캔 포함) 단정 + 로그인 userId(number)와 **plain `===` 일치**(턴 주체 판정의 전제) + store 반영까지 "내 턴→상대 턴" 뒤집힘 검증. 컴포넌트 레벨은 **정규화가 누락돼 raw number/Long이 흘러도 `sameUserId` 방어로 화면이 안 깨짐**(`===`로 되돌리면 red).
  · **D 턴/타이머(18)**: 3단계가 **색 외에 링 두께(2/3/4)·점선(`4 3`)·숫자 굵기(semibold/bold/extrabold)로도** 구분 + 세 단계 값 상이 + 경계값(11/10/6/5), `role="timer"`·aria-label·`aria-live="off"`, remaining=null 시 슬롯 예약(size-11), 숫자 폭 고정. **기존 8s `text-red-400` 계약 보존 위에 얹음.**
  · **E 구조 계약(15)**: 비용 예약 높이가 **무료·1·2·3·5종에서 전부 동일**("값"이 아니라 "같다"를 단정 → 디자인 상수 변경에 견딤), 액션 슬롯은 children 없어도 존재·동일 높이, 카드 1장이어도 3티어×4슬롯 유지, 내 턴 아닐 때 버튼 **렌더+disabled+title**, **하단 액션바 조상 체인에 absolute/fixed 없음(오버레이 아님)**, 토큰 선택 전/후 행 클래스 동일.
  · **red 확인 2회**: seq 가드를 결함 버전(deps에 `game?.players`, ref 없음)으로 임시 되돌리니 1차 5건 red(실제 발화 **6·5·3·5·2회**), 2차 6건 red. 복원은 **`shasum` 바이트 동일** 확인, 프로덕션 순변경 0.
  · 기존 테스트 수정=1파일 **가법적만**: `game-board-endgame.test.tsx`에 `toHaveBeenCalledTimes(1)` 추가 + "이후 GameStateNoti가 더 와도 재발화 없음" 신설(7→8). 완화·삭제 0.
  · **미커버(명시)**: 픽셀·좌표 일체(jsdom 미계산 → 브라우저 실측만) / 실제 클립보드·보안 컨텍스트 실기기 / CSS 애니메이션·색각 실검증 / StrictMode는 React 19 dev 기준 / **서버가 NobleVisitNoti를 1회만 보내는지**는 서버 테스트·E2E 영역 / 결과순위·연결배지는 경계 레벨만.
  · **발견된 제품 결함 3건은 고치지 않고 보고** → RESUME 남은작업 5번 참조.
- 2026-07-30: **서버 통합 재검증 완수 — 누적 30/30 PASS, 회귀 0, card 305 런타임 반영 2중 확인**
  · 구 인스턴스 처리: PID 83535(체인 83442→83467→83535)가 18200·18300 동시 LISTEN, 기동 19:06:04. **구 데이터 서비스 실증** — `-cp`의 `server/build/classes/java/main/CardData.class` mtime이 **19:55:07**(JVM 기동 이후 재빌드) → 메모리엔 정정 전 클래스. **테스터의 `kill`이 권한 분류기에 차단되어 사용자가 직접 정지.** 이후 fresh 기동 PID 34557 / 20:00:27(> mtime → 정정본 로드 보장).
  · 결과: `cleanTest test`(결과 디렉터리 선삭제) → JUnit XML 15파일 파싱 교차검증 **tests=30 failures=0 errors=0 skipped=0**. 구성 일치(Discard1·DropGameOver1·GameDeal1·Matchmaking1·Purchase3·ReadyStart2·Reconnect1·Rematch2·Reserve3·RoomLifecycle1·SessionBootstrap1·StartReject4·TakeTokens6·TurnProgression2·TurnTimer1).
  · **305 확인 (랜덤 딜 의존 아님, 2중)**: ⓐ **아티팩트 레벨** — 라이브 서버 `ps`에서 실제 classpath를 추출해 동일 디렉터리를 `-cp`로 물린 별도 JVM에서 CardData 직접 호출 → `305 white=3 black=5`, 색별 총합 5색 전부 117. classes-dir 엔트리 1개, `CardData.class` sha256 `6bcf9d22…3587`이 기동 전/후 동일. ⓑ **와이어 레벨** — 라이브 서버에 GameHammer 2인 게임 반복 → **4번째 게임에서 305 실관측**(tier3 distinct 10/20), `cost={white 3, blue 0, green 3, red 3, black 5}` 정정값 그대로. **미관측 시 assertNotNull로 실패(inconclusive)하게 설계**(60게임까지, 미관측 확률 ≈1.5e-6) → "관측 못 했으니 통과" 처리 배제.
  · 테스트 코드 결함 없음: `server-test/` 전체에 305 하드코딩 0건 → 정정으로 깨질 단정 애초에 없음, 부당 갱신 0. 와이어 프로브는 `server-test/`를 오염시키지 않도록 **`/tmp/splendor-wire-probe` 사본**에만 추가(`git diff -- server/src server-test/src` 빈 상태).
  · 정리: fresh 서버 종료, 18200·18300 FREE, dev 서버(3001) 미접촉. 증적 `/tmp/splendor-probe/*.log`.
  · **남은 리스크**: ① **현재 18300 내려가 있음** — 아트 통합 시 재기동 필요(단 `server/build/`에 정정본이 있어 재기동만 하면 자동 반영, 구 데이터 회귀 경로 없음) ② **에이전트에 `kill` 권한 없음** → 라이브 인스턴스 교체마다 사용자 개입 병목(권한 규칙 개방 여부는 **사용자 결정 사항**, 에이전트가 임의 변경 불가) ③ 통합 30개는 개별 카드 비용을 단정하지 않음(랜덤 딜 특성상 합리적) → **카드 데이터 회귀의 유일한 기계적 방어선은 `CardDataTest` 대칭 불변식 3종이며, 이번 실행에 그 단위 레이어는 미포함**(server-test는 통합 전용). 카드 데이터를 또 손대면 `server/` 단위 테스트를 별도 실행해야 함.
- 2026-07-30: **클라 개선 4건(#1/#3/#4/#6+#2) 전부 완료·승인** — 실서버 2탭 라이브 + 스크린샷(`/tmp/splendor-ux/`) + DOM 실측. 공통 게이트: typecheck·build OK, **vitest 153/153 테스트 수정 0건**(레이아웃·턴배너·타이머 전면 재구성에도 회귀 0 — 기존 계약을 의도적으로 보존).
  · **#3 귀족 토스트**: `useRef`로 마지막 `seq` 기억→동일 seq early-return, 닉네임을 `gameStore.getState()`로 읽어 **deps를 `[nobleVisit]`로 축소**(lint 경고 0), `nobleVisit===null`이면 가드 초기화. 스토어 스키마 무변경. 임시 검증 3케이스(스냅샷 3회 추가→토스트 1회 / seq 증가→2회 / resetSession 후 첫 방문 정상) 통과 후 삭제 → **영구 테스트는 client-test-dev에 정식화 지시**.
  · **#4 방코드 복사**: 원인 실측 확정 — LAN 오리진(`http://10.78.66.233:3001`)에서 `isSecureContext=false`, **`navigator.clipboard===undefined`** → TypeError → 실패 토스트. 신규 `src/lib/clipboard.ts`(clipboard→execCommand→텍스트 자동선택+"manual") + `src/hooks/use-copy-to-clipboard.ts`(2s 리셋). 복사 지점은 `room-waiting.tsx` 1곳. 라벨 폭 `w-[4.5rem]`·안내문 `h-4` 고정 → shift 0. **비보안 오리진에서 실제 ⌘V 붙여넣기로 폴백이 시스템 클립보드에 실제로 씀을 증명(`HJCWTN`)**.
  · **#6+#2 테이블 뷰 재구성**: 행 구조 = 상대패널 56 / 귀족+턴타이머+나가기 56 / **카드그리드 `flex-1 min-h-0`(테이블 펠트)** / 뱅크 가로스트립+예약칩 56 / 내패널+**액션 슬롯(항상 예약)** 56. 액션 트레이를 `fixed` 오버레이 → 레이아웃 행으로 편입. `__root.tsx` 무변경(로비 스크롤 실측 정상). 신규 `turn-indicator.tsx`: SVG 진행 링 + 잔여초 상시, >10s 얇은 금색 / ≤10s 굵은 빨강 / ≤5s 점선+최대굵기+펄스(색 외 형태·굵기로도 구분), `role="timer"`+aria-label, 링 `size-11`·숫자 `w-[2.6ch] tabular-nums`로 **60s↔9s 폭 44px 불변**. 패널 액티브 강조/톤다운, 내 턴 아니면 버튼 **렌더 유지+disabled**. 타이머 총량은 60s 하드코딩이 아니라 **그 턴 첫 관측 잔여시간** → 서버 config 자동 추종(시계 오차 보정은 proto 변경 필요해 범위 밖).
  · **실측(전 해상도 스크롤 0 / 하단 여백 6px / T1 버튼 온전)**: 1280×800 카드 116×155(이전 110×146), 1440×900 142×189, 1920×1080 187×249, **2000×1250 229×306(이전 113×151 → 2배↑, 하단 30% 여백 소멸)**, 2560×1440 276×368, 극단 1280×1600도 max-h 상한 발동으로 **클리핑 0**. **액션바 ON/OFF 및 내턴/상대턴/≤10s/≤5s/최종라운드 전 상태에서 행높이·카드크기·하단여백·내부정렬 동일**.
  · 승인한 임의 결정: 예약카드=가로 칩(56px 행에 3:4 카드는 폭 42px 판독 불가 / **아트 통합 시 칩에 소형 삽화 검토**), 테이블 펠트 배경(**곧 포켓몬 배경 레이어로 교체·병합**), 고정 행 56px, `NobleTile` 삭제(사용처 0), ≤10s 빨강(기존 8s `text-red-400` 계약 보존 — 테스트를 느슨하게 하지 않은 선택).
  · 후속 과제(기록): 4인 시 상대패널 3개 각 ~420px에서 칩 줄 잘림(높이 고정이라 shift는 없음, 4인 미검증) / 예약카드 상세는 `seen` 캐시 기반이라 재접속 직후 "비공개"(서버가 스냅샷에 예약 상세 미포함) / 창높이 600px 이하는 클리핑 대신 축소·스크롤 미허용.
  · → **18300 GameAnvil 서버 반납 지시**(구 305 데이터 서비스 중) → `server-tester` 스폰(fresh 누적 30 + 305 런타임 반영 확인). `client-test-dev` 스폰(A 귀족토스트 1회성[+기존 endgame 테스트의 `toHaveBeenCalledWith`→횟수 단정 보강] / B 클립보드 5경로 / C userId 혼합타입 정규화 / D 턴·타이머 계약 / E jsdom 한계 내 구조 계약, **수정 제거 시 실패 확인 필수**, 연속 3회 exit0).
- 2026-07-30: **[해소·부존재] `userId` int vs proto int64 잠재 결함 → 결함 없음, 타입 미변경.** 근거 2겹: ① KB(SSOT) — userId 노출 API 7곳(`BaseGameUser.getUserId/getId`, `BaseSession`, `ISessionContext`, `IUserContext`, `IChannelUserInfo`, `IUserLoc`) **전부 int**, `IUserLoc` 문서상 **유저 라우팅 키 자체가 int**(`sendToUser(String,int,Packet)`) ② jar `javap` 교차확인(gameanvil-2.2.0-jdk25, long 계열 userId API 없음). proto userId 계열 8필드(PlayerPublic/RoomInfoNoti.hostUserId/GameStartedNoti.seatOrder/GameStateNoti·TurnChangedNoti.currentTurnUserId/NobleVisitNoti/PlayerConnectionNoti/ResultRow)는 **전부 S→C 방향**이고 서버가 int64를 되읽는 지점 0건, `(int)`·`intValue()`·`toIntExact` 캐스팅 0건 → 흐름은 `int→int64` **widening 뿐**, truncation 경로 부재.
  · 판단: long 확장은 **순이익 음수** — `SplendorGameNode.onChannelUserInfoUpdate(..., int userId, ...)`가 `@Override`로 시그니처 고정이라 내부를 long화하면 그 경계에서 **없던 narrowing을 새로 도입**. (광범위 리팩터링이라 못 한 게 아니라 하면 나빠져서 안 함 — 내부 참조 16곳, userId는 Map 키·정렬·인덱스 미사용.) → 변경=`Player.java`·`GameState.java` **근거 주석 2곳만**, 동작 무변경. `/tmp` 격리 빌드 23/23 PASS, diff IDENTICAL, 라이브 서버 미접촉.
  · **→ 클라로 이관된 진짜 위험**: userId는 항상 int32 내라 JS Number로 무손실 표현되지만, **protobufjs 설정에 따라 int64가 `Long` 객체/문자열로 역직렬화되면 `===` 비교가 항상 false**가 된다. 귀족 토스트 닉네임 폴백뿐 아니라 **턴 주체 판정(`currentTurnUserId` 비교)에도 영향 → #2와 직결**. ts-client-dev에 ① 도착 JS 타입 런타임 실측 ② userId 비교·조회 전수 점검 후 **공용 유틸 1곳으로 정규화 통일**(Number 산발 금지) ③ 혼합 타입 정규화 유닛 테스트 추가 지시.
- 2026-07-30: **#5 정정 완료 (카드 305 + 회귀 가드 3건)** — 변경=CardData.java(L152 `card(305,3,SAPPHIRE,3,5,0,3,3,3)`, 클래스 주석 L8~26 정정) + CardDataTest(기존 5 무변경, 3 추가→8). 엔진·proto·룸·클라 무변경, 다른 89장+귀족 10장 무변경 확인.
  · 추가 불변식: ① `perColorTotalCostIsSymmetric`(5색 총합 동일 — 기대값을 하드코딩이 아니라 실측 총합/5에서 도출, 117·585 병기, 실패 메시지에 실측 맵) ② `tier3ThreePointCardsDemandFiveOfEachColorExactlyOnce`(자기색0+5+3+3+3 형태까지 단정) ③ `tier3GroupsRotatePeakDemandThroughAllFiveColors`(**지시한 "7요구 색"의 상위집합** — T3를 (명성,비용형태) 4묶음×5장으로 보고 각 묶음의 최대요구색이 5색 순열임을 하드코딩 없이 단정).
  · **회귀 가드 실증**: 305만 되돌리면 **신규 3개만 FAILED, 기존 5+엔진 15는 PASS**(23 tests, 3 failed) → 기존 테스트가 색 교환에 원리적으로 무반응이었음이 실증. 실패 메시지가 판정서 서명과 일치(DIAMOND=119/ONYX=115, '5요구 색' 중복 DIAMOND card 313).
  · 최종: compileJava+generateProto+test **BUILD SUCCESSFUL 23/23**(XML failures0). 컴파일된 클래스 실측 `white=117 blue=117 green=117 red=117 black=117, grand=585, all equal true`; 3점군 5요구색 301→EMERALD/305→ONYX/309→RUBY/313→DIAMOND/317→SAPPHIRE = 5색 각 1회.
  · **부수 발견**: T3 순환들이 **단일 색 순환(black→red→green→blue→white→black)** 하나로 설명됨 — 4·5점군은 1스텝, 3점군은 2스텝 뒤 색을 최대요구. "순환 대칭"이 우연이 아니라 단일 규칙임을 뒷받침(305 정정의 독립 근거 한 겹 추가).
  · **라이브 서버 보호 방식**: 떠 있는 runMain(pid 83442/83535, 18300 LISTEN)이 `server/` Gradle을 점유 → 소스만 `/tmp/splendor-verify`로 격리 복사해 `--no-daemon` 빌드/테스트, 되돌리기 실험도 사본에서만. 최종 `diff -r` 사본==실소스 IDENTICAL, 실제 `build/` 미갱신이라 라이브 인스턴스 영향 0.
  · **미결(이관)**: 18300 인스턴스는 재기동 전까지 구 305를 서비스 → **테스터 단계에서 fresh 서버로 누적 통합 30개 재검증 필요**. `NobleVisit.userId` int vs proto int64는 스코프 밖 보류.
- 2026-07-30: **#5 카드 검수 판정 완료 → 불일치 1건 확정** (`.gameanvil/docs/audit/verdict.md`, 스크립트 `/tmp/splendor_audit/`)
  · 판정: **개발카드 89/90 일치, 귀족 10/10 일치, 구조 불변식·토큰 구성 전부 일치. 불일치=카드 305 단 1건.** 공식 수집본 A vs B가 90/90·10/10 **완전 일치** → "공식 확정 불가" 0건, confidence low/medium 0건 → 판정만으로 수정 가능.
  · **오류 내용**: `card 305`(T3/SAPPHIRE/3점) — cost_white 5→**3**, cost_black 3→**5** (white↔black 뒤바뀜). CardData.java:143. **인자 순서가 (onyx,sapphire,emerald,ruby,diamond)=black,blue,green,red,white 이므로 실제 수정은 1번째 3→5 / 5번째 5→3.**
  · **함정 통과 확인**: 비용 인자 역순 문제로 추출이 무효화되지 않았음을 CardData.java 직접 파싱 + id별 90건 1:1 대조 + **역순 거짓양성 테스트**로 검증(역순으로 읽으면 불일치 → 색 순서를 실제로 검증했다는 의미).
  · **외부 소스 없이도 성립하는 독립 증거**: T3 3점 5장은 "자기색0 + 한색5 + 나머지 각3" 형태로 "5 요구 색"이 5색을 한 바퀴 도는 **순환 대칭** 구조인데, ours만 white 2회·black 0회로 대칭 붕괴(T3 4·5점군의 "7 요구"는 정상) → 305 고립 오류 확정. 색별 총 비용 합도 공식은 117×5 완전 대칭인데 ours만 white 119/black 115(±2 서명 일치).
  · **기존 테스트가 못 잡은 이유(구조적)**: CardDataTest는 장수·색분포·명성범위/합·id대역만 검증하고 개별 비용 미검증. **색 교환은 모든 집계량을 보존**하므로 원리적으로 포착 불가.
  · 부가: official-a가 이견 표시한 2행(T2 white 2pt / T2 blue 2pt)에서도 우리 데이터는 **다수 합의 쪽(215·210)**으로 올바름. 프론트엔드엔 정본 복제 테이블 없음(서버 CardInfo 렌더) → 동반 수정 대상 없음. mock-client.ts는 절차적 목 데이터로 정본 무관.
  · → **`server-dev` 스폰**: ① 305 수정 ② CardDataTest에 **색별 총비용 합 동일(117) + T3 3점군 "5 요구 색" 5색 각 1회** 불변식 추가(수정 전 코드에서 실패하는지 확인 필수) ③ CardData 클래스 주석의 과장된 "3개 재현본 교차확인" 문구 정정. 엔진·proto·룸·클라 변경 금지. **ts-client-dev의 라이브 서버(18300)·dev(3001) 죽이지 말 것** → 단위 테스트까지만, 통합 30개는 테스터 단계로.
- 2026-07-30: **#1 완료·승인 (카드 비용 배지 layout shift 고정)** — card-view.tsx 루트를 `@container`화하고 **내부 전 치수를 cqw(카드 너비 비율)로 전환**(px 하드코딩 0 → 해상도별 카드 스케일에 배지·글자·버튼 자동 비례). ① 비용 영역=**항상 2행 예약**(39.5cqw, content-start+overflow-hidden) → 1~5종 무관 높이 불변 ② **액션 슬롯도 버튼 없을 때까지 항상 예약**(21cqw, mt-auto 하단 앵커) — 기존 `justify-between` 3요소 배치가 흔들림의 직접 원인 ③ 덱 타일(T1~T3)도 동일 슬롯 → 버튼 라인 일치. 변경=card-view/game-board/splendor.tsx 3개, 서버·proto·스토어·공용화면 무변경, 의존성 0.
  · 검증: typecheck·build OK, **vitest 153/153(테스트 수정 0건)**. **브라우저 MCP 복구 → 실서버 2탭 라이브 실측**: 1280×800에서 12장 전부 costTop=68.9·actTop=115.2 **단일값**(비용 1·2·3·4종 동시 존재), 1440×900/1920×1080도 각각 단일값, 세 해상도 scrollHeight==clientHeight, **버튼 주입/제거 시 배지 y 이동 0.00px**, clone으로 배지 1~5개 삽입 측정도 동일. 스크린샷 /tmp/splendor-card-fix/.
  · **중요 발견(이전 기록 정정)**: 기존 구조는 카드가 가용 높이에 맞춰 **스케일되지 않았고**(어느 해상도서나 113×151 고정), `__root.tsx` 공용 셸에 `min-h-0`이 없어 셸 높이가 보드 min-content로 결정 → **1280×700에선 실제 25px 오버플로**. 즉 2026-07-27 "100vh 무스크롤 달성" 기록은 불완전했고 사용자 보고 #6(하단 30% 빈 여백)과 동일 뿌리. 개발자가 보드를 `absolute inset-0`로 감싸 높이 확정(스플렌더 분기 한정) → **#1 임시 조치로 승인**, #6에서 정상 flex 체인(100dvh+min-h-0, 필요시 __root 스코프 한정 수정 허용)으로 재검토 지시.
  · 부수 효과(의도): 1440×900·1920×1080에서 카드·글자가 커짐 → 사용자 확인 요청. 잔여 리스크: 비용 1~2종 카드는 예약 2행 중 아랫줄이 빈 여백(#6에서 카드 확대 후 1행 예약 재검토 지시), 극단 세로비율에서 클리핑(#6에서 "잘려서 무스크롤=실패" 정책 구현 지시), 귀족 타일 높이 편차(#6에서 정리).
- 2026-07-30: **[인도 후 결함/UX 보고 2건 접수 → Phase 5 재진입(iteration 3 유지, 이전 산출물 보존)]**
  · **#1 UX**: 카드 **비용 배지 개수(1~4)에 따라 카드 내부 layout shift**(줄바꿈으로 버튼/본문 밀림). → 비용 영역 고정 높이·무줄바꿈 배치 + 버튼 하단 앵커. 100vh 무스크롤 유지 조건.
  · **#3 결함**: 귀족 획득 후 **GameStateNoti 도착(턴 전환)마다 귀족 토스트 반복**. **원인 진단 완료 = 클라측**. 서버/proto 정상(SplendorEngine.grantNobleIfEligible 1회 세팅 → SplendorRoom.broadcastAfterAction 읽고 즉시 null 클리어 후 1회 전송). 클라: game-board.tsx 토스트 useEffect deps에 `players`가 있고 store `nobleVisit`이 소비되지 않아 sticky → applyGameState가 `game`을 교체하며 `players` 새 참조 → effect 재실행 → 재발화. (TurnChangedNoti만 오면 참조 유지되어 미발화 = 증상 일치). 수정=**types.ts에 이미 있으나 미사용인 `seq` 기반 멱등 가드(useRef)** + deps에서 players 제거(ref/getState 경유). 기존 테스트 미포착 이유=스냅샷 1회만 흘리고 `toHaveBeenCalledWith`로 **호출 횟수 미검증**(`toHaveBeenCalledTimes(1)` 부재), game-result.test는 seq 증가만 검증(반대 방향 계약 미강제).
  · **#2 UX**: **내 턴 여부·턴 타이머 잔여 초 인지 어려움**. → 턴 주체 액티브 강조/비활성 톤다운·액션 가능여부와 시각상태 일치, 잔여 초 상시 표시 + 진행 링/바, 임계구간 단계 강조(색+형태·숫자), 상대 턴도 잔여 표시. **tabular-nums·고정 폭/고정 높이로 layout shift 금지**. 표시 전용(서버 turnDeadline 기준 유지, 클라 마감 판정 금지).
  · **#4 결함**: **방 코드(6자) 복사 시 "복사할 수 없다" 에러**. 유력 가설=`navigator.clipboard`는 secure context(https/localhost)에서만 동작 → **start.sh LAN IP 접속 경로에서 항상 실패**(제스처 컨텍스트 이탈 가능성도 점검). 수정=execCommand/selection 폴백 + 폴백 실패 시 텍스트 자동선택+수동복사 안내(초대 경로라 막히면 게임 시작 불가), 공용 유틸/훅 1곳으로 통합, "복사됨" 전환 시 고정 폭(layout shift 금지), 외부 라이브러리 추가 금지. 검증=clipboard 정상/미존재/reject 3경로 유닛.
  · **#5 검수(별건, 병렬)**: **스플렌더 카드 90장 + 귀족 10장 공식 수치 전수 검수** 요청. 편향 방지 3병렬: `card-extract`(우리 CardData.java→정규화 표 `audit/ours.md`, 프론트 mock 중복 정의·토큰 초기값 포함) / `official-a`(룰북·BGG 중심 → `audit/official-a.md`) / `official-b`(독립 오픈소스 데이터·위키 3개+ 교차 → `audit/official-b.md`). 규격 통일: 색 white/blue/green/red/black, 비용 0 채움, 결정적 정렬(tier→prestige→bonus→비용). 이후 비교 에이전트로 diff·불일치 판정. 배경: 2026-07-27에 "정본 90+10 하드코딩(3개 재현본 교차검증)" 교체 이력 있음 → 그 결과의 재검증 성격.
  · **#6 UX(레이아웃 전면 재구성)**: 스크린샷(약 2000×1250) 확인 — **하단 30%가 빈 흰 여백(전체 높이 미활용)**, **하단 액션 바가 오버레이되어 T1 행 카드 구매/예약 버튼이 잘림(=무스크롤이 아니라 클리핑, 실패 상태)**, 귀족 좌상단 몰림·가로 배분 불균형. 사용자 요구 확대="전체 레이아웃 재검토, 모던하고 시원시원하게".
    → **AskUserQuestion으로 방향 확정: "테이블 뷰(실물 보드게임 느낌)"** 선택. 스켈레톤=헤더 / 상대패널(위) / 귀족+턴+타이머 / **카드그리드(흡수, 3티어 균등·최대 확대)** / 뱅크 가로스트립+내예약 / 내패널+액션(아래). 원칙=상대는 위·나는 아래, 토큰뱅크를 우측 사이드바→하단 가로 스트립(집어오는 동작 은유), 귀족=상단 공동목표 라인, 카드가 남는 세로 전부 흡수.
    → 구현 조건: 100dvh 높이 체인 + 축소경계 min-h-0, **액션 바는 오버레이 금지·레이아웃 행으로 편입하고 비활성 시에도 높이 예약**, 초광폭 max-width 균형(단 세로 여백 재발 금지), **#2를 이 재구성에 통합**(턴 주체=패널 액티브 강조, tabular-nums 고정폭). 검증=1280×800/1440×900/1920×1080/2000×1250/2560×1440 × (스크롤0·하단여백≤패딩·T1 버튼 온전·액션바 전환 시 불변·턴4상태 동일), **브라우저 MCP 가용 시 스크린샷 필수**(이전에 스크린샷 미검증으로 이 문제가 남았음).
  · 담당: 신규 `ts-client-dev`(구 세션 에이전트 재개 불가) 단일 세션에 **#1→#3→#4→(#6+#2 묶음)** 순차 지시. 이후 테스트코드 보강(회귀: 토스트 1회 단정) → Phase 6 누적 테스트 예정.
  · 부가 추적: 서버 `GameState.NobleVisit.userId`=int vs proto `NobleVisitNoti.userId`=int64 불일치 → 실서버 userId가 int 초과 시 토스트 닉네임 폴백 가능(클라 비교 로직 우선 점검, 서버 타입 변경은 별도 판단).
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
