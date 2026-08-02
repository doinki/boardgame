# Agent Memory Index

- [횟수 단정 + red 확인](feedback_assert_call_counts_and_red_check.md) — 부수효과는 호출 횟수까지 단정하고, 수정을 되돌려 빨간지 확인한 뒤 보고
- [폐기된 계약 처리](feedback_retired_contract_handling.md) — 삭제 대신 반대 계약으로 교체 + 근거를 그 자리에, 부정형은 대조군 필수
- [동시 편집 환경](project_concurrent_agent_file_edits.md) — 클라 개발자 에이전트가 같은 파일을 실시간으로 바꾼다; 값 대신 불변식을 단정
- [frontend 테스트 환경 사실](reference_frontend_test_env_facts.md) — jsdom 미제공 API, 커넥터 매퍼 직접 호출법, lint 기준선, 타이머 정리
- [치수 회귀 스위트](reference_layout_regression_suite.md) — layout-tests/ 설계 결정, Vite 플러그인 순서 함정, 디스크 무변경 red 확인법
- [모듈 로드 시점 설정 테스트](reference_module_level_config_testing.md) — GA_CONFIG 처럼 import 시 확정되는 값을 환경별로 재import 해 검증하는 법
