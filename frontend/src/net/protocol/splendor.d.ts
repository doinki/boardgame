import * as $protobuf from "protobufjs";
import Long = require("long");
export interface MessageDescriptor<T> {
    className: string;
    classFullName: string;
    index: number;
    decode?: Function;
    encode?: Function;
    file: FileDescriptor;
}

export interface FileDescriptor {
    fileName: string;
}

export interface IMessage {
    descriptor?: MessageDescriptor<IMessage>;
}

export namespace boardgame {

    namespace splendor {
        let fileName: string;

        enum GemColor {
            GEM_UNKNOWN = 0,
            EMERALD = 1,
            SAPPHIRE = 2,
            RUBY = 3,
            DIAMOND = 4,
            ONYX = 5,
            GOLD = 6
        }

        enum Tier {
            TIER_UNKNOWN = 0,
            TIER_1 = 1,
            TIER_2 = 2,
            TIER_3 = 3
        }

        enum TakeMode {
            TAKE_UNKNOWN = 0,
            THREE_DIFFERENT = 1,
            TWO_SAME = 2
        }

        enum CardSource {
            SRC_UNKNOWN = 0,
            BOARD = 1,
            RESERVED = 2
        }

        enum RoomState {
            ROOM_WAITING = 0,
            ROOM_DEALING = 1,
            ROOM_PLAYING = 2,
            ROOM_FINISHING = 3,
            ROOM_RESULT = 4
        }

        enum PlayerConn {
            CONN_CONNECTED = 0,
            CONN_DISCONNECTED = 1,
            CONN_DROPPED = 2
        }

        interface IEnterRoomReq extends IMessage {
            nickname?: (string|null);
        }

