/**
 * 테스트 전역 setup — @testing-library 자동 정리 + jsdom 폴리필.
 *
 * jsdom 은 브라우저 API 일부(matchMedia/ResizeObserver/PointerCapture/scrollIntoView)를
 * 제공하지 않는다. `@base-ui/react`(Dialog/Switch 등) 컴포넌트가 이를 참조하므로 스텁을 심는다.
 */
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

// matchMedia (next-themes / base-ui 반응형 훅)
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

// ResizeObserver
if (typeof globalThis !== "undefined" && !("ResizeObserver" in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = ResizeObserverStub;
}

// Pointer capture / scrollIntoView (base-ui 상호작용)
const proto = typeof Element !== "undefined" ? Element.prototype : undefined;
if (proto) {
  if (!proto.hasPointerCapture) proto.hasPointerCapture = () => false;
  if (!proto.setPointerCapture) proto.setPointerCapture = () => {};
  if (!proto.releasePointerCapture) proto.releasePointerCapture = () => {};
  if (!proto.scrollIntoView) proto.scrollIntoView = () => {};
}
