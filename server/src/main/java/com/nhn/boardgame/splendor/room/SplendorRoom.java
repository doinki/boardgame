package com.nhn.boardgame.splendor.room;

import com.nhn.boardgame.splendor.game.Card;
import com.nhn.boardgame.splendor.game.GameState;
import com.nhn.boardgame.splendor.game.Gem;
import com.nhn.boardgame.splendor.game.Noble;
import com.nhn.boardgame.splendor.game.Player;
import com.nhn.boardgame.splendor.game.SplendorEngine;
import com.nhn.boardgame.splendor.match.SplendorRoomMatchInfo;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol;
import com.nhn.boardgame.splendor.user.SplendorUser;
import com.nhn.gameanvil.exceptions.GameAnvilException;
import com.nhn.gameanvil.exceptions.NodeNotFoundException;
import com.nhn.gameanvil.game.GameAnvilRoom;
import com.nhn.gameanvil.game.GameRoomMapping;
import com.nhn.gameanvil.game.IRoomDispatchContext;
import com.nhn.gameanvil.node.game.BaseGameRoom;
import com.nhn.gameanvil.node.game.BaseGameUser;
import com.nhn.gameanvil.node.game.data.MatchCancelReason;
import com.nhn.gameanvil.packet.IPayload;
import com.nhn.gameanvil.serializer.IReadOnlyTransferPack;
import com.nhn.gameanvil.serializer.ITimerHandlerTransferPack;
import com.nhn.gameanvil.serializer.ITransferPack;
import com.nhn.gameanvil.timer.ITimer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * 스플렌더 룸. 회차 1 은 대기실(입장/방정보/준비/호스트 시작)까지만 담당한다.
 * 게임 규칙·딜·턴 진행은 회차 2, 귀족·승패·재접속은 회차 3.
 *
 * <p>방 생성 모드로 공개/비공개를 구분한다:
 *   - 방 코드(namedRoom): {@code isNamedRoom()==true} → 매칭풀 미등록(비공개).
 *   - 빠른 매칭(matchRoom): {@code isNamedRoom()==false} → onCreateRoom 에서 registerRoomMatch(공개).
 *
 * <p>브로드캐스트는 동기 컨텍스트이므로 getAllUsersUnsafe() + sendToClients 1회 호출.
 * 요청 거부는 요청자에게만 ActionRejectedNoti 전송(브로드캐스트 아님).
 */
@GameAnvilRoom(gameServiceName = "SplendorGame", gameType = "SplendorRoom")
public class SplendorRoom extends BaseGameRoom<SplendorUser> {

    private static final Logger logger = LoggerFactory.getLogger(SplendorRoom.class);

    private static final int MAX_PLAYERS = 4;
    private static final int MIN_PLAYERS = 2;
    private static final int TURN_TIMEOUT_MS = 60000;   // 턴 제한시간 60초(회차 3)
    private static final String TIMER_TURN = "turn";

    /** 턴 타이머 세대 카운터. reschedule 마다 증가하여 이미 발화된 stale 콜백의 중복 실행을 차단. */
    private long timerGen = 0;

    // error-codes.md (커스텀 도메인 코드)
    private static final int ERR_NOT_HOST = 2001;
    private static final int ERR_NOT_ENOUGH_PLAYERS = 2002;
    private static final int ERR_NOT_ALL_READY = 2003;
    private static final int ERR_INVALID_STATE = 4001;

    /** 좌석 순서를 보존하는 룸 로스터(입장 순 = 좌석 순). */
    private final List<PlayerSlot> players = new ArrayList<>();

    private SplendorProtocol.RoomState state = SplendorProtocol.RoomState.ROOM_WAITING;
    private int hostUserId = 0;
    private String roomCode = "";

    /** 인게임 상태(회차 2). WAITING 동안 null, StartGame 딜 시점에 생성. */
    private GameState game;

    // ────────────────────────────────────────────────────────
    // 라이프사이클 콜백
    // ────────────────────────────────────────────────────────
    @Override
    public void onInit() {
        state = SplendorProtocol.RoomState.ROOM_WAITING;
    }

    @Override
    public void onDestroy() {
        cancelTurnTimer();
        players.clear();
    }

    @Override
    public boolean onCreateRoom(SplendorUser user, IPayload inPayload, IPayload outPayload) {
        // 첫 입장자 = 호스트, 좌석 0.
        roomCode = makeRoomCode(getRoomId());
        hostUserId = user.getUserId();
        players.add(new PlayerSlot(user.getUserId(), 0, true, false, user.getNickname()));
        user.setRole(SplendorUser.Role.TABLE);

        // 공개(빠른 매칭) 방만 매칭풀에 등록. 방 코드(namedRoom) 는 비공개라 미등록.
        if (!isNamedRoom()) {
            try {
                getMatchApi().registerRoomMatch(
                        new SplendorRoomMatchInfo(getRoomId(), SplendorRoomMatchInfo.STATE_WAITING),
                        user.getUserId());
            } catch (NodeNotFoundException | TimeoutException | GameAnvilException e) {
                logger.warn("registerRoomMatch 실패 (roomId: {}) — 매칭 미등록으로 진행", getRoomId(), e);
            }
        }
        return true;
    }

