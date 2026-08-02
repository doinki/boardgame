# 웹 보드게임 플랫폼 (스플렌더)

여러 사용자가 브라우저에서 실시간으로 즐기는 멀티플레이 보드게임 플랫폼입니다.
첫 수록작은 **스플렌더(Splendor, 2~4인)**이며, GameAnvil 서버(권위 로직) + 웹 클라이언트(React) 구조입니다.

- **서버** (`server/`) — GameAnvil, Java / JDK 25. 게임 규칙·매칭·상태 동기화.
- **웹 클라이언트** (`frontend/`) — TanStack Start + React 19 + Tailwind v4 + shadcn/ui.
- **서버 테스트** (`server-test/`) — GameHammer 통합 테스트.

---

## 사전 요구사항

| 도구 | 버전 | 비고 |
|------|------|------|
| JDK | **25** 이상 | 서버 실행. `JAVA_HOME` 필요 |
| Node.js | 20 이상 | 웹 클라이언트 |
| pnpm | 9 이상 | 웹 클라이언트 패키지 매니저 |

> macOS(Homebrew) 예: `brew install openjdk@25` · JDK 경로: `/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home`

---

## 실행 (개발 모드)

**터미널 1 — 서버**
```bash
cd server
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain
# → 로그에 "All nodes are ready!!" 가 뜨면 준비 완료 (WebSocket 18300)
```
> `JAVA_HOME`이 이미 셸에 설정돼 있으면(예: `.zshrc`) 접두어 없이 `./gradlew runMain` 만 실행해도 됩니다.

**터미널 2 — 웹 클라이언트**
```bash
cd frontend
pnpm install      # 최초 1회
pnpm dev          # → http://localhost:3000
```

브라우저에서 `http://localhost:3000` 접속 → 닉네임 입력 → 스플렌더 선택 →
**방 만들기(코드 공유)** 또는 **빠른 매칭**으로 다른 사용자와 플레이.

---

## 실행 (프로덕션 모드)

웹 클라이언트를 빌드한 뒤 SSR 프로덕션 서버로 서빙합니다.

```bash
# 1) 서버 (개발 모드와 동일하게 상시 기동)
cd server
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew runMain

# 2) 웹 클라이언트 — 빌드 후 프로덕션 서빙
cd frontend
pnpm install
pnpm build        # dist/ 생성 (client + SSR server)
pnpm preview      # 프로덕션 서버 → http://localhost:3000 (SSR)
```

- 산출물: `frontend/dist/client/`(정적 자산) + `frontend/dist/server/server.js`(SSR 엔트리).
- `pnpm preview`는 빌드된 SSR 앱을 `0.0.0.0:3000`에 서빙합니다(아래 LAN 접근 참고).
- 고급 배포(별도 Node 런타임/리버스 프록시)를 원하면 `dist/server/server.js`(fetch 핸들러 default export)를 직접 구동하세요.

---

## Docker 배포 (프로덕션)

### 구성 파일

| 파일 | 역할 |
|---|---|
| `docker-compose.yaml` | 두 서비스 정의 |
| `server/Dockerfile` | JDK 25 빌드 → JRE 25 런타임 (`bootJar` 단일 jar) |
| `frontend/Dockerfile` | Node 24 빌드 → 런타임 (SSR + 정적) |
| `frontend/docker/serve.mjs` | SSR 어댑터 (의존성 0) |
| `.env.example` | 환경변수 템플릿 → `.env` 로 복사해 사용 |

**컨테이너를 2개로 나눈 이유**: 런타임이 다르고(JDK vs Node), 재기동 주기가 다르며, 게임 서버는 룸·턴 타이머 같은 **상태를 들고 있어** 프론트 배포 때 함께 내려가면 진행 중인 게임이 끊깁니다.

### 실행

```bash
cp .env.example .env     # 값 확인·수정 (특히 VITE_GA_WS_URL)
docker compose up -d --build
docker compose logs -f gameanvil     # "All nodes are ready!!" 확인
```

두 서비스는 **`127.0.0.1` 에만 바인딩**됩니다. 외부 노출은 리버스 프록시(nginx)가 담당합니다.

