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
