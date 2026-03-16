<template>
  <view class="page">
    <view class="status-bar">
      <view class="status-item">
        <text class="label">关卡</text>
        <text class="value">{{ gameStore.level }}</text>
      </view>
      <view class="status-item">
        <text class="label">得分</text>
        <text class="value">{{ gameStore.score }}</text>
      </view>
      <view class="status-item">
        <text class="label">目标</text>
        <text class="value">{{ gameStore.targetScore }}</text>
      </view>
      <view class="status-item">
        <text class="label">最高</text>
        <text class="value">{{ gameStore.bestScore }}</text>
      </view>
    </view>

    <view class="chain-banner" :class="{ show: chainCount > 1 }">
      <text>连锁 x{{ chainCount }}</text>
    </view>

    <view class="board-wrap">
      <view
        class="board"
        :class="{ shaking: boardShake, 'hue-shift': boardHueShift }"
        :style="boardStyle"
      >
        <view
          v-for="cell in flatBoard"
          :key="cell.id"
          class="cell"
          :class="cellClasses(cell)"
          :style="tileStyle(cell)"
          @tap="onCellTap(cell)"
        >
          <text class="icon" :class="{ 'icon-special': cell.special }">{{
            displayIcon(cell)
          }}</text>
        </view>
      </view>

      <view class="flash-overlay" :class="flashClass" />
      <view
        class="rainbow-sweep"
        :class="{ active: rainbowSweepActive, dual: rainbowSweepDual }"
      />

      <ParticleLayer
        :rows="boardSize.rows"
        :cols="boardSize.cols"
        :points="burstPoints"
        :trigger="burstToken"
        :enabled="gameStore.settings.effectsOn"
      />
    </view>

    <view class="actions">
      <button class="btn" @tap="handleReset">重置棋盘</button>
      <button class="btn secondary" @tap="checkMatches">检测三消</button>
    </view>

    <view class="actions">
      <button class="btn ghost" @tap="toggleSound">
        音效: {{ gameStore.settings.soundOn ? "开" : "关" }}
      </button>
      <button class="btn ghost" @tap="toggleEffects">
        特效: {{ gameStore.settings.effectsOn ? "开" : "关" }}
      </button>
    </view>

    <view class="tips">
      <text>操作：先点一个元素，再点相邻元素交换。</text>
      <text>规则：交换成功后会自动执行消除、下落、补位与连锁。</text>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import ParticleLayer from "@/components/ParticleLayer.vue";
import { useGameBoard } from "@/composables/useGameBoard";
import { useGameStore } from "@/stores/game";
import { GAME_CONFIG, TILE_THEMES } from "@/utils";

const gameStore = useGameStore();
const {
  board,
  burstPoints,
  burstToken,
  chainCount,
  isResolving,
  selectedCell,
  boardSize,
  resetBoard,
  selectCell,
  detectMatches,
  inspectMatches,
} = useGameBoard({
  rows: GAME_CONFIG.gridRows,
  cols: GAME_CONFIG.gridCols,
  kinds: GAME_CONFIG.elementKinds,
  clearAnimationMs: GAME_CONFIG.clearAnimationMs,
  fallAnimationMs: GAME_CONFIG.fallAnimationMs,
  swapAnimationMs: GAME_CONFIG.swapAnimationMs,
  shuffleAnimationMs: GAME_CONFIG.shuffleAnimationMs,
});

const flatBoard = computed(() => board.value.flat());
const boardStyle = computed(() => ({
  gridTemplateColumns: `repeat(${boardSize.value.cols}, 1fr)`,
}));
const flashClass = ref("");
const boardShake = ref(false);
const boardHueShift = ref(false);
const rainbowSweepActive = ref(false);
const rainbowSweepDual = ref(false);
let h5AudioContext = null;

onMounted(() => {
  gameStore.hydrateFromStorage();
});

function tileMeta(cell) {
  if (cell.type < 0) {
    return { icon: "", color: "transparent", light: "transparent" };
  }
  return TILE_THEMES[cell.type % TILE_THEMES.length];
}

function tileStyle(cell) {
  const meta = tileMeta(cell);
  return {
    background: `linear-gradient(160deg, ${meta.light} 0%, ${meta.color} 100%)`,
    opacity: cell.type >= 0 ? 1 : 0,
  };
}

