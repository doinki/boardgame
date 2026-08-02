/**
 * GameAnvilNetworkClient — 실 GameAnvil TypeScript 커넥터 어댑터.
 *
 * 커넥터 SDK(gameanvil-connector 2.2.1, 벤더링)를 사용한다. API/시그니처/result code 는
 * SDK 타입 정의(dist/types)로 검증했다:
 *  - GameAnvilConnector.connect(url) / authentication(deviceId, accountId, password)
 *  - new GameAnvilUser(connector, serviceName, subId).login(userType, channelId)
 *  - namedRoom(roomType, roomName, isParty) / matchRoom(create, move, roomType, group, category)
 *  - sendUser(IMessage) / setMessageCallback(MessageDescriptor, cb) / leaveRoom()
 *  - GameAnvilProtocolManager.registerProtocol(FileDescriptor)  (로그인 전 커스텀 proto 등록)
 *  - Result<code, data>: 성공 = resultCode === 0 (SUCCESS / *_SUCCESS 모두 0)
 *
 * 서버 개발자 확정 명세(1회차):
 *  - 룸 입장 직후 EnterRoomReq{nickname} 를 sendUser 로 전송(서버는 create/join payload 미파싱).
 *  - 비공개 방코드 = 클라 생성 6자 코드로 namedRoom(create/join). joinCode 로 stamp.
 *  - 빠른매칭 = matchRoom(matchingGroup=SplendorPublic). subId=1.
 *
 * SSR 안전: 커넥터는 브라우저 전용(WebSocket)이므로 connectAndLogin 에서 동적 import 한다.
 */
import type { GameAnvilConnector, GameAnvilUser } from "gameanvil-connector";
import type { NetworkClient, NetEvent, NetEventHandler } from "./types";
import { NetError, generateRoomCode } from "./types";
import { GA_CONFIG } from "./config";
import { getAccountId } from "./identity";
import { netDebug, installConnectorProbe } from "./net-debug";

/**
 * 중복 로그인으로 세션이 밀려날 때의 result code.
 * 커넥터 enum 을 직접 import 하지 않고 숫자로 고정한다 — 이 어댑터는 커넥터를 동적 로드하므로
 * 모듈 최상단에서 enum 을 끌어오면 SSR/번들 경계에서 커넥터를 강제 로드하게 된다.
 *
 * **`ResultCodeSessionClose` 와 `ResultCodeDisconnect` 가 같은 숫자를 쓴다**(커넥터 d.ts 실측):
 *   2032 = SESSION_CLOSE_DUPLICATE_LOGIN     = FORCE_CLOSE_DUPLICATE_LOGIN
 *   2040 = SESSION_CLOSE_BY_NEW_CONNECTION   = FORCE_CLOSE_BY_NEW_CONNECTION
 * 그래서 `onSessionClose` 와 `onDisconnect` 양쪽에서 같은 상수로 판정할 수 있다.
 */
const DISPLACED_DUPLICATE_LOGIN = 2032;
const DISPLACED_BY_NEW_CONNECTION = 2040;

/**
 * `onDisconnect(resultCode)` 가 **밀려남**을 뜻하는지 판정한다.
 *
 * ## 왜 이 판정이 새로 생겼나 (중요)
 * 커넥터 `onDisconnect` 의 실제 시그니처는 `(resultCode: ResultCodeDisconnect, payload: Payload)`
 * 인데, 이 어댑터는 오랫동안 `() => {}` 로 받아 **resultCode 를 버리고 있었다.**
 * 그래서 "밀려남과 네트워크 끊김을 클라가 구분할 수 없다"고 결론냈지만, 사실은
 * **구분 정보가 오고 있는데 읽지 않았던 것**이다. 커넥터 dist 에는 호출 경로가 둘 있다:
 *   · `receiveSocketOnDisconnected()` → 항상 `SOCKET_DISCONNECT(2100)` — 순수 소켓 끊김
 *   · `receiveForceDisconnect(resultCode, payload)` → **서버가 보낸 강제 종료 사유 그대로**
 *     (2032 중복접속 / 2040 같은 계정 새 로그인 등)
 *
 * ⚠️ 다만 KB `pitfall.client-ts.disconnect-server-internal-codes` 는 2040~2044 를
 * "클라이언트가 거의 수신하지 않는 서버 내부 신호"로 분류하고, **이 코드에 재접속 분기를 붙이면
 * 재접속 루프가 유발된다**고 경고한다. 우리는 정확히 반대로 쓴다 — **재접속을 유발하는 데가 아니라
 * 재접속을 막는 데** 쓴다. 그 방향이 KB 경고와 일치한다.
 *
 * 이 값이 실제로 오는지는 WS 경로에서 아직 미검증이다. **오면 정확해지고, 안 오면 종전과 같다**
 * (그때는 `reconnect-controller` 의 형제 탭 감지가 대신 막는다) — 어느 쪽이든 회귀가 없다.
 */
