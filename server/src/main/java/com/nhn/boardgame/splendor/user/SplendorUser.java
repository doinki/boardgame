package com.nhn.boardgame.splendor.user;

import com.nhn.boardgame.splendor.match.SplendorRoomMatchForm;
import com.nhn.gameanvil.exceptions.GameAnvilException;
import com.nhn.gameanvil.exceptions.NodeNotFoundException;
import com.nhn.gameanvil.game.GameAnvilUser;
import com.nhn.gameanvil.node.game.BaseGameUser;
import com.nhn.gameanvil.node.game.data.MatchCancelReason;
import com.nhn.gameanvil.node.game.data.MatchRoomFailCode;
import com.nhn.gameanvil.node.game.data.MatchUserFailCode;
import com.nhn.gameanvil.node.game.data.RoomMatchResult;
import com.nhn.gameanvil.packet.IPayload;
import com.nhn.gameanvil.serializer.IReadOnlyTransferPack;
import com.nhn.gameanvil.serializer.ITimerHandlerTransferPack;
import com.nhn.gameanvil.serializer.ITransferPack;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.concurrent.TimeoutException;

/**
 * SplendorGame 서비스의 게임 유저(게스트).
 *
 * <p>설계: 단일 user-type("SplendorUser") + role 필드(LOBBY/TABLE). 로비/대기실을 서브클래스로
 * 나누지 않아 매칭 결과 룸 콜백의 user 캐스팅이 깨지지 않는다(cross-user-type-room-cast 회피).
 *
 * <p>회차 1 은 로그인 성공/룸 매칭 위임/닉네임 보관만 담당한다. 재접속 스냅샷·드롭 처리는 회차 3.
 */
@GameAnvilUser(gameServiceName = "SplendorGame", gameType = "SplendorUser")
public class SplendorUser extends BaseGameUser {

    private static final Logger logger = LoggerFactory.getLogger(SplendorUser.class);

    public enum Role { LOBBY, TABLE }

