---
name: server-test-project-layout
description: server-test/ 는 GameHammer V2 독립 Gradle 프로젝트, proto 는 server SSOT srcDir 공유, 회차1 9/9 통과
metadata:
  type: project
---

이 저장소의 서버 테스트는 **`server-test/`** 독립 Gradle 프로젝트다(server/ 와 분리).

- **Why 분리**: 승인 기획 `constants.md` 디렉토리 SSOT(`server-test/ ← GameHammer 프로젝트`) + gamehammer 가
  자체 netty/protobuf/jackson 를 끌어와 server 의 gameanvil 의존성과 클래스패스 충돌 위험 → 격리.
- **How to apply**: 테스트 작성/수정은 `server-test/` 에서. proto 는 복사하지 말고 `build.gradle` 의
  `sourceSets.main.proto.srcDir '../server/src/main/proto'` 로 **단일 SSOT 공유**. wrapper 는 번들
  `scripts/provision-wrapper.js server-test` 로 복사(전역 gradle 불요). JDK25 toolchain, protoc/protobuf-java 4.34.1.
- **의존성**: GameHammer **V2** `com.nhn.gamehammer:gamehammer:2.2.0-v<날짜>-jdk25` (사내 Nexus, [[gamehammer-sources]]).
- **검증 방식(V2)**: 엔진 오퍼레이션은 **블로킹** `Result<T>.isSuccess()/value()` 로 assert. 커스텀 Noti 는
  `conn.setPacketListener(descriptor, ...)` 로 수신 → `Packet.toProtoBufferMessage(parser)` (요청-응답 reply 금지 pitfall).
  지원 계층: Hammer/TestUser/HammerTestBase/TestConfig/Notis/**Snap**(GameStateNoti 리더)/**Msgs**(액션 빌더).
- **누적/회귀 세트**: 회차별 테스트 보존(회차1 로비/매칭 + 회차2 게임코어 + …).
- **회차2 함정 2개(중요)**:
  1) 딜은 `new Random()` 셔플 → 보드 카드/비용 매 게임 랜덤. **카드ID/비용 하드코딩 금지**, `GameStateNoti`(Snap)로
     관측한 상태 기반으로 액션.
  2) `GameStateNoti`/`TurnChangedNoti` 는 방 전체 브로드캐스트라 **상대 액션 스냅샷도 내 커넥션에 도착**.
     일회성 리스너(expect)는 교대 다턴에서 상대 브로드캐스트를 오捕 → **단일 관측자(host) 지속 구독 큐**
     (`TestUser.subscribe/next`)에서 액션당 1건씩 순서대로 소비. (거부는 요청자에게만 오고 GameStateNoti 미발생.)
- **부트스트랩 순서**: registerProtocol(static,1회) → new GameAnvilConnector → connectAndAuthentication(host,port,
  acc,pw,device,payload) → createUser(**serviceName** "SplendorGame", subId) → login(**userType** "SplendorUser", channelId "", payload).
- **결과(누적)**: 로컬 서버(`./gradlew runMain`, 18200) 기동 후 `./gradlew test` → **30/30 PASSED**
  (회차1 9 + 회차2 16 + 회차3 5: 타이머·드롭/GameOver·다시하기·재접속). 에러 3001~3009·4001.
- **회차3 커버 정책**: 귀족방문·15점 종료(PRESTIGE_15)·동점은 통합 도달 비용 과도(귀족 8~9장·15점 수십 턴)라
  엔진 self-check 커버로 명시하고 통합 미작성. 드롭 경유 GameOver(OPPONENTS_LEFT)/랭킹/승자·재접속 스냅샷은 통합 검증.
- **반복 실행 함정(중요)**: 서버 `userTimeout=60000` → 유저 객체 60초 잔류. 계정 ID 가 JVM 실행마다 같으면
  (SEQ 는 JVM별 리셋) 60초 내 재실행 시 이전 run 유저와 충돌(`MATCH_ROOM_FAIL_ALREADY_JOINED_ROOM`·타임아웃).
  → TestUser 계정 ID 에 **JVM별 salt**(`System.nanoTime()`) 부여로 회피. 그래도 동일 서버 60초 내 반복은 잔류
  누적으로 저하 → **테스터는 fresh 서버 1회 실행** 권장.
- **회차별 회귀 주의**: 상위 회차가 하위 회차 동작을 바꾸면 하위 테스트 갱신 필요. 예: 회차2 딜 테스트가
  `turnDeadlineEpochMs==0` 을 단언했으나 회차3 이 타이머 도입(now+60s)으로 `>0` 로 갱신.
- 실행/결과수집은 원래 gameanvil-server-tester 담당(작성자는 컴파일+스모크까지 확인).
