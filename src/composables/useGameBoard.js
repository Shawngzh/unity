import { computed, ref } from "vue";
import {
  applyClearMarks,
  applyMatchOutcome,
  collectSpecialClearPoints,
  collapseAndRefill,
  createPlayableBoard,
  findMatchResult,
  findMatches,
  hasAvailableMove,
  isAdjacent,
  normalizeCellStates,
  setAllCellStates,
  shuffleUntilPlayable,
  swapCells,
} from "@/engine";
import { GAME_CONFIG, SPECIAL_COMBO_SCORE_RULES } from "@/utils";

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function pointEquals(point, target) {
  return point.row === target.row && point.col === target.col;
}

function chooseSpawnPoint(group, swapPair) {
  const preferred = [swapPair?.current, swapPair?.previous].filter(Boolean);
  const hit = preferred.find((point) =>
    group.points.some((item) => pointEquals(item, point)),
  );
  if (hit) {
    return hit;
  }

  if (group.pattern === "cross5") {
    const rowCounts = new Map();
    const colCounts = new Map();
    group.points.forEach(({ row, col }) => {
      rowCounts.set(row, (rowCounts.get(row) ?? 0) + 1);
      colCounts.set(col, (colCounts.get(col) ?? 0) + 1);
    });
    const centerRow = Array.from(rowCounts.entries()).sort(
      (a, b) => b[1] - a[1],
    )[0][0];
    const centerCol = Array.from(colCounts.entries()).sort(
      (a, b) => b[1] - a[1],
    )[0][0];
    return { row: centerRow, col: centerCol };
  }

  return group.points[Math.floor(group.points.length / 2)];
}

function specialForGroup(group) {
  if (group.pattern === "line4") {
    return group.axes?.includes("col") ? "rocket-col" : "rocket-row";
  }
  if (group.pattern === "line5") {
    return "rainbow";
  }
  if (["square4", "cross5"].includes(group.pattern)) {
    return "bomb";
  }
  return null;
}

function createSpecialSpawns(board, groups, swapPair) {
  return groups
    .map((group) => {
      const special = specialForGroup(group);
      if (!special) {
        return null;
      }

      const anchor = chooseSpawnPoint(group, swapPair);
      const origin = board[anchor.row]?.[anchor.col];
      if (!origin) {
        return null;
      }

      return {
        row: anchor.row,
        col: anchor.col,
        type: origin.type,
        special,
        pattern: group.pattern,
      };
    })
    .filter(Boolean);
}

function uniquePoints(points) {
  const map = new Map();
  points.forEach((point) => {
    map.set(`${point.row}_${point.col}`, point);
  });
  return Array.from(map.values());
}

function collectRows(board, rows) {
  const cols = board[0]?.length ?? 0;
  return rows.flatMap((row) =>
    Array.from({ length: cols }, (_, col) => ({ row, col })),
  );
}

function collectCols(board, cols) {
  const rows = board.length;
  return cols.flatMap((col) =>
    Array.from({ length: rows }, (_, row) => ({ row, col })),
  );
}

function collectArea(board, center, radius) {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const points = [];
  for (let row = center.row - radius; row <= center.row + radius; row += 1) {
    for (let col = center.col - radius; col <= center.col + radius; col += 1) {
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        points.push({ row, col });
      }
    }
  }
  return points;
}

function collectTypePoints(board, type) {
  return board.flatMap((line) =>
    line
      .filter((cell) => cell.type === type)
      .map((cell) => ({ row: cell.row, col: cell.col })),
  );
}

function collectAllPoints(board) {
  return board.flatMap((line) =>
    line
      .filter((cell) => cell.type >= 0)
      .map((cell) => ({ row: cell.row, col: cell.col })),
  );
}

function chunkByManhattanRings(points, center) {
  const buckets = new Map();
  points.forEach((point) => {
    const distance =
      Math.abs(point.row - center.row) + Math.abs(point.col - center.col);
    const list = buckets.get(distance) ?? [];
    list.push(point);
    buckets.set(distance, list);
  });

  return Array.from(buckets.keys())
    .sort((a, b) => a - b)
    .map((distance) => buckets.get(distance));
}