    @Override
    public boolean onJoinRoom(SplendorUser user, IPayload inPayload, IPayload outPayload) {
        if (state != SplendorProtocol.RoomState.ROOM_WAITING) {
            return false; // 진행 중 방 입장 거부(ERR_ROOM_NOT_JOINABLE)
        }
        if (players.size() >= MAX_PLAYERS) {
            return false; // 정원 초과(ERR_ROOM_FULL)
        }
        int seat = players.size();
        players.add(new PlayerSlot(user.getUserId(), seat, false, false, user.getNickname()));
        user.setRole(SplendorUser.Role.TABLE);
        return true;
    }

    @Override
    public boolean canLeaveRoom(SplendorUser user, IPayload inPayload, IPayload outPayload) {
        return true; // 회차 1: 대기실에서 자유 퇴장 허용
    }

    @Override
    public void onLeaveRoom(SplendorUser user) {
        boolean wasHost = (user.getUserId() == hostUserId);
        players.removeIf(p -> p.userId == user.getUserId());
        reseat();
        if (wasHost && !players.isEmpty()) {
            // 호스트 승계: 잔류 최상위 좌석.
            PlayerSlot newHost = players.get(0);
            newHost.isHost = true;
            hostUserId = newHost.userId;
        }
        // 인게임 중 이탈 = 재접속 타임아웃(userTimeout) 초과 드롭 처리(회차 3).
        if (game != null && state == SplendorProtocol.RoomState.ROOM_PLAYING) {
            handleInGameDrop(user.getUserId());
        }
    }

    @Override
    public void onAfterLeaveRoom() {
        if (getUserCount() == 0) {
            return; // 빈 룸은 엔진이 자동 삭제(매칭 등록도 자동 해제).
        }
        // 대기실에서만 룸 정보 갱신 브로드캐스트. 인게임 중 이탈(드롭/재접속)은 회차 3에서 처리.
        if (state == SplendorProtocol.RoomState.ROOM_WAITING) {
            sendToClients(getAllUsersUnsafe(), buildRoomInfo());
        }
    }

    /**
     * 재로그인으로 이 방에 자동 재진입.
     *
     * <p>스냅샷을 <b>두 경로로 동시에</b> 내보낸다. 둘은 대체재가 아니라 도달 범위가 다르다
     * (KB {@code recipe.server.out-payload-vs-broadcast-reach}):
     * <ul>
     *   <li><b>{@code outPayload}</b> — 엔진이 {@code LoginRes.roomRejoinPayload} 에 실어 보내며
     *       클라는 <b>로그인 응답</b>({@code LoginResult.roomPayload})에서 파싱한다.
     *       KB 가 규정한 <b>정본 경로</b>다 — {@code BaseGameRoom#onRejoinRoom} 문서 "outPayload 로
     *       클라이언트에 룸 상태를 재전송한다", {@code recipe.server.base-game-room-impl} step8
     *       "클라이언트가 받아야 할 룸 현재 상태 스냅샷을 outPayload 에 채워 보낸다".
     *       요청자 <b>한 명에게만</b> 도달한다.</li>
     *   <li><b>{@code sendToClients}</b> — 클라의 {@code setPacketListener} 큐로 가는 경로.
     *       위 recipe step4 가 "리스너 큐는 sendToClients 경로만 수신"이라고 규정한다.</li>
     * </ul>
     *
     * <p><b>기존 {@code sendToClients} 를 outPayload 로 "옮기지" 않고 가법으로 추가한 이유</b>:
     * ① 상대에게 보내는 {@code PlayerConnectionNoti} 는 요청자 전용인 outPayload 로 갈 수 없다.
     * ② {@code ReconnectTest}/{@code SessionTakeoverTest} 가 sendToClients 경로를 단정한다.
     * ③ 클라는 스냅샷 단조 가드가 있어 중복 수신에 안전하다.
     *
     * <p>측정·근거: {@code .gameanvil/docs/audit/session-takeover-measurement.md} §6.2
     */
    @Override
    public void onRejoinRoom(SplendorUser user, IPayload outPayload) {
        user.setRole(SplendorUser.Role.TABLE);
        if (game != null && state != SplendorProtocol.RoomState.ROOM_WAITING) {
            Player me = game.findByUserId(user.getUserId());
            if (me != null) {
                me.dropped = false; // 복귀
            }
            // 재접속 당사자 스냅샷(상대 예약 카드 마스킹). 두 경로에 같은 인스턴스를 싣는다.
            SplendorProtocol.GameStateNoti snapshot = buildGameStateFor(user.getUserId());
            SplendorProtocol.TurnChangedNoti turn = buildTurnChanged();
            outPayload.add(snapshot);                       // 정본: LoginRes.roomRejoinPayload
            outPayload.add(turn);
            sendToClients(List.of(user), snapshot);         // 가법: 리스너 큐
            sendToClients(List.of(user), turn);
            // 나머지 유저에게 복귀 통지(outPayload 로는 도달 불가 → sendToClients 전용).
            List<BaseGameUser> others = new ArrayList<>();
            for (BaseGameUser u : getAllUsersUnsafe()) {
                if (u.getUserId() != user.getUserId()) {
                    others.add(u);
                }
            }
            if (!others.isEmpty()) {
                sendToClients(others, buildPlayerConnection(
                        user.getUserId(), SplendorProtocol.PlayerConn.CONN_CONNECTED, 0));
            }
        } else {
            // 대기실/결과 재진입: 룸 정보 재전송.
            SplendorProtocol.RoomInfoNoti info = buildRoomInfo();
            outPayload.add(info);                           // 정본
            sendToClients(List.of(user), info);             // 가법
        }
    }

