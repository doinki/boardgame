---
name: assert-call-counts-and-red-check
description: 회귀 테스트는 호출 횟수까지 단정하고, 근본 수정을 임시로 되돌려 red 를 확인한 뒤 보고할 것
metadata:
  type: feedback
---

부수효과(토스트·사운드·네트워크 전송) 계약은 **`toHaveBeenCalledTimes` 로 횟수까지** 단정한다.
그리고 새로 쓴 회귀 테스트는 **근본 수정을 임시로 되돌려 실제로 빨간지 확인**한 뒤 보고한다.

**Why:** 2026-07-30, 스플렌더 귀족 방문 토스트가 턴 전환마다 반복 발화하는 결함이 **최종 인도 후
사용자에게 발견**됐다. 기존 테스트(`game-board-endgame.test.tsx`)는 `toHaveBeenCalledWith` 만 봤고
렌더 후 스냅샷을 더 흘리지도 않아 **원리적으로 이 버그를 통과시켰다.** 팀 리드가 "같은 일이 반복되면
안 된다"며 횟수 단정 + red 확인을 명시적으로 요구했다.

**How to apply:** store 가 이벤트를 소비하지 않고 sticky 하게 남기는 구조(`nobleVisit` 등)에서는
"1회성" 이 곧 계약이다. 그런 계약을 테스트할 때는 ① 렌더 후 스냅샷/이벤트를 여러 번 더 흘리고
② 횟수를 단정하고 ③ 가드가 과하게 막지 않는 반대 케이스(새 seq, resetSession 후 첫 발생)도 함께 넣는다.
red 확인은 프로덕션 파일을 sha 백업 → 임시 되돌림 → 실패 확인 → 복원 → sha 재확인 순서로 한다
([[concurrent-agent-file-edits]] 때문에 백업/복원 검증이 필수).
