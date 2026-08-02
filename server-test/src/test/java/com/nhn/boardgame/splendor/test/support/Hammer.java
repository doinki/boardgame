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
    /** teardown 에서 명시적으로 퇴장·로그아웃시킬 유저들(발급 순). */
    private final List<TestUser> users = Collections.synchronizedList(new ArrayList<>());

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
        TestUser u = new TestUser(cfg, conn);
        users.add(u);
        return u;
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
        users.add(u);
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

    /**
     * <b>브라우저 F5 경로</b>: 옛 커넥션을 <b>닫지 않은 채</b> 같은 자격증명으로 새 커넥션을 열어 로그인한다.
     *
     * <p>{@link #reconnect(TestUser)} 와의 차이는 <b>호출자가 소켓을 먼저 닫는지</b> 하나뿐이지만 서버가 타는
     * 경로는 완전히 다르다. 소켓을 닫고 서버가 연결 해제를 처리한 뒤 재로그인하면 룸 재진입
     * ({@code onRejoinRoom}) 이 일어나지만, 옛 연결이 아직 살아 있는 상태에서 새 로그인이 도착하면
     * 유저는 이미 룸에 들어가 있으므로 룸 재진입이 발생하지 않는다. 브라우저 새로고침과
     * "같은 브라우저의 두 번째 탭"이 모두 이 경로를 탄다.
     *
     * <p>스냅샷은 login 처리 중 push 되므로 구독은 <b>login 전에</b> 끝내야 유실이 없다.
     *
     * @param preSubscribe login 전에 구독해 둘 Noti 디스크립터들
     */
    public TestUser reloginOnNewConnection(TestUser old, com.google.protobuf.Descriptors.Descriptor... preSubscribe)
            throws Exception {
        GameAnvilConnector conn = new GameAnvilConnector();
        connectors.add(conn);
        TestUser u = new TestUser(cfg, conn, old.accountId(), old.password(), old.deviceId());
        users.add(u);
        if (!u.connectAuth().isSuccess()) {
            throw new IllegalStateException("재로그인 connect/auth 실패");
        }
        u.createUser();
        for (com.google.protobuf.Descriptors.Descriptor d : preSubscribe) {
            u.subscribe(d);
        }
        com.nhn.gamehammer.common.Result<com.nhn.gamehammer.defines.LoginResult> res = u.doLogin();
        if (!res.isSuccess()) {
            throw new IllegalStateException("재로그인 login 실패");
        }
        u.rememberLoginResult(res.value());
        return u;
    }

    /**
     * 소켓을 닫기 <b>전에</b> 명시적으로 룸 퇴장·로그아웃시킨다.
     *
     * <p>소켓만 닫으면 서버가 {@code userTimeout}(60s) 동안 유저를 잔류시켜 방이 살아 있고, 공개 방은
     * 그동안 <b>매칭 풀에 WAITING 으로 남는다</b> → 다음 run 의 빠른매칭이 그 방에 매칭돼 오염된다.
     * 명시적 정리로 방이 즉시 소멸해 스위트를 같은 서버에 연속 실행해도 안전해진다.
     * 자세한 실측은 {@code .gameanvil/docs/audit/session-takeover-measurement.md} §8 참조.
     */
    @Override
    public void close() {
        synchronized (users) {
            for (TestUser u : users) {
                u.releaseQuietly();
            }
            users.clear();
        }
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
