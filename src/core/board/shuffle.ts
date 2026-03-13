import type { Board, BoardSize } from "@/types/game";
import { createInitialBoard } from "@/core/board/generator";
import { findMatches } from "@/core/rules/match";
import { hasPossibleMove } from "@/core/rules/move";

export interface ShuffleOptions {
  maxAttempts?: number;
  random?: () => number;
}

function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function boardSizeOf(board: Board): BoardSize {
  return {
    rows: board.length,
    cols: board[0]?.length ?? 0,
  };
}

function fisherYatesShuffle(values: number[], random: () => number): void {
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = values[i];
    values[i] = values[j];
    values[j] = tmp;
  }
}

function refillBySequence(size: BoardSize, values: number[]): Board {
  const board: Board = [];
  let cursor = 0;
  for (let row = 0; row < size.rows; row += 1) {
    const line: number[] = [];
    for (let col = 0; col < size.cols; col += 1) {
      line.push(values[cursor]);
      cursor += 1;
    }
    board.push(line);
  }
  return board;
}

export function shuffleBoard(
  board: Board,
  tileTypes: number,
  options: ShuffleOptions = {},
): Board {
  const maxAttempts = options.maxAttempts ?? 200;
  const random = options.random ?? Math.random;
  const values = cloneBoard(board)
    .flat()
    .filter((value) => value >= 0);
  const size = boardSizeOf(board);

  if (values.length !== size.rows * size.cols) {
    return createInitialBoard(size, tileTypes, { random, maxAttempts });
  }

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    fisherYatesShuffle(values, random);
    const candidate = refillBySequence(size, values);
    if (findMatches(candidate).size === 0 && hasPossibleMove(candidate)) {
      return candidate;
    }
  }

  return createInitialBoard(size, tileTypes, { random, maxAttempts });
}
