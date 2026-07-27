/**
 * CT-D(단위, 회차2) — 인게임 도메인 매퍼: TokenMap 변환/합계, GemColor 역매핑.
 * 근거: contract/state-sync.md(와이어 → 도메인 미러), constants.md(GemColor/TakeMode).
 */
import { describe, it, expect } from "vitest";
import {
  fromGemColorName,
  toGemColorName,
  toTokenMap,
  tokenTotal,
  GEM_ORDER,
  type GemColorName,
} from "@/store/types";
import { GemColor } from "@/net/protocol";

describe("fromGemColorName ↔ toGemColorName 라운드트립", () => {
  it("6색이 서로 역함수 관계다", () => {
    const names: GemColorName[] = [...GEM_ORDER, "gold"];
    for (const name of names) {
      expect(toGemColorName(fromGemColorName(name))).toBe(name);
    }
  });

  it("gold 는 wire GOLD 로, 미지 색은 null 로 매핑된다", () => {
    expect(fromGemColorName("gold")).toBe(GemColor.GOLD);
    expect(toGemColorName(GemColor.GEM_UNKNOWN)).toBeNull();
  });
});

describe("toTokenMap (repeated TokenAmount → TokenMap)", () => {
  it("색별 amount 를 도메인 색 키로 합산한다", () => {
    const items = [
      { color: fromGemColorName("diamond"), amount: 2 },
      { color: fromGemColorName("gold"), amount: 1 },
    ];
    expect(toTokenMap(items)).toEqual({ diamond: 2, gold: 1 });
  });

  it("같은 색이 중복되면 합산한다", () => {
    const items = [
      { color: fromGemColorName("ruby"), amount: 1 },
      { color: fromGemColorName("ruby"), amount: 3 },
    ];
    expect(toTokenMap(items)).toEqual({ ruby: 4 });
  });

  it("미지 색(GEM_UNKNOWN)/null 입력은 건너뛴다", () => {
    const items = [
      { color: GemColor.GEM_UNKNOWN, amount: 5 },
      { color: fromGemColorName("onyx"), amount: 2 },
    ];
    expect(toTokenMap(items)).toEqual({ onyx: 2 });
    expect(toTokenMap(null)).toEqual({});
    expect(toTokenMap(undefined)).toEqual({});
  });
});

describe("tokenTotal", () => {
  it("모든 색 개수의 합을 반환한다(황금 포함)", () => {
    expect(tokenTotal({ diamond: 3, sapphire: 2, gold: 1 })).toBe(6);
    expect(tokenTotal({})).toBe(0);
  });
});

describe("GEM_ORDER", () => {
  it("황금 제외 5색을 고정 순서로 노출한다", () => {
    expect(GEM_ORDER).toEqual(["diamond", "sapphire", "emerald", "ruby", "onyx"]);
    expect(GEM_ORDER).not.toContain("gold");
  });
});
