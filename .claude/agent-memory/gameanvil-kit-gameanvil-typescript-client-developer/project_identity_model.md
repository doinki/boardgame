---
name: identity-model
description: 계정 = localStorage 의 uuid(브라우저당 1개), 이름은 표시용 별개 값 — 중복 로그인은 최신 승계
metadata:
  type: project
---

`frontend/src/net/identity.ts` 가 정체성의 단일 출처다. **`accountId`(uuid, 불변) + `name`(표시용, 변경 가능)**
2요소이며 둘 다 **localStorage**(플랫폼 스코프 키 `boardgame:*`)에 있다. 서버는 accountId 로만
사용자를 구분한다(`authentication(deviceId=accountId, accountId, "")`).

**Why:** 사용자가 **"브라우저당 한 계정"** 을 확정(2026-08-02). 이전 sessionStorage 구현의 근거였던
"여러 탭이 같은 id 로 충돌한다"는 회피 대상이 아니라 **의도된 동작**이 됐다 — 같은 브라우저의
모든 탭이 같은 계정이고 **나중 접속이 이긴다(최신 승계)**.

**How to apply:**
- **이름 변경이 계정을 바꾸면 안 된다.** 이름은 `EnterRoomReq{nickname}` 로만 서버에 가므로
  **룸 안에서 바꾸면 이번 판에는 반영되지 않는다**(다음 입장부터). 막지 말고 안내한다.
- **로비 진입에서 계정을 지우지 마라.** 구현에 `clearSession()` 이 있었는데, localStorage 로
  옮긴 뒤에도 남아 있으면 로비를 들를 때마다 새 계정이 발급된다.
- **쫓긴 탭은 `onSessionClose` 가 아니라 `onDisconnect` 로 온다**(실측). 즉 클라만으로는
  "밀려남"과 "네트워크 끊김"을 구분할 수 없어 안내 문구에서 원인을 단정하면 안 된다.
  서버 확정 통보가 붙으면 `DisconnectReason: "displaced"` 로 배선한다(wiring point는 `gameanvil-client.ts`).
- **연결 오류는 보드 렌더보다 우선해야 한다.** `boardReady` 에 `connection !== "error"` 가 빠지면
  쫓긴 사용자가 **멈춘 보드**만 보고 안내를 못 받는다(라이브 실측으로 발견한 결함).
- 구 sessionStorage 값(`splendor:guestId`/`splendor:nickname`)은 최초 1회 승계 후 제거된다.
  관련: [[browser-measurement-recipes]] [[stale-git-index]]
