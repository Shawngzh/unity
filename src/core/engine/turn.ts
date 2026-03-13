import type {
  Board,
  CascadeFrame,
  MatchSet,
  Position,
  ResolveTurnResult,
} from "@/types/game";
import { findMatches, parseMatchSet } from "@/core/rules/match";
import { isAdjacent, isInsideBoard, swapCells } from "@/core/rules/move";

export interface ResolveOptions {
  tileTypes: number;
  scorePerTile?: number;
  random?: () => number;
}

function randomTile(tileTypes: number, random: () => number): number {
  return Math.floor(random() * tileTypes);
}

function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function removeMatches(board: Board, matches: MatchSet): number {
  const positions = parseMatchSet(matches);
  for (const position of positions) {
    board[position.row][position.col] = -1;
  }
  return positions.length;
}

function applyGravityAndRefill(
  board: Board,
  tileTypes: number,
  random: () => number,
): void {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  for (let col = 0; col < cols; col += 1) {
    let writeRow = rows - 1;

    for (let row = rows - 1; row >= 0; row -= 1) {
      if (board[row][col] >= 0) {
        board[writeRow][col] = board[row][col];
        writeRow -= 1;
      }
    }

    for (let row = writeRow; row >= 0; row -= 1) {
      board[row][col] = randomTile(tileTypes, random);
    }
  }
}

export function resolveSwapTurn(
  board: Board,
  a: Position,
  b: Position,
  options: ResolveOptions,
): ResolveTurnResult {
  const scorePerTile = options.scorePerTile ?? 1;
  const random = options.random ?? Math.random;

  if (
    !isInsideBoard(board, a) ||
    !isInsideBoard(board, b) ||
    !isAdjacent(a, b)
  ) {
    return {
      accepted: false,
      board,
      totalRemoved: 0,
      gainedScore: 0,
      cascades: 0,
      swappedBoard: null,
      cascadeFrames: [],
    };
  }

  const nextBoard = cloneBoard(board);
  swapCells(nextBoard, a, b);
  const swappedBoard = cloneBoard(nextBoard);

  let matches = findMatches(nextBoard);
  if (matches.size === 0) {
    return {
      accepted: false,
      board: cloneBoard(board),
      totalRemoved: 0,
      gainedScore: 0,
      cascades: 0,
      swappedBoard,
      cascadeFrames: [],
    };
  }

  let totalRemoved = 0;
  let cascades = 0;
  const cascadeFrames: CascadeFrame[] = [];

  while (matches.size > 0) {
    const removedPositions = parseMatchSet(matches);
    const removedThisCascade = removeMatches(nextBoard, matches);
    totalRemoved += removedThisCascade;
    cascades += 1;
    applyGravityAndRefill(nextBoard, options.tileTypes, random);
    cascadeFrames.push({
      removedPositions,
      boardAfterDrop: cloneBoard(nextBoard),
    });
    matches = findMatches(nextBoard);
  }

  return {
    accepted: true,
    board: cloneBoard(nextBoard),
    totalRemoved,
    gainedScore: totalRemoved * scorePerTile,
    cascades,
    swappedBoard,
    cascadeFrames,
  };
}
