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
