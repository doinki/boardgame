package com.nhn.boardgame.splendor.node;

import com.nhn.gameanvil.game.GameAnvilGameNode;
import com.nhn.gameanvil.node.game.BaseGameNode;
import com.nhn.gameanvil.node.game.ChannelUpdateType;
import com.nhn.gameanvil.node.game.data.IChannelRoomInfo;
import com.nhn.gameanvil.node.game.data.IChannelUserInfo;
import com.nhn.gameanvil.packet.IPayload;

/**
 * SplendorGame 서비스의 게임 노드.
 *
 * <p>@GameAnvilGameNode 는 gameServiceName 만 가진다(노드는 타입 구분 없음).
 * 이 어노테이션이 없으면 DefaultGameNode 가 silent fallback 등록되어 콜백이 no-op 이 된다.
 *
 * <p>회차 1: 채널을 사용하지 않으므로(channelIDs=[[""]]) 채널 콜백은 전부 빈 본문.
 * 라이프사이클 콜백도 초기화할 노드 상태가 없어 빈 본문(핸들러 등록은 어노테이션 스캔이 담당).
 */
@GameAnvilGameNode(gameServiceName = "SplendorGame")
public class SplendorGameNode extends BaseGameNode {

    // ── INodeEventListener 라이프사이클 ──
    @Override
    public void onInit() {
    }

    @Override
    public void onPrepare() {
    }

    @Override
    public void onReady() {
    }

    @Override
    public void onPause(IPayload payload) {
    }

    @Override
    public void onResume(IPayload payload) {
    }

    @Override
    public void onShuttingdown() {
    }

    // ── 채널 동기화 콜백(회차 1 미사용) ──
    @Override
    public void onChannelUserInfoUpdate(ChannelUpdateType type, IChannelUserInfo channelUserInfo, int userId, String accountId) {
    }

    @Override
    public void onChannelRoomInfoUpdate(ChannelUpdateType type, IChannelRoomInfo channelRoomInfo, int roomId) {
    }

    @Override
    public void onChannelInfo(IPayload outPayload) {
    }
}
