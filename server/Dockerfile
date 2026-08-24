# syntax=docker/dockerfile:1

###############################################################################
# 1) 빌드 스테이지 — JDK 25 (build.gradle 의 toolchain 이 25 를 요구한다)
###############################################################################
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src

# Gradle 래퍼 먼저 복사해 의존성 레이어를 캐시한다
COPY gradlew ./
COPY gradle ./gradle
COPY build.gradle settings.gradle ./
RUN chmod +x gradlew && ./gradlew --no-daemon --version

COPY src ./src

# Spring Boot 플러그인의 bootJar = 실행 가능한 단일 jar.
# protobuf 코드 생성(generateProto)은 build 그래프에 포함되어 함께 수행된다.
RUN --mount=type=cache,id=gradle,target=/root/.gradle \
    ./gradlew --no-daemon clean bootJar

# 산출물 이름을 고정한다(-plain.jar 는 라이브러리용이라 제외)
RUN set -eux; \
    jar="$(find build/libs -name '*.jar' ! -name '*-plain.jar' | head -n 1)"; \
    test -n "$jar"; \
    cp "$jar" /src/app.jar

###############################################################################
# 2) 런타임 스테이지
###############################################################################
FROM eclipse-temurin:25-jre AS runtime
WORKDIR /app

# 비루트 실행
RUN groupadd -r app && useradd -r -g app app

COPY --from=build /src/app.jar ./app.jar

# GameAnvil 필수 JVM 플래그 — **없으면 부팅이 실패한다**.
#   FiberScheduler 가 java.lang.ThreadBuilders$VirtualThreadBuilder 에 리플렉션으로 접근하고
#   netty 가 Unsafe 를 쓴다. 빠지면 기동 중 InaccessibleObjectException 으로 죽는다.
#   ⚠️ server/build.gradle 의 gameAnvilJvmArgs 와 같은 목록을 유지해야 한다(-Xmx 만 제외:
#      컨테이너에서는 아래 MaxRAMPercentage 로 대체한다).
#   JAVA_OPTS 와 분리해 둔 이유: .env 에서 JAVA_OPTS 를 덮어써도 이 플래그는 남아야 한다.
ENV GAMEANVIL_OPTS="--add-opens java.base/java.lang=ALL-UNNAMED --add-opens java.base/java.lang.invoke=ALL-UNNAMED --add-opens java.base/jdk.internal.misc=ALL-UNNAMED --add-opens java.base/java.nio=ALL-UNNAMED -Dio.netty.tryReflectionSetAccessible=true -Dio.netty.noUnsafe=false"

# 컨테이너 메모리 한계를 인식하도록. 필요하면 compose 에서 JAVA_OPTS 로 덮어쓴다(튜닝 전용).
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseZGC -Dfile.encoding=UTF-8"

# GameAnvilConfig.json 은 jar 안에 번들된다(src/main/resources).
#   gateway.ip = 0.0.0.0        → 컨테이너 어느 인터페이스로든 수신 (변경 불필요)
#   common.meetEndPoints/ipcIp = 127.0.0.1
#     → 단일 컨테이너 = 단일 노드 클러스터라 그대로 동작한다.
#       여러 컨테이너로 클러스터를 확장할 때만 컨테이너 이름/IP 로 바꿔야 한다.
# 포트: 18200 TCP(네이티브 클라·GameHammer) / 18300 WebSocket(브라우저) / 18000 ipc / 18400 management
EXPOSE 18200 18300

USER app

# WebSocket 포트가 실제로 열렸는지 확인(엔드포인트 응답이 아니라 리스닝 여부)
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD bash -c 'exec 3<>/dev/tcp/127.0.0.1/18300' || exit 1

ENTRYPOINT ["sh", "-c", "exec java $GAMEANVIL_OPTS $JAVA_OPTS -jar /app/app.jar"]
