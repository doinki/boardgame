---
name: project-f5-reconnect-server-side-cleared
description: F5 세션 복원 결함의 최종 판정 — onRejoinRoom 은 모든 타이밍에 push 하고 있었고, 진짜 누락은 outPayload(정본 경로)였다 (2026-08-02 종결)
metadata:
  type: project
---

스플렌더 "브라우저 F5 시 세션 복원 실패(30s 후 로비)" 결함의 최종 판정. **두 단계로 뒤집혔으니
순서대로 읽을 것.**

## 1단계 — "onAfterLogin 이 비어서 서버가 안 보낸다"는 **틀렸다**

`SplendorUser.onAfterLogin` 이 비어 있는 것은 원인이 **아니다.** 격리 서버(수정 전 코드)에서
재로그인 타이밍 스윕(noClose / close+0ms×3 / +50ms / +700ms) **전부** `GameStateNoti` +
`TurnChangedNoti` + 상대 `PlayerConnectionNoti` 를 정상 수신했다. 엔진은 옛 커넥션이 살아 있어도
유저를 룸에 재진입시키고 `onRejoinRoom` 을 호출한다. → **`onAfterLogin` 은 지금도 비어 있는 것이
정답**이고, 거기서 보내면 중복 push + 비표준 룸참조 주입 + fiber hop 만 는다.

## 2단계 — 그러나 **`onRejoinRoom` 의 `outPayload` 를 비워 둔 것**이 진짜 누락이었다

엔진이 설계한 재접속 채널은 **`onRejoinRoom(user, outPayload)` → `LoginRes.roomRejoinPayload`
→ 클라 `LoginResult.roomPayload`** 다. KB 가 정본으로 규정한다:
- `api.server.2.2.BaseGameRoom#onRejoinRoom`: *"outPayload 로 클라이언트에 룸 상태를 재전송한다"*
- `recipe.server.base-game-room-impl` step8: *"클라이언트가 받아야 할 룸 현재 상태 스냅샷을
  outPayload 에 채워 보낸다"*
- `recipe.server.out-payload-vs-broadcast-reach` step4: *"클라 `setPacketListener` 큐는
  **sendToClients 경로만 수신** — outPayload 페이로드는 별도 콜백에서 파싱해야 도달"*

우리는 `outPayload` 를 무시하고 `sendToClients` 로만 우회 push 했고, 그 패킷은 login 처리 **중**
도착해 TS 커넥터가 앱 콜백으로 디스패치하지 못했다(무음 폐기).

**수정(2026-08-02 18:30, 가법)**: `SplendorRoom.onRejoinRoom` 에서 `outPayload.add(...)` 로도
싣는다. **기존 `sendToClients` 는 제거하지 않는다** — ① 상대에게 가는 `PlayerConnectionNoti` 는
요청자 전용 outPayload 로 못 간다 ② 통합 4건이 리스너 경로를 단정한다 ③ 클라 단조 가드가
중복을 흡수한다.

**클라 파싱 계약(실측)**: 진행 중 = 2패킷 `GameStateNoti`(msgId 2056) + `TurnChangedNoti`(2061),
대기실 = 1패킷 `RoomInfoNoti`(2049). msgId = `2048 + (proto 선언순서 − 1)`.
**`getPacket(descriptor)` 로 조회 — 순번 가정 금지.** 상대 예약 마스킹은 payload 경로에서도 유지.

## 미규명으로 남은 후속 과제
`sendToClients` 우회 push 가 **왜** 버려졌는지의 기계적 원인은 확정되지 않았다. 유력 후보는
`PacketManager.onCallback` 의 **무음 드롭**(`users.getUserAgent(...)` 가 null 이면 로그 없이 폐기;
`registerUserAgent` 는 LoginRes 처리 후에야 실행). **재접속 직후 도착하는 다른 룸 스코프 Noti
(상대 액션 브로드캐스트 등)에도 영향 가능**하므로 열어 둘 것. 확정법은 `onCallback` 진입 시
`getUserAgent` 결과가 null 인지 찍는 1줄 계측(클라 영역).

관련: [[reference-gamehammer-tcp-only-gap]], [[reference-isolated-gameanvil-instance]].
상세 판정서: `.gameanvil/docs/audit/session-takeover-measurement.md`
