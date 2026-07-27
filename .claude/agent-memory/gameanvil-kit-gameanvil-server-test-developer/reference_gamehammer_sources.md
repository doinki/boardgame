---
name: gamehammer-sources
description: GameHammer 지식/아티팩트 출처 — KB MCP(VPN), V2는 사내 Nexus(com.nhn.gamehammer), V1(Central)은 폐기
metadata:
  type: reference
---

GameHammer(테스트/부하 클라이언트) 지식·아티팩트 출처:

- **지식 SSOT**: `gameanvil-knowledge-base` MCP = 사내 HTTP `http://10.146.215.155:7811/mcp` (`.mcp.json`).
  **VPN 필요** — 미연결 시 타임아웃(HTTP 000), 연결 시 정상(GET은 405, POST JSON-RPC OK). 세션 도구가
  ToolSearch 로 안 뜨면, endpoint 로 raw JSON-RPC(initialize→tools/call) 직접 호출도 가능(SSE 응답).
- **GameHammer V2 (현재 표준, 이 저장소가 사용)**:
  - 좌표: **`com.nhn.gamehammer:gamehammer:2.2.0-v<날짜>-jdk25`** (예: `2.2.0-v20260722-jdk25`, 날짜 스탬프).
  - repo: **사내 Nexus releases** `https://nexus.nhnent.com/content/repositories/releases/` (build.gradle 에 추가).
  - JDK 25 필수. transitive: protobuf-java **4.34.1**, netty 4.2.14, jackson3 등(Central).
  - API: `GameAnvilConnector`(registerProtocol static, connectAndAuthentication, createUser(serviceName,subId),
    setPacketListener(Descriptor,Consumer<Packet>)) / `GameAnvilUser`(login(userType,channelId,payload),
    namedRoom/matchRoom, sendToUserAsync) / `Result<T>`(isSuccess/value) / `Packet.toProtoBufferMessage(parser)` /
    `PayloadCollection`. **vthread 직선 블로킹 흐름** — 오퍼레이션이 future 아닌 Result 즉시 반환.
- **⛔ GameHammer V1 (폐기)**: groupId `com.nhn.gameanvil:gamehammer` (Maven Central, ~2.1.0-jdk11 까지).
  `Tester.Builder`·`ScenarioActor`·`Connection`/`User` API. **V2 서버엔 쓰지 말 것**(팀리드 확인).
- **폴백 레시피**: 지식 MCP 가 막혀도 jar 만 받으면 `javap` introspection 으로 정확한 시그니처 확보 가능
  (지침서가 예시로 든 클래스명은 신뢰하지 말고 실제 jar/MCP 로 확인).
- 이 저장소의 테스트 구조는 [[server-test-project-layout]] 참조.