function displayIcon(cell) {
  if (cell.special === "rocket-row") {
    return "⇆";
  }
  if (cell.special === "rocket-col") {
    return "⇅";
  }
  if (cell.special === "bomb") {
    return "✹";
  }
  if (cell.special === "rainbow") {
    return "✦";
  }
  return tileMeta(cell).icon;
}

function cellClasses(cell) {
  return [
    { selected: isSelected(cell) },
    `state-${cell.state}`,
    `tile-${Math.max(cell.type, 0)}`,
    cell.special ? `special-${cell.special}` : "",
  ];
}

function vibrate(type = "light") {
  if (!gameStore.settings.effectsOn) {
    return;
  }

  try {
    uni.vibrateShort({ type });
  } catch (error) {
    uni.vibrateShort();
  }
}

function triggerBoardFx(kind) {
  boardShake.value = true;
  flashClass.value = `flash-${kind}`;

  if (["rainbowColor", "doubleRainbow"].includes(kind)) {
    boardHueShift.value = true;
    rainbowSweepDual.value = kind === "doubleRainbow";
    rainbowSweepActive.value = true;
    setTimeout(() => {
      boardHueShift.value = false;
    }, 80);
    setTimeout(() => {
      rainbowSweepActive.value = false;
      rainbowSweepDual.value = false;
    }, 520);
  }

  setTimeout(() => {
    boardShake.value = false;
  }, 260);

  setTimeout(() => {
    flashClass.value = "";
  }, 320);
}