        class EnterRoomReq implements IEnterRoomReq, MessageDescriptor<EnterRoomReq> {
            constructor(properties?: boardgame.splendor.IEnterRoomReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<EnterRoomReq>;
            public file: FileDescriptor;
            public nickname: string;
            public static create(properties?: boardgame.splendor.IEnterRoomReq): boardgame.splendor.EnterRoomReq;
            public static encode(message: boardgame.splendor.EnterRoomReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.EnterRoomReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IRoomInfoNoti extends IMessage {
            roomId?: (number|Long|null);
            roomCode?: (string|null);
            isPublic?: (boolean|null);
            state?: (boardgame.splendor.RoomState|null);
            hostUserId?: (number|Long|null);
            maxPlayers?: (number|null);
            players?: (boardgame.splendor.PlayerPublic[]|null);
        }

        class RoomInfoNoti implements IRoomInfoNoti, MessageDescriptor<RoomInfoNoti> {
            constructor(properties?: boardgame.splendor.IRoomInfoNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<RoomInfoNoti>;
            public file: FileDescriptor;
            public roomId: (number|Long);
            public roomCode: string;
            public isPublic: boolean;
            public state: boardgame.splendor.RoomState;
            public hostUserId: (number|Long);
            public maxPlayers: number;
            public players: boardgame.splendor.PlayerPublic[];
            public static create(properties?: boardgame.splendor.IRoomInfoNoti): boardgame.splendor.RoomInfoNoti;
            public static encode(message: boardgame.splendor.RoomInfoNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.RoomInfoNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IPlayerReadyReq extends IMessage {
            ready?: (boolean|null);
        }

        class PlayerReadyReq implements IPlayerReadyReq, MessageDescriptor<PlayerReadyReq> {
            constructor(properties?: boardgame.splendor.IPlayerReadyReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<PlayerReadyReq>;
            public file: FileDescriptor;
            public ready: boolean;
            public static create(properties?: boardgame.splendor.IPlayerReadyReq): boardgame.splendor.PlayerReadyReq;
            public static encode(message: boardgame.splendor.PlayerReadyReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.PlayerReadyReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IStartGameReq extends IMessage {
        }

        class StartGameReq implements IStartGameReq, MessageDescriptor<StartGameReq> {
            constructor(properties?: boardgame.splendor.IStartGameReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<StartGameReq>;
            public file: FileDescriptor;
            public static create(properties?: boardgame.splendor.IStartGameReq): boardgame.splendor.StartGameReq;
            public static encode(message: boardgame.splendor.StartGameReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.StartGameReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IGameStartedNoti extends IMessage {
            roomId?: (number|Long|null);
            playerCount?: (number|null);
            seatOrder?: ((number|Long)[]|null);
        }

        class GameStartedNoti implements IGameStartedNoti, MessageDescriptor<GameStartedNoti> {
            constructor(properties?: boardgame.splendor.IGameStartedNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<GameStartedNoti>;
            public file: FileDescriptor;
            public roomId: (number|Long);
            public playerCount: number;
            public seatOrder: (number|Long)[];
            public static create(properties?: boardgame.splendor.IGameStartedNoti): boardgame.splendor.GameStartedNoti;
            public static encode(message: boardgame.splendor.GameStartedNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.GameStartedNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IActionRejectedNoti extends IMessage {
            errorCode?: (number|null);
            reason?: (string|null);
            reqName?: (string|null);
        }

        class ActionRejectedNoti implements IActionRejectedNoti, MessageDescriptor<ActionRejectedNoti> {
            constructor(properties?: boardgame.splendor.IActionRejectedNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<ActionRejectedNoti>;
            public file: FileDescriptor;
            public errorCode: number;
            public reason: string;
            public reqName: string;
            public static create(properties?: boardgame.splendor.IActionRejectedNoti): boardgame.splendor.ActionRejectedNoti;
            public static encode(message: boardgame.splendor.ActionRejectedNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.ActionRejectedNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface ITokenAmount extends IMessage {
            color?: (boardgame.splendor.GemColor|null);
            amount?: (number|null);
        }

        class TokenAmount implements ITokenAmount, MessageDescriptor<TokenAmount> {
            constructor(properties?: boardgame.splendor.ITokenAmount);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<TokenAmount>;
            public file: FileDescriptor;
            public color: boardgame.splendor.GemColor;
            public amount: number;
            public static create(properties?: boardgame.splendor.ITokenAmount): boardgame.splendor.TokenAmount;
            public static encode(message: boardgame.splendor.TokenAmount, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.TokenAmount;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IPlayerPublic extends IMessage {
            userId?: (number|Long|null);
            nickname?: (string|null);
            seat?: (number|null);
            isHost?: (boolean|null);
            isReady?: (boolean|null);
            conn?: (boardgame.splendor.PlayerConn|null);
            prestige?: (number|null);
            tokens?: (boardgame.splendor.TokenAmount[]|null);
            bonuses?: (boardgame.splendor.TokenAmount[]|null);
            ownedCardIds?: (number[]|null);
            reservedCardIds?: (number[]|null);
            nobleIds?: (number[]|null);
            mustDiscard?: (boolean|null);
        }

        class PlayerPublic implements IPlayerPublic, MessageDescriptor<PlayerPublic> {
            constructor(properties?: boardgame.splendor.IPlayerPublic);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<PlayerPublic>;
            public file: FileDescriptor;
            public userId: (number|Long);
            public nickname: string;
            public seat: number;
            public isHost: boolean;
            public isReady: boolean;
            public conn: boardgame.splendor.PlayerConn;
            public prestige: number;
            public tokens: boardgame.splendor.TokenAmount[];
            public bonuses: boardgame.splendor.TokenAmount[];
            public ownedCardIds: number[];
            public reservedCardIds: number[];
            public nobleIds: number[];
            public mustDiscard: boolean;
            public static create(properties?: boardgame.splendor.IPlayerPublic): boardgame.splendor.PlayerPublic;
            public static encode(message: boardgame.splendor.PlayerPublic, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.PlayerPublic;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IGameStateNoti extends IMessage {
            roomId?: (number|Long|null);
            state?: (boardgame.splendor.RoomState|null);
            turnNumber?: (number|null);
            currentTurnUserId?: (number|Long|null);
            turnDeadlineEpochMs?: (number|Long|null);
            finalRound?: (boolean|null);
            bank?: (boardgame.splendor.TokenAmount[]|null);
            boardCards?: (boardgame.splendor.CardView[]|null);
            deckCounts?: (number[]|null);
            nobles?: (boardgame.splendor.NobleView[]|null);
            players?: (boardgame.splendor.PlayerPublic[]|null);
        }

        class GameStateNoti implements IGameStateNoti, MessageDescriptor<GameStateNoti> {
            constructor(properties?: boardgame.splendor.IGameStateNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<GameStateNoti>;
            public file: FileDescriptor;
            public roomId: (number|Long);
            public state: boardgame.splendor.RoomState;
            public turnNumber: number;
            public currentTurnUserId: (number|Long);
            public turnDeadlineEpochMs: (number|Long);
            public finalRound: boolean;
            public bank: boardgame.splendor.TokenAmount[];
            public boardCards: boardgame.splendor.CardView[];
            public deckCounts: number[];
            public nobles: boardgame.splendor.NobleView[];
            public players: boardgame.splendor.PlayerPublic[];
            public static create(properties?: boardgame.splendor.IGameStateNoti): boardgame.splendor.GameStateNoti;
            public static encode(message: boardgame.splendor.GameStateNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.GameStateNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface ITakeTokensReq extends IMessage {
            mode?: (boardgame.splendor.TakeMode|null);
            colors?: (boardgame.splendor.GemColor[]|null);
        }

        class TakeTokensReq implements ITakeTokensReq, MessageDescriptor<TakeTokensReq> {
            constructor(properties?: boardgame.splendor.ITakeTokensReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<TakeTokensReq>;
            public file: FileDescriptor;
            public mode: boardgame.splendor.TakeMode;
            public colors: boardgame.splendor.GemColor[];
            public static create(properties?: boardgame.splendor.ITakeTokensReq): boardgame.splendor.TakeTokensReq;
            public static encode(message: boardgame.splendor.TakeTokensReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.TakeTokensReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IReserveCardReq extends IMessage {
            source?: (boardgame.splendor.CardSource|null);
            cardId?: (number|null);
            deckTier?: (boardgame.splendor.Tier|null);
        }

        class ReserveCardReq implements IReserveCardReq, MessageDescriptor<ReserveCardReq> {
            constructor(properties?: boardgame.splendor.IReserveCardReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<ReserveCardReq>;
            public file: FileDescriptor;
            public source: boardgame.splendor.CardSource;
            public cardId: number;
            public deckTier: boardgame.splendor.Tier;
            public static create(properties?: boardgame.splendor.IReserveCardReq): boardgame.splendor.ReserveCardReq;
            public static encode(message: boardgame.splendor.ReserveCardReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.ReserveCardReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IPurchaseCardReq extends IMessage {
            source?: (boardgame.splendor.CardSource|null);
            cardId?: (number|null);
            payment?: (boardgame.splendor.TokenAmount[]|null);
        }

        class PurchaseCardReq implements IPurchaseCardReq, MessageDescriptor<PurchaseCardReq> {
            constructor(properties?: boardgame.splendor.IPurchaseCardReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<PurchaseCardReq>;
            public file: FileDescriptor;
            public source: boardgame.splendor.CardSource;
            public cardId: number;
            public payment: boardgame.splendor.TokenAmount[];
            public static create(properties?: boardgame.splendor.IPurchaseCardReq): boardgame.splendor.PurchaseCardReq;
            public static encode(message: boardgame.splendor.PurchaseCardReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.PurchaseCardReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IDiscardTokensReq extends IMessage {
            tokens?: (boardgame.splendor.TokenAmount[]|null);
        }

        class DiscardTokensReq implements IDiscardTokensReq, MessageDescriptor<DiscardTokensReq> {
            constructor(properties?: boardgame.splendor.IDiscardTokensReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<DiscardTokensReq>;
            public file: FileDescriptor;
            public tokens: boardgame.splendor.TokenAmount[];
            public static create(properties?: boardgame.splendor.IDiscardTokensReq): boardgame.splendor.DiscardTokensReq;
            public static encode(message: boardgame.splendor.DiscardTokensReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.DiscardTokensReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface ITurnChangedNoti extends IMessage {
            turnNumber?: (number|null);
            currentTurnUserId?: (number|Long|null);
            turnDeadlineEpochMs?: (number|Long|null);
            finalRound?: (boolean|null);
        }

        class TurnChangedNoti implements ITurnChangedNoti, MessageDescriptor<TurnChangedNoti> {
            constructor(properties?: boardgame.splendor.ITurnChangedNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<TurnChangedNoti>;
            public file: FileDescriptor;
            public turnNumber: number;
            public currentTurnUserId: (number|Long);
            public turnDeadlineEpochMs: (number|Long);
            public finalRound: boolean;
            public static create(properties?: boardgame.splendor.ITurnChangedNoti): boardgame.splendor.TurnChangedNoti;
            public static encode(message: boardgame.splendor.TurnChangedNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.TurnChangedNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface ICardView extends IMessage {
            cardId?: (number|null);
            tier?: (boardgame.splendor.Tier|null);
            bonus?: (boardgame.splendor.GemColor|null);
            prestige?: (number|null);
            cost?: (boardgame.splendor.TokenAmount[]|null);
        }

        class CardView implements ICardView, MessageDescriptor<CardView> {
            constructor(properties?: boardgame.splendor.ICardView);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<CardView>;
            public file: FileDescriptor;
            public cardId: number;
            public tier: boardgame.splendor.Tier;
            public bonus: boardgame.splendor.GemColor;
            public prestige: number;
            public cost: boardgame.splendor.TokenAmount[];
            public static create(properties?: boardgame.splendor.ICardView): boardgame.splendor.CardView;
            public static encode(message: boardgame.splendor.CardView, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.CardView;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface INobleView extends IMessage {
            nobleId?: (number|null);
            prestige?: (number|null);
            requirement?: (boardgame.splendor.TokenAmount[]|null);
        }

        class NobleView implements INobleView, MessageDescriptor<NobleView> {
            constructor(properties?: boardgame.splendor.INobleView);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<NobleView>;
            public file: FileDescriptor;
            public nobleId: number;
            public prestige: number;
            public requirement: boardgame.splendor.TokenAmount[];
            public static create(properties?: boardgame.splendor.INobleView): boardgame.splendor.NobleView;
            public static encode(message: boardgame.splendor.NobleView, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.NobleView;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface INobleVisitNoti extends IMessage {
            userId?: (number|Long|null);
            nobleId?: (number|null);
        }

        class NobleVisitNoti implements INobleVisitNoti, MessageDescriptor<NobleVisitNoti> {
            constructor(properties?: boardgame.splendor.INobleVisitNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<NobleVisitNoti>;
            public file: FileDescriptor;
            public userId: (number|Long);
            public nobleId: number;
            public static create(properties?: boardgame.splendor.INobleVisitNoti): boardgame.splendor.NobleVisitNoti;
            public static encode(message: boardgame.splendor.NobleVisitNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.NobleVisitNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IPlayerConnectionNoti extends IMessage {
            userId?: (number|Long|null);
            conn?: (boardgame.splendor.PlayerConn|null);
            reconnectDeadlineEpochMs?: (number|Long|null);
        }

        class PlayerConnectionNoti implements IPlayerConnectionNoti, MessageDescriptor<PlayerConnectionNoti> {
            constructor(properties?: boardgame.splendor.IPlayerConnectionNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<PlayerConnectionNoti>;
            public file: FileDescriptor;
            public userId: (number|Long);
            public conn: boardgame.splendor.PlayerConn;
            public reconnectDeadlineEpochMs: (number|Long);
            public static create(properties?: boardgame.splendor.IPlayerConnectionNoti): boardgame.splendor.PlayerConnectionNoti;
            public static encode(message: boardgame.splendor.PlayerConnectionNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.PlayerConnectionNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IGameOverNoti extends IMessage {
            ranking?: (boardgame.splendor.ResultRow[]|null);
            reason?: (string|null);
        }

        class GameOverNoti implements IGameOverNoti, MessageDescriptor<GameOverNoti> {
            constructor(properties?: boardgame.splendor.IGameOverNoti);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<GameOverNoti>;
            public file: FileDescriptor;
            public ranking: boardgame.splendor.ResultRow[];
            public reason: string;
            public static create(properties?: boardgame.splendor.IGameOverNoti): boardgame.splendor.GameOverNoti;
            public static encode(message: boardgame.splendor.GameOverNoti, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.GameOverNoti;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IRematchReq extends IMessage {
        }

        class RematchReq implements IRematchReq, MessageDescriptor<RematchReq> {
            constructor(properties?: boardgame.splendor.IRematchReq);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<RematchReq>;
            public file: FileDescriptor;
            public static create(properties?: boardgame.splendor.IRematchReq): boardgame.splendor.RematchReq;
            public static encode(message: boardgame.splendor.RematchReq, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.RematchReq;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }

        interface IResultRow extends IMessage {
            userId?: (number|Long|null);
            nickname?: (string|null);
            rank?: (number|null);
            prestige?: (number|null);
            ownedCards?: (number|null);
            isWinner?: (boolean|null);
        }

        class ResultRow implements IResultRow, MessageDescriptor<ResultRow> {
            constructor(properties?: boardgame.splendor.IResultRow);
            public static className: string;
            public static classFullName: string;
            public static index: number;
            public static file: FileDescriptor;
            public className: string;
            public classFullName: string;
            public index: number;
            public descriptor: MessageDescriptor<ResultRow>;
            public file: FileDescriptor;
            public userId: (number|Long);
            public nickname: string;
            public rank: number;
            public prestige: number;
            public ownedCards: number;
            public isWinner: boolean;
            public static create(properties?: boardgame.splendor.IResultRow): boardgame.splendor.ResultRow;
            public static encode(message: boardgame.splendor.ResultRow, writer?: $protobuf.Writer): $protobuf.Writer;
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): boardgame.splendor.ResultRow;
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }
    }
}
