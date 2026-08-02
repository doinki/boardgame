package com.nhn.boardgame.splendor.test.support;

import com.google.protobuf.Descriptors;
import com.google.protobuf.GeneratedMessage;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.EnterRoomReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.PlayerReadyReq;
import com.nhn.boardgame.splendor.protocol.SplendorProtocol.StartGameReq;
import com.nhn.gamehammer.GameAnvilConnector;
import com.nhn.gamehammer.GameAnvilUser;
import com.nhn.gamehammer.common.Result;
import com.nhn.gamehammer.defines.AuthenticationResult;
import com.nhn.gamehammer.defines.LeaveRoomResult;
import com.nhn.gamehammer.defines.LoginResult;
import com.nhn.gamehammer.defines.LogoutResult;
import com.nhn.gamehammer.defines.MatchRoomResult;
import com.nhn.gamehammer.defines.NamedRoomResult;
import com.nhn.gamehammer.packet.Packet;
import com.nhn.gamehammer.packet.PayloadCollection;

import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * 하나의 GameHammer V2 {@link GameAnvilConnector} + {@link GameAnvilUser} 세션을 감싼 테스트 유저.
 *
 * <p>V2 는 vthread 직선 흐름이라 엔진 오퍼레이션(connectAndAuthentication/login/namedRoom/matchRoom)이
 * <b>블로킹</b>으로 {@link Result} 를 즉시 반환한다 → 성공/코드 assert.
 * 게임 도메인 커스텀 메시지(EnterRoom/Ready/Start)는 {@link GameAnvilUser#sendToUserAsync} 로 보내고,
 * 서버 push Noti 는 {@link #expect(Descriptors.Descriptor)}(=setPacketListener)로 수신·검증한다.
 */
public final class TestUser {

    private static final AtomicInteger SEQ = new AtomicInteger();
    // JVM 실행별 고유 salt: 서버가 userTimeout(60s) 동안 유저 객체를 잔류시키므로, 누적/반복 실행 시
    // 이전 run 의 계정과 충돌(ALREADY_JOINED_ROOM 등)하지 않도록 계정 ID 를 run 마다 유니크하게 만든다.
    private static final String RUN = Long.toString(System.nanoTime(), 36);

    private final TestConfig cfg;
    private final GameAnvilConnector conn;
    private final String accountId;
    private final String password;
    private final String deviceId;
    private GameAnvilUser user;

    TestUser(TestConfig cfg, GameAnvilConnector conn) {
        this.cfg = cfg;
        this.conn = conn;
        int n = SEQ.incrementAndGet();
        this.accountId = "acc-" + RUN + "-" + n;
        this.password = "pw-" + n;
        this.deviceId = "dev-" + RUN + "-" + n;
    }

    /** 재접속용: 기존 유저의 자격증명을 재사용하는 새 커넥션 래퍼. */
    TestUser(TestConfig cfg, GameAnvilConnector conn, String accountId, String password, String deviceId) {
        this.cfg = cfg;
        this.conn = conn;
        this.accountId = accountId;
        this.password = password;
        this.deviceId = deviceId;
    }

    // ── 세션 부트스트랩 ──────────────────────────────────────────

    /** connect + authentication 결합(V2). */
    public Result<AuthenticationResult> connectAuth() {
        return conn.connectAndAuthentication(
                cfg.host, cfg.port, accountId, password, deviceId, new PayloadCollection(conn));
    }

    /** createUser(serviceName, subId) — 로그인 전 유저 생성. */
    public void createUser() {
        this.user = conn.createUser(cfg.serviceName, cfg.subId);
    }

    /** 이미 생성된 유저로 login(userType, channelId). 닉네임은 이후 EnterRoomReq 로 등록. */
    public Result<LoginResult> doLogin() {
        Result<LoginResult> res = user.login(cfg.userType, cfg.channelId, new PayloadCollection(conn));
        if (res.isSuccess()) {
            rememberLoginResult(res.value());
        }
        return res;
    }

    /** 마지막 login 응답(재접속 페이로드 검증용). */
    private LoginResult lastLoginResult;

    void rememberLoginResult(LoginResult result) {
        this.lastLoginResult = result;
    }

    /**
     * 마지막 login 응답. 재로그인 시 서버 {@code BaseGameRoom.onRejoinRoom} 의 {@code outPayload} 가
     * {@code LoginRes.roomRejoinPayload} 로 실려 오며, 여기 {@link LoginResult#getRoomPayload()} 로 노출된다.
     * 클라(TS 커넥터)는 같은 값을 {@code LoginResult.roomPayload} 로 읽는다.
     */
    public LoginResult lastLoginResult() {
        if (lastLoginResult == null) {
            throw new IllegalStateException("login 결과가 없다 — doLogin() 이후에 호출할 것");
        }
        return lastLoginResult;
    }

    /** createUser + login 결합. */
    public Result<LoginResult> login() {
        createUser();
        return doLogin();
    }

    /** 룸 퇴장(인게임 중이면 서버가 드롭 처리). */
    public Result<LeaveRoomResult> leaveRoom() {
        return user.leaveRoom(new PayloadCollection(conn));
    }

    /** 명시적 로그아웃. 소켓만 닫는 것과 달리 서버가 {@code userTimeout} 잔류 없이 유저를 즉시 정리한다. */
    public Result<LogoutResult> logout() {
        return user.logout(new PayloadCollection(conn));
    }

    /**
     * teardown 전용 best-effort 정리: 룸 퇴장 → 로그아웃.
     *
     * <p>소켓만 닫으면 서버가 {@code userTimeout}(60s) 동안 유저 객체를 노드에 잔류시키고, 그동안
     * 그 방은 살아 있어 <b>매칭 풀에도 WAITING 으로 떠 있다</b>. 그러면 다음 run 의 빠른매칭 첫 유저가
     * 이전 run 의 방에 매칭돼 {@code MatchmakingTest} 의 {@code isCreated()==true} 단정이 깨진다.
     * 명시적으로 퇴장·로그아웃하면 방이 비어 즉시 소멸하고 매칭 등록도 함께 해제된다.
     *
     * <p>이미 세션이 승계·강제 종료된 핸들(→ {@link #userId()} 가 예외를 던지는 상태)에도 호출되므로
     * 실패는 전부 무시한다. teardown 은 어떤 경우에도 예외를 밖으로 던지지 않아야 한다.
     */
    void releaseQuietly() {
        if (user == null) {
            return; // 로그인 전 상태로 버려진 유저
        }
        try {
            user.leaveRoom(new PayloadCollection(conn));
        } catch (RuntimeException ignore) {
            // 룸에 없거나 이미 무효한 세션 — 정상
        }
        try {
            user.logout(new PayloadCollection(conn));
        } catch (RuntimeException ignore) {
            // 이미 로그아웃/강제 종료됨 — 정상
        }
    }

    public String accountId() {
        return accountId;
    }

    public String password() {
        return password;
    }

    public String deviceId() {
        return deviceId;
    }

    /** connectAndAuthentication→login 순차 수행하고 성공을 강제. 로그인된 유저 반환. */
    public TestUser bootstrap() {
        require(connectAuth(), "connectAndAuthentication");
        require(login(), "login");
        return this;
    }

    // ── 룸/매칭 ─────────────────────────────────────────────────

    /** 방 코드(namedRoom, 비공개). 첫 입장자는 생성(host), 이후는 코드로 입장. */
    public Result<NamedRoomResult> namedRoom(String roomCode, boolean isParty) {
        return user.namedRoom(cfg.roomType, roomCode, isParty, new PayloadCollection(conn));
    }

    /** 빠른 매칭(matchRoom, 공개). isCreateRoomIfNotJoinRoom=true, isMoveRoomIfJoinedRoom=false. */
    public Result<MatchRoomResult> matchRoom() {
        return user.matchRoom(cfg.roomType, cfg.matchingGroup, cfg.matchingUserCategory,
                true, false, new PayloadCollection(conn), new PayloadCollection(conn));
    }

    // ── 커스텀 게임 메시지 송신 (C→S, 게임 유저 컨텍스트) ──────────

    public void sendEnterRoom(String nickname) {
        user.sendToUserAsync(EnterRoomReq.newBuilder().setNickname(nickname).build());
    }

    public void sendReady(boolean ready) {
        user.sendToUserAsync(PlayerReadyReq.newBuilder().setReady(ready).build());
    }

    public void sendStartGame() {
        user.sendToUserAsync(StartGameReq.newBuilder().build());
    }

    /** 임의의 게임 도메인 메시지(TakeTokensReq/ReserveCardReq/PurchaseCardReq/DiscardTokensReq)를 송신. */
    public void send(GeneratedMessage msg) {
        user.sendToUserAsync(msg);
    }

    // ── 서버 push Noti 수신 (S→C, 리스너 기반) ───────────────────

    /**
     * 지정 Noti 를 다음 1회 수신하는 future 를 등록한다. <b>트리거 액션 전에</b> 호출해야 유실이 없다.
     * ({@code setPacketListener} 는 descriptor 당 단일 리스너라 재호출 시 교체된다.)
     */
    public CompletableFuture<Packet> expect(Descriptors.Descriptor descriptor) {
        CompletableFuture<Packet> future = new CompletableFuture<>();
        conn.setPacketListener(descriptor, future::complete);
        return future;
    }

    /** future 완료를 notiTimeout 내로 대기하고 Packet 반환. */
    public Packet awaitNoti(CompletableFuture<Packet> future) throws Exception {
        return future.get(cfg.notiTimeoutSeconds, TimeUnit.SECONDS);
    }

    // ── 지속 구독 인박스(브로드캐스트 Noti 를 도착 순서대로 소비) ──
    //
    // GameStateNoti/TurnChangedNoti 는 방 전체에 브로드캐스트되므로, 상대 액션의 스냅샷도
    // 내 커넥션에 도착한다. 일회성 리스너는 상대 브로드캐스트를 잘못 잡을 수 있어(교대 다턴),
    // descriptor 당 지속 리스너 + 큐로 도착 순서를 보존해 액션당 1건씩 소비한다.

    private final Map<Descriptors.Descriptor, BlockingQueue<Packet>> inbox = new ConcurrentHashMap<>();

    /** 지정 Noti 지속 구독(리스너 설치). 트리거 액션 전에 호출해야 유실이 없다. 재호출은 무해. */
    public void subscribe(Descriptors.Descriptor descriptor) {
        inbox.computeIfAbsent(descriptor, d -> {
            BlockingQueue<Packet> q = new LinkedBlockingQueue<>();
            conn.setPacketListener(d, q::offer);
            return q;
        });
    }

    /** 구독한 Noti 의 다음 1건을 notiTimeout 내로 수신(도착 순서 보존). */
    public Packet next(Descriptors.Descriptor descriptor) throws Exception {
        subscribe(descriptor);
        Packet p = inbox.get(descriptor).poll(cfg.notiTimeoutSeconds, TimeUnit.SECONDS);
        if (p == null) {
            throw new AssertionError("Noti 수신 타임아웃: " + descriptor.getName());
        }
        return p;
    }

    // ── 접근자 ──────────────────────────────────────────────────

    public int userId() {
        return user.getUserId();
    }

    public GameAnvilConnector connection() {
        return conn;
    }

    public GameAnvilUser user() {
        return user;
    }

    // ── 내부 ────────────────────────────────────────────────────

    private static void require(Result<?> result, String step) {
        if (!result.isSuccess()) {
            throw new IllegalStateException(
                    "부트스트랩 실패 단계: " + step + " (서버 기동/설정 확인) — " + result);
        }
    }
}