function playWavePitchRings(ringBursts) {
  if (
    !gameStore.settings.soundOn ||
    !Array.isArray(ringBursts) ||
    !ringBursts.length
  ) {
    return;
  }

  // #ifdef H5
  if (typeof window !== "undefined") {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    if (!h5AudioContext) {
      h5AudioContext = new AudioCtx();
    }
    if (h5AudioContext.state === "suspended") {
      h5AudioContext.resume();
    }

    let offsetMs = 0;
    ringBursts.forEach((burst) => {
      const rings = Math.min(16, Math.max(1, burst.rings || 1));
      const base = burst.effect === "colorBombWave" ? 390 : 420;
      for (let i = 0; i < rings; i += 1) {
        const when = h5AudioContext.currentTime + offsetMs / 1000;
        const osc = h5AudioContext.createOscillator();
        const gain = h5AudioContext.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(base + i * 34, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(0.055, when + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);

        osc.connect(gain);
        gain.connect(h5AudioContext.destination);
        osc.start(when);
        osc.stop(when + 0.09);
        offsetMs += 58;
      }
    });
  }
  // #endif
}

function isSelected(cell) {
  return (
    selectedCell.value &&
    selectedCell.value.row === cell.row &&
    selectedCell.value.col === cell.col
  );
}

async function onCellTap(cell) {
  if (isResolving.value) {
    return;
  }

  const result = await selectCell(cell);
  if (result.totalCleared) {
    gameStore.addScore(result.totalScore);

    if (result.comboKind) {
      uni.showToast({
        title: comboSkillLabel(result.comboKind),
        icon: "none",
      });
      vibrate(vibrationTypeForCombo(result.comboKind));
      triggerBoardFx(result.comboKind);
    }

    if (result.ringBursts?.length) {
      playWavePitchRings(result.ringBursts);
    }

    if (result.patterns?.length) {
      const specialPattern = result.patterns.find(
        (pattern) => pattern !== "line3",
      );
      if (specialPattern) {
        uni.showToast({
          title: patternLabel(specialPattern),
          icon: "none",
        });
        vibrate(vibrationTypeForPattern(specialPattern));
      }
    }

    if (result.createdSpecials?.length) {
      const latest = result.createdSpecials[result.createdSpecials.length - 1];
      uni.showToast({
        title: specialCreatedLabel(latest.special),
        icon: "none",
      });
    }

    if (result.triggeredSpecials?.length) {
      const latestTrigger = result.triggeredSpecials[0];
      uni.showToast({
        title: specialTriggeredLabel(latestTrigger.special),
        icon: "none",
      });
      vibrate("heavy");
      triggerBoardFx(latestTrigger.special);
    }

    if (result.combo > 1 && gameStore.settings.effectsOn) {
      uni.showToast({
        title: `连锁 x${result.combo}`,
        icon: "none",
      });
    }

    if (gameStore.score >= gameStore.targetScore) {
      uni.showToast({
        title: "目标达成，进入下一关",
        icon: "none",
      });
      gameStore.setLevel(gameStore.level + 1);
      gameStore.resetRound();
      resetBoard();
    }
    if (result.shuffled) {
      uni.showToast({
        title: "无可用步，已自动洗牌",
        icon: "none",
      });
    }
  } else if (result.reverted) {
    uni.showToast({
      title: "未形成三消",
      icon: "none",
    });
  }
}

function checkMatches() {
  const matches = inspectMatches("line");
  uni.showToast({
    title: `当前可消除: ${matches.points.length} 格`,
    icon: "none",
  });
}

function patternLabel(pattern) {
  if (pattern === "square4") {
    return "田字消除 +9";
  }
  if (pattern === "cross5") {
    return "T/十字消除 +14";
  }
  if (pattern === "line4") {
    return "四连消除 +7";
  }
  if (pattern === "line5") {
    return "五连消除 +12";
  }
  return "三连消除 +3";
}

function specialCreatedLabel(special) {
  if (special === "rocket-row") {
    return "生成横向强化块";
  }
  if (special === "rocket-col") {
    return "生成纵向强化块";
  }
  if (special === "bomb") {
    return "生成炸弹块";
  }
  if (special === "rainbow") {
    return "生成彩虹块";
  }
  return "生成强化块";
}

function specialTriggeredLabel(special) {
  if (special === "rocket-row") {
    return "横向强化触发";
  }
  if (special === "rocket-col") {
    return "纵向强化触发";
  }
  if (special === "bomb") {
    return "炸弹块触发";
  }
  if (special === "rainbow") {
    return "彩虹块触发";
  }
  return "特殊块触发";
}

function vibrationTypeForPattern(pattern) {
  if (pattern === "line4") {
    return "medium";
  }
  if (["line5", "square4", "cross5"].includes(pattern)) {
    return "heavy";
  }
  return "light";
}

function comboSkillLabel(kind) {
  if (kind === "rocketCross") {
    return "双火箭组合技";
  }
  if (kind === "rocketBomb") {
    return "火箭炸弹组合技";
  }
  if (kind === "doubleBomb") {
    return "双炸弹组合技";
  }
  if (kind === "rocketColor") {
    return "火箭同色打击";
  }
  if (kind === "colorBomb") {
    return "炸弹同色清除";
  }
  if (kind === "rainbowColor") {
    return "彩虹同色清除";
  }
  if (kind === "doubleRainbow") {
    return "双彩虹全屏清除";
  }
  return "特殊组合技";
}

function vibrationTypeForCombo(kind) {
  if (kind === "rocketCross") {
    return "medium";
  }
  return "heavy";
}

function handleReset() {
  resetBoard();
  gameStore.resetRound();
}

function toggleSound() {
  gameStore.toggleSound();
}

function toggleEffects() {
  gameStore.toggleEffects();
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding: 24rpx;
  background: linear-gradient(180deg, #f8f1dc 0%, #f4ead0 100%);
}

.status-bar {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.status-item {
  padding: 16rpx;
  border-radius: 16rpx;
  background: #fff7df;
  box-shadow: 0 6rpx 18rpx rgba(76, 49, 17, 0.12);
}

.label {
  display: block;
  font-size: 22rpx;
  color: #7a664f;
}

.value {
  display: block;
  margin-top: 6rpx;
  font-size: 34rpx;
  font-weight: 700;
  color: #3d2e1b;
}

.board {
  display: grid;
  gap: 10rpx;
  padding: 12rpx;
  border-radius: 18rpx;
  background: #f0dfb7;
}

.board-wrap {
  position: relative;
  overflow: hidden;
}

.board.shaking {
  animation: boardShake 0.24s linear;
}

.board.hue-shift {
  filter: hue-rotate(34deg) saturate(1.28);
}

.cell {
  aspect-ratio: 1 / 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14rpx;
  color: #2f220f;
  font-size: 38rpx;
  font-weight: 600;
  transition:
    transform 0.18s ease,
    opacity 0.18s ease,
    box-shadow 0.18s ease;
}

.icon-special {
  font-size: 50rpx;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.96);
}

.cell.selected {
  transform: scale(1.06);
  box-shadow: 0 0 0 4rpx rgba(197, 116, 28, 0.32);
}

.cell.state-clearing {
  transform: scale(0.72);
  opacity: 0;
}

.cell.state-falling {
  transform: translateY(-6rpx);
}

.cell.state-shuffling {
  transform: scale(0.86);
  opacity: 0.12;
}

.cell.state-powering {
  transform: scale(1.08);
}

.cell.special-rocket-row,
.cell.special-rocket-col,
.cell.special-bomb,
.cell.special-rainbow {
  box-shadow: inset 0 0 0 4rpx rgba(255, 255, 255, 0.34);
}

.cell.special-bomb {
  animation: bombPulse 1.2s ease-in-out infinite;
}

.cell.special-rainbow {
  animation: rainbowPulse 1.4s ease-in-out infinite;
}

.cell.special-rocket-row::after,
.cell.special-rocket-col::after {
  content: "";
  position: absolute;
  inset: 10rpx;
  border-radius: 10rpx;
  pointer-events: none;
}

.cell.special-rocket-row::after {
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.42) 50%,
    transparent 100%
  );
}