    // ── 노드 간 전송(회차 1 단일 노드: 룸 상태 보존 최소 구현) ──
    @Override
    public void onTransferOut(ITransferPack transferPack) {
        // 회차 1 은 단일 게임 노드 구성이라 실제 룸 전송이 발생하지 않는다.
        // 회차 2+ 에서 게임 상태 직렬화를 추가한다.
    }

    @Override
    public void onTransferIn(List<SplendorUser> userList, IReadOnlyTransferPack transferPack,
                             ITimerHandlerTransferPack timerHandlerTransferPack) {
        // 회차 2+: 상태 복원 및 타이머 재등록.
    }

    @Override
    public void onAfterTransferIn() {
    }

    @Override
    public boolean canTransfer() {
        // 대기 상태에서만 전송 허용(게임 규칙 도입 후 진행 중이면 false 로 확장).
        return state == SplendorProtocol.RoomState.ROOM_WAITING;
    }

    @Override
    public void onPause() {
    }

    @Override
    public void onResume() {
    }

    // ── 파티 매칭(회차 1 미사용) ──
    @Override
    public boolean onMatchParty(String roomType, String matchingGroup, SplendorUser user,
                                IPayload payload, IPayload outPayload) {
        return false;
    }

    @Override
    public void onMatchPartyCancel(MatchCancelReason reason) {
    }

    @Override
    public void onForceMatchRoomUnregistered(MatchCancelReason reason) {
        logger.info("룸 매칭 강제 해제 (roomId: {}): {}", getRoomId(), reason);
    }

    // ────────────────────────────────────────────────────────
    // 메시지 핸들러 (@GameRoomMapping) — 반환타입 void
    // ────────────────────────────────────────────────────────

    /** [1] EnterRoomReq: 닉네임 등록/갱신 → RoomInfoNoti 브로드캐스트. */
    @GameRoomMapping(value = SplendorProtocol.EnterRoomReq.class, loadClass = SplendorRoom.class)
    public void onEnterRoom(IRoomDispatchContext ctx, SplendorProtocol.EnterRoomReq req) {
        SplendorUser user = ctx.getUser();
        if (user == null) {
            return;
        }
        String nickname = sanitizeNickname(req.getNickname());
        user.setNickname(nickname);
        PlayerSlot slot = findSlot(user.getUserId());
        if (slot != null) {
            slot.nickname = nickname;
        }
        sendToClients(getAllUsersUnsafe(), buildRoomInfo());
    }

    /** [3] PlayerReadyReq: 준비 토글 → RoomInfoNoti 브로드캐스트. */
    @GameRoomMapping(value = SplendorProtocol.PlayerReadyReq.class, loadClass = SplendorRoom.class)
    public void onPlayerReady(IRoomDispatchContext ctx, SplendorProtocol.PlayerReadyReq req) {
        SplendorUser user = ctx.getUser();
        if (user == null) {
            return;
        }
        if (state != SplendorProtocol.RoomState.ROOM_WAITING) {
            return; // 대기실에서만 유효(최신값만 반영, 과도 호출 무시)
        }
        PlayerSlot slot = findSlot(user.getUserId());
        if (slot == null) {
            return;
        }
        slot.isReady = req.getReady();
        sendToClients(getAllUsersUnsafe(), buildRoomInfo());
    }

    /** [4] StartGameReq: 호스트·인원(2~4)·준비 검증 → GameStartedNoti(회차 1: 딜 로직 없음). */
    @GameRoomMapping(value = SplendorProtocol.StartGameReq.class, loadClass = SplendorRoom.class)
    public void onStartGame(IRoomDispatchContext ctx, SplendorProtocol.StartGameReq req) {
        SplendorUser user = ctx.getUser();
        if (user == null) {
            return;
        }
        if (state != SplendorProtocol.RoomState.ROOM_WAITING) {
            reject(user, ERR_INVALID_STATE, "이미 시작되었거나 시작할 수 없는 상태입니다.", "StartGameReq");
            return;
        }
        if (user.getUserId() != hostUserId) {
            reject(user, ERR_NOT_HOST, "호스트만 게임을 시작할 수 있습니다.", "StartGameReq");
            return;
        }
        if (players.size() < MIN_PLAYERS) {
            reject(user, ERR_NOT_ENOUGH_PLAYERS, "2명 이상이어야 시작할 수 있습니다.", "StartGameReq");
            return;
        }
        if (!allNonHostReady()) {
            reject(user, ERR_NOT_ALL_READY, "모든 플레이어가 준비되어야 합니다.", "StartGameReq");
            return;
        }

        // 검증 통과 → 대기실 종료 → 딜 → 인게임.
        state = SplendorProtocol.RoomState.ROOM_DEALING;
        stopRoomMatch(); // 공개 방이면 더 이상 매칭 유입 없도록 풀 상태 갱신.

        // 게임 엔진 초기화: 대기실 roster → GameState.players, 딜 수행.
        game = new GameState();
        for (PlayerSlot slot : players) {
            game.players.add(new Player(slot.userId, slot.nickname, slot.seat, slot.isHost));
        }
        SplendorEngine.deal(game, new Random());

        // 이벤트 발행 순서(handlers.md): GameStartedNoti → 상태 PLAYING → GameStateNoti → TurnChangedNoti
        sendToClients(getAllUsersUnsafe(), buildGameStarted());
        state = SplendorProtocol.RoomState.ROOM_PLAYING;
        rescheduleTurnTimer(); // 턴 타이머 시작 → turnDeadlineEpochMs 설정 후 스냅샷에 반영
        sendToClients(getAllUsersUnsafe(), buildGameState());
        sendToClients(getAllUsersUnsafe(), buildTurnChanged());
    }

