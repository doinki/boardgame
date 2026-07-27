package com.nhn.boardgame.splendor.match;

import com.google.protobuf.ByteString;
import com.nhn.gameanvil.node.match.roommatch.AbstractRoomMatchForm;

/**
 * 빠른 매칭(matchRoom) 신청 폼.
 *
 * <p>회차 1 은 추가 매칭 조건이 없다. 인자 없는 생성자(super()) 로 matchingUserCategory 가
 * USER_CATEGORY_DEFAULT("DEFAULT") 로 설정된다(클라 matchingUserCategory="" 와 대응).
 * serialize() 는 담을 필드가 없으므로 EMPTY 를 반환하고,
 * SplendorRoomMatchMaker.deserializeRoomMatchForm 이 기본 인스턴스를 복원한다.
 */
public class SplendorRoomMatchForm extends AbstractRoomMatchForm {

    public SplendorRoomMatchForm() {
        super(); // DEFAULT 카테고리
    }

    @Override
    public ByteString serialize() {
        return ByteString.EMPTY;
    }
}
