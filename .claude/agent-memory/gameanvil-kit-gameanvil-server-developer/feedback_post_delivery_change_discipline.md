---
name: feedback-post-delivery-change-discipline
description: For post-delivery defect work the team lead wants investigate-first, no speculative refactors, and "no change + evidence comment" treated as a valid outcome
metadata:
  type: feedback
---

인도된 산출물에 대한 결함 처리는 **조사 먼저, 범위가 넓어지면 멈추고 보고**한다. "수정하지 않음 + 근거 주석"도 팀리드가 명시적으로 인정하는 정당한 결론이다.

**Why:** 팀리드가 두 작업(카드 305 정정, userId int/int64)에서 같은 방식을 지시했다 — "인도된 산출물이므로 무리한 리팩터링은 하지 않는다". 실제로 userId 건은 조사 결과 **결함 자체가 존재하지 않았고**(GameAnvil 2.2 는 userId 를 int 로 정의 — KB 의 7개 API 표면 전부 int, 라우팅 키 `sendToUser(String, int, Packet)` 도 int), 내부 타입을 long 으로 "고치면" 오히려 프레임워크 int 경계에서 narrowing 을 새로 만들어 상황이 나빠졌다. 지시받은 수정을 그대로 실행했다면 없던 결함을 만들었을 상황이다.

**How to apply:**
- 잠재 결함 보고를 받으면 **전제부터 검증**한다. 타입·범위 같은 엔진 사실은 추측하지 말고 KB(MCP)로 확인하고, jar 시그니처(`javap`)로 교차확인하면 근거가 두 겹이 된다.
- 수정 방향이 프레임워크 API 경계와 충돌하는지 먼저 본다. `@Override` 시그니처는 우리가 바꿀 수 없다.
- 영향 범위를 실측(grep 참조 수, Map 키·정렬·인덱스 사용처)해서 보고한다.
- **과장 주장 금지.** 코드 주석에 검증 범위를 넘는 말을 쓰지 않는다 — `CardData` 주석이 "3개 재현본에서 모두 일치 교차확인"이라 써놨지만 실제로는 305 가 불일치했던 전례가 있다. 주석에는 "무엇을 근거로 왜 안전한가"만 쓴다.

관련: [[feedback-regression-guard-validation]], [[feedback-concurrent-agent-builds]]