    /** [8] TakeTokensReq: 토큰 획득(THREE_DIFFERENT/TWO_SAME). */
    @GameRoomMapping(value = SplendorProtocol.TakeTokensReq.class, loadClass = SplendorRoom.class)
    public void onTakeTokens(IRoomDispatchContext ctx, SplendorProtocol.TakeTokensReq req) {
        Player me = gateInGameAction(ctx, false, "TakeTokensReq");
        if (me == null) {
            return;
        }
        SplendorProtocol.TakeMode mode = req.getMode();
        if (mode != SplendorProtocol.TakeMode.THREE_DIFFERENT && mode != SplendorProtocol.TakeMode.TWO_SAME) {
            reject(ctx.getUser(), SplendorEngine.ERR_INVALID_TOKEN_SELECTION, "잘못된 획득 모드입니다.", "TakeTokensReq");
            return;
        }
        List<Gem> colors = new ArrayList<>();
        for (SplendorProtocol.GemColor c : req.getColorsList()) {
            Gem g = fromProto(c);
            if (g == null) {
                reject(ctx.getUser(), SplendorEngine.ERR_INVALID_TOKEN_SELECTION, "잘못된 색상입니다.", "TakeTokensReq");
                return;
            }
            colors.add(g);
        }
        int prevTurn = game.turnNumber;
        int err = SplendorEngine.takeTokens(game, me, mode == SplendorProtocol.TakeMode.THREE_DIFFERENT, colors);
        finishAction(ctx, err, "TakeTokensReq", prevTurn);
    }

    /** [9] ReserveCardReq: 공개 카드 또는 덱 상단 예약(+황금 1). */
    @GameRoomMapping(value = SplendorProtocol.ReserveCardReq.class, loadClass = SplendorRoom.class)
    public void onReserveCard(IRoomDispatchContext ctx, SplendorProtocol.ReserveCardReq req) {
        Player me = gateInGameAction(ctx, false, "ReserveCardReq");
        if (me == null) {
            return;
        }
        boolean fromBoard = req.getSource() == SplendorProtocol.CardSource.BOARD && req.getCardId() > 0;
        int prevTurn = game.turnNumber;
        int err = SplendorEngine.reserveCard(game, me, fromBoard, req.getCardId(), tierToInt(req.getDeckTier()));
        finishAction(ctx, err, "ReserveCardReq", prevTurn);
    }

    /** [10] PurchaseCardReq: 공개/예약 카드 구매(보너스 할인·황금 대체). */
    @GameRoomMapping(value = SplendorProtocol.PurchaseCardReq.class, loadClass = SplendorRoom.class)
    public void onPurchaseCard(IRoomDispatchContext ctx, SplendorProtocol.PurchaseCardReq req) {
        Player me = gateInGameAction(ctx, false, "PurchaseCardReq");
        if (me == null) {
            return;
        }
        boolean fromReserved = req.getSource() == SplendorProtocol.CardSource.RESERVED;
        Map<Gem, Integer> payment = parseTokens(req.getPaymentList());
        int prevTurn = game.turnNumber;
        int err = SplendorEngine.purchaseCard(game, me, fromReserved, req.getCardId(), payment);
        finishAction(ctx, err, "PurchaseCardReq", prevTurn);
    }

    /** [11] DiscardTokensReq: 10개 초과 반환(반환 후 정확히 10개). 성공 시 보류된 턴 진행. */
    @GameRoomMapping(value = SplendorProtocol.DiscardTokensReq.class, loadClass = SplendorRoom.class)
    public void onDiscardTokens(IRoomDispatchContext ctx, SplendorProtocol.DiscardTokensReq req) {
        Player me = gateInGameAction(ctx, true, "DiscardTokensReq");
        if (me == null) {
            return;
        }
        Map<Gem, Integer> discard = parseTokens(req.getTokensList());
        int prevTurn = game.turnNumber;
        int err = SplendorEngine.discardTokens(game, me, discard);
        finishAction(ctx, err, "DiscardTokensReq", prevTurn);
    }

