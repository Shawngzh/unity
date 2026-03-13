import type { Board, BoardSize } from "@/types/game";
import { findMatches } from "@/core/rules/match";
import { hasPossibleMove } from "@/core/rules/move";

export interface GeneratorOptions {
  maxAttempts?: number;
  random?: () => number;
}

function randomTile(tileTypes: number, random: () => number): number {
  return Math.floor(random() * tileTypes);
}

function buildCandidate(
  size: BoardSize,
  tileTypes: number,
  random: () => number,
): Board {
  const board: Board = [];

  for (let row = 0; row < size.rows; row += 1) {
    const line: number[] = [];

    for (let col = 0; col < size.cols; col += 1) {
      const blocked = new Set<number>();

      if (col >= 2 && line[col - 1] === line[col - 2]) {
        blocked.add(line[col - 1]);
      }
      if (row >= 2 && board[row - 1][col] === board[row - 2][col]) {
        blocked.add(board[row - 1][col]);
      }

      let tile = randomTile(tileTypes, random);
      let guard = 0;
      while (blocked.has(tile) && guard < 16) {
        tile = randomTile(tileTypes, random);
        guard += 1;
      }

      if (blocked.has(tile)) {
        for (let candidate = 0; candidate < tileTypes; candidate += 1) {
          if (!blocked.has(candidate)) {
            tile = candidate;
            break;
          }
        }
      }

      line.push(tile);
    }

    board.push(line);
  }

  return board;
}

export function createInitialBoard(
  size: BoardSize,
  tileTypes: number,
  options: GeneratorOptions = {},
): Board {
  const maxAttempts = options.maxAttempts ?? 200;
  const random = options.random ?? Math.random;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = buildCandidate(size, tileTypes, random);
    const hasImmediateMatch = findMatches(candidate).size > 0;
    if (!hasImmediateMatch && hasPossibleMove(candidate)) {
      return candidate;
    }
  }

  throw new Error("无法生成满足条件的初始棋盘，请检查参数配置");
}
