package com.nhn.boardgame.splendor.match;

import com.google.protobuf.ByteString;
import com.nhn.boardgame.splendor.room.SplendorRoom;
import com.nhn.gameanvil.game.GameAnvilRoomMatchMaker;
import com.nhn.gameanvil.node.match.AbstractRoomMatchMaker;

/**
 * 빠른 매칭(matchRoom, matchingGroup="SplendorPublic") 처리.
 *
 * <p>@GameAnvilRoomMatchMaker 는 loadClass 만 가지며, gameServiceName/gameType 은
 * SplendorRoom 의 @GameAnvilRoom 으로부터 위임받는다(직접 지정 시 컴파일 에러).
 *
 * <p>onMatch: 대기실(STATE_WAITING) 이고 빈 슬롯이 있는 방이면 즉시 배정(true).
 * 매칭 실패 시 클라의 isCreateRoomIfNotJoinRoom=true 옵션에 의해 새 방이 생성된다
 * (→ SplendorRoom.onCreateRoom 에서 registerRoomMatch).
 */
@GameAnvilRoomMatchMaker(loadClass = SplendorRoom.class)
public class SplendorRoomMatchMaker extends AbstractRoomMatchMaker<SplendorRoomMatchForm, SplendorRoomMatchInfo> {

    @Override
    public boolean onMatch(SplendorRoomMatchForm form, SplendorRoomMatchInfo info) {
        if (info.getState() != SplendorRoomMatchInfo.STATE_WAITING) {
            return false; // 시작된 방은 제외
        }
        int count = getUserCount(info.getRoomId());
        if (count == GET_USER_COUNT_FAILED) {
            return false; // 풀에서 사라졌거나 조회 실패
        }
        return count < SplendorRoomMatchInfo.MAX_PLAYERS; // 빈 자리 있으면 배정
    }

    @Override
    public int compare(SplendorRoomMatchInfo o1, SplendorRoomMatchInfo o2) {
        // 유저 수가 많은(더 빨리 찰) 방을 우선 탐색 — 내림차순 정렬.
        int c1 = getUserCount(o1.getRoomId());
        int c2 = getUserCount(o2.getRoomId());
        return Integer.compare(c2, c1);
    }

    @Override
    public SplendorRoomMatchInfo deserializeRoomMatchInfo(ByteString byteString) {
        return SplendorRoomMatchInfo.deserialize(byteString);
    }

    @Override
    public SplendorRoomMatchForm deserializeRoomMatchForm(ByteString byteString) {
        return new SplendorRoomMatchForm();
    }
}
