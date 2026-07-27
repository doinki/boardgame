package com.nhn.boardgame.splendor;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol;
import com.nhn.gameanvil.GameAnvilServer;
import com.nhn.gameanvil.common.GameAnvilApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@GameAnvilApplication
public class Main {
    public static void main(String[] args) {
        // ⛔ addProtocol(...) 호출은 run() 이전 필수 — 누락 시 클라이언트가 보낸 모든 custom message 가
        // InvalidProtocol 로 거부 또는 silent drop. run() 내부의 makeArrayForDescriptor() 가 lookup
        // 배열을 굳혀버리므로 그 이후 등록은 효과가 없다.
        // 참조: recipe.server.application-entry-point Step 3
        GameAnvilServer.getInstance().addProtocol(SplendorProtocol.class);
        GameAnvilServer.getInstance().run(Main.class, args);
    }
}