function comboRule(firstSpecial, secondSpecial) {
  const specials = [firstSpecial, secondSpecial].sort().join("+");
  if (specials.includes("bomb") && specials.includes("rocket")) {
    return "rocketBomb";
  }
  if (specials === "bomb+bomb") {
    return "doubleBomb";
  }
  if (specials.includes("rocket")) {
    return "rocketCross";
  }
  return null;
}

function buildSpecialSwapResult(board, first, second) {
  const comboKind = comboRule(first.special, second.special);
  if (!comboKind) {
    return null;
  }

  let points = [];
  if (comboKind === "rocketCross") {
    points = uniquePoints([
      ...collectRows(board, [first.row, second.row]),
      ...collectCols(board, [first.col, second.col]),
    ]);
  }

  if (comboKind === "rocketBomb") {
    const rowSet = new Set([
      first.row - 1,
      first.row,
      first.row + 1,
      second.row - 1,
      second.row,
      second.row + 1,
    ]);
    const colSet = new Set([
      first.col - 1,
      first.col,
      first.col + 1,
      second.col - 1,
      second.col,
      second.col + 1,
    ]);
    const safeRows = Array.from(rowSet).filter(
      (row) => row >= 0 && row < board.length,
    );
    const safeCols = Array.from(colSet).filter(
      (col) => col >= 0 && col < (board[0]?.length ?? 0),
    );
    points = uniquePoints([
      ...collectRows(board, safeRows),
      ...collectCols(board, safeCols),
    ]);
  }

  if (comboKind === "doubleBomb") {
    points = uniquePoints([
      ...collectArea(board, first, 2),
      ...collectArea(board, second, 2),
    ]);
  }

  return {
    points,
    groups: [],
    totalScore:
      points.length +
      (SPECIAL_COMBO_SCORE_RULES[comboKind] ??
        SPECIAL_COMBO_SCORE_RULES.rocketCross),
    comboKind,
    effect: comboKind,
  };
}

function buildSpecialTargetResult(board, specialCell, normalCell) {
  if (!specialCell?.special || normalCell?.type < 0) {
    return null;
  }

  const targetPoints = collectTypePoints(board, normalCell.type);
  let points = [];
  let comboKind = null;

  if (specialCell.special === "rainbow") {
    if (normalCell.special === "rainbow") {
      points = uniquePoints(collectAllPoints(board));
      comboKind = "doubleRainbow";
    } else {
      points = uniquePoints([
        ...targetPoints,
        { row: specialCell.row, col: specialCell.col },
      ]);
      comboKind = "rainbowColor";
    }
  }

  if (specialCell.special === "bomb") {
    points = uniquePoints([
      ...targetPoints,
      { row: specialCell.row, col: specialCell.col },
    ]);
    comboKind = "colorBomb";
  }

  if (
    specialCell.special === "rocket-row" ||
    specialCell.special === "rocket-col"
  ) {
    const linePoints =
      specialCell.special === "rocket-row"
        ? collectRows(board, [specialCell.row])
        : collectCols(board, [specialCell.col]);
    points = uniquePoints([
      ...targetPoints,
      ...linePoints,
      { row: specialCell.row, col: specialCell.col },
    ]);
    comboKind = "rocketColor";
  }

  if (!comboKind || !points.length) {
    return null;
  }

  return {
    points,
    groups: [],
    totalScore:
      points.length +
      (SPECIAL_COMBO_SCORE_RULES[comboKind] ??
        SPECIAL_COMBO_SCORE_RULES.rocketColor),
    comboKind,
    effect: comboKind,
    batchEffect: comboKind === "colorBomb" ? "colorBombWave" : comboKind,
    clearBatches:
      comboKind === "colorBomb"
        ? chunkByManhattanRings(points, specialCell)
        : null,
    suppressSpecialExpansion: true,
  };
}