| 서비스 | 호스트 포트 | 용도 |
|---|---|---|
| `frontend` | 3000 | SSR + 정적 에셋 |
| `gameanvil` | 18300 | 브라우저용 WebSocket |
| `gameanvil` | 18200 | 네이티브 TCP (GameHammer 통합테스트용, 운영 불필요) |

---

### nginx 설정 방법

이미 nginx 를 운영 중이라면 **기존 `server` 블록에 아래 두 `location` 을 추가**하면 됩니다. 별도 설정 파일은 저장소에 두지 않습니다(환경마다 TLS·도메인·기존 설정이 달라 그대로 쓸 수 없기 때문).

**1) WebSocket Upgrade 매핑** — `http` 블록에 **한 번만** 선언합니다. 이미 있으면 중복 선언하지 마세요.

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}
```

**2) 두 개의 `location`** — 순서가 중요합니다. `/gameAnvil` 이 `/` 보다 먼저 와야 합니다.

```nginx
# GameAnvil WebSocket — 커넥터가 접속하는 경로
location /gameAnvil {
    proxy_pass http://127.0.0.1:18300;
    proxy_http_version 1.1;

    # ⚠️ 이 두 헤더가 없으면 WebSocket 이 조용히 실패합니다
    proxy_set_header Upgrade    $http_upgrade;
    proxy_set_header Connection $connection_upgrade;

    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # ⚠️ 게임 세션은 입력이 없어도 길게 유지됩니다. 기본 60s 면 대기 중 끊깁니다.
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;

    proxy_buffering off;    # 버퍼링하면 턴 갱신이 지연됩니다
}

# 프론트엔드 (SSR + 정적)
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;

    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;

    # SSR 어댑터가 이 두 헤더로 공개 URL 을 재구성합니다
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host  $host;

    proxy_set_header Connection "";    # upstream keepalive
}
```

#### 왜 이렇게 하는가

- **경로 기반 프록시(`/gameAnvil`)를 쓰는 이유**: GameAnvil 포트(18300)를 외부에 직접 열지 않아도 되고, TLS 종료를 nginx 한 곳에서 처리할 수 있습니다. 경로 `/gameAnvil` 은 **커넥터가 자동으로 붙입니다** — 클라이언트 설정에는 경로를 넣지 마세요.
- **HTTPS 라면 `VITE_GA_WS_URL` 이 반드시 `wss://` 여야 합니다.** `https://` 페이지에서 `ws://` 접속은 브라우저가 **mixed content 로 차단**합니다.
- **포트를 붙이지 않습니다.** `.env` 에 `VITE_GA_WS_URL=wss://example.com` 처럼 도메인만 적으면 됩니다. 내부적으로 스킴 기본 포트(443)가 채워지지만 브라우저 URL 파서가 이를 제거하므로, 실제로 여는 소켓은 `wss://example.com/gameAnvil` 이 됩니다.

#### 자주 겪는 문제

| 증상 | 원인 |
|---|---|
| 페이지는 뜨는데 "서버 연결에 실패했습니다" | `VITE_GA_WS_URL` 이 `ws://` (HTTPS 페이지에서 차단) |
| 접속은 되는데 잠시 후 끊김 | `proxy_read_timeout` 이 기본값(60s) |
| WebSocket 이 200/404 로 떨어짐 | `Upgrade`/`Connection` 헤더 누락, 또는 `location` 순서가 뒤바뀜 |
| 도메인을 바꿨는데 반영되지 않음 | `VITE_*` 는 **빌드 타임** 치환 → 이미지 재빌드 필요 |

---

### 배포 시 주의사항

- **`VITE_GA_WS_URL` 은 빌드 타임에 번들로 인라인됩니다.** 런타임 환경변수로 바꿀 수 없으므로, 도메인이 바뀌면 `docker compose build --no-cache frontend` 로 다시 빌드해야 합니다.
- **포켓몬 에셋은 저장소에 없습니다**(`.gitignore` 대상). 이미지 빌드 중 PokeAPI 에서 내려받으므로 **빌드 시 외부 네트워크가 필요**합니다. 막힌 환경이면 `.env` 에 `SKIP_POKEMON_ASSETS=1` 을 두면 자체 젬 아트 폴백으로 동작합니다(게임은 정상).
- **서버 설정(`GameAnvilConfig.json`)은 수정하지 않아도 됩니다.** `meetEndPoints: 127.0.0.1` 은 단일 컨테이너 = 단일 노드 클러스터라 그대로 동작합니다. 여러 컨테이너로 클러스터를 확장할 때만 컨테이너 이름/IP 로 바꿔야 합니다.
- **첫 배포 전 `docker compose config` 로 문법을 먼저 확인하세요.**