    /** [16] RematchReq: 결과 상태에서 룸을 대기실로 초기화(다시 하기). */
    @GameRoomMapping(value = SplendorProtocol.RematchReq.class, loadClass = SplendorRoom.class)
    public void onRematch(IRoomDispatchContext ctx, SplendorProtocol.RematchReq req) {
        SplendorUser user = ctx.getUser();
        if (user == null) {
            return;
        }
        if (state != SplendorProtocol.RoomState.ROOM_RESULT) {
            reject(user, SplendorEngine.ERR_INVALID_STATE, "결과 화면에서만 다시 시작할 수 있습니다.", "RematchReq");
            return;
        }
        // 대기실로 초기화: 게임 폐기·준비 리셋. (같은 방/잔류 인원으로 재시작; 매칭풀 재등록은 하지 않음)
        cancelTurnTimer();
        game = null;
        state = SplendorProtocol.RoomState.ROOM_WAITING;
        for (PlayerSlot slot : players) {
            slot.isReady = false;
        }
        sendToClients(getAllUsersUnsafe(), buildRoomInfo());
    }

    // ────────────────────────────────────────────────────────
    // 내부 헬퍼
    // ────────────────────────────────────────────────────────
    private void reject(SplendorUser requester, int errorCode, String reason, String reqName) {
        SplendorProtocol.ActionRejectedNoti noti = SplendorProtocol.ActionRejectedNoti.newBuilder()
                .setErrorCode(errorCode)
                .setReason(reason)
                .setReqName(reqName)
                .build();
        // 요청자에게만 전송(브로드캐스트 아님).
        sendToClients(List.of(requester), noti);
    }

    private void stopRoomMatch() {
        if (getMatchApi().isRegisteredRoomMatch()) {
            try {
                getMatchApi().updateRoomMatch(new SplendorRoomMatchInfo(getRoomId(), SplendorRoomMatchInfo.STATE_STARTED));
            } catch (NodeNotFoundException | TimeoutException | GameAnvilException e) {
                logger.warn("updateRoomMatch(STARTED) 실패 (roomId: {})", getRoomId(), e);
            }
        }
    }

    private boolean allNonHostReady() {
        for (PlayerSlot p : players) {
            if (!p.isHost && !p.isReady) {
                return false;
            }
        }
        return true;
    }

    private PlayerSlot findSlot(int userId) {
        for (PlayerSlot p : players) {
            if (p.userId == userId) {
                return p;
            }
        }
        return null;
    }

    private void reseat() {
        for (int i = 0; i < players.size(); i++) {
            players.get(i).seat = i;
        }
    }

    private SplendorProtocol.RoomInfoNoti buildRoomInfo() {
        SplendorProtocol.RoomInfoNoti.Builder b = SplendorProtocol.RoomInfoNoti.newBuilder()
                .setRoomId(getRoomId())
                .setRoomCode(roomCode)
                .setIsPublic(!isNamedRoom())
                .setState(state)
                .setHostUserId(hostUserId)
                .setMaxPlayers(MAX_PLAYERS);
        for (PlayerSlot p : players) {
            b.addPlayers(SplendorProtocol.PlayerPublic.newBuilder()
                    .setUserId(p.userId)
                    .setNickname(p.nickname == null ? "" : p.nickname)
                    .setSeat(p.seat)
                    .setIsHost(p.isHost)
                    .setIsReady(p.isReady)
                    .setConn(SplendorProtocol.PlayerConn.CONN_CONNECTED));
        }
        return b.build();
    }

    private SplendorProtocol.GameStartedNoti buildGameStarted() {
        SplendorProtocol.GameStartedNoti.Builder b = SplendorProtocol.GameStartedNoti.newBuilder()
                .setRoomId(getRoomId())
                .setPlayerCount(players.size());
        for (PlayerSlot p : players) {
            b.addSeatOrder(p.userId);
        }
        return b.build();
    }

    // ── 인게임 액션 공통(회차 2) ──

    /** 인게임 액션 게이트: 통과 시 요청자 Player, 실패 시 요청자에게 reject 후 null. */
    private Player gateInGameAction(IRoomDispatchContext ctx, boolean isDiscard, String reqName) {
        SplendorUser user = ctx.getUser();
        if (user == null) {
            return null;
        }
        if (game == null || state != SplendorProtocol.RoomState.ROOM_PLAYING) {
            reject(user, SplendorEngine.ERR_INVALID_STATE, "게임 진행 중이 아닙니다.", reqName);
            return null;
        }
        Player me = game.findByUserId(user.getUserId());
        if (me == null) {
            reject(user, SplendorEngine.ERR_INVALID_STATE, "게임에 참여 중이 아닙니다.", reqName);
            return null;
        }
        if (game.currentPlayer().userId != user.getUserId()) {
            reject(user, SplendorEngine.ERR_NOT_YOUR_TURN, "당신의 턴이 아닙니다.", reqName);
            return null;
        }
        boolean pendingDiscard = game.currentPlayer().mustDiscard;
        if (isDiscard && !pendingDiscard) {
            reject(user, SplendorEngine.ERR_INVALID_STATE, "반환할 초과 토큰이 없습니다.", reqName);
            return null;
        }
        if (!isDiscard && pendingDiscard) {
            reject(user, SplendorEngine.ERR_INVALID_STATE, "초과 토큰을 먼저 반환하세요.", reqName);
            return null;
        }
        return me;
    }

