import {
  createCell,
  createRandomBoard,
  normalizeCellStates,
  swapCells,
} from "./board";
import { findMatches } from "./match";

function randomType(kinds) {
  return Math.floor(Math.random() * kinds);
}

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function removeImmediateMatches(board, kinds = 6, maxPass = 12) {
  let next = normalizeCellStates(board);

  for (let pass = 0; pass < maxPass; pass += 1) {
    const matches = findMatches(next, { mode: "line", minMatch: 3 });
    if (!matches.length) {
      return next;
    }

    next = next.map((line) => line.map((cell) => ({ ...cell })));
    matches.forEach(({ row, col }) => {
      const current = next[row][col];
      next[row][col] = {
        ...current,
        type: randomType(kinds),
        state: "idle",
      };
    });
  }

  return next;
}

export function hasAvailableMove(board) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (col + 1 < cols) {
        const swapped = swapCells(board, { row, col }, { row, col: col + 1 });
        if (findMatches(swapped, { mode: "line", minMatch: 3 }).length) {
          return true;
        }
      }
      if (row + 1 < rows) {
        const swapped = swapCells(board, { row, col }, { row: row + 1, col });
        if (findMatches(swapped, { mode: "line", minMatch: 3 }).length) {
          return true;
        }
      }
    }
  }

  return false;
}

export function shuffleBoardTypes(board, kinds = 6) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const pool = shuffleArray(board.flat().map((cell) => cell.type));

  let cursor = 0;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => {
      const type = pool[cursor] >= 0 ? pool[cursor] : randomType(kinds);
      cursor += 1;
      return {
        ...createCell(type, row, col),
        state: "falling",
      };
    }),
  );
}

export function shuffleUntilPlayable(board, options = {}) {
  const kinds = options.kinds ?? 6;
  const maxAttempts = options.maxAttempts ?? 24;

  for (let i = 0; i < maxAttempts; i += 1) {
    const shuffled = shuffleBoardTypes(board, kinds);
    const cleaned = removeImmediateMatches(shuffled, kinds);
    if (hasAvailableMove(cleaned)) {
      return normalizeCellStates(cleaned);
    }
  }

  return normalizeCellStates(board);
}

export function createPlayableBoard(options = {}) {
  const rows = options.rows ?? 8;
  const cols = options.cols ?? 8;
  const kinds = options.kinds ?? 6;
  const maxAttempts = options.maxAttempts ?? 24;

  for (let i = 0; i < maxAttempts; i += 1) {
    const randomBoard = createRandomBoard({ rows, cols, kinds });
    const cleaned = removeImmediateMatches(randomBoard, kinds);
    if (hasAvailableMove(cleaned)) {
      return normalizeCellStates(cleaned);
    }
  }

  return normalizeCellStates(createRandomBoard({ rows, cols, kinds }));
}
