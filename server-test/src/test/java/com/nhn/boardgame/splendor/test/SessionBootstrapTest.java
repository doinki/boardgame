package com.nhn.boardgame.splendor.test;

import com.nhn.boardgame.splendor.test.support.HammerTestBase;
import com.nhn.boardgame.splendor.test.support.TestUser;
import com.nhn.gamehammer.common.Result;
import com.nhn.gamehammer.defines.AuthenticationResult;
import com.nhn.gamehammer.defines.LoginResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * TC1 — 세션 부트스트랩. connect+authentication→login(게스트) 정상 경로.
 * 근거: game-flow.md(세션 라이프사이클), contract/messages.md(내장 오퍼레이션).
 *
 * <p>회차 1 서버 onLogin 은 게스트를 무조건 성공시키므로(별도 인증 없음) 로그인 실패 대표 케이스는
 * 존재하지 않는다. 실패 코드 검증은 회차 2+에서 인증 도입 시 추가.
 */
class SessionBootstrapTest extends HammerTestBase {

    @Test
    @DisplayName("connect+authentication·login(게스트) 성공")
    void connect_authenticate_login_succeeds() {
        TestUser u = hammer.newUser();

        Result<AuthenticationResult> auth = u.connectAuth();
        assertTrue(auth.isSuccess(), "connect+authentication 성공: " + auth);

        Result<LoginResult> login = u.login();
        assertTrue(login.isSuccess(), "login 성공: " + login);

        LoginResult lr = login.value();
        assertTrue(lr.getUserId() > 0, "userId 부여");
        assertFalse(lr.isRelogined(), "신규 로그인(재로그인 아님)");
        assertEquals(cfg.userType, lr.getUserType(), "userType 일치");
        assertEquals(cfg.serviceId, lr.getServiceId(), "serviceId 일치");
        assertEquals(cfg.channelId, lr.getChannelId(), "channelId 일치");
    }
}