    /** 엔진 결과 처리: 실패면 요청자에게 ActionRejectedNoti, 성공이면 공통 브로드캐스트. */
    private void finishAction(IRoomDispatchContext ctx, int err, String reqName, int prevTurn) {
        if (err != SplendorEngine.OK) {
            reject(ctx.getUser(), err, errorReason(err), reqName);
            return;
        }
        broadcastAfterAction(prevTurn);
    }

    /**
     * 성공한 상태 변화 후 공통 브로드캐스트(핸들러/타이머/드롭 공용).
     * 순서: NobleVisitNoti(있으면 먼저) → 종료면 GameStateNoti+GameOverNoti / 아니면 GameStateNoti(+턴 변화 시 TurnChangedNoti).
     */
    private void broadcastAfterAction(int prevTurn) {
        if (game.pendingNobleVisit != null) {
            GameState.NobleVisit nv = game.pendingNobleVisit;
            game.pendingNobleVisit = null;
            sendToClients(getAllUsersUnsafe(), SplendorProtocol.NobleVisitNoti.newBuilder()
                    .setUserId(nv.userId())
                    .setNobleId(nv.nobleId())
                    .build());
        }
        if (game.gameOver) {
            cancelTurnTimer();
            if (game.reason == null) {
                game.reason = SplendorEngine.REASON_PRESTIGE;
            }
            state = SplendorProtocol.RoomState.ROOM_RESULT;
            sendToClients(getAllUsersUnsafe(), buildGameState());
            sendToClients(getAllUsersUnsafe(), buildGameOver());
            return;
        }
        rescheduleTurnTimer(); // 새 턴(또는 MUST_DISCARD 연장) 타이머 + turnDeadlineEpochMs 갱신
        sendToClients(getAllUsersUnsafe(), buildGameState());
        if (game.turnNumber != prevTurn) {
            sendToClients(getAllUsersUnsafe(), buildTurnChanged());
        }
    }

    /** 턴 타이머 만료 콜백(룸 Fiber 실행). stale 세대는 무시. 현재 플레이어 기본 행동 대행 후 진행. */
    private void onTurnTimeout(long gen) {
        if (gen != timerGen) {
            return; // 이미 재스케줄된 stale 타이머
        }
        if (game == null || game.gameOver || state != SplendorProtocol.RoomState.ROOM_PLAYING) {
            return;
        }
        int prevTurn = game.turnNumber;
        SplendorEngine.timeoutDefault(game, game.currentPlayer());
        broadcastAfterAction(prevTurn);
    }

    private void rescheduleTurnTimer() {
        getTimerApi().tryRemoveTimer(TIMER_TURN);
        long gen = ++timerGen;
        if (game != null) {
            game.turnDeadlineEpochMs = System.currentTimeMillis() + TURN_TIMEOUT_MS;
        }
        getTimerApi().scheduleTimer(TIMER_TURN, TURN_TIMEOUT_MS, TimeUnit.MILLISECONDS, t -> onTurnTimeout(gen));
    }

    private void cancelTurnTimer() {
        getTimerApi().tryRemoveTimer(TIMER_TURN);
        timerGen++; // 진행 중 stale 콜백 무효화
        if (game != null) {
            game.turnDeadlineEpochMs = 0;
        }
    }

    /** 인게임 드롭 처리: 플레이어 dropped 표시·통지, 1명 이하 잔류 시 종료, 드롭 플레이어 턴이면 기본 행동으로 진행. */
    private void handleInGameDrop(int userId) {
        Player p = game.findByUserId(userId);
        if (p == null || p.dropped) {
            return;
        }
        p.dropped = true;
        sendToClients(getAllUsersUnsafe(), buildPlayerConnection(
                userId, SplendorProtocol.PlayerConn.CONN_DROPPED, 0));

        if (SplendorEngine.connectedCount(game) <= 1) {
            game.gameOver = true;
            game.reason = SplendorEngine.REASON_OPPONENTS_LEFT;
            cancelTurnTimer();
            state = SplendorProtocol.RoomState.ROOM_RESULT;
            sendToClients(getAllUsersUnsafe(), buildGameState());
            sendToClients(getAllUsersUnsafe(), buildGameOver());
            return;
        }
        if (game.currentPlayer().userId == userId) {
            // 드롭 플레이어의 턴 → 기본 행동으로 즉시 진행(60초 대기 방지).
            int prevTurn = game.turnNumber;
            SplendorEngine.timeoutDefault(game, game.currentPlayer());
            broadcastAfterAction(prevTurn);
        } else {
            sendToClients(getAllUsersUnsafe(), buildGameState()); // dropped 상태 반영
        }
    }

    /** 클라 표시용 룸 상태: 종료=RESULT, 최종 라운드=FINISHING, 그 외 현재 room.state. */
    private SplendorProtocol.RoomState reportedState() {
        if (game != null && game.gameOver) {
            return SplendorProtocol.RoomState.ROOM_RESULT;
        }
        if (game != null && game.finalRound) {
            return SplendorProtocol.RoomState.ROOM_FINISHING;
        }
        return state;
    }

