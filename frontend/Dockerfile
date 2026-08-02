# syntax=docker/dockerfile:1

###############################################################################
# 1) 빌드 스테이지
###############################################################################
FROM node:24-bookworm-slim AS build
WORKDIR /app

# pnpm (package.json 의 packageManager 필드가 없으므로 버전을 명시)
ARG PNPM_VERSION=11.5.3
RUN apt-get update && \
    apt-get install -y --no-install-recommends unzip && \
    corepack enable && \
    corepack prepare "pnpm@${PNPM_VERSION}" --activate

# 의존성 레이어 캐시: lock 파일만 먼저 복사
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
    pnpm config set store-dir /pnpm-store && \
    pnpm install --frozen-lockfile

COPY . .
COPY --from=carddata CardData.java /server/src/main/java/com/nhn/boardgame/splendor/game/CardData.java

# ── 포켓몬 에셋 ────────────────────────────────────────────────────────────────
# public/pokemon/{art,sprite} 는 .gitignore 대상이라 소스에 없다(재생성 가능한 바이너리).
# 따라서 이미지 빌드 중 PokeAPI 에서 내려받아야 한다 → **빌드 시 외부 네트워크가 필요**하다.
# 네트워크가 없는 환경이면 SKIP_POKEMON_ASSETS=1 로 건너뛸 수 있다(카드가 젬 아트 폴백으로 표시됨.
# 폴백 시에도 게임은 정상 동작하며 layout shift 도 없다 — 실측 확인됨).
ARG SKIP_POKEMON_ASSETS=0
RUN if [ "$SKIP_POKEMON_ASSETS" = "1" ]; then \
      echo "[build] 포켓몬 에셋 생성을 건너뜁니다 (젬 아트 폴백으로 동작)"; \
    else \
      pnpm gen:pokemon; \
    fi

# ── GameAnvil 접속 정보 (빌드 시점에 번들로 인라인된다) ──────────────────────────
# Vite 의 VITE_* 는 **빌드 타임** 치환이므로 런타임 환경변수로는 바꿀 수 없다.
# 배포 도메인이 바뀌면 이미지를 다시 빌드해야 한다.
ARG VITE_GA_HOST=""
ARG VITE_GA_PORT=""
ARG VITE_GA_WS_URL=""
ENV VITE_GA_HOST=${VITE_GA_HOST} \
    VITE_GA_PORT=${VITE_GA_PORT} \
    VITE_GA_WS_URL=${VITE_GA_WS_URL}

RUN pnpm build

###############################################################################
# 2) 런타임 스테이지 — 빌드 산출물 + 의존성 0 어댑터만
###############################################################################
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

# node_modules 를 넣지 않는다 — docker/serve.mjs 는 Node 내장 모듈만 쓴다.
COPY --from=build /app/dist ./dist
COPY --from=build /app/docker/serve.mjs ./docker/serve.mjs
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules

EXPOSE 3000
USER node

# 컨테이너 내부 헬스체크(nginx 가 아니라 compose 가 본다)
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "docker/serve.mjs"]
