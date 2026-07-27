/**
 * Splendor 프로토콜 배럴 (wire layer).
 *
 * 생성물 SSOT: `server/src/main/proto/protocol.proto` (package boardgame.splendor).
 * 재생성: `pnpm gen:proto` (protobufjs static-module → splendor.js / splendor.d.ts).
 * 규약: proto 메시지 "선언 순서 = msgId index" — 신규 메시지는 .proto 파일 끝에 append-only.
 *
 * 주의: 이 배럴은 protobufjs 정적 메시지/enum(= 와이어 표현)을 노출한다.
 *  - int64 필드는 protobufjs 상 `number | Long` 으로 표현된다.
 *  - React store/UI 는 이 타입에 직접 의존하지 말고 `@/store` 의 clean 도메인 타입을 쓴다.
 *  - 와이어 ↔ 도메인 변환은 커넥터 어댑터(`@/net/connection`)에서 수행한다.
 */
export { boardgame } from "./splendor.js";
import { boardgame } from "./splendor.js";

/** 공유 enum (constants.md SSOT) — 값/타입 겸용 재노출 */
export const GemColor = boardgame.splendor.GemColor;
export type GemColor = boardgame.splendor.GemColor;

export const Tier = boardgame.splendor.Tier;
export type Tier = boardgame.splendor.Tier;

export const TakeMode = boardgame.splendor.TakeMode;
export type TakeMode = boardgame.splendor.TakeMode;

export const CardSource = boardgame.splendor.CardSource;
export type CardSource = boardgame.splendor.CardSource;

export const RoomState = boardgame.splendor.RoomState;
export type RoomState = boardgame.splendor.RoomState;

export const PlayerConn = boardgame.splendor.PlayerConn;
export type PlayerConn = boardgame.splendor.PlayerConn;

/** 회차 1 메시지 클래스 (커넥터 어댑터에서 encode/decode 에 사용) */
export const EnterRoomReq = boardgame.splendor.EnterRoomReq;
export const RoomInfoNoti = boardgame.splendor.RoomInfoNoti;
export const PlayerReadyReq = boardgame.splendor.PlayerReadyReq;
export const StartGameReq = boardgame.splendor.StartGameReq;
export const GameStartedNoti = boardgame.splendor.GameStartedNoti;
export const ActionRejectedNoti = boardgame.splendor.ActionRejectedNoti;
export const PlayerPublic = boardgame.splendor.PlayerPublic;
export const TokenAmount = boardgame.splendor.TokenAmount;

/** 회차 2 메시지 클래스 (인게임) */
export const GameStateNoti = boardgame.splendor.GameStateNoti;
export const TakeTokensReq = boardgame.splendor.TakeTokensReq;
export const ReserveCardReq = boardgame.splendor.ReserveCardReq;
export const PurchaseCardReq = boardgame.splendor.PurchaseCardReq;
export const DiscardTokensReq = boardgame.splendor.DiscardTokensReq;
export const TurnChangedNoti = boardgame.splendor.TurnChangedNoti;
export const CardView = boardgame.splendor.CardView;
export const NobleView = boardgame.splendor.NobleView;

/** 회차 3 메시지 클래스 (귀족·승패·재접속·다시하기) */
export const NobleVisitNoti = boardgame.splendor.NobleVisitNoti;
export const PlayerConnectionNoti = boardgame.splendor.PlayerConnectionNoti;
export const GameOverNoti = boardgame.splendor.GameOverNoti;
export const RematchReq = boardgame.splendor.RematchReq;
export const ResultRow = boardgame.splendor.ResultRow;
