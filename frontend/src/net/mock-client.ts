/**
 * MockNetworkClient — 로컬 개발/데모/테스트용 인메모리 NetworkClient.
 *
 * ⚠️ 실 서버가 아니다. GameAnvil 커넥터/서버 없이 화면 흐름(로비→매칭→대기실)을
 *    end-to-end 로 구동·검증하기 위한 스탠드인이다. 실 어댑터(GameAnvilNetworkClient)가
 *    완성되면 `createNetworkClient()` 에서 교체된다. 활성화 시 UI 에 개발용 배너를 노출한다.
 *
 * 계약(인터페이스/이벤트/도메인 타입)은 실 어댑터와 100% 동일하므로 UI 코드는 바뀌지 않는다.
 */
import type { NetworkClient, NetEvent, NetEventHandler } from "./types";
import { NetError, generateRoomCode, isValidNickname } from "./types";
import { GA_CONFIG } from "./config";
import type {
  CardInfo,
  CardSourceName,
  GameSnapshot,
  GemColorName,
  NobleInfo,
  PlayerInfo,
  RoomInfo,
  TakeModeName,
  TokenMap,
} from "@/store/types";
import { GEM_ORDER, tokenTotal } from "@/store/types";

const MY_ID = "u-me";
const BOT_NAMES = ["Aurelia", "Lorenzo", "Bianca"];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** "전원 준비" 판정: 호스트 제외 전원이 준비 완료 (team-lead 확정 명세) */
function nonHostAllReady(room: RoomInfo): boolean {
  const guests = room.players.filter((p) => p.userId !== room.hostUserId);
  return guests.length > 0 && guests.every((p) => p.isReady);
}

function makePlayer(
  userId: string,
  nickname: string,
  seat: number,
  isHost: boolean,
): PlayerInfo {
  return {
    userId,
    nickname,
    seat,
    isHost,
    isReady: false,
    conn: "connected",
    prestige: 0,
    mustDiscard: false,
    tokens: {},
    bonuses: {},
    ownedCardIds: [],
    reservedCardIds: [],
    nobleIds: [],
  };
}

const TIER_TOKENS: Record<number, number> = { 2: 4, 3: 5, 4: 7 };

/** 데모용 공개 카드 세트(티어별 4장) — 결정적 생성 */
function buildBoardCards(): CardInfo[] {
  const cards: CardInfo[] = [];
  let id = 1;
  for (const tier of [1, 2, 3]) {
    for (let i = 0; i < 4; i++) {
      const bonus = GEM_ORDER[(tier + i) % 5];
      const prestige = tier === 1 ? i % 2 : tier === 2 ? 1 + (i % 3) : 3 + (i % 3);
      const cost: TokenMap = {};
      cost[GEM_ORDER[i % 5]] = tier + 1;
      cost[GEM_ORDER[(i + 1) % 5]] = tier;
      if (tier >= 2) cost[GEM_ORDER[(i + 2) % 5]] = 1;
      cards.push({ cardId: id++, tier, bonus, prestige, cost });
    }
  }
  return cards;
}

/** 데모용 귀족(인원+1) */
function buildNobles(count: number): NobleInfo[] {
  const nobles: NobleInfo[] = [];
  for (let i = 0; i < count; i++) {
    const a = GEM_ORDER[i % 5];
    const b = GEM_ORDER[(i + 1) % 5];
    nobles.push({ nobleId: 100 + i, prestige: 3, requirement: { [a]: 3, [b]: 3 } });
  }
  return nobles;
}

function addToken(map: TokenMap, color: GemColorName, n: number): void {
  map[color] = Math.max(0, (map[color] ?? 0) + n);
  if (map[color] === 0) delete map[color];
}

/** 인게임 필드가 보장된 플레이어(목 내부 연산용) */
type GamePlayer = PlayerInfo &
  Required<Pick<PlayerInfo, "tokens" | "bonuses" | "ownedCardIds" | "reservedCardIds" | "nobleIds">>;

/** PlayerInfo 를 GamePlayer 로 정규화(누락 필드 기본값 보장) */
function asGamePlayer(p: PlayerInfo): GamePlayer {
  p.tokens ??= {};
  p.bonuses ??= {};
  p.ownedCardIds ??= [];
  p.reservedCardIds ??= [];
  p.nobleIds ??= [];
  return p as GamePlayer;
}

