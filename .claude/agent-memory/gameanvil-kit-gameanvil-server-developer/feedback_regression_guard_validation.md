---
name: feedback-regression-guard-validation
description: Team lead requires new regression tests be proven RED against the pre-fix code, and prefers structural/symmetry invariants over aggregate checks for data-table correctness
metadata:
  type: feedback
---

두 가지 규칙이 함께 온다.

**1. 새 회귀 테스트는 "수정 전 코드에서 실제로 실패하는지" 확인해서 보고해야 한다.** 통과만 보고하면 불충분하다.

**Why:** 팀리드가 명시적으로 요구했다("그래야 진짜 회귀 가드다"). 통과하는 테스트는 버그를 잡는다는 증거가 아니다 — 실제로 그 버그에 반응하는지 봐야 한다.

**How to apply:** 버그 수정 + 회귀 테스트를 함께 낼 때마다, 수정을 임시로 되돌려 새 테스트가 빨간지 확인하고 실패 메시지까지 보고에 넣는다. **되돌리기는 실제 프로젝트 파일이 아니라 격리 사본에서 하는 편이 안전하다**(다른 에이전트가 같은 트리를 쓰고 있을 수 있음 — [[feedback-concurrent-agent-builds]]). 확인 후 사본 소스가 실제 프로젝트와 byte-identical 함을 diff로 증명하면 신뢰도가 올라간다.

**2. 정적 데이터 테이블 검증은 집계량이 아니라 구조적 대칭으로 표현한다.**

**Why:** 2026-07-30 스플렌더 카드 305 사건. 두 색의 비용을 맞바꾼 오류(white↔black)가 통과된 이유는, **색 교환이 장수·색분포·명성 총합 등 모든 집계량을 보존**하기 때문이다. 집계 검증으로는 이 부류를 원리적으로 잡을 수 없다. 실제로 잡아낸 건 "색별 총 비용 합이 5색 모두 동일" 같은 대칭 불변식이었다.

**How to apply:** 데이터 불변식을 쓸 때 "합계/개수가 맞는가"에서 멈추지 말고, 순열·대칭·주기성 같은 구조적 성질을 단정한다. 기대값은 하드코딩보다 실측에서 도출(예: 총합/5)하고, 명확성을 위해 정본 값을 함께 단정하는 정도가 팀리드가 승인한 균형이다. 실패 메시지에 실측값을 넣어 두면 진단이 즉시 된다.