export function useGameBoard(options = {}) {
  const rows = options.rows ?? 8;
  const cols = options.cols ?? 8;
  const kinds = options.kinds ?? 6;
  const clearAnimationMs =
    options.clearAnimationMs ?? GAME_CONFIG.clearAnimationMs;
  const fallAnimationMs =
    options.fallAnimationMs ?? GAME_CONFIG.fallAnimationMs;
  const swapAnimationMs =
    options.swapAnimationMs ?? GAME_CONFIG.swapAnimationMs;
  const shuffleAnimationMs =
    options.shuffleAnimationMs ?? GAME_CONFIG.shuffleAnimationMs;

  const board = ref(createPlayableBoard({ rows, cols, kinds }));
  const selectedCell = ref(null);
  const isResolving = ref(false);
  const chainCount = ref(0);
  const burstToken = ref(0);
  const burstPoints = ref([]);

  const boardSize = computed(() => ({ rows, cols }));

  function resetBoard() {
    board.value = createPlayableBoard({ rows, cols, kinds });
    selectedCell.value = null;
    chainCount.value = 0;
    burstPoints.value = [];
  }

  async function playShuffleAnimation() {
    board.value = setAllCellStates(board.value, "shuffling");
    await wait(shuffleAnimationMs);

    board.value = shuffleUntilPlayable(board.value, { kinds });
    await wait(fallAnimationMs);

    board.value = normalizeCellStates(board.value);
  }

  async function resolveChains(initialMatches, swapPair) {
    let currentResult = initialMatches;
    let totalCleared = 0;
    let totalScore = 0;
    let combo = 0;
    const patterns = [];
    const createdSpecials = [];
    const triggeredSpecials = [];
    const ringBursts = [];

    while (currentResult.points.length) {
      combo += 1;
      chainCount.value = combo;
      const specialSpawns = createSpecialSpawns(
        board.value,
        currentResult.groups,
        swapPair,
      );
      const expanded = currentResult.suppressSpecialExpansion
        ? {
            points: currentResult.points,
            triggered: [],
          }
        : collectSpecialClearPoints(board.value, currentResult.points);

      const toBurstPoints = (points, effectOverride) =>
        points.map(({ row, col }) => {
          const cell = board.value[row]?.[col];
          return {
            row,
            col,
            type: cell?.type ?? -1,
            special: cell?.special ?? null,
            effect:
              effectOverride ?? currentResult.effect ?? cell?.special ?? null,
          };
        });

      if (currentResult.clearBatches?.length) {
        ringBursts.push({
          effect: currentResult.batchEffect ?? currentResult.effect ?? "wave",
          rings: currentResult.clearBatches.length,
        });
        for (const batch of currentResult.clearBatches) {
          burstPoints.value = toBurstPoints(batch, currentResult.batchEffect);
          burstToken.value += 1;
          board.value = applyClearMarks(board.value, batch);
          await wait(Math.max(90, Math.floor(clearAnimationMs * 0.4)));
        }
      } else {
        burstPoints.value = toBurstPoints(expanded.points);
        burstToken.value += 1;
        board.value = applyClearMarks(board.value, expanded.points);
        await wait(clearAnimationMs);
      }

      currentResult.groups.forEach((group) => {
        patterns.push(group.pattern);
      });
      createdSpecials.push(...specialSpawns);
      triggeredSpecials.push(...expanded.triggered);

      totalCleared += expanded.points.length;
      totalScore +=
        currentResult.totalScore +
        (expanded.points.length - currentResult.points.length);
      board.value = applyMatchOutcome(board.value, {
        clearPoints: expanded.points,
        specialSpawns,
      });

      const rainbowSpawn = specialSpawns.find(
        (item) => item.special === "rainbow",
      );
      if (rainbowSpawn) {
        burstPoints.value = [
          {
            row: rainbowSpawn.row,
            col: rainbowSpawn.col,
            type: rainbowSpawn.type,
            special: "rainbow",
            effect: "rainbowCharge",
          },
        ];
        burstToken.value += 1;
        await wait(300);
      }

      board.value = collapseAndRefill(board.value, kinds);
      await wait(fallAnimationMs);
      board.value = normalizeCellStates(board.value);

      currentResult = findMatchResult(board.value, { mode: "line" });
    }

    return {
      totalCleared,
      totalScore,
      combo,
      patterns,
      createdSpecials,
      triggeredSpecials,
      ringBursts,
      comboKind: initialMatches.comboKind ?? null,
      shuffled: false,
    };
  }

  async function selectCell(cell) {
    if (isResolving.value) {
      return { changed: false, locked: true };
    }

    if (!selectedCell.value) {
      selectedCell.value = cell;
      return { changed: false, reverted: false };
    }

    const previous = selectedCell.value;
    if (previous.row === cell.row && previous.col === cell.col) {
      selectedCell.value = null;
      return { changed: false, reverted: false };
    }

    if (!isAdjacent(previous, cell)) {
      selectedCell.value = cell;
      return { changed: false, reverted: false };
    }

    selectedCell.value = null;
    isResolving.value = true;
    chainCount.value = 0;

    board.value = swapCells(board.value, previous, cell);
    await wait(swapAnimationMs);
    const rainbowTarget =
      previous.special === "rainbow"
        ? buildSpecialTargetResult(board.value, previous, cell)
        : cell.special === "rainbow"
          ? buildSpecialTargetResult(board.value, cell, previous)
          : null;
    const specialTarget =
      previous.special && !cell.special
        ? buildSpecialTargetResult(board.value, previous, cell)
        : cell.special && !previous.special
          ? buildSpecialTargetResult(board.value, cell, previous)
          : null;
    const specialSwap =
      previous.special && cell.special
        ? buildSpecialSwapResult(board.value, previous, cell)
        : null;

    if (rainbowTarget?.points.length) {
      const resolved = await resolveChains(rainbowTarget, {
        previous,
        current: cell,
      });

      if (!hasAvailableMove(board.value)) {
        await playShuffleAnimation();
        chainCount.value = 0;
        resolved.shuffled = true;
      }

      isResolving.value = false;
      return { changed: true, reverted: false, ...resolved, locked: false };
    }

    if (specialTarget?.points.length) {
      const resolved = await resolveChains(specialTarget, {
        previous,
        current: cell,
      });

      if (!hasAvailableMove(board.value)) {
        await playShuffleAnimation();
        chainCount.value = 0;
        resolved.shuffled = true;
      }

      isResolving.value = false;
      return { changed: true, reverted: false, ...resolved, locked: false };
    }

    if (specialSwap?.points.length) {
      const resolved = await resolveChains(specialSwap, {
        previous,
        current: cell,
      });

      if (!hasAvailableMove(board.value)) {
        await playShuffleAnimation();
        chainCount.value = 0;
        resolved.shuffled = true;
      }

      isResolving.value = false;
      return { changed: true, reverted: false, ...resolved, locked: false };
    }

    const matches = findMatchResult(board.value, { mode: "line" });

    if (!matches.points.length) {
      board.value = swapCells(board.value, previous, cell);
      await wait(swapAnimationMs);
      isResolving.value = false;
      return { changed: false, reverted: true, locked: false };
    }

    const resolved = await resolveChains(matches, {
      previous,
      current: cell,
    });

    if (!hasAvailableMove(board.value)) {
      await playShuffleAnimation();
      chainCount.value = 0;
      resolved.shuffled = true;
    }

    isResolving.value = false;
    return { changed: true, reverted: false, ...resolved, locked: false };
  }

  function detectMatches(mode = "line") {
    return findMatches(board.value, { mode });
  }

  function inspectMatches(mode = "line") {
    return findMatchResult(board.value, { mode });
  }

  return {
    board,
    boardSize,
    chainCount,
    isResolving,
    burstToken,
    burstPoints,
    selectedCell,
    resetBoard,
    selectCell,
    detectMatches,
    inspectMatches,
  };
}
