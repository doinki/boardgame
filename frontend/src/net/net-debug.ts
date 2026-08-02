/**
 * 네트워크 진단 링버퍼 — **개발 모드 + 명시적 opt-in 에서만** 동작한다.
 *
 * ## 왜 남기는가
 * 재로그인(F5) 스냅샷 미복원 조사에서 **"서버가 보냈는가"와 "클라가 처리했는가"를 가르는 데**
 * 매번 같은 계측을 즉석에서 만들어 붙였다(2026-08-02 기준 2회). 그때 결정타는 두 가지였다:
 *   ① 로그인 응답의 실제 값(`isRelogined`/`isJoinedRoom`/`roomId`) — 선언(.d.ts)이 아니라 **런타임 값**
 *   ② 앱 콜백에 **실제로 디스패치된 Noti 목록** — 도착과 처리를 구분하는 유일한 지표
 * 이 둘을 상시로 남겨 두면 다음 조사 때 계측 하네스를 다시 만들 필요가 없다.
 *
 * ## 프로덕션 비용 0
 * `import.meta.env.DEV` 는 프로덕션 빌드에서 `false` 리터럴로 치환되므로 `active()` 가 상수
 * false 가 되고 호출부 본문이 통째로 제거된다(빌드 산출물에 문자열조차 남지 않음 — 검증함).
 * 개발 모드에서도 **기본 OFF** 라 평소 개발에는 아무 영향이 없다.
 *
 * ## 켜는 법
 *   URL 에 `?netdebug` 를 붙이거나  ·  `localStorage['boardgame:netDebug'] = '1'`
 * 읽는 법: 콘솔에서 `window.__gaDebug`
 */

/**
 * 빌드 시점 상수. Vite 가 `import.meta.env.DEV` 를 리터럴(`true`/`false`)로 치환하므로
 * **최상위 `const` 로 받아야** 번들러가 아래 분기를 죽은 코드로 판정해 제거할 수 있다.
 * (모듈 스코프 `let` 캐시를 두면 번들러가 값이 항상 false 임을 증명하지 못해 제거되지 않는다 —
 *  실제로 그렇게 짰다가 프로덕션 번들에 문자열이 남는 것을 확인하고 이 형태로 고쳤다.)
 */
const DEV_BUILD = import.meta.env.DEV;

/** 링버퍼 상한 — 한 세션에서 넘칠 일이 없고, 넘쳐도 최근 것만 남으면 충분하다. */
const MAX_ENTRIES = 300;

/**
 * 진단 이벤트 1건 기록. 비활성일 때는 인자 평가 외에 아무 일도 하지 않는다.
 * (호출부에서 무거운 값을 계산해 넘기지 말 것 — 인자는 항상 평가된다.)
 */
export function netDebug(event: string, data?: Record<string, unknown>): void {
  if (!DEV_BUILD) return;
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    __gaDebug?: Array<Record<string, unknown>>;
    __gaDebugOn?: boolean;
  };
  if (w.__gaDebugOn === undefined) {
    try {
      w.__gaDebugOn =
        new URLSearchParams(window.location.search).has("netdebug") ||
        window.localStorage.getItem("boardgame:netDebug") === "1";
    } catch {
      w.__gaDebugOn = false;
    }
  }
  if (!w.__gaDebugOn) return;
  const buf = (w.__gaDebug ??= []);
  buf.push({ t: Math.round(performance.now()), event, ...data });
  if (buf.length > MAX_ENTRIES) buf.shift();
}

