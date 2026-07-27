package com.nhn.boardgame.splendor.test.support;

import java.io.InputStream;
import java.util.Properties;

/**
 * 서버 endpoint·서비스 식별자·테스트 파라미터. {@code test-config.properties}(classpath)에서 로드하고
 * {@code -Dsplendor.test.<key>} System property 로 override 한다.
 *
 * <p>값은 서버 {@code GameAnvilConfig.json}·기획 {@code contract/constants.md} 와 글자 그대로 일치해야 한다
 * (serviceName/userType/roomType/channelId/matchingGroup 불일치 시 로그인·입장·매칭이 조용히 실패).
 */
public final class TestConfig {

    public final String host;
    public final int port;
    public final int serviceId;
    public final String serviceName;
    public final String userType;
    public final String roomType;
    public final String channelId;
    public final String matchingGroup;
    public final String matchingUserCategory;
    public final int subId;
    public final int packetTimeoutSeconds;
    public final int notiTimeoutSeconds;

    private TestConfig(Properties p) {
        this.host = get(p, "host", "127.0.0.1");
        this.port = Integer.parseInt(get(p, "port", "18200"));
        this.serviceId = Integer.parseInt(get(p, "serviceId", "1"));
        this.serviceName = get(p, "serviceName", "SplendorGame");
        this.userType = get(p, "userType", "SplendorUser");
        this.roomType = get(p, "roomType", "SplendorRoom");
        this.channelId = get(p, "channelId", "");
        this.matchingGroup = get(p, "matchingGroup", "SplendorPublic");
        this.matchingUserCategory = get(p, "matchingUserCategory", "");
        this.subId = Integer.parseInt(get(p, "subId", "1"));
        this.packetTimeoutSeconds = Integer.parseInt(get(p, "packetTimeoutSeconds", "10"));
        this.notiTimeoutSeconds = Integer.parseInt(get(p, "notiTimeoutSeconds", "5"));
    }

    /** classpath 의 test-config.properties 로드(없으면 기본값). System property 가 최우선. */
    public static TestConfig load() {
        Properties p = new Properties();
        try (InputStream in = TestConfig.class.getResourceAsStream("/test-config.properties")) {
            if (in != null) {
                p.load(in);
            }
        } catch (Exception e) {
            // 기본값으로 진행
        }
        return new TestConfig(p);
    }

    private static String get(Properties p, String key, String def) {
        String sys = System.getProperty("splendor.test." + key);
        if (sys != null && !sys.isEmpty()) {
            return sys;
        }
        return p.getProperty(key, def);
    }
}