function isDisplacedDisconnectCode(resultCode: unknown): boolean {
  return resultCode === DISPLACED_DUPLICATE_LOGIN || resultCode === DISPLACED_BY_NEW_CONNECTION;
}
import { toUserId } from "@/store/user-id";
import {
  boardgame,
  EnterRoomReq,
  PlayerReadyReq,
  StartGameReq,
  RoomInfoNoti,
  GameStartedNoti,
  ActionRejectedNoti,
  GameStateNoti,
  TakeTokensReq,
  ReserveCardReq,
  PurchaseCardReq,
  DiscardTokensReq,
  TurnChangedNoti,
  NobleVisitNoti,
  PlayerConnectionNoti,
  GameOverNoti,
  RematchReq,
  TokenAmount,
  TakeMode,
  CardSource,
} from "./protocol";
import type {
  CardInfo,
  CardSourceName,
  GameResult,
  GameSnapshot,
  GemColorName,
  NobleInfo,
  PlayerInfo,
  ResultRowInfo,
  RoomInfo,
  TakeModeName,
  TokenMap,
} from "@/store/types";
import {
  fromGemColorName,
  toGemColorName,
  toPlayerConnName,
  toRoomStateName,
  toTokenMap,
} from "@/store/types";

/** TokenMap → repeated TokenAmount(wire 메시지 인스턴스) */
function toTokenAmounts(map: TokenMap): InstanceType<typeof TokenAmount>[] {
  const out: InstanceType<typeof TokenAmount>[] = [];
  for (const [name, amount] of Object.entries(map)) {
    if (amount && amount > 0) {
      out.push(TokenAmount.create({ color: fromGemColorName(name as GemColorName), amount }));
    }
  }
  return out;
}

/** int64(number|Long) → number (epoch millis 등) */
function numOf(v: unknown): number {
  return v == null ? 0 : Number(String(v));
}

type ConnectorModule = typeof import("gameanvil-connector");

/**
 * int64(number|Long) → 도메인 string.
 * 정규화 로직은 `@/store/user-id` 의 `toUserId` 단일 출처를 쓴다(비교 지점과 같은 규칙 보장).
 */
const idStr = toUserId;

/** `Payload.getPacket()` 이 돌려주는 패킷의 최소 표면(커넥터 `ByteArrayPacket`). */
interface DecodablePacket {
  toProtoBufferMessage?: (descriptor: unknown) => unknown;
}

