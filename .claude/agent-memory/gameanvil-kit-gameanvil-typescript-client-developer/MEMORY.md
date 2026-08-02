# Agent Memory

- [KB MCP endpoint & connector SDK](project_kb_mcp_and_connector.md) — gameanvil-knowledge-base MCP는 커넥터 API/SDK 좌표의 SSOT; 이 환경에선 연결 불가한 적 있음
- [Web client net architecture](project_web_net_architecture.md) — NetworkClient 파사드 + Mock + 지연된 실 커넥터 어댑터(REAL_NET_READY 플래그)
- [Splendor board layout invariants](project_splendor_board_layout.md) — 보드는 absolute inset-0 로 높이 확정, 카드 내부는 cqw + 고정 슬롯(layout shift 금지)
- [Identity model](project_identity_model.md) — 계정=localStorage uuid(브라우저당 1개)+이름 별개, 중복 로그인 최신 승계, 연결 오류가 보드보다 우선
- [LAN IP = 비보안 컨텍스트](project_lan_secure_context.md) — start.sh LAN 접속이 실사용 경로 → clipboard 등 secure-context API 는 3단 폴백 필수
- [Splendor UI verification playbook](reference_splendor_ui_verification.md) — 인게임 실측은 실서버 2탭 필요(Mock 은 내 턴 불가), 공유 Playwright 탭 리셋 주의
- [Frontend toolchain notes](reference_frontend_toolchain.md) — pnpm, TanStack Start SSR, proto codegen 방식, typecheck/build 게이트
- [Pokemon art layer](project_pokemon_art_layer.md) — 이미지는 항상 absolute(shift 0), 색 판독은 젬+글리프 2축, 젬 아트는 상시 폴백
- [Browser measurement recipes](reference_browser_measurement_recipes.md) — 대비/휘도 픽셀 측정, onError 강제로 layout shift 0 증명, 결과화면 도달법
- [Stale git index](project_stale_git_index.md) — 인덱스가 워킹트리보다 상시 구버전; "미반영" 지적 시 시점 차이와 인덱스를 함께 확인하고 보고에 구현 시각 명시
- [Connector silent packet drops](project_connector_silent_drops.md) — 커넥터가 푸시를 로그 없이 버리는 2지점; registerListeners는 login 앞이 계약
- [Deploy endpoint config](project_deploy_endpoint_config.md) — 접속은 host/port/useSsl 3값(wsUrl 아님), 빈 env는 미설정 취급, VITE_*는 빌드 타임
- [Room code semantics](project_room_code_semantics.md) — joinCode(비공개, 초대 가능) ≠ roomCode(공개, 서버 표시용). 공개 방엔 초대 코드가 없다
- [Reconnect design](project_reconnect_design.md) — 라이브러리 주입 불가, 성공=로그인+스냅샷, displaced 킥 루프 3중 방어
- [Verifying without test files](reference_verification_without_tests.md) — 테스트 파일을 못 만들 때 출고 번들/실모듈을 실행해 검증하는 하네스 패턴