.cell.special-rocket-col::after {
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(255, 255, 255, 0.42) 50%,
    transparent 100%
  );
}

.icon {
  text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.18);
}

.flash-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  z-index: 2;
}

.flash-rocketCross,
.flash-rocketColor,
.flash-rocket-row,
.flash-rocket-col {
  opacity: 0.58;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.03) 0%,
    rgba(131, 196, 255, 0.38) 50%,
    rgba(255, 255, 255, 0.03) 100%
  );
}

.flash-bomb,
.flash-doubleBomb,
.flash-colorBomb,
.flash-colorBombWave,
.flash-rainbowColor,
.flash-doubleRainbow,
.flash-rocketBomb {
  opacity: 0.62;
  background: radial-gradient(
    circle,
    rgba(255, 244, 184, 0.72) 0%,
    rgba(255, 153, 111, 0.34) 42%,
    rgba(255, 255, 255, 0) 72%
  );
}

.rainbow-sweep {
  position: absolute;
  inset: -10%;
  pointer-events: none;
  opacity: 0;
  z-index: 2;
  background: linear-gradient(
    90deg,
    rgba(255, 80, 80, 0) 0%,
    rgba(255, 168, 89, 0.35) 16%,
    rgba(248, 230, 123, 0.36) 32%,
    rgba(130, 220, 132, 0.36) 48%,
    rgba(122, 198, 255, 0.36) 64%,
    rgba(163, 138, 255, 0.34) 80%,
    rgba(255, 80, 80, 0) 100%
  );
  transform: translateX(-130%) skewX(-12deg);
}

.rainbow-sweep.active {
  animation: rainbowSweep 0.52s ease-out;
}

.rainbow-sweep.active.dual {
  animation: rainbowSweepDual 0.56s ease-out;
}

.actions {
  margin-top: 24rpx;
  display: flex;
  gap: 16rpx;
}

.btn {
  flex: 1;
  border-radius: 14rpx;
  background: #c98237;
  color: #fff;
  font-size: 28rpx;
}

.btn.secondary {
  background: #8a9f5f;
}

.btn.ghost {
  background: #f2e5bf;
  color: #533d1d;
}

.chain-banner {
  height: 46rpx;
  margin-bottom: 12rpx;
  color: #8c5f2c;
  opacity: 0;
  transition: opacity 0.18s ease;
}

.chain-banner.show {
  opacity: 1;
}

.tips {
  margin-top: 18rpx;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  font-size: 24rpx;
  color: #7a664f;
}

@keyframes bombPulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

@keyframes rainbowPulse {
  0%,
  100% {
    filter: saturate(1) brightness(1);
  }
  50% {
    filter: saturate(1.45) brightness(1.18);
  }
}

@keyframes boardShake {
  0% {
    transform: translate3d(0, 0, 0);
  }
  25% {
    transform: translate3d(-6rpx, 0, 0);
  }
  50% {
    transform: translate3d(6rpx, 0, 0);
  }
  75% {
    transform: translate3d(-4rpx, 0, 0);
  }
  100% {
    transform: translate3d(0, 0, 0);
  }
}

@keyframes rainbowSweep {
  0% {
    opacity: 0;
    transform: translateX(-130%) skewX(-12deg);
  }
  20% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
    transform: translateX(130%) skewX(-12deg);
  }
}

@keyframes rainbowSweepDual {
  0% {
    opacity: 0;
    transform: translateX(-130%) skewX(-12deg);
  }
  18% {
    opacity: 0.85;
  }
  52% {
    opacity: 0.6;
    transform: translateX(0%) skewX(-12deg);
  }
  100% {
    opacity: 0;
    transform: translateX(130%) skewX(-12deg);
  }
}
</style>
