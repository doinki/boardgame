/**
 * 게임 레지스트리 — 플랫폼 확장 지점.
 * 새 게임은 이 배열에 항목을 추가하고 `routes/games/<id>.tsx` 라우트를 만들면 로비에 노출된다.
 * 로비·매칭·대기실·네트워크 레이어는 공용으로 재사용한다.
 */
import type { GemColorName } from "@/store/types";

export interface GameEntry {
  id: string;
  name: string;
  /** 한 줄 카피 */
  tagline: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  /** 예상 플레이 시간(분) */
  durationMin: number;
  /** 라우트 경로 (available 일 때) */
  route?: string;
  status: "available" | "coming-soon";
  /** 카드 장식용 보석 팔레트 */
  gems: GemColorName[];
}

export const GAMES: GameEntry[] = [
  {
    id: "splendor",
    name: "스플렌더",
    tagline: "보석 상인들의 우아한 엔진 빌딩",
    description:
      "보석 토큰을 모아 개발 카드를 사고, 보너스를 쌓아 명성 15점에 먼저 도달하세요.",
    minPlayers: 2,
    maxPlayers: 4,
    durationMin: 30,
    route: "/games/splendor",
    status: "available",
    gems: ["emerald", "sapphire", "ruby", "diamond", "onyx", "gold"],
  },
  {
    id: "azul",
    name: "아줄",
    tagline: "타일을 놓는 색채의 미학",
    description: "다음 회차 수록 예정.",
    minPlayers: 2,
    maxPlayers: 4,
    durationMin: 30,
    status: "coming-soon",
    gems: ["sapphire", "ruby", "gold"],
  },
  {
    id: "carcassonne",
    name: "카르카손",
    tagline: "길과 도시를 잇는 영지 확장",
    description: "다음 회차 수록 예정.",
    minPlayers: 2,
    maxPlayers: 5,
    durationMin: 35,
    status: "coming-soon",
    gems: ["emerald", "onyx", "diamond"],
  },
];

export function getGame(id: string): GameEntry | undefined {
  return GAMES.find((g) => g.id === id);
}