export class MockNetworkClient implements NetworkClient {
  private readonly handlers = new Set<NetEventHandler>();
  private nickname = "";
  private room: RoomInfo | null = null;
  private matchTimer: ReturnType<typeof setTimeout> | null = null;
  private botTimer: ReturnType<typeof setTimeout> | null = null;

  // 인게임 시뮬레이션 상태
  private game: GameSnapshot | null = null;
  private readonly reservedCards = new Map<number, CardInfo>(); // 예약 카드 상세(내 것)
  private nextCardId = 13; // buildBoardCards 가 1~12 사용
  private nextReserveId = 9000; // 덱 상단(비공개) 예약용 합성 id

  subscribe(handler: NetEventHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  private emit(event: NetEvent): void {
    for (const h of this.handlers) h(event);
  }

  private emitRoom(): void {
    if (this.room) this.emit({ type: "roomInfo", room: structuredClone(this.room) });
  }

  async connectAndLogin(nickname: string): Promise<void> {
    if (!isValidNickname(nickname)) {
      throw new NetError("닉네임은 1~16자여야 합니다.");
    }
    this.nickname = nickname.trim();
    // 같은 인스턴스에 진행 중 상태가 있으면 재접속으로 간주(서버 재로그인 모사)
    const rejoinRoom = this.game != null || this.room != null;
    const matching = this.matchTimer != null;
    this.emit({ type: "connection", state: "connecting" });
    await delay(350);
    this.emit({ type: "connection", state: "connected" });
    this.emit({ type: "loggedIn", userId: MY_ID, rejoinRoom, matching });
    // 서버 onRejoinRoom 모사: 현재 스냅샷 재전송으로 화면 복원
    if (this.game) this.emitGame();
    else if (this.room) this.emitRoom();
  }

  private newRoom(
    joinCode: string | null,
    isPublic: boolean,
    extraPlayers: PlayerInfo[],
  ): RoomInfo {
    // 서버 RoomInfoNoti.roomCode(표시용 식별자) 모사 — joinCode 와 별개.
    const serverCode = generateRoomCode();
    const me = makePlayer(MY_ID, this.nickname, 0, extraPlayers.length === 0);
    // 내가 첫 입장이면 호스트(좌석0). 기존 멤버가 있으면 그들이 앞 좌석.
    const players =
      extraPlayers.length === 0
        ? [me]
        : [...extraPlayers, { ...me, seat: extraPlayers.length, isHost: false }];
    return {
      roomId: `r-${serverCode}`,
      roomCode: serverCode,
      joinCode,
      isPublic,
      state: "waiting",
      hostUserId: players.find((p) => p.isHost)?.userId ?? MY_ID,
      maxPlayers: GA_CONFIG.maxPlayers,
      players,
    };
  }

  async createRoom(): Promise<{ roomCode: string }> {
    // 비공개: 클라가 6자리 코드 생성 → namedRoom 이름 = 이 코드. 공유 코드 = joinCode.
    const roomCode = generateRoomCode();
    await delay(250);
    this.room = this.newRoom(roomCode, false, []);
    this.emitRoom();
    return { roomCode };
  }

  async joinRoomByCode(code: string): Promise<void> {
    const normalized = code.trim().toUpperCase();
    if (normalized.length !== 6) {
      throw new NetError("방 코드는 6자리입니다.");
    }
    await delay(400);
    // 데모: 기존 호스트 1명이 있는 방에 입장. joinCode = 입력한 코드.
    const host = makePlayer("u-host", BOT_NAMES[0], 0, true);
    this.room = this.newRoom(normalized, false, [host]);
    this.emitRoom();
  }

  async quickMatch(): Promise<void> {
    this.emit({ type: "connection", state: "connected" });
    // 매칭 진행 → 잠시 후 공개 방 배정(데모: 봇 1명 선점). 공개 방은 joinCode 없음.
    this.matchTimer = setTimeout(() => {
      const host = makePlayer("u-host", BOT_NAMES[1], 0, true);
      this.room = this.newRoom(null, true, [host]);
      this.emitRoom();
      this.matchTimer = null;
    }, 1800);
  }

  async cancelMatch(): Promise<void> {
    if (this.matchTimer) {
      clearTimeout(this.matchTimer);
      this.matchTimer = null;
    }
  }

  async toggleReady(ready: boolean): Promise<void> {
    if (!this.room) throw new NetError("룸에 있지 않습니다.");
    const me = this.room.players.find((p) => p.userId === MY_ID);
    if (me) me.isReady = ready;
    this.emitRoom();
    // 데모: 내가 준비하면 봇들도 곧 준비 완료 → 봇이 호스트면 전원 준비 시 자동 시작
    if (ready) {
      this.botTimer = setTimeout(() => {
        if (!this.room) return;
        for (const p of this.room.players) if (p.userId !== MY_ID) p.isReady = true;
        this.emitRoom();
        this.maybeBotAutoStart();
      }, 900);
    }
  }

  /** 데모: 봇이 호스트이고 전원 준비 완료면 봇 호스트가 게임을 시작한다 */
  private maybeBotAutoStart(): void {
    const room = this.room;
    if (!room) return;
    const host = room.players.find((p) => p.userId === room.hostUserId);
    const hostIsBot = host && host.userId !== MY_ID;
    const ready = room.players.length >= GA_CONFIG.minPlayers && nonHostAllReady(room);
    if (!hostIsBot || !ready) return;
    setTimeout(() => {
      if (!this.room) return;
      this.room.state = "playing";
      const seatOrder = [...this.room.players].sort((a, b) => a.seat - b.seat).map((p) => p.userId);
      this.emit({
        type: "gameStarted",
        roomId: this.room.roomId,
        playerCount: this.room.players.length,
        seatOrder,
      });
      this.emitRoom();
      this.dealAndEmit();
    }, 700);
  }

  async startGame(): Promise<void> {
    if (!this.room) throw new NetError("룸에 있지 않습니다.");
    const me = this.room.players.find((p) => p.userId === MY_ID);
    if (!me?.isHost) {
      this.emit({
        type: "actionRejected",
        rejected: { errorCode: 0, reason: "호스트만 시작할 수 있습니다.", reqName: "StartGameReq" },
      });
      return;
    }
    if (this.room.players.length < GA_CONFIG.minPlayers) {
      this.emit({
        type: "actionRejected",
        rejected: { errorCode: 0, reason: "최소 2인이 필요합니다.", reqName: "StartGameReq" },
      });
      return;
    }
    if (!nonHostAllReady(this.room)) {
      this.emit({
        type: "actionRejected",
        rejected: {
          errorCode: 0,
          reason: "호스트를 제외한 전원 준비가 필요합니다.",
          reqName: "StartGameReq",
        },
      });
      return;
    }
    await delay(300);
    this.room.state = "playing";
    const seatOrder = [...this.room.players]
      .sort((a, b) => a.seat - b.seat)
      .map((p) => p.userId);
    this.emit({
      type: "gameStarted",
      roomId: this.room.roomId,
      playerCount: this.room.players.length,
      seatOrder,
    });
    this.emitRoom();
    this.dealAndEmit();
  }

  // ── 인게임 시뮬레이션 ─────────────────────────────────

  private emitGame(): void {
    if (this.game) this.emit({ type: "gameState", game: structuredClone(this.game) });
  }

  /** 딜: 초기 스냅샷 구성 후 gameState + turnChanged 브로드캐스트 */
  private dealAndEmit(): void {
    if (!this.room) return;
    const count = this.room.players.length;
    const per = TIER_TOKENS[count] ?? 4;
    const bank: TokenMap = { gold: 5 };
    for (const c of GEM_ORDER) bank[c] = per;
    const players: PlayerInfo[] = this.room.players.map((p) => ({
      ...p,
      prestige: 0,
      mustDiscard: false,
      tokens: {},
      bonuses: {},
      ownedCardIds: [],
      reservedCardIds: [],
      nobleIds: [],
    }));
    const order = [...players].sort((a, b) => a.seat - b.seat);
    this.reservedCards.clear();
    this.nextCardId = 13;
    this.nextReserveId = 9000;
    this.game = {
      roomId: this.room.roomId,
      state: "playing",
      turnNumber: 1,
      currentTurnUserId: order[0].userId,
      turnDeadlineEpochMs: 0,
      finalRound: false,
      bank,
      boardCards: buildBoardCards(),
      deckCounts: [40 - 4, 30 - 4, 20 - 4],
      nobles: buildNobles(count + 1),
      players,
    };
    this.emitGame();
    this.emitTurn();
  }

  private me(): GamePlayer | null {
    const p = this.game?.players.find((pl) => pl.userId === MY_ID);
    return p ? asGamePlayer(p) : null;
  }

  private emitTurn(): void {
    const g = this.game;
    if (!g) return;
    this.emit({
      type: "turnChanged",
      turnNumber: g.turnNumber,
      currentTurnUserId: g.currentTurnUserId,
      turnDeadlineEpochMs: 0,
      finalRound: false,
    });
  }

  private rejectAction(reason: string, reqName: string): void {
    this.emit({ type: "actionRejected", rejected: { errorCode: 0, reason, reqName } });
  }

  private notMyTurn(reqName: string): boolean {
    if (this.game && this.game.currentTurnUserId === MY_ID) return false;
    this.rejectAction("당신의 턴이 아닙니다.", reqName);
    return true;
  }

  private genCard(tier: number): CardInfo {
    const id = this.nextCardId++;
    const bonus = GEM_ORDER[(tier + id) % 5];
    const prestige = tier === 1 ? id % 2 : tier === 2 ? 1 + (id % 3) : 3 + (id % 3);
    const cost: TokenMap = {};
    cost[GEM_ORDER[id % 5]] = tier + 1;
    cost[GEM_ORDER[(id + 1) % 5]] = tier;
    if (tier >= 2) cost[GEM_ORDER[(id + 2) % 5]] = 1;
    return { cardId: id, tier, bonus, prestige, cost };
  }

  /** 보드 슬롯 idx 를 덱에서 보충(없으면 슬롯 제거) */
  private refill(idx: number, tier: number): void {
    const g = this.game;
    if (!g) return;
    if ((g.deckCounts[tier - 1] ?? 0) > 0) {
      g.deckCounts[tier - 1] -= 1;
      g.boardCards[idx] = this.genCard(tier);
    } else {
      g.boardCards.splice(idx, 1);
    }
  }

  /** 내 액션 후: 초과면 MUST_DISCARD 대기, 아니면 턴 진행 + 봇 자동 플레이 */
  private afterMyAction(): void {
    const g = this.game;
    const me = this.me();
    if (!g || !me) return;
    if (tokenTotal(me.tokens) > 10) {
      me.mustDiscard = true;
      this.emitGame();
      return;
    }
    if (this.checkGameOver()) return; // 15점 도달 시 종료(데모 간소화)
    this.advanceTurn();
    this.runBots();
    this.emitGame();
  }

  private advanceTurn(): void {
    const g = this.game;
    if (!g) return;
    const order = [...g.players].sort((a, b) => a.seat - b.seat);
    const idx = order.findIndex((p) => p.userId === g.currentTurnUserId);
    const next = order[(idx + 1) % order.length];
    g.turnNumber += 1;
    g.currentTurnUserId = next.userId;
    this.emitTurn();
  }

  /** 봇 턴 자동 진행(간단): 서로 다른 3색 획득 후 턴 넘김. 내 턴 될 때까지 */
  private runBots(): void {
    const g = this.game;
    if (!g) return;
    let guard = 0;
    while (g.currentTurnUserId !== MY_ID && guard < 20) {
      guard += 1;
      const botRaw = g.players.find((p) => p.userId === g.currentTurnUserId);
      if (botRaw) {
        const bot = asGamePlayer(botRaw);
        const picks = GEM_ORDER.filter((c) => (g.bank[c] ?? 0) > 0).slice(0, 3);
        for (const c of picks) {
          addToken(bot.tokens, c, 1);
          addToken(g.bank, c, -1);
        }
      }
      this.advanceTurn();
    }
  }

  async takeTokens(mode: TakeModeName, colors: GemColorName[]): Promise<void> {
    if (this.notMyTurn("TakeTokensReq")) return;
    const g = this.game!;
    const me = this.me()!;
    if (mode === "two_same") {
      const c = colors[0];
      if (!c || c === "gold") return this.rejectAction("잘못된 색 선택입니다.", "TakeTokensReq");
      if ((g.bank[c] ?? 0) < 4)
        return this.rejectAction("해당 색 더미가 4개 이상일 때만 가능합니다.", "TakeTokensReq");
      addToken(me.tokens, c, 2);
      addToken(g.bank, c, -2);
    } else {
      const uniq = [...new Set(colors)];
      if (uniq.length === 0 || uniq.length > 3 || uniq.includes("gold"))
        return this.rejectAction("서로 다른 색 최대 3개(황금 제외)만 가능합니다.", "TakeTokensReq");
      for (const c of uniq) {
        if ((g.bank[c] ?? 0) < 1) return this.rejectAction("토큰이 부족합니다.", "TakeTokensReq");
      }
      for (const c of uniq) {
        addToken(me.tokens, c, 1);
        addToken(g.bank, c, -1);
      }
    }
    this.afterMyAction();
  }

  async reserveCard(opts: { cardId?: number; deckTier?: number }): Promise<void> {
    if (this.notMyTurn("ReserveCardReq")) return;
    const g = this.game!;
    const me = this.me()!;
    if (me.reservedCardIds.length >= 3)
      return this.rejectAction("예약은 최대 3장입니다.", "ReserveCardReq");
    if (opts.cardId && opts.cardId > 0) {
      const idx = g.boardCards.findIndex((c) => c.cardId === opts.cardId);
      if (idx < 0) return this.rejectAction("카드를 찾을 수 없습니다.", "ReserveCardReq");
      const card = g.boardCards[idx];
      me.reservedCardIds.push(card.cardId);
      this.reservedCards.set(card.cardId, card);
      this.refill(idx, card.tier);
    } else if (opts.deckTier && opts.deckTier >= 1 && opts.deckTier <= 3) {
      const tier = opts.deckTier;
      if ((g.deckCounts[tier - 1] ?? 0) <= 0)
        return this.rejectAction("덱이 비어 있습니다.", "ReserveCardReq");
      g.deckCounts[tier - 1] -= 1;
      const card = { ...this.genCard(tier), cardId: this.nextReserveId++ };
      me.reservedCardIds.push(card.cardId);
      this.reservedCards.set(card.cardId, card);
    } else {
      return this.rejectAction("예약 대상이 없습니다.", "ReserveCardReq");
    }
    if ((g.bank.gold ?? 0) > 0) {
      addToken(me.tokens, "gold", 1);
      addToken(g.bank, "gold", -1);
    }
    this.afterMyAction();
  }

  async purchaseCard(source: CardSourceName, cardId: number): Promise<void> {
    if (this.notMyTurn("PurchaseCardReq")) return;
    const g = this.game!;
    const me = this.me()!;
    let card: CardInfo | undefined;
    let boardIdx = -1;
    if (source === "reserved") {
      if (!me.reservedCardIds.includes(cardId))
        return this.rejectAction("예약 카드를 찾을 수 없습니다.", "PurchaseCardReq");
      card = this.reservedCards.get(cardId);
    } else {
      boardIdx = g.boardCards.findIndex((c) => c.cardId === cardId);
      if (boardIdx >= 0) card = g.boardCards[boardIdx];
    }
    if (!card) return this.rejectAction("카드를 찾을 수 없습니다.", "PurchaseCardReq");

    // 지불 산정: 보너스 할인 후 부족분은 황금 대체 (서버 표준 지불 모사)
    let goldNeed = 0;
    const pay: TokenMap = {};
    for (const c of GEM_ORDER) {
      const need = Math.max(0, (card.cost[c] ?? 0) - (me.bonuses[c] ?? 0));
      const have = me.tokens[c] ?? 0;
      const useColor = Math.min(need, have);
      if (useColor > 0) pay[c] = useColor;
      goldNeed += need - useColor;
    }
    if (goldNeed > (me.tokens.gold ?? 0))
      return this.rejectAction("보석이 부족합니다.", "PurchaseCardReq");
    // 지불 반영(더미로 반환)
    for (const c of GEM_ORDER) {
      if (pay[c]) {
        addToken(me.tokens, c, -pay[c]);
        addToken(g.bank, c, pay[c]);
      }
    }
    if (goldNeed > 0) {
      addToken(me.tokens, "gold", -goldNeed);
      addToken(g.bank, "gold", goldNeed);
    }
    // 카드 획득: 보너스·명성 갱신
    if (card.bonus) addToken(me.bonuses, card.bonus, 1);
    me.prestige += card.prestige;
    me.ownedCardIds.push(card.cardId);
    if (source === "reserved") {
      me.reservedCardIds = me.reservedCardIds.filter((id) => id !== cardId);
      this.reservedCards.delete(cardId);
    } else if (boardIdx >= 0) {
      this.refill(boardIdx, card.tier);
    }
    this.checkNobles(me); // 귀족 방문(NobleVisitNoti) — GameStateNoti 보다 먼저
    this.afterMyAction();
  }

  async discardTokens(tokens: TokenMap): Promise<void> {
    const g = this.game;
    const me = this.me();
    if (!g || !me) return this.rejectAction("게임 중이 아닙니다.", "DiscardTokensReq");
    if (!me.mustDiscard) return this.rejectAction("반환 대상이 아닙니다.", "DiscardTokensReq");
    for (const [name, n] of Object.entries(tokens)) {
      const c = name as GemColorName;
      if (!n) continue;
      if ((me.tokens[c] ?? 0) < n)
        return this.rejectAction("보유보다 많이 반환할 수 없습니다.", "DiscardTokensReq");
    }
    for (const [name, n] of Object.entries(tokens)) {
      if (n) {
        addToken(me.tokens, name as GemColorName, -n);
        addToken(g.bank, name as GemColorName, n);
      }
    }
    if (tokenTotal(me.tokens) > 10)
      return this.rejectAction("아직 10개를 초과합니다.", "DiscardTokensReq");
    me.mustDiscard = false;
    this.advanceTurn();
    this.runBots();
    this.emitGame();
  }

  async rematch(): Promise<void> {
    if (!this.room) return this.rejectAction("룸에 있지 않습니다.", "RematchReq");
    this.game = null;
    this.reservedCards.clear();
    this.room.state = "waiting";
    for (const p of this.room.players) {
      p.isReady = false;
      p.prestige = 0;
      p.tokens = {};
      p.bonuses = {};
      p.ownedCardIds = [];
      p.reservedCardIds = [];
      p.nobleIds = [];
      p.mustDiscard = false;
    }
    await delay(200);
    this.emitRoom(); // state=waiting → store 가 game/result 정리 + 대기실 복귀
  }

  /** 귀족 방문 판정(데모): 보너스가 요구 조건 충족 시 1명 부여 + NobleVisitNoti */
  private checkNobles(me: GamePlayer): void {
    const g = this.game;
    if (!g) return;
    const idx = g.nobles.findIndex((n) =>
      GEM_ORDER.every((c) => (me.bonuses[c] ?? 0) >= (n.requirement[c] ?? 0)),
    );
    if (idx < 0) return;
    const noble = g.nobles[idx];
    me.nobleIds.push(noble.nobleId);
    me.prestige += noble.prestige;
    g.nobles.splice(idx, 1);
    this.emit({ type: "nobleVisit", userId: me.userId, nobleId: noble.nobleId });
  }

  /** 승리선(15) 판정(데모 간소화: 즉시 종료). 종료 시 true */
  private checkGameOver(): boolean {
    const g = this.game;
    if (!g) return false;
    const top = Math.max(...g.players.map((p) => p.prestige));
    if (top < 15) return false;
    const sorted = [...g.players].sort(
      (a, b) => b.prestige - a.prestige || (a.ownedCardIds?.length ?? 0) - (b.ownedCardIds?.length ?? 0),
    );
    const minCardsAmongTop = Math.min(
      ...sorted.filter((p) => p.prestige === top).map((p) => p.ownedCardIds?.length ?? 0),
    );
    const ranking = sorted.map((p, i) => ({
      userId: p.userId,
      nickname: p.nickname,
      rank: i + 1,
      prestige: p.prestige,
      ownedCards: p.ownedCardIds?.length ?? 0,
      isWinner: p.prestige === top && (p.ownedCardIds?.length ?? 0) === minCardsAmongTop,
    }));
    g.state = "result";
    this.emitGame();
    this.emit({ type: "gameOver", result: { ranking, reason: "PRESTIGE_15" } });
    return true;
  }

  async leaveRoom(): Promise<void> {
    this.clearTimers();
    this.room = null;
    this.game = null;
    this.reservedCards.clear();
    this.emit({ type: "leftRoom" });
  }

  disconnect(): void {
    this.clearTimers();
    this.room = null;
    this.game = null;
    this.reservedCards.clear();
    this.handlers.clear();
  }

  private clearTimers(): void {
    if (this.matchTimer) clearTimeout(this.matchTimer);
    if (this.botTimer) clearTimeout(this.botTimer);
    this.matchTimer = null;
    this.botTimer = null;
  }
}
