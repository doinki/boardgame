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
        // 회차 3: isRelogined && isJoinedRoom 이면 스냅샷 재전송. 회차 1 은 처리 없음.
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

    // ── 재접속 스냅샷(회차 3) ──
    @Override
    public void onSnapshot(IPayload payload, IPayload outPayload) {
        // 회차 3: 진행 중 게임 상태를 outPayload 로 재전송.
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
