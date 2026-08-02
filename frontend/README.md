# TanStack Start + shadcn/ui

This is a template for a new TanStack Start project with React, TypeScript, and shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```

## 포켓몬 테마 에셋 (필수 설치 단계)

카드 삽화는 포켓몬 이미지를 쓴다. **이미지는 저장소에 커밋하지 않으므로**(닌텐도/게임프리크/
포켓몬사 저작물 — `public/pokemon/ATTRIBUTION.md` 참조) 클론 직후 한 번 받아야 한다.
받기 전에는 카드 이미지가 깨져 보인다.

```bash
pnpm gen:pokemon           # 매핑 재생성 + 없는 이미지만 내려받기 (멱등, 재실행 안전)
pnpm gen:pokemon --refresh # PokeAPI 메타데이터 캐시까지 재취득
pnpm gen:pokemon --no-images# 매핑 TS 만 재생성 (네트워크 불필요)
pnpm gen:pokemon --force   # 이미지 전체 재취득
```

- **런타임에 PokeAPI 를 호출하지 않는다.** 빌드/설치 시 1회만 받아 `public/pokemon/` 에 저장하고,
  게임은 로컬 파일만 참조한다(자체완결 · LAN 오프라인 실행 지원).
- 용량: `art/`(official-artwork 475×475) 101장 ≈ 13.69MB + `sprite/`(96×96) 101장 ≈ 0.08MB
  = **약 13.8MB**. 현재 배정에 없는 이미지는 재실행 시 자동으로 정리된다.
- 커밋 대상: `src/games/splendor/pokemon-mapping.gen.ts`(결정적 산출물, 코드가 import),
  `scripts/pokemon/pokeapi-cache.json`(≈190KB, 이게 있으면 매핑 재생성이 오프라인·결정적),
  `public/pokemon/ATTRIBUTION.md`. **커밋 제외**: `public/pokemon/art/`, `public/pokemon/sprite/`.
- **티어 = 진화 단계.** 같은 진화 라인이 T1(기본형)→T2(중간형)→T3(최종형) 에 걸쳐 배치된다
  (예: 이상해씨 T1 → 이상해풀 T2 → 이상해꽃 T3). 라인은 색(타입)을 넘나들지 않는다.
  진화 라인·단계·세대는 전부 PokeAPI(`evolution-chain`, `pokemon-species.generation`) 로 판정한다.
- 배정 규칙과 근거는 `scripts/pokemon/rules.mjs` 주석에 있다. 난수 없음 — 같은 입력이면 같은 출력.
- 포켓몬은 순수 표현 레이어다. 카드의 tier/bonus/prestige/cost 는 서버
  `CardData.java` 가 SSOT 이고, 테마는 게임 데이터·밸런스에 영향을 주지 않는다.

## 테스트

| 명령 | 무엇을 | 소요 |
|---|---|---|
| `pnpm test` | 유닛/컴포넌트 (vitest + jsdom) | ~4s |
| `pnpm test:layout` | **보드 치수 회귀** (실제 Chrome 실측) | ~31s |
| `pnpm test:layout:guard` | 위 가드가 정말 가드인지 검증 (결함 주입 6종) | ~3분 |
| `pnpm typecheck` | `tsc --noEmit` | ~10s |

### 왜 치수 회귀 스위트(`layout-tests/`)가 따로 있나

`pnpm test` 가 쓰는 jsdom 은 **레이아웃을 계산하지 않는다.** 그래서 이 보드의 핵심 성과 —
카드가 해상도에 맞춰 커지는가 · 하단 여백이 패딩 수준인가 · 하단 액션 바가 T1 행 버튼을
덮지 않는가 · 무스크롤인가 — 는 유닛 테스트로 **원리적으로 증명할 수 없다.**
실제로 이 항목들은 한때 "완료"로 기록돼 있었지만 사실이 아니었고(하단 30% 빈 여백, 액션 바가
카드 버튼을 덮음) 인도 후 사용자가 발견했다. `layout-tests/` 가 그 갭을 메운다.

```bash
pnpm test:layout                      # 6해상도 + 4인 + 삽화차단 + 하한미만 = 75개 단정
pnpm test:layout -- --quick           # 사용자 환경 3해상도만 (~19s)
pnpm test:layout -- --only L3,L7      # 특정 불변식만
pnpm test:layout -- --headed          # 창을 띄워 눈으로 확인
pnpm test:layout -- --shots /tmp/shot # 해상도별 스크린샷 저장
pnpm test:layout -- --json /tmp/m.json # 원시 실측치 덤프
```

검사하는 불변식(`layout-tests/run.mjs` 상단 주석에 전체 목록):
`L1` 무스크롤 · `L2` 하단 여백 ≤8px · `L3` T1 버튼 완전 가시 + hit-test ·
`L4` 액션 바 ON/OFF 불변 · `L5` 카드 내부 y 단일값(비용 배지 1~5종 혼재) ·
`L5b` 턴 전환 시 불변 · `L6` 타이머 폭 불변 · `L7` 해상도별 카드 스케일 ·
`L8` 예약 칩 0↔3 불변 · `L9` 삽화 로드 전/후 shift 0 · `L10` 하한 미만은 클리핑 대신 스크롤 ·
`L11` 카드 붕괴 탐지.

**서버가 필요 없다.** GameAnvil(18300)·`pnpm dev`(3000/3001) 를 쓰지 않는다. 전용 dev 서버를
`127.0.0.1:3099` 에 잠깐 띄웠다 내리고, 네트워크 클라이언트만 결정적 픽스처
(`layout-tests/fixtures.ts`)로 갈아끼운다 — 셸·라우트·`GameBoard` 는 프로덕션 그대로라
여기서 잰 높이 체인은 사용자가 보는 것과 동일하다. 시스템에 설치된 Chrome 을 CDP 로 몰며
**추가 의존성은 0**이다(`CHROME_BIN` 으로 경로 지정 가능).

### 가드가 가드인지 확인하기 (`pnpm test:layout:guard`)

"초록이다"는 아무것도 증명하지 않는다. 지키려는 수정을 **되돌리면 실제로 빨개져야** 가드다.
`layout-tests/reverts.ts` 에 과거의 실제 결함 6종이 정의돼 있고, 러너가 하나씩 주입해
`expects` 에 적힌 불변식이 정말 실패하는지 자동 판정한다.

```bash
pnpm test:layout:guard                          # 6종 순회
pnpm test:layout -- --revert action-bar-overlay # 1종만
```

결함 주입은 **Vite 변환 단계에서 메모리 안에서만** 일어난다 — 디스크의 프로덕션 파일은
1바이트도 바뀌지 않는다(여러 사람이 같은 파일을 동시에 편집하는 환경에서 안전하도록).
프로덕션 코드가 바뀌어 주입 패턴이 안 맞으면 조용히 넘어가지 않고 **빌드가 실패**하므로,
가드가 무효화된 것을 놓치지 않는다.
