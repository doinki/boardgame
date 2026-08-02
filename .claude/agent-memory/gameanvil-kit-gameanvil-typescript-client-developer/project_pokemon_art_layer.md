---
name: pokemon-art-layer
description: 스플렌더 포켓몬 테마 통합 구조 — 색 판독 2축(젬+글리프), 이미지는 항상 absolute, 젬 아트는 폴백으로 상시 유지
metadata:
  type: project
---

포켓몬 테마는 **순수 표현 레이어**이며 `frontend/src/components/games/splendor/pokemon-art.tsx` 한 곳에
프리미티브가 모여 있다(`PokemonArt`/`PokemonSprite`/`GemToken`/`TypeGlyph`/`PokemonBackdrop`/`IpCreditLine`).

**Why:** 카드 삽화가 들어오면 "젬 색 = 보너스 색"이라는 기존 신호가 삽화에 묻힌다. 포켓몬 타입으로
색을 추론하게 만들면(예: 물타입이니까 파랑) 게임이 느려지고 색각 이상에서 깨진다. 또 이미지는
로드 타이밍이 비결정적이라 in-flow 로 두면 layout shift 가 생긴다.

**How to apply:**
- **이미지는 예외 없이 `position:absolute; inset:0`** 으로 *호출부가 이미 크기를 확정한 박스*를 채운다.
  그래야 "로드 전 → 로드 후 → 로드 실패" 어느 전이에서도 형제가 안 움직인다. `onError` 로 스스로
  사라지므로 에셋 디렉터리가 비어도 게임이 성립한다(젬 아트 폴백이 그대로 보인다).
- **색 판독은 삽화가 아니라 별도 2축**으로: ① 카드 전 둘레 보너스 색 inset 링 ② 젬 + 타입 글리프 배지.
  링은 3겹(1px 밝은 헤어라인 / 색 밴드 / 안쪽 어두운 선)이다 — 오닉스처럼 어두운 젬은 색 대비만으로는
  검정 카드 위에서 원리적으로 3:1 을 못 넘기므로 "링이 있다"는 밝기로, "무슨 색"은 밴드로 분리 전달한다.
- **`art`(475px, 평균 139KB) vs `sprite`(96px, ~0.8KB) 를 자리 크기로 구분**한다. 칩·토큰은 sprite,
  카드·귀족·배경은 art. 보드 1화면 = 15 art + 2 sprite ≈ 2.02MB(101장 전부 받지 않는다).
- **한글명은 절대 손으로 적지 않는다.** 생성물 `nameKo` 만 쓰고, 특정 포켓몬을 지목해야 하면
  도감번호로 `skinByDex()` 를 태운다. 관련: [[splendor-ui-verification]]
