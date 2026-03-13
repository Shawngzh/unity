import type { Board, MatchSet, Position } from "@/types/game";

const keyOf = (row: number, col: number) => `${row},${col}`;

function addLineMatches(
  cells: MatchSet,
  row: number,
  startCol: number,
  endCol: number,
) {
  for (let col = startCol; col <= endCol; col += 1) {
    cells.add(keyOf(row, col));
  }
}

function addColumnMatches(
  cells: MatchSet,
  col: number,
  startRow: number,
  endRow: number,
) {
  for (let row = startRow; row <= endRow; row += 1) {
    cells.add(keyOf(row, col));
  }
}

export function parseMatchSet(set: MatchSet): Position[] {
  return Array.from(set).map((key) => {
    const [row, col] = key.split(",").map(Number);
    return { row, col };
  });
}

export function findMatches(board: Board): MatchSet {
  const matches: MatchSet = new Set();
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  for (let row = 0; row < rows; row += 1) {
    let runStart = 0;
    for (let col = 1; col <= cols; col += 1) {
      const current = col < cols ? board[row][col] : Number.NaN;
      const previous = board[row][col - 1];
      if (current !== previous) {
        const runLength = col - runStart;
        if (runLength >= 3 && previous >= 0) {
          addLineMatches(matches, row, runStart, col - 1);
        }
        runStart = col;
      }
    }
  }

  for (let col = 0; col < cols; col += 1) {
    let runStart = 0;
    for (let row = 1; row <= rows; row += 1) {
      const current = row < rows ? board[row][col] : Number.NaN;
      const previous = board[row - 1][col];
      if (current !== previous) {
        const runLength = row - runStart;
        if (runLength >= 3 && previous >= 0) {
          addColumnMatches(matches, col, runStart, row - 1);
        }
        runStart = row;
      }
    }
  }

  return matches;
}
