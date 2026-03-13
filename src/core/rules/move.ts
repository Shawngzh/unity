import type { Board, Position } from "@/types/game";
import { findMatches } from "./match";

export function isInsideBoard(board: Board, position: Position): boolean {
  return (
    position.row >= 0 &&
    position.row < board.length &&
    position.col >= 0 &&
    position.col < board[0].length
  );
}

export function isAdjacent(a: Position, b: Position): boolean {
  const rowDistance = Math.abs(a.row - b.row);
  const colDistance = Math.abs(a.col - b.col);
  return rowDistance + colDistance === 1;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function swapCells(board: Board, a: Position, b: Position): void {
  const tmp = board[a.row][a.col];
  board[a.row][a.col] = board[b.row][b.col];
  board[b.row][b.col] = tmp;
}

export function hasPossibleMove(board: Board): boolean {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const current = { row, col };
      const right = { row, col: col + 1 };
      const down = { row: row + 1, col };

      if (right.col < cols) {
        const cloned = cloneBoard(board);
        swapCells(cloned, current, right);
        if (findMatches(cloned).size > 0) {
          return true;
        }
      }

      if (down.row < rows) {
        const cloned = cloneBoard(board);
        swapCells(cloned, current, down);
        if (findMatches(cloned).size > 0) {
          return true;
        }
      }
    }
  }

  return false;
}

export function findFirstPossibleMove(
  board: Board,
): [Position, Position] | null {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const current = { row, col };
      const right = { row, col: col + 1 };
      const down = { row: row + 1, col };

      if (right.col < cols) {
        const cloned = cloneBoard(board);
        swapCells(cloned, current, right);
        if (findMatches(cloned).size > 0) {
          return [current, right];
        }
      }

      if (down.row < rows) {
        const cloned = cloneBoard(board);
        swapCells(cloned, current, down);
        if (findMatches(cloned).size > 0) {
          return [current, down];
        }
      }
    }
  }

  return null;
}