/** 예외를 로그용 짧은 문자열로. */
function errText(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

/**
 * `LoginResult.roomPayload` 안에 어떤 패킷이 들어 있는지 **진단용으로만** 훑는다.
 *
 * 왜 필요한가: 재접속 스냅샷의 **정본 경로**는 엔진 설계상
 *   서버 `onRejoinRoom(user, outPayload)` → `LoginRes.roomRejoinPayload` → 클라 `LoginResult.roomPayload`
 * 인데, 현재 **양쪽 끝이 모두 비어 있다**(서버는 outPayload 미사용, 클라는 roomPayload 미독).
 * 이 값이 F5 시 **비어 있으면 서버가 채워야 하고, 차 있으면 클라가 읽지 않는 것이 원인**이다.
 * 즉 이 한 값이 수정 주체를 가른다 → 브라우저 복구 즉시 확인할 수 있게 진단에 실어 둔다.
 *
 * 공개 API 만 쓴다(`Payload.getPacket` / `Packet.getMsgName`). 없으면 null 이라 안전하다.
 * **개발 빌드에서만 호출된다**(호출부가 `import.meta.env.DEV` 로 감싸져 있어 프로덕션에서는 제거됨).
 */
function probeRoomPayload(payload: unknown): { present: boolean; packets: string[] } {
  const p = payload as { getPacket?: (d: unknown) => { getMsgName?: () => string } | null } | null;
  if (!p || typeof p.getPacket !== "function") return { present: false, packets: [] };
  const candidates: Array<[string, unknown]> = [
    ["RoomInfoNoti", RoomInfoNoti],
    ["GameStateNoti", GameStateNoti],
    ["GameStartedNoti", GameStartedNoti],
    ["TurnChangedNoti", TurnChangedNoti],
    ["GameOverNoti", GameOverNoti],
  ];
  const found: string[] = [];
  for (const [name, descriptor] of candidates) {
    try {
      const pkt = p.getPacket(descriptor);
      if (pkt) found.push(pkt.getMsgName?.() ?? name);
    } catch {
      /* 미등록 디스크립터 등 — 진단이므로 무시 */
    }
  }
  return { present: true, packets: found };
}

export class GameAnvilNetworkClient implements NetworkClient {
  private readonly handlers = new Set<NetEventHandler>();

  private ga: ConnectorModule | null = null;
  private connector: GameAnvilConnector | null = null;
  private user: GameAnvilUser | null = null;
  private protocolRegistered = false;

  private nickname = "";
  /** 비공개 방 클라 공유 코드(joinCode). 공개 방은 null. RoomInfo 에 stamp */
  private joinCode: string | null = null;

  subscribe(handler: NetEventHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  private emit(event: NetEvent): void {
    for (const h of this.handlers) h(event);
  }

  private requireUser(): GameAnvilUser {
    if (!this.user) throw new NetError("로그인되어 있지 않습니다.");
    return this.user;
  }

  async connectAndLogin(nickname: string): Promise<void> {
    this.nickname = nickname.trim();
    const ga = (this.ga ??= await import("gameanvil-connector"));

    // 커스텀 proto 등록(로그인 전, 1회). FileDescriptor = 패키지 innermost 네임스페이스.
    if (!this.protocolRegistered) {
      ga.GameAnvilProtocolManager.registerProtocol(
        boardgame.splendor as unknown as Parameters<
          typeof ga.GameAnvilProtocolManager.registerProtocol
        >[0],
      );
      this.protocolRegistered = true;
    }

    this.emit({ type: "connection", state: "connecting" });

    // 재접속: 이전 커넥터 정리(앱 구독은 유지)
    try {
      this.connector?.disconnect();
    } catch {
      // ignore
    }

    const connector = new ga.GameAnvilConnector();
    this.connector = connector;
    // 개발 모드 전용 계측(프로덕션에서는 함수 본문이 통째로 사라진다).
    // connect() **전에** 걸어야 로그인 창(auth 완료 ~ registerUserAgent) 안의 푸시를 놓치지 않는다.
    installConnectorProbe(connector);
    /*
     * 소켓 끊김. **resultCode 를 반드시 읽는다** — 예전에는 `() => {}` 로 버렸고, 그래서
     * "밀려남과 네트워크 끊김을 구분할 수 없다"는 (틀린) 결론이 나왔다. `isDisplacedDisconnectCode`
     * 주석에 커넥터 dist 의 두 호출 경로가 정리돼 있다.
     *
     * 이 구분이 **자동 재연결의 안전장치**다: `displaced` 면 재연결 컨트롤러가 자동 재시도를
     * 하지 않는다(같은 브라우저 두 탭이 서로를 무한히 쫓아내는 것을 막는다).
     */
    connector.onDisconnect = (resultCode?: unknown) => {
      const displaced = isDisplacedDisconnectCode(resultCode);
      netDebug("onDisconnect", { resultCode, displaced });
      this.emit({
        type: "connection",
        state: "error",
        reason: displaced ? "displaced" : "dropped",
      });
    };
    connector.onException = (e: Error) => {
      this.emit({ type: "error", message: e.message });
    };

    // host/port 로 연결하면 커넥터가 GameAnvil 기본 WS 경로("/gameAnvil")를 자동으로 붙인다.
    // (전체 url 을 넘기면 경로 없이 그대로 써서 게이트웨이가 핸드셰이크를 거부한다.)
    // useSsl 은 하드코딩하지 않는다 — HTTPS 페이지에서 ws:// 로 붙으면 mixed content 로 차단된다.
    // 세 값 모두 `net/config.ts` 가 VITE_GA_WS_URL / 페이지 프로토콜에서 결정한다.
    connector.host = GA_CONFIG.host;
    connector.port = GA_CONFIG.port;
    connector.useSsl = GA_CONFIG.useSsl;
    await connector.connect();

    // 브라우저에 지속되는 계정 uuid → 서버가 같은 계정으로 인식해 재접속(rejoin) 가능.
    // deviceId·accountId 모두 같은 값을 쓴다(게스트 계정 = 브라우저 1개).
    const accountId = getAccountId();
    const authRes = await connector.authentication(accountId, accountId, "");
    if (authRes.resultCode !== 0) {
      throw new NetError("인증에 실패했습니다.", authRes.resultCode);
    }

    const user = new ga.GameAnvilUser(connector, GA_CONFIG.serviceName, GA_CONFIG.subId);
    this.user = user;

    // 서버 Noti 리스너(로그인 전 등록)
    this.registerListeners(user);
    user.onForceLeaveRoom = () => this.emit({ type: "leftRoom" });
    /*
     * 서버가 세션을 닫음. **같은 계정으로 다른 탭/기기가 로그인하면 기존 세션이 여기로 닫힌다**
     * (브라우저당 한 계정 정책 → 최신 승계).
     *
     * 엔진이 밀려나는 세션에 `_ForceCloseSessionNoti` 를 보내고 커넥터가 그 사유를
     * `ResultCodeSessionClose` 로 넘겨준다. 중복 로그인에 해당하는 코드는 **둘**이라 모두 본다:
     *   · 2032 `SESSION_CLOSE_DUPLICATE_LOGIN`   — "중복접속으로 인한 강제 종료"
     *   · 2040 `SESSION_CLOSE_BY_NEW_CONNECTION` — "같은 계정 정보로 새로운 로그인 요청"
     * (커넥터 d.ts 원문 확인. 어느 쪽이 오는지는 서버 경로에 따라 다를 수 있어 둘 다 매핑한다.)
     *
     * ⚠️ **런타임 미검증(2026-08-02)**: TCP 경로에서 엔진이 보낸다는 것은 서버 담당이 실증했으나,
     * **WS 경로에서 이 콜백이 실제로 불리는지는 아직 관측하지 못했다.** 오히려 밀려난 탭에서
     * `onDisconnect` 만 관측된 적이 있다 — 다만 그때 **`onDisconnect` 의 resultCode 를 읽지 않고
     * 있었다**는 것이 나중에 밝혀졌다(위 `isDisplacedDisconnectCode` 참조). 이제는 양쪽 콜백이
     * 같은 상수로 같은 판정을 하므로, 어느 경로로 오든 `displaced` 로 확정된다.
     */
    user.onSessionClose = (_u: unknown, resultCode: number) => {
      // resultCode 를 남긴다 — 2032/2040 중 무엇이 실제로 오는지가 미검증 항목이다.
      netDebug("onSessionClose", { resultCode });
      const displaced = isDisplacedDisconnectCode(resultCode);
      this.emit({
        type: "connection",
        state: "error",
        reason: displaced ? "displaced" : "session-closed",
      });
    };

    const loginRes = await user.login(GA_CONFIG.userType, GA_CONFIG.channelId);
    if (loginRes.resultCode !== 0 || !loginRes.data) {
      throw new NetError("로그인에 실패했습니다.", loginRes.resultCode);
    }

    // 호출부를 DEV 로 감싼다 — `netDebug` 인자는 항상 평가되므로, 감싸지 않으면
    // 프로덕션에서도 아래 객체와 `probeRoomPayload` 가 실행된다(비용 0 원칙 위반).
    if (import.meta.env.DEV) netDebug("login", {
      userId: String(loginRes.data.userId),
      // .d.ts 선언이 아니라 **런타임 실제 값**을 남긴다(undefined 도 그대로 보이게).
      isRelogined: (loginRes.data as { isRelogined?: unknown }).isRelogined,
      isJoinedRoom: (loginRes.data as { isJoinedRoom?: unknown }).isJoinedRoom,
      isMatching: (loginRes.data as { isMatching?: unknown }).isMatching,
      roomId: String((loginRes.data as { roomId?: unknown }).roomId ?? ""),
      roomName: String((loginRes.data as { roomName?: unknown }).roomName ?? ""),
      // 커넥터가 들고 있는 **로컬** 룸 상태 — 서버가 준 값과 어긋나면 룸 스코프 디스패치 실패 후보.
      connectorIsJoinedRoom: (user as unknown as { isJoinedRoom?: unknown }).isJoinedRoom,
      connectorRoomId: (user as unknown as { roomId?: unknown }).roomId,
      // 재접속 정본 경로가 실제로 채워져 오는지 — 서버/클라 수정 주체를 가르는 값.
      roomPayload: probeRoomPayload((loginRes.data as { roomPayload?: unknown }).roomPayload),
    });
    this.emit({ type: "connection", state: "connected" });

    /*
     * ── 재접속 스냅샷 복원: 설계된 정본 경로 (구현 대기, 서버와 형식 합의 후) ─────────────
     *
     * 현상(2026-08-02 실측): F5 재로그인 시 로그인 응답은 정상이고
     * (`isRelogined=true`·`isJoinedRoom=true`·`roomId`·`roomName` 전부 옴)
     * **RoomInfoNoti 프레임도 WS 로 도착하지만 앱 콜백이 한 번도 불리지 않는다.**
     * 유력한 설명: 그 푸시가 **login 처리 *중*** 에 도착해 커넥터가 룸 컨텍스트를 확립하기 전이라
     * 디스패치되지 못하고 버려진다.
     *
     * 엔진이 설계한 경로는 별도 푸시가 아니라 **로그인 응답에 실어 보내는 것**이다:
     *   서버 `onRejoinRoom(user, outPayload)` → `LoginRes.roomRejoinPayload`
     *                                        → 클라 `LoginResult.roomPayload`
     * 그런데 **양쪽 끝이 모두 비어 있다** — 서버는 `outPayload` 미사용, 클라는 `roomPayload` 미독.
     *
     * 읽는 코드는 아래 형태가 된다(공개 API 만 사용, `@internal` 인 `setJoinRoom` 불필요):
     *
     *   if (loginRes.data.isRelogined && loginRes.data.isJoinedRoom) {
     *     const payload = loginRes.data.roomPayload;
     *     const pkt = payload?.getPacket(RoomInfoNoti);          // 없으면 null
     *     if (pkt) this.onRoomInfo(pkt.toProtoBufferMessage(RoomInfoNoti));
     *     // 인게임이면 GameStateNoti 도 동일 방식으로
     *   }
     *
     * **아직 구현하지 않는다**: 서버가 `outPayload` 에 어떤 메시지를 담을지(RoomInfoNoti 만? 인게임엔
     * GameStateNoti 도? 둘 다?) 가 정해져야 파싱 대상이 확정된다. 서버 수정과 짝을 맞춰 넣는다.
     * 실제로 무엇이 실려 오는지는 `probeRoomPayload` 가 진단(`?netdebug`)에 남기고 있으므로,
     * **비어 있으면 서버가 채워야 하고 / 차 있으면 여기서 읽으면 된다** — 그 값이 수정 주체를 가른다.
     */

    // 재로그인 복귀 분기: rejoinRoom/matching 플래그를 넘겨 화면 복원을 위임한다
    // (스냅샷이 오면 store 가 반영하고, 위 정본 경로가 구현되면 여기서 즉시 복원된다).
    this.emit({
      type: "loggedIn",
      userId: idStr(loginRes.data.userId),
      rejoinRoom: loginRes.data.isJoinedRoom ?? false,
      matching: loginRes.data.isMatching ?? false,
    });

    // 재접속 복귀: 표준 경로(로그인 응답 roomPayload)로 스냅샷을 복원한다.
    // `loggedIn` **뒤에** 부르는 이유 — myUserId 가 먼저 확립돼야 화면이 "내 것"을 올바로 판정하고,
    // store 의 단조 가드가 phase 를 덮어쓰지 않는다(apply-net-event 의 loggedIn 분기 주석 참조).
    if (loginRes.data.isJoinedRoom) {
      const result = this.applyRejoinSnapshot(
        (loginRes.data as { roomPayload?: unknown }).roomPayload,
      );
      if (import.meta.env.DEV) netDebug("rejoinSnapshot", { ...result });
      // 디코드 실패는 **프로덕션에서도** 조용히 넘기면 안 된다 — 복원이 통째로 실패하는데
      // 화면에는 "세션 복원 중…" 만 남아 무음 실패가 된다(이번에 실제로 그랬다).
      if (result.failed.length > 0) {
        console.warn("[net] 재접속 스냅샷 복원 실패:", result.failed.join(" / "));
      }
    }
  }

  /**
   * 재접속 스냅샷 복원 — 로그인 응답의 `roomPayload` 를 소비한다.
   *
   * ## 왜 여기서 읽는가 (KB 근거)
   * 재접속 당사자용 스냅샷의 **표준 경로는 별도 푸시가 아니라 로그인 응답**이다.
   *  · `api.server.2.2.BaseGameRoom#onRejoinRoom` — "outPayload 로 클라이언트에 룸 상태를 재전송한다"
   *  · `recipe.server.out-payload-vs-broadcast-reach` step4 — 클라 리스너 큐는 **`sendToClients` 경로만**
   *    수신하고, **outPayload 는 별도로 파싱해야 도달**한다.
   * 서버가 `sendToClients` 로 우회 푸시하면 그 패킷은 커넥터가 `registerUserAgent` 를 끝내기 **전**
   * (= LoginRes 처리 중)에 도착할 수 있고, 그때 `PacketManager.onCallback` 이 유저 에이전트를 못 찾아
   * **무음으로 폐기**한다 — 실측한 "WS 프레임 도착 O / 앱 콜백 0회 / 콘솔 무음"이 이것이다.
   *
   * ## 파싱 방식
   * `Payload` 는 **패킷 컬렉션**이라 여러 메시지가 함께 올 수 있어 후보를 모두 훑는다.
   * 이 커넥터(2.2.1)에는 KB 예시의 `packet.toUint8Array()` 가 **없다** — 실제 API 는
   * `toProtoBufferMessage(descriptor)`(타입 안전) / `toByteString()` 이라 전자를 쓴다.
   *
   * 반영은 **기존 Noti 핸들러를 그대로 재사용**하므로 별도 경로가 생기지 않는다(스토어 단조 가드가
   * 이미 있어 우회 푸시가 뒤늦게 중복 도착해도 안전하다).
   *
   * 서버가 아직 `outPayload` 를 안 채우면 `getPacket` 이 전부 null → **기존 동작과 완전히 동일**하다.
   * 그래서 서버 수정과 독립적으로 먼저 넣어도 안전하다.
   *
   * @returns `applied` 반영한 메시지 이름 / `failed` 실패한 이름과 사유(무음 실패 금지)
   */
  private applyRejoinSnapshot(roomPayload: unknown): { applied: string[]; failed: string[] } {
    const payload = roomPayload as {
      getPacket?: (descriptor: unknown) => DecodablePacket | null;
    } | null;
    if (!payload || typeof payload.getPacket !== "function") return { applied: [], failed: [] };

    const applied: string[] = [];
    const failed: string[] = [];
    /** 후보 디스크립터가 payload 에 있으면 디코드해 기존 핸들러로 넘긴다. 없으면 조용히 통과. */
    const take = <T>(descriptor: unknown, label: string, apply: (msg: T) => void): void => {
      let pkt: DecodablePacket | null = null;
      try {
        pkt = payload.getPacket!(descriptor);
      } catch (err) {
        failed.push(`${label}: getPacket ${errText(err)}`);
        return; // 다른 후보는 계속 시도한다
      }
      if (!pkt) return; // 이 종류는 payload 에 없음 — 정상(대기실엔 GameStateNoti 가 안 온다)
      if (typeof pkt.toProtoBufferMessage !== "function") {
        failed.push(`${label}: toProtoBufferMessage 없음`);
        return;
      }
      try {
        // ⚠️ **반드시 메서드 호출로** 부른다. `const f = pkt.toProtoBufferMessage; f(d)` 처럼
        // 추출하면 `this` 가 유실돼 커넥터 구현부(`ByteArrayPacket`)의 `this.buffer` 접근이
        // TypeError 로 죽는다. 실제로 그렇게 짰다가 재접속 복원이 **전부** 실패했고, 아래 catch 가
        // 사유 없이 삼켜 `applied: []` 만 남는 바람에 원인 규명이 늦어졌다(2026-08-02).
        apply(pkt.toProtoBufferMessage(descriptor) as T);
        applied.push(label);
      } catch (err) {
        // 한 패킷의 실패가 나머지를 막지 않게 하되, **조용히 삼키지 않고 사유를 남긴다.**
        failed.push(`${label}: ${errText(err)}`);
      }
    };

    /*
     * 서버 와이어 실측 형식 (2026-08-02 서버 담당 확정):
     *   진행 중     2개  msgId 2056 GameStateNoti(473B) + 2061 TurnChangedNoti(12B)
     *   대기실/결과 1개  msgId 2049 RoomInfoNoti(44B)
     *   (msgId = 2048 + proto 선언순서-1. 단 **순번을 가정하지 않고 descriptor 로 조회**한다.)
     *
     * 상황을 미리 판단해 분기하지 않고 **세 종류를 모두 시도한 뒤 null 로 거른다** — 서버가 무엇을
     * 담았는지에 구현이 의존하지 않아, 형식이 늘어도 후보만 추가하면 된다.
     *
     * 순서 중요: RoomInfo(룸/화면 단계 확정) → GameState(전체 스냅샷) → TurnChanged(경량 갱신).
     * 뒤집으면 TurnChanged 가 game 없이 도착해 `applyTurnChanged` 가 early-return 으로 버린다.
     */
    take<InstanceType<typeof RoomInfoNoti>>(RoomInfoNoti, "RoomInfoNoti", (m) => this.onRoomInfo(m));
    take<InstanceType<typeof GameStateNoti>>(GameStateNoti, "GameStateNoti", (m) =>
      this.onGameState(m),
    );
    take<InstanceType<typeof TurnChangedNoti>>(TurnChangedNoti, "TurnChangedNoti", (m) =>
      this.onTurnChanged(m),
    );
    return { applied, failed };
  }

  private registerListeners(user: GameAnvilUser): void {
    const bound = user.setMessageCallback.bind(user) as (d: unknown, cb: (u: unknown, rc: number, m: unknown) => void) => void;
    // 앱 콜백에 **실제로 디스패치된** Noti 만 기록된다 → "WS 도착"과 "클라 처리"를 구분하는 지표.
    const setCb: typeof bound = (descriptor, cb) =>
      bound(descriptor, (u, rc, m) => {
        netDebug("noti", { name: (descriptor as { name?: string })?.name });
        cb(u, rc, m);
      });
    setCb(RoomInfoNoti, (_u, _rc, m) => this.onRoomInfo(m as InstanceType<typeof RoomInfoNoti>));
    setCb(GameStartedNoti, (_u, _rc, m) => this.onGameStarted(m as InstanceType<typeof GameStartedNoti>));
    setCb(ActionRejectedNoti, (_u, _rc, m) => this.onActionRejected(m as InstanceType<typeof ActionRejectedNoti>));
    setCb(GameStateNoti, (_u, _rc, m) => this.onGameState(m as InstanceType<typeof GameStateNoti>));
    setCb(TurnChangedNoti, (_u, _rc, m) => this.onTurnChanged(m as InstanceType<typeof TurnChangedNoti>));
    setCb(NobleVisitNoti, (_u, _rc, m) => this.onNobleVisit(m as InstanceType<typeof NobleVisitNoti>));
    setCb(PlayerConnectionNoti, (_u, _rc, m) =>
      this.onPlayerConnection(m as InstanceType<typeof PlayerConnectionNoti>),
    );
    setCb(GameOverNoti, (_u, _rc, m) => this.onGameOver(m as InstanceType<typeof GameOverNoti>));
  }

  /** 룸 입장 직후 닉네임 등록 (서버가 RoomInfoNoti 로 반영) */
  private enterRoom(): void {
    const msg = EnterRoomReq.create({ nickname: this.nickname });
    this.requireUser().sendUser(msg as unknown as Parameters<GameAnvilUser["sendUser"]>[0]);
  }

  async createRoom(): Promise<{ roomCode: string }> {
    const roomCode = generateRoomCode();
    this.joinCode = roomCode;
    const res = await this.requireUser().namedRoom(GA_CONFIG.roomType, roomCode, false);
    if (res.resultCode !== 0) throw new NetError("방을 만들 수 없습니다.", res.resultCode);
    this.enterRoom();
    return { roomCode };
  }

  async joinRoomByCode(code: string): Promise<void> {
    this.joinCode = code.trim().toUpperCase();
    const res = await this.requireUser().namedRoom(GA_CONFIG.roomType, this.joinCode, false);
    if (res.resultCode !== 0) throw new NetError("방에 입장할 수 없습니다.", res.resultCode);
    this.enterRoom();
  }

  async quickMatch(): Promise<void> {
    this.joinCode = null; // 공개 방은 공유 코드 없음
    const res = await this.requireUser().matchRoom(
      true, // 없으면 생성
      false, // 이미 방에 있으면 이동 안 함
      GA_CONFIG.roomType,
      GA_CONFIG.matchingGroup,
      GA_CONFIG.matchingUserCategory,
    );
    if (res.resultCode !== 0) throw new NetError("매칭을 시작할 수 없습니다.", res.resultCode);
    if (res.data?.isCancel) {
      this.emit({ type: "leftRoom" });
      return;
    }
    this.enterRoom();
  }

  async cancelMatch(): Promise<void> {
    // matchRoom 은 즉시 공개 방에 배치하므로, 취소 = 그 방에서 나가기
    const user = this.user;
    if (user?.isJoinedRoom) {
      await user.leaveRoom();
    }
    this.emit({ type: "leftRoom" });
  }

  async toggleReady(ready: boolean): Promise<void> {
    const msg = PlayerReadyReq.create({ ready });
    this.requireUser().sendUser(msg as unknown as Parameters<GameAnvilUser["sendUser"]>[0]);
  }

  async startGame(): Promise<void> {
    this.send(StartGameReq.create({}));
  }

  // ── 인게임 액션 (방식 B: 결과는 GameStateNoti 로 반영) ──

  async takeTokens(mode: TakeModeName, colors: GemColorName[]): Promise<void> {
    this.send(
      TakeTokensReq.create({
        mode: mode === "two_same" ? TakeMode.TWO_SAME : TakeMode.THREE_DIFFERENT,
        colors: colors.map(fromGemColorName),
      }),
    );
  }

  async reserveCard(opts: { cardId?: number; deckTier?: number }): Promise<void> {
    this.send(
      ReserveCardReq.create({
        source: CardSource.BOARD, // 서버는 cardId>0=공개카드 / cardId=0&deckTier=덱상단 으로 구분
        cardId: opts.cardId ?? 0,
        deckTier: opts.deckTier ?? 0,
      }),
    );
  }

  async purchaseCard(source: CardSourceName, cardId: number, payment?: TokenMap): Promise<void> {
    this.send(
      PurchaseCardReq.create({
        source: source === "reserved" ? CardSource.RESERVED : CardSource.BOARD,
        cardId,
        payment: payment ? toTokenAmounts(payment) : [], // 비우면 서버 표준 지불
      }),
    );
  }

  async discardTokens(tokens: TokenMap): Promise<void> {
    this.send(DiscardTokensReq.create({ tokens: toTokenAmounts(tokens) }));
  }

  async rematch(): Promise<void> {
    this.send(RematchReq.create({}));
  }

  /** 커스텀 메시지 전송 (IMessage 캐스팅 일원화) */
  private send(msg: unknown): void {
    this.requireUser().sendUser(msg as Parameters<GameAnvilUser["sendUser"]>[0]);
  }

  async leaveRoom(): Promise<void> {
    const user = this.user;
    if (user?.isJoinedRoom) {
      const res = await user.leaveRoom();
      if (res.resultCode !== 0) throw new NetError("방을 나갈 수 없습니다.", res.resultCode);
    }
    this.joinCode = null;
    this.emit({ type: "leftRoom" });
  }

  disconnect(): void {
    this.joinCode = null;
    try {
      this.connector?.disconnect();
    } catch {
      // ignore
    }
    this.handlers.clear();
  }

  // ── Noti → NetEvent 매핑 ─────────────────────────────

  private mapPlayer(p: {
    userId?: unknown;
    nickname?: string | null;
    seat?: number | null;
    isHost?: boolean | null;
    isReady?: boolean | null;
    conn?: number | null;
    prestige?: number | null;
    mustDiscard?: boolean | null;
    tokens?: ReadonlyArray<{ color?: number | null; amount?: number | null }> | null;
    bonuses?: ReadonlyArray<{ color?: number | null; amount?: number | null }> | null;
    ownedCardIds?: ReadonlyArray<number> | null;
    reservedCardIds?: ReadonlyArray<number> | null;
    nobleIds?: ReadonlyArray<number> | null;
  }): PlayerInfo {
    return {
      userId: idStr(p.userId),
      nickname: p.nickname ?? "",
      seat: p.seat ?? 0,
      isHost: p.isHost ?? false,
      isReady: p.isReady ?? false,
      conn: toPlayerConnName(p.conn),
      prestige: p.prestige ?? 0,
      mustDiscard: p.mustDiscard ?? false,
      tokens: toTokenMap(p.tokens),
      bonuses: toTokenMap(p.bonuses),
      ownedCardIds: [...(p.ownedCardIds ?? [])],
      reservedCardIds: [...(p.reservedCardIds ?? [])],
      nobleIds: [...(p.nobleIds ?? [])],
    };
  }

  private onRoomInfo(msg: InstanceType<typeof RoomInfoNoti>): void {
    const players: PlayerInfo[] = (msg.players ?? []).map((p) => this.mapPlayer(p));
    const room: RoomInfo = {
      roomId: idStr(msg.roomId),
      roomCode: msg.roomCode ?? "",
      joinCode: this.joinCode,
      isPublic: msg.isPublic ?? false,
      state: toRoomStateName(msg.state),
      hostUserId: idStr(msg.hostUserId),
      maxPlayers: msg.maxPlayers || GA_CONFIG.maxPlayers,
      players,
    };
    this.emit({ type: "roomInfo", room });
  }

  private onGameStarted(msg: InstanceType<typeof GameStartedNoti>): void {
    this.emit({
      type: "gameStarted",
      roomId: idStr(msg.roomId),
      playerCount: msg.playerCount ?? 0,
      seatOrder: (msg.seatOrder ?? []).map(idStr),
    });
  }

  private onActionRejected(msg: InstanceType<typeof ActionRejectedNoti>): void {
    this.emit({
      type: "actionRejected",
      rejected: {
        errorCode: msg.errorCode ?? 0,
        reason: msg.reason ?? "",
        reqName: msg.reqName ?? "",
      },
    });
  }

  private onGameState(msg: InstanceType<typeof GameStateNoti>): void {
    const game: GameSnapshot = {
      roomId: idStr(msg.roomId),
      state: toRoomStateName(msg.state),
      turnNumber: msg.turnNumber ?? 0,
      currentTurnUserId: idStr(msg.currentTurnUserId),
      turnDeadlineEpochMs: numOf(msg.turnDeadlineEpochMs),
      finalRound: msg.finalRound ?? false,
      bank: toTokenMap(msg.bank),
      boardCards: (msg.boardCards ?? []).map((c) => mapCard(c)),
      deckCounts: (msg.deckCounts ?? []).map((n) => Number(n)),
      nobles: (msg.nobles ?? []).map((n) => mapNoble(n)),
      players: (msg.players ?? []).map((p) => this.mapPlayer(p)),
    };
    this.emit({ type: "gameState", game });
  }

  private onTurnChanged(msg: InstanceType<typeof TurnChangedNoti>): void {
    this.emit({
      type: "turnChanged",
      turnNumber: msg.turnNumber ?? 0,
      currentTurnUserId: idStr(msg.currentTurnUserId),
      turnDeadlineEpochMs: numOf(msg.turnDeadlineEpochMs),
      finalRound: msg.finalRound ?? false,
    });
  }

  private onNobleVisit(msg: InstanceType<typeof NobleVisitNoti>): void {
    this.emit({ type: "nobleVisit", userId: idStr(msg.userId), nobleId: msg.nobleId ?? 0 });
  }

  private onPlayerConnection(msg: InstanceType<typeof PlayerConnectionNoti>): void {
    this.emit({
      type: "playerConnection",
      userId: idStr(msg.userId),
      conn: toPlayerConnName(msg.conn),
      reconnectDeadlineEpochMs: numOf(msg.reconnectDeadlineEpochMs),
    });
  }

  private onGameOver(msg: InstanceType<typeof GameOverNoti>): void {
    const ranking: ResultRowInfo[] = (msg.ranking ?? []).map((r) => ({
      userId: idStr(r.userId),
      nickname: r.nickname ?? "",
      rank: r.rank ?? 0,
      prestige: r.prestige ?? 0,
      ownedCards: r.ownedCards ?? 0,
      isWinner: r.isWinner ?? false,
    }));
    const result: GameResult = { ranking, reason: msg.reason ?? "" };
    this.emit({ type: "gameOver", result });
  }
}

function mapCard(c: {
  cardId?: number | null;
  tier?: number | null;
  bonus?: number | null;
  prestige?: number | null;
  cost?: ReadonlyArray<{ color?: number | null; amount?: number | null }> | null;
}): CardInfo {
  return {
    cardId: c.cardId ?? 0,
    tier: Number(c.tier ?? 0),
    bonus: toGemColorName(c.bonus),
    prestige: c.prestige ?? 0,
    cost: toTokenMap(c.cost),
  };
}

function mapNoble(n: {
  nobleId?: number | null;
  prestige?: number | null;
  requirement?: ReadonlyArray<{ color?: number | null; amount?: number | null }> | null;
}): NobleInfo {
  return {
    nobleId: n.nobleId ?? 0,
    prestige: n.prestige ?? 3,
    requirement: toTokenMap(n.requirement),
  };
}