/* ────────────────────────────────────────────────────────────────────────────
 * 커넥터 내부 계측 (드롭② / 드롭③ 관측용)
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * 커넥터가 **서버 푸시를 조용히 버리는 두 지점**을 관측한다. 벤더 dist 는 건드리지 않는다
 * (재생성하면 사라지고 diff 로 추적도 안 된다) — 런타임 인스턴스의 메서드만 감싼다.
 *
 * ## 무엇을 재는가 (벤더 dist 2.2.1 실측)
 * **드롭② `Internal/PacketManager.js` `onCallback`**
 * ```js
 * if (packet.subId !== 0) {
 *   serviceName = this.connector.users.getServiceName(packet.serviceId);
 *   userAgent   = this.connector.users.getUserAgent(serviceName, packet.subId);
 *   if (userAgent) { await userAgent.doDispatch(descriptor, packet); }
 *   // else → 로그도 큐도 예외도 없이 폐기
 * }
 * ```
 * `registerUserAgent` 는 `GameAnvilUser.login()` 이 **LoginRes 를 받은 뒤**에야 실행되므로
 * (`GameAnvilUser.js` login case 1), 그 전에 도착한 룸 스코프 푸시는 전부 여기서 사라진다.
 *
 * **드롭③ `Internal/InternalPacketDispatcher.js` `doDispatch`**
 * ```js
 * cb = this.packetReceiveCallback.get(messageDescriptor);
 * if (!cb) return;   // ← 콜백 미등록 메시지도 조용히 폐기
 * ```
 * 우리 앱은 `registerListeners(user)` 를 `login()` **앞**에서 호출하므로 이 지점은 이미
 * 막혀 있어야 한다 — 그 전제가 유지되는지 함께 확인한다.
 *
 * ## 읽는 법
 * `?netdebug` 로 켜고 `window.__gaDebug` 를 본다. 타임라인에서
 * **`registerUserAgent` 보다 앞선 `onCallback{dropped:true}`** 가 드롭②의 직접 증거다.
 *
 * ## ⚠️ 래퍼는 반드시 동기(sync)여야 한다
 * 이 조사의 대상이 **마이크로태스크 경합**이다. 래퍼를 `async` 로 만들거나 안에서 `await`
 * 하면 틱이 추가돼 **측정이 관측 대상을 바꾼다.** 아래 래퍼들은 전부 동기 프롤로그 +
 * 원본 반환값 그대로 전달이다(틱 추가 0).
 */
export function installConnectorProbe(connector: unknown): void {
  if (!DEV_BUILD) return;
  if (typeof window === "undefined") return;

  const c = connector as {
    packetManager?: Record<string, unknown>;
    users?: Record<string, unknown>;
    __gaProbed?: boolean;
  };
  if (!c || c.__gaProbed) return; // 재접속마다 커넥터가 새로 생기지만, 같은 인스턴스는 1회만
  c.__gaProbed = true;

  const users = c.users;
  const pm = c.packetManager;
  if (!users || !pm) {
    netDebug("probe:skip", { reason: "packetManager/users 미노출", hasPm: !!pm, hasUsers: !!users });
    return;
  }

  type Pkt = { msgId?: number; msgName?: string; serviceId?: number; subId?: number; seq?: number };
  const getServiceName = users.getServiceName as ((id: number) => string) | undefined;
  const getUserAgent = users.getUserAgent as ((n: string, s: number) => unknown) | undefined;

  // ── 드롭② ──────────────────────────────────────────────────────────────────
  const origOnCallback = pm.onCallback as ((p: Pkt) => unknown) | undefined;
  if (typeof origOnCallback === "function" && getServiceName && getUserAgent) {
    pm.onCallback = function (packet: Pkt) {
      let serviceName: string | null = null;
      let agent: unknown = null;
      let lookupError: string | null = null;
      try {
        serviceName = getServiceName.call(users, packet?.serviceId as number);
        agent = getUserAgent.call(users, serviceName, packet?.subId as number);
      } catch (e) {
        // getServiceName 은 미등록 serviceId 에 InvalidServiceId 를 던진다(= 폐기가 아니라 예외 경로)
        lookupError = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      }
      netDebug("onCallback", {
        msgId: packet?.msgId,
        msgName: packet?.msgName,
        serviceId: packet?.serviceId,
        subId: packet?.subId,
        serviceName,
        hasUserAgent: !!agent,
        // subId !== 0 인데 유저 에이전트가 없으면 이 패킷은 앱에 절대 도달하지 않는다.
        dropped: packet?.subId !== 0 && !agent,
        lookupError,
      });
      return origOnCallback.call(pm, packet);
    };
  }

  // ── 창이 닫히는 시점 + 드롭③ ───────────────────────────────────────────────
  const origRegister = users.registerUserAgent as ((a: unknown) => unknown) | undefined;
  if (typeof origRegister === "function") {
    users.registerUserAgent = function (agent: unknown) {
      const a = agent as {
        serviceName?: string;
        subId?: number;
        doDispatch?: (d: unknown, p: Pkt) => unknown;
        packetReceiveCallback?: Map<unknown, unknown>;
      };
      netDebug("registerUserAgent", { serviceName: a?.serviceName, subId: a?.subId });
      const origDispatch = a?.doDispatch;
      if (typeof origDispatch === "function") {
        a.doDispatch = function (descriptor: unknown, packet: Pkt) {
          const hasCallback = !!a.packetReceiveCallback?.has(descriptor);
          netDebug("doDispatch", {
            msgId: packet?.msgId,
            msgName: packet?.msgName,
            hasCallback,
            dropped: !hasCallback, // 드롭③ — 리스너 미등록 메시지는 여기서 사라진다
          });
          return origDispatch.call(a, descriptor, packet);
        };
      }
      return origRegister.call(users, agent);
    };
  }

  netDebug("probe:installed", {});
}
