<template>
  <view class="page">
    <view class="header">
      <text class="title">消消乐</text>
      <text class="subtitle"
        >第一批核心模块已接入：初始化 + 交换判定 + 消除循环</text
      >
    </view>

    <view class="stats">
      <text>关卡：{{ level }}</text>
      <text>得分：{{ score }}</text>
      <text>目标：{{ targetScore }}</text>
      <text>本次消除：{{ removed }}</text>
      <text>连锁次数：{{ cascades }}</text>
      <text>棋盘：{{ rows }} x {{ cols }}</text>
      <text>阶段：{{ phaseLabel }}</text>
      <text v-if="lastShuffleTriggered">无解已自动洗牌</text>
    </view>

    <view class="panel">
      <view class="board-wrap">
        <view class="board" :style="boardStyle">
          <view
            v-for="(cell, index) in flatCells"
            :key="`${cell.row}-${cell.col}`"
            class="cell"
            :class="{
              selected: isSelected(cell.row, cell.col),
              hinting: isHint(cell.row, cell.col),
              removing: isRemoving(cell.row, cell.col),
              dropping: phase === 'drop',
              swapping: phase === 'swap',
            }"
            :style="{ backgroundColor: colors[cell.type % colors.length] }"
            @tap="onTap(cell.row, cell.col)"
          >
            <text class="label">{{ index + 1 }}</text>
          </view>
        </view>
        <view v-if="phase === 'shuffle'" class="shuffle-mask">
          <text class="shuffle-text">正在重排棋盘...</text>
        </view>
      </view>
    </view>

    <view class="actions">
      <button class="btn" :disabled="inputLocked" @tap="resetBoard">
        重置棋盘
      </button>
      <button class="btn hint-btn" :disabled="inputLocked" @tap="showHint">
        提示一步
      </button>
      <button v-if="isLevelCleared" class="btn next-btn" @tap="nextLevel">
        下一关
      </button>
    </view>

    <view v-if="isLevelCleared" class="level-clear"
      >关卡完成，点击“下一关”继续</view
    >
  </view>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useMatch3Game } from "@/composables/useMatch3Game";

const {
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
} = useMatch3Game();

const colors = [
  "#ff7a59",
  "#30a46c",
  "#2b9af3",
  "#f3b63a",
  "#a371f7",
  "#ef5da8",
];

const flatCells = computed(() => {
  const result: Array<{ row: number; col: number; type: number }> = [];
  for (let row = 0; row < board.value.length; row += 1) {
    for (let col = 0; col < board.value[row].length; col += 1) {
      result.push({ row, col, type: board.value[row][col] });
    }
  }
  return result;
});

const boardStyle = computed(() => ({
  gridTemplateColumns: `repeat(${cols.value}, minmax(0, 1fr))`,
}));

const phaseLabel = computed(() => {
  switch (phase.value) {
    case "swap":
      return "交换";
    case "remove":
      return "消除";
    case "drop":
      return "下落";
    case "shuffle":
      return "洗牌";
    case "level-clear":
      return "过关";
    default:
      return "待操作";
  }
});

function isSelected(row: number, col: number) {
  return selected.value?.row === row && selected.value?.col === col;
}

function isRemoving(row: number, col: number) {
  return activeRemovedKeys.value.includes(`${row},${col}`);
}

function isHint(row: number, col: number) {
  return hintKeys.value.includes(`${row},${col}`);
}

function onTap(row: number, col: number) {
  onCellTap({ row, col });
}
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 32rpx;
  background: linear-gradient(160deg, #f6f4ef 0%, #e9efe8 100%);
}

.header {
  margin-bottom: 24rpx;
}

.stats {
  display: grid;
  gap: 8rpx;
  margin-bottom: 16rpx;
  font-size: 26rpx;
  color: #2a3445;
}

.title {
  display: block;
  font-size: 52rpx;
  font-weight: 700;
  color: #1e2a3a;
}

.subtitle {
  display: block;
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #4f5b6b;
}

.panel {
  padding: 16rpx;
  border-radius: 20rpx;
  background-color: #ffffff;
  box-shadow: 0 8rpx 24rpx rgba(32, 43, 56, 0.08);
  color: #2a3445;
  font-size: 28rpx;
}

.board {
  display: grid;
  gap: 10rpx;
  padding: 14rpx;
  border-radius: 20rpx;
  background: rgba(255, 255, 255, 0.9);
}

.board-wrap {
  position: relative;
}

.cell {
  height: 72rpx;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: scale(1);
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease,
    opacity 0.14s ease;
}

.cell.selected {
  transform: scale(1.08);
  box-shadow: 0 0 0 4rpx rgba(30, 42, 58, 0.2);
}

.cell.swapping {
  transform: scale(1.03);
}

.cell.hinting {
  box-shadow:
    0 0 0 3rpx rgba(216, 139, 45, 0.45),
    0 0 18rpx rgba(216, 139, 45, 0.35);
  animation: hintPulse 0.9s ease-in-out infinite;
}

.cell.removing {
  opacity: 0.2;
  transform: scale(0.82);
}

.cell.dropping {
  animation: dropPulse 0.18s ease;
}

.label {
  font-size: 18rpx;
  color: rgba(255, 255, 255, 0.75);
}

.actions {
  margin-top: 20rpx;
  display: flex;
  gap: 16rpx;
}

.btn {
  background: #2f7c6e;
  color: #fff;
}

.next-btn {
  background: #d88b2d;
}

.hint-btn {
  background: #2a5db0;
}

.shuffle-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20rpx;
  background: rgba(30, 42, 58, 0.28);
  backdrop-filter: blur(2px);
  pointer-events: none;
  animation: shuffleFade 0.22s ease;
}

.shuffle-text {
  padding: 10rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.92);
  color: #1f3047;
  font-size: 24rpx;
  font-weight: 600;
}

.level-clear {
  margin-top: 18rpx;
  font-size: 26rpx;
  color: #1e2a3a;
  font-weight: 600;
}

@keyframes dropPulse {
  0% {
    transform: translateY(-8rpx);
  }
  100% {
    transform: translateY(0);
  }
}

@keyframes hintPulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.06);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes shuffleFade {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
</style>
