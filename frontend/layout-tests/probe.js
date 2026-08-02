/**
 * 페이지 안(브라우저)에서 실행되는 측정 프로브.
 *
 * 설계 원칙 — **클래스 이름에 기대지 않는다.**
 * 이 저장소는 클라 개발 에이전트가 같은 컴포넌트를 계속 손보는 환경이라(테마 통합 등)
 * `.card-lux.group` 같은 선택자는 정상 작업만으로도 깨진다. 그래서
 *  · 카드 = "계산된 aspect-ratio 가 3 / 4 인 요소"
 *  · 액션 슬롯 = "구매 버튼의 부모"
 *  · 비용 슬롯 = "액션 슬롯의 직전 형제"
 *  · 행 = "보드 루트의 aria-hidden 아닌 직계 자식"
 * 처럼 **구조와 의미**로 찾는다. 구조 자체가 바뀌면 조용히 통과하지 말고 요란하게 실패해야 한다.
 */
(() => {
  const r2 = (n) => Math.round(n * 100) / 100;
  const rect = (el) => {
    const b = el.getBoundingClientRect();
    return {
      top: r2(b.top),
      left: r2(b.left),
      width: r2(b.width),
      height: r2(b.height),
      bottom: r2(b.bottom),
      right: r2(b.right),
    };
  };

  const board = () => document.querySelector("[data-splendor-board]");

  /** 보드 루트의 레이아웃 행(배경 레이어 등 aria-hidden 제외) */
  const rows = () => {
    const b = board();
    return b ? [...b.children].filter((c) => !c.hasAttribute("aria-hidden")) : [];
  };

  const byText = (root, sel, text) =>
    [...root.querySelectorAll(sel)].filter((e) => e.textContent.trim() === text);

  /**
   * 카드 그리드 행 = **남는 세로를 전부 흡수하는 행**(설계 계약: 고정 행 + 흡수 행 1개).
   * 곧 "가장 높은 행"이다. 이 안에서만 카드를 찾으면 예약 칩의 구매 버튼이 섞이지 않는다.
   */
  function cardGridRow() {
    const rws = rows();
    if (!rws.length) return null;
    return rws.reduce((a, b) =>
      a.getBoundingClientRect().height >= b.getBoundingClientRect().height ? a : b,
    );
  }

  /**
   * 공개 카드(구매 버튼을 가진 것만 — 빈 슬롯 제외).
   *
   * 카드 요소는 **구매 버튼에서 거슬러 올라가** 찾는다(버튼 → 액션 슬롯 → 정보 컬럼 → 카드 루트).
   * 예전엔 `aspect-ratio: 3/4` 로 찾았는데, 그러면 "카드를 고정 px 크기로 되돌리는" 회귀에서
   * 카드를 **아예 못 찾아** 엉뚱한 이유로 실패한다(가드가 무엇을 잡았는지 흐려진다).
   */
  function cardEntries() {
    const grid = cardGridRow();
    if (!grid) return [];
    const out = [];
    for (const btn of grid.querySelectorAll("button")) {
      if (btn.textContent.trim() !== "구매") continue;
      const actionSlot = btn.parentElement;
      const costSlot = actionSlot.previousElementSibling;
      const info = actionSlot.parentElement;
      const slot = info.parentElement; // 카드 루트(=@container). 래퍼와 동일 rect.
      const header = info.firstElementChild;
      if (!costSlot || !slot || !header) continue;
      out.push({ slot, btn, actionSlot, costSlot, info, header });
    }
    // 화면 위치로 결정적 정렬(위→아래, 왼→오른쪽)
    return out.sort((a, z) => {
      const ra = a.slot.getBoundingClientRect();
      const rz = z.slot.getBoundingClientRect();
      return Math.round(ra.top) - Math.round(rz.top) || ra.left - rz.left;
    });
  }

  /** 완전 가시성 + hit-test(다른 요소에 가려지지 않음) */
  function visibility(el) {
    const b = el.getBoundingClientRect();
    const de = document.documentElement;
    const inViewport =
      b.width > 0 &&
      b.height > 0 &&
      b.top >= -0.5 &&
      b.left >= -0.5 &&
      b.bottom <= de.clientHeight + 0.5 &&
      b.right <= de.clientWidth + 0.5;
    // 중심 + 네 모서리 안쪽 2px — 부분적으로 덮인 경우까지 잡는다.
    const pts = [
      [b.left + b.width / 2, b.top + b.height / 2],
      [b.left + 2, b.top + 2],
      [b.right - 2, b.top + 2],
      [b.left + 2, b.bottom - 2],
      [b.right - 2, b.bottom - 2],
    ];
    const blockers = [];
    for (const [x, y] of pts) {
      const hit = document.elementFromPoint(Math.round(x), Math.round(y));
      const ok = hit && (hit === el || el.contains(hit) || hit.contains(el));
      if (!ok) {
        blockers.push({
          at: [Math.round(x), Math.round(y)],
          tag: hit ? hit.tagName.toLowerCase() : null,
          cls: hit ? String(hit.className).slice(0, 90) : null,
          text: hit ? hit.textContent.trim().slice(0, 40) : null,
        });
      }
    }
    return {
      inViewport,
      hitOk: blockers.length === 0,
      blockers,
      rect: rect(el),
    };
  }

  function measure() {
    const b = board();
    if (!b) return { error: "no-board" };
    const de = document.documentElement;
    const scroller = b.parentElement;
    const rws = rows();
    const cards = cardEntries();

    const cardMetrics = cards.map((c) => {
      const cr = c.slot.getBoundingClientRect();
      const rel = (el) => r2(el.getBoundingClientRect().top - cr.top);
      return {
        w: r2(cr.width),
        h: r2(cr.height),
        top: r2(cr.top),
        left: r2(cr.left),
        headerTop: rel(c.header),
        costTop: rel(c.costSlot),
        costH: r2(c.costSlot.getBoundingClientRect().height),
        actTop: rel(c.actionSlot),
        actH: r2(c.actionSlot.getBoundingClientRect().height),
        // 비용 배지 개수 — 픽스처가 1~5종을 실제로 렌더했는지 자가검증용
        pips: c.costSlot.children.length,
        // 비용 스트립이 가로로 넘쳐 잘리는지(줄바꿈 대신 클리핑되는 회귀)
        costOverflow: c.costSlot.scrollWidth > c.costSlot.clientWidth + 1,
        imgs: c.slot.querySelectorAll("img").length,
        // 판독 가능 최소 크기 검사용 — 버튼/젬이 실제로 몇 px 인가
        btnH: r2(c.btn.getBoundingClientRect().height),
        gemH: (() => {
          const g = c.costSlot.querySelector("svg,span span,img");
          return g ? r2(g.getBoundingClientRect().height) : 0;
        })(),
      };
    });

    // 최하단 카드 행 = T1 (보드가 [3,2,1] 순으로 그리므로 화면 맨 아래) — 원래 버그의 그 행
    const bottomTop = cardMetrics.length ? Math.max(...cardMetrics.map((m) => m.top)) : null;
    const t1 = cards.filter((_, i) => Math.abs(cardMetrics[i].top - bottomTop) < 1);
    const t1Buttons = t1.flatMap((c) => [...c.actionSlot.querySelectorAll("button")]);

    const rowBoxes = rws.map((el) => rect(el));
    const lowest = rowBoxes.length ? Math.max(...rowBoxes.map((x) => x.bottom)) : 0;

    const timerEl = b.querySelector('[role="timer"]');
    const timerRoot = timerEl ? timerEl.parentElement : null;

    // 뱅크 행 = 아래에서 두 번째 고정 행(뱅크 스트립 + 내 예약)
    const bankRow = rws.length >= 2 ? rws[rws.length - 2] : null;
    const bankButtons = bankRow ? [...bankRow.firstElementChild.querySelectorAll("button")] : [];
    // 액션 영역 = 마지막 행의 마지막 자식(내 패널 옆, 항상 높이 예약)
    const lastRow = rws.length ? rws[rws.length - 1] : null;
    const actionPanel = lastRow ? lastRow.lastElementChild : null;

    return {
      vp: [window.innerWidth, window.innerHeight],
      dpr: window.devicePixelRatio,
      doc: {
        scrollH: de.scrollHeight,
        clientH: de.clientHeight,
        scrollW: de.scrollWidth,
        clientW: de.clientWidth,
      },
      scroller: {
        scrollH: scroller.scrollHeight,
        clientH: scroller.clientHeight,
        scrollW: scroller.scrollWidth,
        clientW: scroller.clientWidth,
      },
      board: rect(b),
      rowCount: rws.length,
      rowHeights: rowBoxes.map((x) => x.height),
      rowTops: rowBoxes.map((x) => x.top),
      bottomGap: r2(de.clientHeight - lowest),
      cardCount: cardMetrics.length,
      cards: cardMetrics,
      t1: {
        count: t1.length,
        buttonCount: t1Buttons.length,
        buttons: t1Buttons.map((btn) => ({
          label: btn.textContent.trim(),
          disabled: btn.disabled,
          ...visibility(btn),
        })),
      },
      timer: timerEl
        ? {
            text: timerEl.textContent.trim(),
            aria: timerEl.getAttribute("aria-label"),
            box: rect(timerEl),
            rootBox: timerRoot ? rect(timerRoot) : null,
          }
        : null,
      bank: {
        count: bankButtons.length,
        enabled: bankButtons.filter((x) => !x.disabled).length,
      },
      actionPanel: actionPanel ? rect(actionPanel) : null,
      picksActive: !!(actionPanel && actionPanel.querySelectorAll("button").length > 0),
    };
  }

  /** 뱅크 토큰 클릭 → 하단 액션 바 노출(컴포넌트 로컬 state, 서버 왕복 없음) */
  function clickBankTokens(n) {
    const rws = rows();
    if (rws.length < 2) return { clicked: 0 };
    const buttons = [...rws[rws.length - 2].firstElementChild.querySelectorAll("button")].filter(
      (x) => !x.disabled,
    );
    let clicked = 0;
    for (const btn of buttons) {
      if (clicked >= n) break;
      btn.click();
      clicked += 1;
    }
    return { clicked, available: buttons.length };
  }

  /** 액션 바의 취소 버튼 → 선택 해제 */
  function cancelPicks() {
    const rws = rows();
    const last = rws[rws.length - 1];
    if (!last) return false;
    const cancel = byText(last, "button", "취소")[0];
    if (cancel) {
      cancel.click();
      return true;
    }
    return false;
  }

  window.__probe = {
    ready: () => {
      const b = board();
      return !!b && b.querySelectorAll("button").length > 0;
    },
    measure,
    clickBankTokens,
    cancelPicks,
    fixtureReady: () => !!window.__layoutFixture?.ready,
    setRemaining: (s) => window.__layoutFixture?.setRemainingSeconds(s),
    patch: (p) => window.__layoutFixture?.patch(p),
  };
})();
