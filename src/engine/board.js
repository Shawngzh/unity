let cellIdSeed = 1;

function nextCellId() {
  cellIdSeed += 1;
  return cellIdSeed;
}

export function createCell(type, row, col) {
  return {
    id: nextCellId(),
    type,
    row,
    col,
    state: "idle",
    special: null,
  };
}

export function createEmptyBoard(rows = 8, cols = 8) {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => createCell(-1, row, col)),
  );
}

export function createRandomBoard(options = {}) {
  const { rows = 8, cols = 8, kinds = 6 } = options;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => {
      const type = Math.floor(Math.random() * kinds);
      return createCell(type, row, col);
    }),
  );
}

export function cloneBoard(board) {
  return board.map((line) => line.map((cell) => ({ ...cell })));
}

export function isAdjacent(a, b) {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function swapCells(board, first, second) {
  const next = cloneBoard(board);
  const a = next[first.row][first.col];
  const b = next[second.row][second.col];

  next[first.row][first.col] = { ...b, row: first.row, col: first.col };
  next[second.row][second.col] = { ...a, row: second.row, col: second.col };

  return next;
}

export function applyClearMarks(board, matches) {
  const next = cloneBoard(board);
  matches.forEach(({ row, col }) => {
    const cell = next[row]?.[col];
    if (cell) {
      cell.state = "clearing";
    }
  });
  return next;
}

export function clearMatchedCells(board, matches) {
  const next = cloneBoard(board);
  matches.forEach(({ row, col }) => {
    const cell = next[row]?.[col];
    if (cell) {
      cell.type = -1;
      cell.state = "empty";
      cell.special = null;
    }
  });
  return next;
}

export function collapseAndRefill(board, kinds = 6) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const next = cloneBoard(board);

  for (let col = 0; col < cols; col += 1) {
    const filled = [];
    for (let row = rows - 1; row >= 0; row -= 1) {
      const cell = next[row][col];
      if (cell.type >= 0) {
        filled.push(cell);
      }
    }

    let writeRow = rows - 1;
    filled.forEach((cell) => {
      const moved = cell.row !== writeRow;
      next[writeRow][col] = {
        ...cell,
        row: writeRow,
        col,
        state: moved ? "falling" : "idle",
      };
      writeRow -= 1;
    });

    while (writeRow >= 0) {
      const type = Math.floor(Math.random() * kinds);
      next[writeRow][col] = {
        ...createCell(type, writeRow, col),
        state: "falling",
      };
      writeRow -= 1;
    }
  }

  return next;
}

export function normalizeCellStates(board) {
  return board.map((line) =>
    line.map((cell) => ({
      ...cell,
      state: cell.type >= 0 ? "idle" : "empty",
    })),
  );
}

export function setAllCellStates(board, state) {
  return board.map((line) =>
    line.map((cell) => ({
      ...cell,
      state: cell.type >= 0 ? state : "empty",
    })),
  );
}

export function applyMatchOutcome(board, options = {}) {
  const next = cloneBoard(board);
  const clearPoints = options.clearPoints ?? [];
  const preserved = new Set(
    (options.specialSpawns ?? []).map((spawn) => `${spawn.row}_${spawn.col}`),
  );

  clearPoints.forEach(({ row, col }) => {
    const key = `${row}_${col}`;
    const cell = next[row]?.[col];
    if (!cell || preserved.has(key)) {
      return;
    }
    cell.type = -1;
    cell.state = "empty";
    cell.special = null;
  });

  (options.specialSpawns ?? []).forEach((spawn) => {
    const cell = next[spawn.row]?.[spawn.col];
    if (!cell) {
      return;
    }
    cell.type = spawn.type;
    cell.special = spawn.special;
    cell.state = "powering";
  });

  return next;
}

export function collectSpecialClearPoints(board, points) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const queue = [...points];
  const visited = new Set();
  const triggered = [];

  while (queue.length) {
    const point = queue.shift();
    const key = `${point.row}_${point.col}`;
    if (visited.has(key)) {
      continue;
    }
    visited.add(key);

    const cell = board[point.row]?.[point.col];
    if (!cell || cell.type < 0) {
      continue;
    }

    if (cell.special === "rocket-row") {
      triggered.push({ row: point.row, col: point.col, special: cell.special });
      for (let col = 0; col < cols; col += 1) {
        queue.push({ row: point.row, col });
      }
    }

    if (cell.special === "rocket-col") {
      triggered.push({ row: point.row, col: point.col, special: cell.special });
      for (let row = 0; row < rows; row += 1) {
        queue.push({ row, col: point.col });
      }
    }

    if (cell.special === "bomb") {
      triggered.push({ row: point.row, col: point.col, special: cell.special });
      for (let row = point.row - 1; row <= point.row + 1; row += 1) {
        for (let col = point.col - 1; col <= point.col + 1; col += 1) {
          if (row >= 0 && row < rows && col >= 0 && col < cols) {
            queue.push({ row, col });
          }
        }
      }
    }
  }

  return {
    points: Array.from(visited).map((key) => {
      const [row, col] = key.split("_").map((value) => Number(value));
      return { row, col };
    }),
    triggered,
  };
}
