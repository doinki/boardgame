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
import { getOrCreateGuestId } from "./session-storage";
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

/** int64(number|Long) → 도메인 string */
function idStr(v: unknown): string {
  return v == null ? "0" : String(v);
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
    connector.onDisconnect = () => {
      this.emit({ type: "connection", state: "error" });
    };
    connector.onException = (e: Error) => {
      this.emit({ type: "error", message: e.message });
    };

    // host/port 로 연결하면 커넥터가 GameAnvil 기본 WS 경로("/gameAnvil")를 자동으로 붙인다.
    // (전체 url 을 넘기면 경로 없이 그대로 써서 게이트웨이가 핸드셰이크를 거부한다.)
    connector.host = GA_CONFIG.host;
    connector.port = GA_CONFIG.port;
    connector.useSsl = false;
    await connector.connect();

    // 세션 지속 guestId(재로그인 시 재사용) → 서버가 같은 계정으로 인식해 재접속 rejoin 가능
    const guestId = getOrCreateGuestId();
    const authRes = await connector.authentication(guestId, guestId, "");
    if (authRes.resultCode !== 0) {
      throw new NetError("인증에 실패했습니다.", authRes.resultCode);
    }

    const user = new ga.GameAnvilUser(connector, GA_CONFIG.serviceName, GA_CONFIG.subId);
    this.user = user;

    // 서버 Noti 리스너(로그인 전 등록)
    this.registerListeners(user);
    user.onForceLeaveRoom = () => this.emit({ type: "leftRoom" });
    user.onSessionClose = () => this.emit({ type: "connection", state: "error" });

    const loginRes = await user.login(GA_CONFIG.userType, GA_CONFIG.channelId);
    if (loginRes.resultCode !== 0 || !loginRes.data) {
      throw new NetError("로그인에 실패했습니다.", loginRes.resultCode);
    }

    this.emit({ type: "connection", state: "connected" });
    // 재로그인 복귀 분기: 서버가 onRejoinRoom 으로 GameStateNoti/RoomInfoNoti 를 재전송하므로
    // 로비로 리셋하지 말고 rejoinRoom/matching 플래그를 넘겨 화면 복원을 위임한다.
    this.emit({
      type: "loggedIn",
      userId: idStr(loginRes.data.userId),
      rejoinRoom: loginRes.data.isJoinedRoom ?? false,
      matching: loginRes.data.isMatching ?? false,
    });
  }

  private registerListeners(user: GameAnvilUser): void {
    const setCb = user.setMessageCallback.bind(user) as (d: unknown, cb: (u: unknown, rc: number, m: unknown) => void) => void;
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
