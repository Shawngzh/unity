import { MATCH_SCORE_RULES } from "@/utils";

function pointKey(row, col) {
  return `${row}_${col}`;
}

function toPoint(key) {
  const [row, col] = key.split("_").map((n) => Number(n));
  return { row, col };
}

function collectLineGroups(board, minMatch = 3) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const groups = [];

  for (let row = 0; row < rows; row += 1) {
    let startCol = 0;
    while (startCol < cols) {
      const type = board[row][startCol].type;
      let endCol = startCol + 1;
      while (endCol < cols && board[row][endCol].type === type) {
        endCol += 1;
      }
      if (type >= 0 && endCol - startCol >= minMatch) {
        groups.push({
          type,
          source: "line",
          axis: "row",
          points: Array.from({ length: endCol - startCol }, (_, index) => ({
            row,
            col: startCol + index,
          })),
        });
      }
      startCol = endCol;
    }
  }

  for (let col = 0; col < cols; col += 1) {
    let startRow = 0;
    while (startRow < rows) {
      const type = board[startRow][col].type;
      let endRow = startRow + 1;
      while (endRow < rows && board[endRow][col].type === type) {
        endRow += 1;
      }
      if (type >= 0 && endRow - startRow >= minMatch) {
        groups.push({
          type,
          source: "line",
          axis: "col",
          points: Array.from({ length: endRow - startRow }, (_, index) => ({
            row: startRow + index,
            col,
          })),
        });
      }
      startRow = endRow;
    }
  }

  return groups;
}

function collectSquareGroups(board) {
  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const groups = [];

  for (let row = 0; row < rows - 1; row += 1) {
    for (let col = 0; col < cols - 1; col += 1) {
      const type = board[row][col].type;
      if (type < 0) {
        continue;
      }
      if (
        board[row][col + 1].type === type &&
        board[row + 1][col].type === type &&
        board[row + 1][col + 1].type === type
      ) {
        groups.push({
          type,
          source: "square",
          axis: "square",
          points: [
            { row, col },
            { row, col: col + 1 },
            { row: row + 1, col },
            { row: row + 1, col: col + 1 },
          ],
        });
      }
    }
  }

  return groups;
}

function overlap(groupA, groupB) {
  const keys = new Set(
    groupA.points.map((point) => pointKey(point.row, point.col)),
  );
  return groupB.points.some((point) =>
    keys.has(pointKey(point.row, point.col)),
  );
}

function mergeGroups(groups) {
  const merged = [];

  groups.forEach((group) => {
    const target = merged.find(
      (item) => item.type === group.type && overlap(item, group),
    );

    if (!target) {
      merged.push({
        type: group.type,
        sources: [group.source],
        axes: [group.axis],
        points: [...group.points],
      });
      return;
    }

    target.sources.push(group.source);
    target.axes.push(group.axis);
    const pointMap = new Map(
      target.points.map((point) => [pointKey(point.row, point.col), point]),
    );
    group.points.forEach((point) => {
      pointMap.set(pointKey(point.row, point.col), point);
    });
    target.points = Array.from(pointMap.values());
  });

  return merged;
}

function classifyGroup(group) {
  const rowCounts = new Map();
  const colCounts = new Map();

  group.points.forEach(({ row, col }) => {
    rowCounts.set(row, (rowCounts.get(row) ?? 0) + 1);
    colCounts.set(col, (colCounts.get(col) ?? 0) + 1);
  });

  const size = group.points.length;
  const maxRow = Math.max(...rowCounts.values());
  const maxCol = Math.max(...colCounts.values());
  const isSquare =
    size === 4 &&
    rowCounts.size === 2 &&
    colCounts.size === 2 &&
    [...rowCounts.values()].every((count) => count === 2) &&
    [...colCounts.values()].every((count) => count === 2);

  if (isSquare) {
    return "square4";
  }
  if (maxRow >= 3 && maxCol >= 3 && size >= 5) {
    return "cross5";
  }
  if (size >= 5) {
    return "line5";
  }
  if (size === 4) {
    return "line4";
  }
  return "line3";
}

function scoreGroup(group) {
  const pattern = classifyGroup(group);
  const base = MATCH_SCORE_RULES[pattern] ?? MATCH_SCORE_RULES.line3;
  if (group.points.length <= 5) {
    return { pattern, score: base };
  }
  return {
    pattern,
    score: base + (group.points.length - 5) * MATCH_SCORE_RULES.extraCell,
  };
}

export function findLineMatches(board, minMatch = 3) {
  const result = findMatchResult(board, { mode: "line", minMatch });
  return result.points;
}

export function findConnectedMatches(board, startPoint, minMatch = 3) {
  if (!startPoint) {
    return [];
  }

  const rows = board.length;
  const cols = rows ? board[0].length : 0;
  const { row, col } = startPoint;
  if (row < 0 || row >= rows || col < 0 || col >= cols) {
    return [];
  }

  const type = board[row][col].type;
  if (type < 0) {
    return [];
  }

  const visited = new Set();
  const queue = [{ row, col }];
  const connected = [];

  while (queue.length) {
    const point = queue.shift();
    const key = `${point.row}_${point.col}`;
    if (visited.has(key)) {
      continue;
    }
    visited.add(key);

    const cell = board[point.row]?.[point.col];
    if (!cell || cell.type !== type) {
      continue;
    }

    connected.push(point);
    queue.push({ row: point.row - 1, col: point.col });
    queue.push({ row: point.row + 1, col: point.col });
    queue.push({ row: point.row, col: point.col - 1 });
    queue.push({ row: point.row, col: point.col + 1 });
  }

  return connected.length >= minMatch ? connected : [];
}

export function findMatchResult(board, options = {}) {
  const { mode = "line", startPoint, minMatch = 3 } = options;

  if (mode === "connected") {
    const points = findConnectedMatches(board, startPoint, minMatch);
    return {
      points,
      groups: points.length
        ? [
            {
              type: board[startPoint.row][startPoint.col].type,
              points,
              pattern: points.length >= 5 ? "cross5" : `line${points.length}`,
              score:
                MATCH_SCORE_RULES[`line${Math.min(points.length, 5)}`] ??
                points.length,
            },
          ]
        : [],
      totalScore:
        MATCH_SCORE_RULES[`line${Math.min(points.length, 5)}`] ?? points.length,
    };
  }

  const rawGroups = [
    ...collectLineGroups(board, minMatch),
    ...collectSquareGroups(board),
  ];
  const mergedGroups = mergeGroups(rawGroups).map((group) => {
    const scored = scoreGroup(group);
    return {
      ...group,
      pattern: scored.pattern,
      score: scored.score,
    };
  });

  const pointMap = new Map();
  mergedGroups.forEach((group) => {
    group.points.forEach((point) => {
      pointMap.set(pointKey(point.row, point.col), point);
    });
  });

  return {
    points: Array.from(pointMap.values()),
    groups: mergedGroups,
    totalScore: mergedGroups.reduce((sum, group) => sum + group.score, 0),
  };
}

export function findMatches(board, options = {}) {
  return findMatchResult(board, options).points;
}

export function hasAnyMatches(board, options = {}) {
  return findMatchResult(board, options).points.length > 0;
}
