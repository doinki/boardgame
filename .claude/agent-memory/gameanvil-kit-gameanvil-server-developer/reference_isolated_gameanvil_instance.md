---
name: reference-isolated-gameanvil-instance
description: 라이브 서버를 건드리지 않고 /tmp 에 완전 격리된 GameAnvil 인스턴스를 띄우는 포트 4종 설정법
metadata:
  type: reference
---

다른 에이전트가 띄운 라이브 서버(18000/18200/18300/18400)를 죽이지 않고도, `/tmp` 소스 사본으로
**완전히 격리된 두 번째 GameAnvil 인스턴스**를 띄워 통합 테스트를 돌릴 수 있다. 이러면
"수정 전 RED / 수정 후 GREEN" 을 라이브 재기동 없이 직접 실증할 수 있다.

`GameAnvilConfig.json` 에서 **포트 4개를 전부** 바꿔야 한다. 하나라도 빠지면
`BindException: Address already in use` 로 해당 노드만 죽고 프로세스가 반쯤 뜬다.

| 키 | 라이브 | 격리 예시 | 비고 |
|---|---|---|---|
| `common.meetEndPoints` | `["127.0.0.1:18000"]` | `["127.0.0.1:18010"]` | **같으면 라이브 클러스터에 합류해 버린다** |
| `common.ipcPort` | 18000 | 18010 | meetEndPoints 와 같은 값 |
| `common.managementPort` | 18400 | 18410 | **가장 놓치기 쉬움** — MANAGEMENT_NETWORK 바인드 실패 |
| `gateway…TCP_SOCKET.port` / `WEB_SOCKET.port` | 18200 / 18300 | 18210 / 18310 | GameHammer 는 TCP 쪽 |

`ipcPort`·`managementPort` 는 KB config 스키마(minimal)로는 확인되지 않는다 —
엔진 jar 의 `com.nhn.gameanvil.config.data.CfgCommon` 을 `javap -p` 로 보면 필드가 나온다.

기동: `/tmp` 사본에서 `./gradlew --no-daemon runMain` (약 50초). 테스트는
`-Dsplendor.test.host=127.0.0.1 -Dsplendor.test.port=18210`. 정리는 `pkill -f "<tmp 경로>"`
(경로로 매칭하면 라이브 pid 를 건드리지 않는다 — `kill <pid>` 는 권한 차단됨).

**스위트 연속 실행(rerun) 안전성 — 2026-08-02 에 두 부류 모두 해소했다. 되돌리지 말 것:**
- **방 코드 충돌** → `HammerTestBase.uniqueRoomCode()` 에 JVM-run salt(base36 4자 + 시퀀스 2자).
  그 전에는 `T00001…` 카운터라 run 사이에 겹쳐, 잔류 룸에 2차 run 이 합류하거나(인원 4명 스냅샷)
  그 룸이 PLAYING 이면 `NAMED_ROOM_FAIL_CONTENT` 로 setup 이 깨졌다.
- **매칭 풀 잔류** → `Hammer.close()` 가 소켓을 닫기 **전에** 모든 `TestUser` 에 대해
  `leaveRoom()` → `logout()`(실패 무시)을 호출한다. `userTimeout` 잔류는 **비정상 종료 대비 장치**라
  명시적 로그아웃은 그 경로를 타지 않는다 → 방이 즉시 소멸하고 매칭 등록도 함께 해제된다.
  소켓만 닫으면 이전 run 의 공개 방이 매칭 풀에 WAITING 으로 남아 `MatchmakingTest` 의
  `isCreated()==true` 단정이 깨진다.

실측(동일 서버 연속): release 적용 시 **32/32 × 3회 연속**, 대조군(release 제거) RUN#2 **31/32**.
→ **"fresh 서버 1회 실행" 제약은 이제 없다.** 커버리지 손실 0(단정 무변경), 비용 run 당 약 1초.

관련: [[feedback-concurrent-agent-builds]]