    private SplendorProtocol.GameOverNoti buildGameOver() {
        SplendorProtocol.GameOverNoti.Builder b = SplendorProtocol.GameOverNoti.newBuilder()
                .setReason(game.reason == null ? SplendorEngine.REASON_PRESTIGE : game.reason);
        for (SplendorEngine.RankEntry e : SplendorEngine.ranking(game)) {
            Player p = e.player();
            b.addRanking(SplendorProtocol.ResultRow.newBuilder()
                    .setUserId(p.userId)
                    .setNickname(p.nickname)
                    .setRank(e.rank())
                    .setPrestige(p.prestige)
                    .setOwnedCards(p.ownedCardCount())
                    .setIsWinner(e.winner()));
        }
        return b.build();
    }

    private SplendorProtocol.PlayerConnectionNoti buildPlayerConnection(int userId, SplendorProtocol.PlayerConn conn, long deadline) {
        return SplendorProtocol.PlayerConnectionNoti.newBuilder()
                .setUserId(userId)
                .setConn(conn)
                .setReconnectDeadlineEpochMs(deadline)
                .build();
    }

    private static String errorReason(int err) {
        return switch (err) {
            case SplendorEngine.ERR_NOT_YOUR_TURN -> "당신의 턴이 아닙니다.";
            case SplendorEngine.ERR_INVALID_TOKEN_SELECTION -> "잘못된 토큰 선택입니다.";
            case SplendorEngine.ERR_TWO_SAME_NOT_ALLOWED -> "같은 색 2개는 더미가 4개 이상일 때만 가능합니다.";
            case SplendorEngine.ERR_BANK_INSUFFICIENT -> "더미에 토큰이 부족합니다.";
            case SplendorEngine.ERR_RESERVE_LIMIT -> "예약은 최대 3장까지 가능합니다.";
            case SplendorEngine.ERR_CARD_NOT_FOUND -> "대상 카드를 찾을 수 없습니다.";
            case SplendorEngine.ERR_CANNOT_AFFORD -> "지불할 자원이 부족합니다.";
            case SplendorEngine.ERR_INVALID_PAYMENT -> "지불 명세가 올바르지 않습니다.";
            case SplendorEngine.ERR_INVALID_DISCARD -> "반환 토큰이 올바르지 않습니다.";
            default -> "요청을 처리할 수 없습니다.";
        };
    }

    // ── GameStateNoti / TurnChangedNoti 빌더 + proto 매핑(회차 2) ──

    /** 전체 브로드캐스트용 스냅샷(마스킹 없음). */
    private SplendorProtocol.GameStateNoti buildGameState() {
        return buildGameState(-1);
    }

    /** 재접속 당사자(viewerId)용 스냅샷: 다른 플레이어의 예약 카드 ID 를 마스킹(개수만 유지). */
    private SplendorProtocol.GameStateNoti buildGameStateFor(int viewerId) {
        return buildGameState(viewerId);
    }

    private SplendorProtocol.GameStateNoti buildGameState(int viewerId) {
        SplendorProtocol.GameStateNoti.Builder b = SplendorProtocol.GameStateNoti.newBuilder()
                .setRoomId(getRoomId())
                .setState(reportedState())
                .setTurnNumber(game.turnNumber)
                .setCurrentTurnUserId(game.currentPlayer().userId)
                .setTurnDeadlineEpochMs(game.turnDeadlineEpochMs)
                .setFinalRound(game.finalRound);
        for (SplendorProtocol.TokenAmount ta : toTokenAmounts(game.bank)) {
            b.addBank(ta);
        }
        for (Card c : game.allBoardCards()) {
            b.addBoardCards(buildCardView(c));
        }
        for (int t : GameState.TIERS) {
            b.addDeckCounts(game.drawPiles.get(t).size());
        }
        for (Noble n : game.nobles) {
            b.addNobles(buildNobleView(n));
        }
        for (Player p : game.players) {
            b.addPlayers(buildPlayerPublic(p, viewerId));
        }
        return b.build();
    }

    private SplendorProtocol.TurnChangedNoti buildTurnChanged() {
        return SplendorProtocol.TurnChangedNoti.newBuilder()
                .setTurnNumber(game.turnNumber)
                .setCurrentTurnUserId(game.currentPlayer().userId)
                .setTurnDeadlineEpochMs(game.turnDeadlineEpochMs)
                .setFinalRound(game.finalRound)
                .build();
    }

    /** viewerId=-1 이면 마스킹 없음(전체 브로드캐스트). viewerId 지정 시 타 플레이어의 예약 카드 ID 를 0 으로 마스킹(개수만 유지). */
    private SplendorProtocol.PlayerPublic buildPlayerPublic(Player p, int viewerId) {
        SplendorProtocol.PlayerPublic.Builder b = SplendorProtocol.PlayerPublic.newBuilder()
                .setUserId(p.userId)
                .setNickname(p.nickname)
                .setSeat(p.seat)
                .setIsHost(p.isHost)
                .setIsReady(true)   // 인게임에서는 준비 개념 없음(표시상 true)
                .setConn(p.dropped ? SplendorProtocol.PlayerConn.CONN_DROPPED : SplendorProtocol.PlayerConn.CONN_CONNECTED)
                .setPrestige(p.prestige)
                .setMustDiscard(p.mustDiscard);
        for (SplendorProtocol.TokenAmount ta : toTokenAmounts(p.tokens)) {
            b.addTokens(ta);
        }
        for (SplendorProtocol.TokenAmount ta : toTokenAmounts(p.bonuses)) {
            b.addBonuses(ta);
        }
        for (Card c : p.ownedCards) {
            b.addOwnedCardIds(c.cardId());
        }
        boolean mask = viewerId != -1 && p.userId != viewerId;
        for (Card c : p.reservedCards) {
            b.addReservedCardIds(mask ? 0 : c.cardId()); // 마스킹: 0(개수만 노출)
        }
        for (int id : p.nobleIds) {
            b.addNobleIds(id);
        }
        return b.build();
    }

