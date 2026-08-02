---
name: feedback-concurrent-agent-builds
description: Other pipeline agents keep the GameAnvil server and frontend dev server running; never kill them — verify builds in an isolated /tmp source copy instead
metadata:
  type: feedback
---

이 프로젝트에서는 다른 서브에이전트(예: `ts-client-dev`)가 브라우저 검증용으로 **GameAnvil 서버(포트 18300)와 프론트 dev 서버를 띄워둔 채로** 병렬 작업한다. 그 인스턴스를 임의로 죽이지 마라. 라이브 재기동이 필요하다고 판단되면 **실행하지 말고 보고**한다(통합 테스트는 이후 테스터 단계 담당).

**Why:** 팀리드가 명시적으로 지시했다. 그리고 서버는 `server/` 에서 `./gradlew runMain` 으로 떠 있어 **그 Gradle 빌드가 프로젝트 캐시 락과 `build/` 산출물을 점유**한다. 같은 디렉터리에서 `./gradlew test` 를 돌리면 락 경합으로 멈추거나, 실행 중 JVM 이 쓰는 `build/classes` 를 덮어써 lazily-loaded 클래스 불일치를 만들 수 있다.

**How to apply:** 컴파일·단위테스트 검증은 소스만 격리 사본으로 떠서 거기서 돌린다 — `tar cf - src build.gradle settings.gradle gradle gradlew` 로 `/tmp` 에 복사(build/·.gradle/ 제외, ~230KB) 후 `--no-daemon` 으로 `compileJava generateProto test`. 의존성·protoc·toolchain 은 `~/.gradle` 전역 캐시에서 재사용되므로 수 초면 끝난다. 검증 후 `diff -r` 로 사본과 실제 소스가 동일함을 확인해 보고한다. 이 방식은 [[feedback-regression-guard-validation]] 의 "수정 전 빨간지 확인"을 실제 파일을 건드리지 않고 하게 해 주는 이점도 있다.

**주의:** 이렇게 하면 실제 프로젝트의 `build/` 는 갱신되지 않는다 — 즉 **떠 있는 서버는 재기동 전까지 수정 전 코드를 계속 서비스한다.** 데이터/로직을 고쳤다면 이 사실을 보고에 반드시 적어라.
