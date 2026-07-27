package com.nhn.boardgame.splendor.test.support;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol.ActionRejectedNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameOverNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStartedNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.GameStateNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.NobleVisitNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerConnectionNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.RoomInfoNoti;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.TurnChangedNoti;
import com.nhn.gamehammer.packet.Packet;

/**
 * 서버 push Noti({@link Packet})를 커스텀 proto 메시지로 파싱하는 헬퍼.
 *
 * <p>GameHammer V2 는 커스텀 Noti 를 요청-응답 reply 가 아니라
 * {@code GameAnvilConnector.setPacketListener(descriptor, Consumer<Packet>)} 로 수신하며,
 * {@link Packet#toProtoBufferMessage(com.google.protobuf.Parser)} 로 proto 파싱한다.
 */
public final class Notis {

    private Notis() {
    }

    public static RoomInfoNoti roomInfo(Packet p) {
        return p.toProtoBufferMessage(RoomInfoNoti.parser());
    }

    public static GameStartedNoti gameStarted(Packet p) {
        return p.toProtoBufferMessage(GameStartedNoti.parser());
    }

    public static ActionRejectedNoti actionRejected(Packet p) {
        return p.toProtoBufferMessage(ActionRejectedNoti.parser());
    }

    public static GameStateNoti gameState(Packet p) {
        return p.toProtoBufferMessage(GameStateNoti.parser());
    }

    public static TurnChangedNoti turnChanged(Packet p) {
        return p.toProtoBufferMessage(TurnChangedNoti.parser());
    }

    public static GameOverNoti gameOver(Packet p) {
        return p.toProtoBufferMessage(GameOverNoti.parser());
    }

    public static PlayerConnectionNoti playerConnection(Packet p) {
        return p.toProtoBufferMessage(PlayerConnectionNoti.parser());
    }

    public static NobleVisitNoti nobleVisit(Packet p) {
        return p.toProtoBufferMessage(NobleVisitNoti.parser());
    }
}