---

## 같은 네트워크(LAN)에서 접근하기

같은 Wi-Fi/사내망의 다른 기기(노트북·휴대폰 등)에서 접속해 함께 플레이할 수 있습니다.
개발/프로덕션 모두 LAN 접근이 기본 활성화되어 있습니다.

### 동작 방식
- **웹 서버(Vite)**: `host: true`로 `0.0.0.0`에 바인딩 → LAN의 다른 기기에서 접근 가능.
- **GameAnvil 서버**: `gateway.ip: "0.0.0.0"`으로 WebSocket(18300)을 모든 인터페이스에 바인딩.
- **클라이언트 접속 대상**: 페이지를 연 주소(`window.location.hostname`)로 자동 연결 →
  `http://192.168.0.113:3000` 로 접속하면 클라이언트가 `ws://192.168.0.113:18300` 서버에 자동으로 붙습니다.
  **별도 설정이 필요 없습니다.**

### 접속 방법
1. **서버를 띄운 PC의 LAN IP를 확인**합니다.
   ```bash
   # macOS
   ipconfig getifaddr en0        # 예: 192.168.0.113
   ```
   `pnpm dev` / `pnpm preview` 실행 시 출력되는 `Network:  http://<IP>:3000/` 줄에서도 확인할 수 있습니다.
2. 같은 네트워크의 다른 기기 브라우저에서 **`http://<서버PC-IP>:3000`** (예: `http://192.168.0.113:3000`)로 접속합니다.
3. 방화벽에서 **TCP 3000(웹)·18300(게임 WebSocket)** 인바운드를 허용해야 합니다.
   - macOS: 시스템 설정 → 네트워크 → 방화벽에서 `java`·`node` 수신 허용(방화벽이 켜져 있는 경우).

### 포트 요약
| 포트 | 용도 |
|------|------|
| 3000 | 웹 클라이언트(HTTP/SSR) |
| 18300 | GameAnvil WebSocket(클라이언트 ↔ 서버) |
| 18200 | GameAnvil TCP 소켓(선택) |
| 18000 | GameAnvil 내부 IPC(로컬 전용) |

> LAN 내부 사용 전제이므로 클라이언트는 `ws://`(비암호화)로 접속합니다. 인터넷 공개나 HTTPS가 필요하면
> 리버스 프록시(TLS 종단) + `wss://` 구성이 추가로 필요합니다(현재 범위 밖).

### 접속 주소를 직접 지정하려면 (선택)
자동(페이지 호스트) 대신 서버 주소를 고정하고 싶으면 클라이언트 환경변수로 override 합니다.
```bash
# frontend/.env 등
VITE_GA_HOST=192.168.0.113   # 게임 서버 IP
VITE_GA_PORT=18300           # 게임 서버 WebSocket 포트
```

---

## 테스트

```bash
# 서버 (GameHammer 통합, 서버 기동 후 실행)
cd server-test
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew test

# 웹 클라이언트 (Vitest)
cd frontend
pnpm test          # 단위/컴포넌트
pnpm typecheck     # 타입 체크
```

---

## 알려진 제한 / 후속 과제
- **브라우저 새로고침(F5) 재접속 복원**: 진행 중 게임에서 새로고침 시 잠시 뒤 로비로 복귀합니다(멈춤/크래시는 아님). 서버 측 재접속 스냅샷 전송은 검증됨.
- **카드 데이터**: 규칙·장수는 정확하나 공식 스플렌더 카드 수치와 1:1은 아닌 대표 세트입니다(`server/.../game/CardData.java`만 교체하면 공식화 가능).
- 상대 예약 카드 상시 마스킹, 소켓 드롭 자동 재접속 루프는 후속 과제.
