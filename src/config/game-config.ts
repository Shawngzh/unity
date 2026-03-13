import type { BoardSize } from "@/types/game";

export const BOARD_SIZE: BoardSize = {
  rows: 8,
  cols: 8,
};

export const TILE_TYPES = 6;
export const SCORE_PER_TILE = 1;

export const LEVEL_TARGET_BASE = 50;
export const LEVEL_TARGET_STEP = 10;

export const ANIMATION_MS = {
  swap: 140,
  remove: 150,
  drop: 170,
  shuffle: 220,
};

export function getLevelTargetScore(level: number): number {
  return LEVEL_TARGET_BASE + LEVEL_TARGET_STEP * level;
}
