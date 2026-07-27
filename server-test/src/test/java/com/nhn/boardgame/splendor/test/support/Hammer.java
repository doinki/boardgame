package com.nhn.boardgame.splendor.test.support;

import com.nhn.boardgame.splendor.protocol.SplendorProtocol;
import com.nhn.gamehammer.GameAnvilConnector;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * GameHammer V2 커넥터를 발급/정리한다.
 *
 * <p>V2 에서는 {@code GameAnvilConnector.registerProtocol(...)} 로 proto 디스크립터를 전역 등록하고
 * ({@code static}) 커넥터마다 {@code connectAndAuthentication → createUser(serviceName, subId) → login}
 * 을 블로킹으로 수행한다. serviceName/serviceId/userType/channelId/matchingGroup 은 서버
 * {@code GameAnvilConfig.json}·기획 constants.md 와 글자 그대로 일치해야 한다.
 */
public final class Hammer implements AutoCloseable {

    private static volatile boolean protocolRegistered = false;

    private final TestConfig cfg;
    private final List<GameAnvilConnector> connectors = Collections.synchronizedList(new ArrayList<>());

    private Hammer(TestConfig cfg) {
        this.cfg = cfg;
    }

    public static Hammer create(TestConfig cfg) {
        ensureProtocolRegistered();
        GameAnvilConnector.setRequestTimeoutMillis(cfg.packetTimeoutSeconds * 1000);
        return new Hammer(cfg);
    }

    private static synchronized void ensureProtocolRegistered() {
        if (!protocolRegistered) {
            GameAnvilConnector.registerProtocol(SplendorProtocol.getDescriptor());
            protocolRegistered = true;
        }
    }

    /** 새 커넥터를 발급해 로그인 전 상태의 {@link TestUser} 로 감싼다. */
    public TestUser newUser() {
        GameAnvilConnector conn = new GameAnvilConnector();
        connectors.add(conn);
        return new TestUser(cfg, conn);
    }

    /** connectAndAuthentication→login 까지 마친 유저. */
    public TestUser newLoggedInUser() {
        return newUser().bootstrap();
    }

    /**
     * 기존 유저의 자격증명으로 새 커넥터를 열어 재로그인(relogin) → 서버 onRejoinRoom 유발(재접속).
     * 재접속 스냅샷(GameStateNoti)은 login 처리 중 push 되므로 <b>login 전에 구독</b>해 유실을 막는다.
     */
    public TestUser reconnect(TestUser old) throws Exception {
        GameAnvilConnector conn = new GameAnvilConnector();
        connectors.add(conn);
        TestUser u = new TestUser(cfg, conn, old.accountId(), old.password(), old.deviceId());
        if (!u.connectAuth().isSuccess()) {
            throw new IllegalStateException("재접속 connect/auth 실패");
        }
        u.createUser();
        u.subscribe(SplendorProtocol.GameStateNoti.getDescriptor());
        if (!u.doLogin().isSuccess()) {
            throw new IllegalStateException("재접속 login 실패");
        }
        return u;
    }

    @Override
    public void close() {
        synchronized (connectors) {
            for (GameAnvilConnector c : connectors) {
                try {
                    c.close();
                } catch (RuntimeException ignore) {
                    // teardown best-effort
                }
            }
            connectors.clear();
        }
    }
}
