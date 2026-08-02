# 서브에이전트 기록 (agntids.md)

메인 오케스트레이터가 스폰한 서브에이전트의 이름/ID/역할/스폰 시각을 기록한다. 재개 시 이 정보를 이용한다.

| name | id | 역할(role) | 스폰 시각 |
|------|----|-----------|-----------|
| gameanvil-planner | gameanvil-planner@session-de398d42 | 기획 생성 (main) | 2026-07-24 17:20 KST |
| gameanvil-plan-evaluator | gameanvil-plan-evaluator@session-de398d42 | 기획 검수 (main) | 2026-07-24 17:21 KST |
| gameanvil-plan-reader | gameanvil-plan-reader@session-de398d42 | 기획 숙지 베이스 (fork 대상) | 2026-07-24 17:22 KST |
| gameanvil-server-developer | gameanvil-server-developer@session-de398d42 | 서버 개발 (fork: plan-reader) | 2026-07-24 17:24 / 1회차완료 2026-07-26 12:11 / 2회차 재개 |
| gameanvil-typescript-client-developer | gameanvil-typescript-client-developer@session-de398d42 | 클라 개발 (fork: plan-reader) | 2026-07-26 12:15 KST |
| gameanvil-server-test-developer | gameanvil-server-test-developer@session-de398d42 | 서버 테스트코드 작성 (fork: plan-reader) | 2026-07-26 12:15 KST / 1차완료·gamehammer2.2 교체중 |
| gameanvil-typescript-client-test-developer | gameanvil-typescript-client-test-developer@session-de398d42 | 클라 테스트코드 작성 (fork: plan-reader) | 2026-07-26 12:47 KST / 완료 |
| gameanvil-server-tester | gameanvil-server-tester@session-de398d42 | 서버 테스트 수행 (fork: plan-reader) | 2026-07-26 13:52 KST |
| gameanvil-typescript-client-tester | gameanvil-typescript-client-tester@session-de398d42 | 클라 테스트 수행 (fork: plan-reader) | 2026-07-26 13:52 KST |
| ts-client-dev | ts-client-dev@session-d60fe632 | 클라 개발 (인도 후 결함/UX: #1 배지 layout shift[완료] → #3 귀족토스트 → #4 방코드복사 → #6+#2 테이블뷰 재구성) | 2026-07-30 |
| card-extract | card-extract@session-d60fe632 | 카드검수: 우리 CardData 정규화 추출 (완료, audit/ours.md) | 2026-07-30 |
| official-a | official-a@session-d60fe632 | 카드검수: 공식 데이터 수집 A 룰북·BGG (완료, audit/official-a.md) | 2026-07-30 |
| official-b | official-b@session-d60fe632 | 카드검수: 공식 데이터 수집 B 독립 오픈소스 교차 (완료, audit/official-b.md) | 2026-07-30 |
| card-compare | card-compare@session-d60fe632 | 카드검수: 3자 교차 비교·판정 (완료, audit/verdict.md — 305 1건) | 2026-07-30 |
| server-dev | server-dev@session-d60fe632 | 서버 개발 (카드 305 정정 + CardDataTest 불변식 추가 + userId 조사[결함 부존재]) | 2026-07-30 |
| server-tester | server-tester@session-d60fe632 | 서버 테스트 수행 (fresh 누적 30/30 PASS + 305 아티팩트·와이어 2중 확인) | 2026-07-30 |
| client-test-dev | client-test-dev@session-d60fe632 | 클라 테스트코드 (개선 4건 회귀 정식화 A~F, **진행 중 정지**) | 2026-07-30 |
| planner | planner@session-d60fe632 | 기획 갱신 (포켓몬 테마 전환: req.md + plan/art-direction.md, **마무리 중 정지**) | 2026-07-30 |

| ts-client-dev2 | ts-client-dev2@session-49a4af7e | 클라 개발 (#7 포켓몬 아트 통합) — 구 ts-client-dev가 API ENOTFOUND로 사망해 승계 | 2026-07-30 |
| client-test-dev2 | client-test-dev2@session-49a4af7e | 클라 테스트 (F 브라우저 치수 회귀 스위트) — 구 client-test-dev 세션 종료로 승계 | 2026-07-30 |

> 참고: **세션이 바뀌면 이전 세션의 모든 에이전트는 SendMessage 재개 불가**(session-de398d42, session-d60fe632 계열 전부 실증). 재개 시 동일 역할 에이전트를 새로 스폰하고 `.gameanvil/docs/prgrs/index.md` RESUME 섹션 + 해당 스펙 문서를 읽게 해 컨텍스트를 복원시킬 것. 에이전트가 API 오류로 죽는 경우도 있으니(2026-07-30 ts-client-dev) 산출물 기반으로 진행도를 판정하는 편이 안전하다. 이후 결함 수정은 신규 세션(session-d60fe632) 에이전트로 진행하며, 기획/진행 컨텍스트를 프롬프트로 복원시켜 스폰한다.
