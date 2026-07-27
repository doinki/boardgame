package com.nhn.boardgame.splendor.match;

import com.google.protobuf.ByteString;
import com.nhn.gameanvil.node.match.roommatch.AbstractRoomMatchInfo;

import java.nio.ByteBuffer;

/**
 * 매칭풀에 등록되는 공개 방 한 개의 스냅샷.
 *
 * <p>DEFAULT 단일 카테고리(정원 4). state 는 매칭 가능 여부 판정용으로
 * {@link #STATE_WAITING}(대기실) 이면 매칭 대상, 그 외(시작 이후) 이면 제외한다.
 * serialize()/deserialize 는 (roomId, state) 를 8바이트로 대칭 직렬화한다.
 */
public class SplendorRoomMatchInfo extends AbstractRoomMatchInfo {

    public static final int MAX_PLAYERS = 4;
    public static final int STATE_WAITING = 0;   // 대기실 — 매칭 대상
    public static final int STATE_STARTED = 1;   // 게임 시작 이후 — 매칭 제외

    private final int state;

    public SplendorRoomMatchInfo(int roomId, int state) {
        super(roomId, MAX_PLAYERS); // USER_CATEGORY_DEFAULT 슬롯 자동 초기화
        this.state = state;
    }

    public int getState() {
        return state;
    }

    @Override
    public ByteString serialize() {
        ByteBuffer buf = ByteBuffer.allocate(8);
        buf.putInt(getRoomId());
        buf.putInt(state);
        return ByteString.copyFrom(buf.array());
    }

    /** SplendorRoomMatchMaker.deserializeRoomMatchInfo 와 짝을 이루는 역직렬화. */
    public static SplendorRoomMatchInfo deserialize(ByteString byteString) {
        ByteBuffer buf = ByteBuffer.wrap(byteString.toByteArray());
        int roomId = buf.getInt();
        int state = buf.getInt();
        return new SplendorRoomMatchInfo(roomId, state);
    }
}
