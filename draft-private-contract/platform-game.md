# 플랫폼 ↔ 게임 규약 (Platform ↔ Game Contract)

> 24h AI 스프린톤. 게임을 병렬 개발하므로 이 규약이 **유일한 공유 결합점**이다.
> 병렬 작업 시작 전에 얼린다(freeze). 이후 변경 금지 — 변경 시 모든 게임 파이프라인에 재전파해야 한다.

## 확정 사항 (frozen)

| 항목 | 결정 |
|------|------|
| 클라이언트 | **웹 (TypeScript)**. 브라우저 렌더, iframe 임베드 |
| 통합 방식 | **iframe 허브** (마이크로 프론트엔드 아님) |
| 서빙 | 플랫폼과 **같은 origin**, 서브패스 `/games/<id>/` |
| 인증 | **없음.** 신원 = 플랫폼이 보내는 `INIT` 초기 input 그 자체. 게임은 이를 그대로 신뢰 |

> **보안 천장(ponytail):** 신원 미검증(nickname 위조 가능). 신뢰된 대회 환경 전용. 실서비스 계정/결제/랭킹 신뢰가 필요하면 `INIT.token` 추가 + GameAnvil 인증 핸들러 검증으로 후행 확장.

---

## ① 서빙 규약

- 각 게임은 `/games/<id>/index.html` 에서 열린다.
- **에셋은 상대경로**로 빌드한다 (절대 `/` 금지 — 서브패스에서 깨진다). Vite면 `base: './'`.
- 플랫폼과 같은 origin에 정적 서빙 → 크로스오리진 복잡도 제거.

## ② 매니페스트 `game.json`

게임마다 `/games/<id>/game.json`. 로비는 이 파일들만 읽어 목록을 만든다 (게임 하드코딩 금지).
게임 추가 = 폴더 드롭 + 매니페스트 등록.

```json
{
  "id": "landgrab",
  "title": "땅따먹기",
  "description": "실시간 4인 영토 점령",
  "thumbnail": "thumb.png",
  "entry": "index.html",
  "players": { "min": 2, "max": 4 }
}
```

| 필드 | 필수 | 설명 |
|------|:---:|------|
| `id` | ✓ | 서브패스와 일치하는 고유 id (`/games/<id>/`) |
| `title` | ✓ | 로비 표시명 |
| `description` | ✓ | 한 줄 설명 |
| `thumbnail` | | 서브패스 기준 상대경로 |
| `entry` | ✓ | 진입 HTML (기본 `index.html`) |
| `players` | ✓ | `{ min, max }` 동시 인원 |

## ③ 임베딩

```html
<iframe src="/games/<id>/" allow="autoplay; fullscreen"
        title="<title>"></iframe>
```
- 같은 origin이므로 sandbox는 생략(또는 `allow-scripts allow-same-origin`). WebSocket 접속을 막지 않도록 주의.

## ④ 메시지 규약 (postMessage)

envelope 고정 + 버전 필드. 타입은 5개.

```ts
type MsgType = 'READY' | 'INIT' | 'RESULT' | 'EXIT' | 'ERROR';
interface Envelope<T = unknown> { v: 1; type: MsgType; payload?: T; }

// platform → game : 초기 input = 신원 (별도 인증 없음)
interface InitPayload {
  nickname: string;     // ★ 신원. 게임은 이 값을 사용자 식별로 그대로 사용
  userId?: string;      // 플랫폼 발급 세션 id (미검증, 편의용)
  locale?: string;      // 예 "ko-KR"
}
// game → platform
interface ResultPayload { score?: number; rank?: number; [k: string]: unknown; }
interface ErrorPayload  { code: string; message: string; }
```

**흐름:**
```
1. 플랫폼이 iframe 마운트
2. 게임 부팅 완료 → READY 송신
3. 플랫폼 → INIT { nickname, userId?, locale? }   (초기 input = 신원)
4. 게임: nickname 으로 자기 GameAnvil 서버에 게스트 접속, 플레이
5. 종료 → RESULT { score, rank } / 나가기 → EXIT
   오류 → ERROR { code, message }
   → 플랫폼이 iframe 언마운트, 로비 복귀
```

**신뢰 경계(생략 금지):** 양쪽 다 `event.origin` 검증 후에만 신뢰.

```ts
// 게임 측
const PLATFORM_ORIGIN = location.origin; // 같은 origin
window.addEventListener('message', (e) => {
  if (e.origin !== PLATFORM_ORIGIN) return;
  const msg = e.data as Envelope<InitPayload>;
  if (msg?.v !== 1) return;
  if (msg.type === 'INIT') startGame(msg.payload!);   // nickname 으로 접속
});
window.parent.postMessage({ v: 1, type: 'READY' } as Envelope, PLATFORM_ORIGIN);

function sendResult(p: ResultPayload) {
  window.parent.postMessage({ v: 1, type: 'RESULT', payload: p } as Envelope, PLATFORM_ORIGIN);
}
```

```ts
// 플랫폼 측
const iframe = mountGame(id);
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== iframe.contentWindow) return;
  const msg = e.data as Envelope;
  switch (msg.type) {
    case 'READY':  iframe.contentWindow!.postMessage(
                     { v: 1, type: 'INIT', payload: { nickname, userId, locale } } as Envelope,
                     location.origin); break;
    case 'RESULT': recordResult(id, msg.payload); break;
    case 'EXIT':
    case 'ERROR':  unmountGame(iframe); break;
  }
});
```

## ⑤ GameAnvil 접속 규약

- iframe 안 게임은 **자기 GameAnvil 서버에 직접** WebSocket 접속 (플랫폼은 프록시 안 함).
- 서버 엔드포인트는 각 게임 빌드 설정에 내장. 로컬 병렬 개발 시 **게임마다 포트 오프셋** 배정 (충돌 방지).
- 인증 없음 → GameAnvil 인증 핸들러는 **게스트/익명**, `INIT.nickname`(또는 `userId`)을 계정 키로 사용.

## 게임별 통합 체크리스트

- [ ] `base: './'` 상대경로 빌드
- [ ] `/games/<id>/game.json` 배치
- [ ] `READY` 송신 → `INIT` 수신 후 시작
- [ ] `origin` 검증
- [ ] 종료 시 `RESULT`, 나가기 시 `EXIT` 송신
- [ ] GameAnvil 게스트 접속(nickname 키), 배정 포트 사용
