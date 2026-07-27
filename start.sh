#!/usr/bin/env bash
#
# 웹 보드게임 플랫폼(스플렌더) 실행 스크립트
#   - GameAnvil 서버 + 웹 클라이언트를 함께 기동한다.
#   - 같은 네트워크(LAN)의 다른 기기에서 http://<이-PC-IP>:3000 으로 접속 가능.
#
# 사용법:
#   ./start.sh          # 프로덕션(빌드 후 서빙, 기본)
#   ./start.sh dev      # 개발 모드(빌드 없이 dev 서버)
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

MODE="${1:-prod}"   # prod(기본) | dev

# ── JDK 25 (JAVA_HOME) 확보 ─────────────────────────────
if [ -z "${JAVA_HOME:-}" ] || [ ! -x "${JAVA_HOME:-/nonexistent}/bin/java" ]; then
  DEFAULT_JDK="/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home"
  if [ -x "$DEFAULT_JDK/bin/java" ]; then
    export JAVA_HOME="$DEFAULT_JDK"
  elif [ -x /usr/libexec/java_home ]; then
    export JAVA_HOME="$(/usr/libexec/java_home -v 25 2>/dev/null || true)"
  fi
fi
if [ -z "${JAVA_HOME:-}" ] || [ ! -x "$JAVA_HOME/bin/java" ]; then
  echo "❌ JDK 25 를 찾을 수 없습니다. JAVA_HOME 을 설정한 뒤 다시 실행하세요." >&2
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "❌ pnpm 이 필요합니다. (npm i -g pnpm)" >&2
  exit 1
fi

# ── LAN IP 탐지 ─────────────────────────────────────────
LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || true)"
[ -z "$LAN_IP" ] && LAN_IP="$(ipconfig getifaddr en1 2>/dev/null || true)"
[ -z "$LAN_IP" ] && LAN_IP="$(ifconfig 2>/dev/null | awk '/inet /{print $2}' | grep -v '^127\.' | head -1 || true)"
[ -z "$LAN_IP" ] && LAN_IP="<이-PC-IP>"

# ── 종료 처리(Ctrl+C 시 서버도 함께 정리) ───────────────
SERVER_PID=""
cleanup() {
  echo ""
  echo "▶ 종료 중…"
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
  pkill -f "com.nhn.boardgame.splendor.Main" 2>/dev/null || true
  pkill -f "gradlew runMain" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# ── 1) GameAnvil 서버 기동 (백그라운드) ──────────────────
echo "▶ GameAnvil 서버 기동…  (JAVA_HOME=$JAVA_HOME)"
( cd "$ROOT/server" && ./gradlew runMain ) &
SERVER_PID=$!

echo "▶ 서버 준비 대기 (WebSocket 18300)…"
READY=0
for _ in $(seq 1 60); do
  if lsof -nP -iTCP:18300 -sTCP:LISTEN >/dev/null 2>&1; then READY=1; break; fi
  kill -0 "$SERVER_PID" 2>/dev/null || { echo "❌ 서버가 기동 중 종료되었습니다." >&2; exit 1; }
  sleep 2
done
[ "$READY" = "1" ] || { echo "❌ 서버 준비 시간 초과(120s)." >&2; exit 1; }
echo "✔ 서버 준비 완료"

# ── 2) 웹 클라이언트 ────────────────────────────────────
cd "$ROOT/frontend"
[ -d node_modules ] || { echo "▶ 웹 의존성 설치(pnpm install)…"; pnpm install; }

echo ""
echo "──────────────────────────────────────────────────────"
echo "  ▶ 이 PC:            http://localhost:3000"
echo "  ▶ 같은 네트워크 기기: http://$LAN_IP:3000"
echo "     (방화벽에서 TCP 3000·18300 인바운드 허용 필요)"
echo "  종료: Ctrl+C"
echo "──────────────────────────────────────────────────────"
echo ""

if [ "$MODE" = "dev" ]; then
  echo "▶ 웹 클라이언트(개발 모드)…"
  pnpm dev
else
  echo "▶ 웹 클라이언트 빌드 후 프로덕션 서빙…"
  pnpm build
  pnpm preview
fi
