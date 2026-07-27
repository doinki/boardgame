/**
 * CT-F(컴포넌트, 회차2) — 플레이어 패널.
 * 근거: client-implementation(플레이어 패널: 명성·토큰·보너스·카드 수·본인/현재턴 강조).
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlayerPanel } from "@/components/games/splendor/player-panel";
import type { PlayerInfo } from "@/store/types";

function player(over: Partial<PlayerInfo> = {}): PlayerInfo {
  return {
    userId: "u-me",
    nickname: "Alice",
    seat: 0,
    isHost: false,
    isReady: true,
    conn: "connected",
    prestige: 7,
    mustDiscard: false,
    tokens: { diamond: 3, gold: 1 },
    bonuses: { emerald: 2 },
    ownedCardIds: [1, 2],
    reservedCardIds: [9],
    nobleIds: [],
    ...over,
  };
}

describe("PlayerPanel", () => {
  it("명성·닉네임·보유 토큰 합계·카드 수를 표시한다", () => {
    render(<PlayerPanel player={player()} isMe={false} isCurrent={false} />);
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy(); // 명성
    expect(screen.getByText("명성")).toBeTruthy();
    expect(screen.getByText("4/10")).toBeTruthy(); // 토큰 3 + 황금 1
    expect(screen.getByText("2장")).toBeTruthy(); // 소유 카드 2장
    expect(screen.getByText("예약 1")).toBeTruthy();
  });

  it("본인 패널은 YOU 라벨을 표시한다", () => {
    render(<PlayerPanel player={player()} isMe isCurrent={false} />);
    expect(screen.getByText("YOU")).toBeTruthy();
  });

  it("10개 초과 보유 시 합계를 초과 표기(x/10)로 노출한다", () => {
    render(
      <PlayerPanel
        player={player({ tokens: { diamond: 6, sapphire: 6 } })}
        isMe={false}
        isCurrent={false}
      />,
    );
    expect(screen.getByText("12/10")).toBeTruthy();
  });
});