    private SplendorProtocol.CardView buildCardView(Card c) {
        SplendorProtocol.CardView.Builder b = SplendorProtocol.CardView.newBuilder()
                .setCardId(c.cardId())
                .setTier(tierToProto(c.tier()))
                .setBonus(toProto(c.bonus()))
                .setPrestige(c.prestige());
        for (SplendorProtocol.TokenAmount ta : toTokenAmounts(c.cost())) {
            b.addCost(ta);
        }
        return b.build();
    }

    private SplendorProtocol.NobleView buildNobleView(Noble n) {
        SplendorProtocol.NobleView.Builder b = SplendorProtocol.NobleView.newBuilder()
                .setNobleId(n.nobleId())
                .setPrestige(n.prestige());
        for (SplendorProtocol.TokenAmount ta : toTokenAmounts(n.requirement())) {
            b.addRequirement(ta);
        }
        return b.build();
    }

    private static Map<Gem, Integer> parseTokens(List<SplendorProtocol.TokenAmount> list) {
        Map<Gem, Integer> m = new EnumMap<>(Gem.class);
        for (SplendorProtocol.TokenAmount ta : list) {
            Gem g = fromProto(ta.getColor());
            if (g != null && ta.getAmount() != 0) {
                m.merge(g, ta.getAmount(), Integer::sum);
            }
        }
        return m;
    }

    private static List<SplendorProtocol.TokenAmount> toTokenAmounts(Map<Gem, Integer> map) {
        List<SplendorProtocol.TokenAmount> out = new ArrayList<>();
        for (Map.Entry<Gem, Integer> e : map.entrySet()) {
            if (e.getValue() != null && e.getValue() > 0) {
                out.add(SplendorProtocol.TokenAmount.newBuilder()
                        .setColor(toProto(e.getKey()))
                        .setAmount(e.getValue())
                        .build());
            }
        }
        return out;
    }

    private static SplendorProtocol.GemColor toProto(Gem g) {
        return switch (g) {
            case EMERALD -> SplendorProtocol.GemColor.EMERALD;
            case SAPPHIRE -> SplendorProtocol.GemColor.SAPPHIRE;
            case RUBY -> SplendorProtocol.GemColor.RUBY;
            case DIAMOND -> SplendorProtocol.GemColor.DIAMOND;
            case ONYX -> SplendorProtocol.GemColor.ONYX;
            case GOLD -> SplendorProtocol.GemColor.GOLD;
        };
    }

    private static Gem fromProto(SplendorProtocol.GemColor c) {
        return switch (c) {
            case EMERALD -> Gem.EMERALD;
            case SAPPHIRE -> Gem.SAPPHIRE;
            case RUBY -> Gem.RUBY;
            case DIAMOND -> Gem.DIAMOND;
            case ONYX -> Gem.ONYX;
            case GOLD -> Gem.GOLD;
            default -> null; // GEM_UNKNOWN / UNRECOGNIZED
        };
    }

    private static SplendorProtocol.Tier tierToProto(int t) {
        return switch (t) {
            case 1 -> SplendorProtocol.Tier.TIER_1;
            case 2 -> SplendorProtocol.Tier.TIER_2;
            case 3 -> SplendorProtocol.Tier.TIER_3;
            default -> SplendorProtocol.Tier.TIER_UNKNOWN;
        };
    }

    private static int tierToInt(SplendorProtocol.Tier t) {
        return switch (t) {
            case TIER_1 -> 1;
            case TIER_2 -> 2;
            case TIER_3 -> 3;
            default -> 0;
        };
    }

    private static String sanitizeNickname(String nickname) {
        if (nickname == null) {
            return "";
        }
        String trimmed = nickname.strip();
        return trimmed.length() > 16 ? trimmed.substring(0, 16) : trimmed;
    }

    /** roomId 로부터 6자 대문자+숫자 표시용 코드 생성(비공개 방은 클라가 입력한 코드를 UI 에 사용). */
    private static String makeRoomCode(int roomId) {
        String s = Integer.toString(Math.abs(roomId), 36).toUpperCase();
        if (s.length() > 6) {
            s = s.substring(s.length() - 6);
        }
        return "000000".substring(s.length()) + s;
    }

    /** 좌석 순서를 보존하는 대기실 플레이어 슬롯. */
    private static final class PlayerSlot {
        final int userId;
        int seat;
        boolean isHost;
        boolean isReady;
        String nickname;

        PlayerSlot(int userId, int seat, boolean isHost, boolean isReady, String nickname) {
            this.userId = userId;
            this.seat = seat;
            this.isHost = isHost;
            this.isReady = isReady;
            this.nickname = (nickname == null) ? "" : nickname;
        }
    }
}