    private Role role = Role.LOBBY;
    private String nickname = "";

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = (nickname == null) ? "" : nickname;
    }

    // ── 로그인/세션 ──
    @Override
    public boolean onLogin(IPayload payload, IPayload sessionPayload, IPayload outPayload) {
        // 게스트: 별도 인증 없이 성공. 닉네임은 룸 입장 후 EnterRoomReq 로 등록한다.
        this.role = Role.LOBBY;
        return true;
    }

    @Override
    public void onAfterLogin(boolean isRelogined) {
        // 의도적으로 비어 있다. "미구현"이 아니다 — 여기서 할 일이 없음이 실측으로 확인됐다.
        //
        // 재로그인(isRelogined=true) 시 엔진이 유저를 원래 룸으로 자동 재진입시키고
        // SplendorRoom.onRejoinRoom 을 호출하며, 스냅샷(GameStateNoti/TurnChangedNoti 또는
        // RoomInfoNoti)은 거기서 전송된다. 옛 커넥션이 아직 살아 있는 경우(브라우저 F5)에도
        // 동일하게 호출된다 — close 없음 / close+0ms / 50ms / 700ms 전부 정상 수신 실측.
        //
        // 여기서 스냅샷을 보내려 해도 불가에 가깝다: BaseGameUser self 라이프사이클 콜백에는
        // dispatch context 가 없어 룸 객체에 접근할 수 없다(getRoomId()/isJoinedRoom() 만 가능,
        // KB recipe.server.base-game-user-room-access). 비표준 룸참조 주입 + 룸 Fiber 복귀
        // (runOnNextMsgLoop) 를 동원해야 하고, 그렇게 해도 얻는 것은 중복 push 뿐이다.
        //
        // 상세 측정·KB 근거·재현 절차: .gameanvil/docs/audit/session-takeover-measurement.md
        // 회귀 가드: server-test 의 SessionTakeoverTest (characterization guard).
    }

    @Override
    public boolean onReLogin(IPayload payload, IPayload sessionPayload, IPayload outPayload) {
        // 유저 객체가 노드에 잔류 중 재접속. 허용.
        return true;
    }

    @Override
    public void onDisconnect() {
        // 유저 객체는 userTimeout 동안 노드에 잔류. 회차 1 은 상태 정리 없음.
    }

    @Override
    public boolean canLogout() {
        return true;
    }

    @Override
    public void onLogout(IPayload payload, IPayload outPayload) {
    }

    @Override
    public void onAfterLeaveRoom() {
        // 룸을 떠났으므로 로비 상태로 복귀.
        this.role = Role.LOBBY;
    }

    // ── 중복 로그인 처리 ──
    @Override
    public boolean onLoginByOtherDevice(String newDeviceId, IPayload outPayloadForKickUser) {
        return true; // 새 접속 허용(기존 세션 정리)
    }

    @Override
    public boolean onLoginByOtherUserType(String userType, IPayload outPayload) {
        return true;
    }

    @Override
    public void onLoginByOtherConnection(IPayload outPayload) {
        // 의도적으로 비어 있다. 여기서 중복 로그인 통보를 만들 필요가 없다.
        //
        // 엔진이 밀려나는 세션에 _ForceCloseSessionNoti(FORCE_CLOSE_BY_NEW_CONNECTION) 를
        // 네이티브로 보내고, TS 커넥터가 SESSION_CLOSE_BY_NEW_CONNECTION(2040) 으로 노출한다.
        // 클라는 onSessionClose(user, resultCode, payload) 에서 그 코드를 받아 분기하면 된다.
        // → 서버·proto 변경 불필요.
        //
        // 참고: localStorage+uuid("브라우저당 한 계정") 정책에서는 같은 브라우저의 두 탭이
        // deviceId 가 같아 onLoginByOtherDevice 가 아니라 이 훅 경로를 탄다.
        // 근거: .gameanvil/docs/audit/session-takeover-measurement.md §7
    }

    // ── 룸 매치메이킹(빠른 매칭) ──
    @Override
    public RoomMatchResult onMatchRoom(String roomType, String matchingGroup, String matchingUserCategory, IPayload payload) {
        // 매치 노드의 SplendorRoomMatchMaker 에 위임. 매칭 실패(방 없음) 시 실패 결과를 반환하면
        // 클라의 isCreateRoomIfNotJoinRoom=true 옵션에 따라 엔진이 새 방(onCreateRoom)을 생성한다.
        try {
            return matchRoom(matchingGroup, roomType, new SplendorRoomMatchForm());
        } catch (NodeNotFoundException | TimeoutException | GameAnvilException e) {
            logger.warn("onMatchRoom 실패 (userId: {}) — 방 생성 경로로 폴백", getUserId(), e);
            return RoomMatchResult.MATCH_ROOM_FAIL_MATCHED_ROOM_NOT_FOUND;
        }
    }

    @Override
    public void onMatchRoomFail(MatchRoomFailCode matchRoomFailCode) {
        logger.info("룸 매칭 실패 (userId: {}): {}", getUserId(), matchRoomFailCode);
    }

    // ── 유저 매치메이킹(회차 1 미사용) ──
    @Override
    public boolean onMatchUser(String roomType, String matchingGroup, IPayload payload, IPayload outPayload) {
        return false; // 스플렌더는 room-matchmaking 만 사용
    }

    @Override
    public void onMatchUserFail(MatchUserFailCode matchUserFailCode) {
    }

    @Override
    public void onMatchUserCancel(MatchCancelReason reason) {
    }

    // ── 노드 간 전송(회차 1 단일 노드: 상태 보존만) ──
    @Override
    public void onTransferOut(ITransferPack transferPack) {
        transferPack.put("role", role.ordinal());
        transferPack.put("nickname", nickname);
    }

    @Override
    public void onTransferIn(IReadOnlyTransferPack transferPack, ITimerHandlerTransferPack timerHandlerTransferPack) {
        this.role = Role.values()[transferPack.getToInt("role")];
        String nick = transferPack.getToString("nickname");
        this.nickname = (nick == null) ? "" : nick;
        // 회차 1: 재등록할 유저 타이머 없음.
    }

    @Override
    public void onAfterTransferIn() {
    }

    // ── 스냅샷 요청 훅 (이 게임은 사용하지 않는다) ──
    @Override
    public void onSnapshot(IPayload payload, IPayload outPayload) {
        // 의도적으로 비어 있다. "미구현"이 아니다.
        //
        // 이 훅은 클라가 snapshot 을 명시적으로 요청할 때만 호출된다. 이 게임의 클라는 그 경로를
        // 쓰지 않는다 — 재접속 복원은 전부 SplendorRoom.onRejoinRoom 이 담당하며, 엔진이 재로그인
        // 시 유저를 원래 룸으로 재진입시키면서 거기서 스냅샷을 push 한다(실측 확인).
        //
        // ⚠️ 이 훅 이름과 위치 때문에 "재접속 스냅샷 구현 누락"으로 오독하기 쉽다. 실제로 같은
        // 부류의 오독이 발생해 틀린 근본 원인이 확정된 전례가 있다(2026-08-02).
        // 근거·재현 절차: .gameanvil/docs/audit/session-takeover-measurement.md
    }

    // ── 채널 이동(회차 1 미사용) ──
    @Override
    public boolean canMoveOutChannel(String destinationChannelId, IPayload payload, IPayload errorPayload) {
        return true;
    }

    @Override
    public void onMoveOutChannel(String destinationChannelId, IPayload outPayload) {
    }

    @Override
    public void onAfterMoveOutChannel() {
    }

    @Override
    public void onMoveInChannel(String sourceChannelId, IPayload payload, IPayload outPayload) {
    }

    // ── SafePause ──
    @Override
    public boolean canTransfer() {
        return true;
    }

    @Override
    public void onPause() {
    }

    @Override
    public void onResume() {
    }
}
