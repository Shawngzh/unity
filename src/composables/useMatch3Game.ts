import { computed, ref } from "vue";
import {
  ANIMATION_MS,
  BOARD_SIZE,
  SCORE_PER_TILE,
  TILE_TYPES,
  getLevelTargetScore,
} from "@/config/game-config";
import { createInitialBoard } from "@/core/board/generator";
import { shuffleBoard } from "@/core/board/shuffle";
import { resolveSwapTurn } from "@/core/engine/turn";
import {
  findFirstPossibleMove,
  hasPossibleMove,
  isAdjacent,
} from "@/core/rules/move";
import type { Board, GamePhase, Position } from "@/types/game";

function keyOf(position: Position): string {
  return `${position.row},${position.col}`;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function useMatch3Game() {
  const board = ref<Board>(createInitialBoard(BOARD_SIZE, TILE_TYPES));
  const selected = ref<Position | null>(null);
  const score = ref(0);
  const level = ref(1);
  const cascades = ref(0);
  const removed = ref(0);
  const phase = ref<GamePhase>("idle");
  const activeRemovedKeys = ref<string[]>([]);
  const hintKeys = ref<string[]>([]);
  const lastShuffleTriggered = ref(false);

  const rows = computed(() => board.value.length);
  const cols = computed(() => board.value[0]?.length ?? 0);
  const targetScore = computed(() => getLevelTargetScore(level.value));
  const isLevelCleared = computed(() => score.value >= targetScore.value);
  const inputLocked = computed(() => phase.value !== "idle");

  function setPhase(nextPhase: GamePhase) {
    phase.value = nextPhase;
  }

  function clearHint() {
    hintKeys.value = [];
  }

  function showHint() {
    if (inputLocked.value || isLevelCleared.value) {
      return;
    }
    const hint = findFirstPossibleMove(board.value);
    hintKeys.value = hint ? [keyOf(hint[0]), keyOf(hint[1])] : [];
  }

  function tryAutoShuffleAfterTurn() {
    if (hasPossibleMove(board.value)) {
      return;
    }

    setPhase("shuffle");
    board.value = shuffleBoard(board.value, TILE_TYPES);
    lastShuffleTriggered.value = true;
    clearHint();
  }

  function resetBoard() {
    board.value = createInitialBoard(BOARD_SIZE, TILE_TYPES);
    selected.value = null;
    cascades.value = 0;
    removed.value = 0;
    activeRemovedKeys.value = [];
    clearHint();
    lastShuffleTriggered.value = false;
    setPhase("idle");

    if (!hasPossibleMove(board.value)) {
      board.value = shuffleBoard(board.value, TILE_TYPES);
    }
  }

  function nextLevel() {
    level.value += 1;
    score.value = 0;
    resetBoard();
  }

  async function onCellTap(position: Position) {
    if (inputLocked.value || isLevelCleared.value) {
      return;
    }

    clearHint();

    if (!selected.value) {
      selected.value = position;
      return;
    }

    const source = selected.value;

    if (source.row === position.row && source.col === position.col) {
      selected.value = null;
      return;
    }

    if (!isAdjacent(source, position)) {
      selected.value = position;
      return;
    }

    selected.value = null;
    lastShuffleTriggered.value = false;

    const result = resolveSwapTurn(board.value, source, position, {
      tileTypes: TILE_TYPES,
      scorePerTile: SCORE_PER_TILE,
    });

    if (!result.accepted) {
      if (result.swappedBoard) {
        setPhase("swap");
        board.value = result.swappedBoard;
        await wait(ANIMATION_MS.swap);
        board.value = result.board;
        await wait(Math.floor(ANIMATION_MS.swap * 0.8));
      } else {
        setPhase("swap");
        await wait(ANIMATION_MS.swap);
      }
      setPhase("idle");
      return;
    }

    if (result.swappedBoard) {
      setPhase("swap");
      board.value = result.swappedBoard;
      await wait(ANIMATION_MS.swap);
    }

    for (const frame of result.cascadeFrames) {
      setPhase("remove");
      activeRemovedKeys.value = frame.removedPositions.map((item) =>
        keyOf(item),
      );
      await wait(ANIMATION_MS.remove);

      setPhase("drop");
      activeRemovedKeys.value = [];
      board.value = frame.boardAfterDrop;
      await wait(ANIMATION_MS.drop);
    }

    board.value = result.board;
    score.value += result.gainedScore;
    cascades.value = result.cascades;
    removed.value = result.totalRemoved;

    if (score.value >= targetScore.value) {
      setPhase("level-clear");
      return;
    }

    tryAutoShuffleAfterTurn();
    if (phase.value === "shuffle") {
      await wait(ANIMATION_MS.shuffle);
    }
    setPhase("idle");
  }

  return {
    board,
    selected,
    score,
    level,
    targetScore,
    isLevelCleared,
    cascades,
    removed,
    phase,
    activeRemovedKeys,
    hintKeys,
    inputLocked,
    lastShuffleTriggered,
    rows,
    cols,
    resetBoard,
    nextLevel,
    showHint,
    onCellTap,
  };
}
