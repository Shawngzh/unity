<template>
  <canvas
    class="particle-canvas"
    type="2d"
    :canvas-id="canvasId"
    :id="canvasId"
    :width="width"
    :height="height"
    :style="canvasStyle"
  />
</template>

<script setup>
import { computed, getCurrentInstance, onBeforeUnmount, watch } from "vue";
import { TILE_THEMES } from "@/utils";

const props = defineProps({
  rows: {
    type: Number,
    required: true,
  },
  cols: {
    type: Number,
    required: true,
  },
  points: {
    type: Array,
    default: () => [],
  },
  trigger: {
    type: Number,
    default: 0,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
});

const instance = getCurrentInstance();
const canvasId = `particle_${Math.random().toString(36).slice(2, 10)}`;
const unit = 100;
const width = computed(() => props.cols * unit);
const height = computed(() => props.rows * unit);
const canvasStyle = computed(() => `width: 100%; height: 100%;`);

let timer = null;

function clearTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function makeParticles(points) {
  const particles = [];
  points.forEach(({ row, col, type, special, effect }) => {
    const cx = col * unit + unit / 2;
    const cy = row * unit + unit / 2;
    const meta = TILE_THEMES[type % TILE_THEMES.length] || {
      color: "#ffe6a0",
      light: "#fff2cc",
    };
    const mode = effect || special || "default";
    const particleCount =
      mode === "doubleRainbow"
        ? 28
        : mode === "doubleBomb"
          ? 22
          : mode === "rocketBomb"
            ? 18
            : 12;
    for (let i = 0; i < particleCount; i += 1) {
      const motion = buildMotion(mode, i, particleCount);
      particles.push({
        x: cx,
        y: cy,
        vx: motion.vx,
        vy: motion.vy,
        life: motion.life,
        alpha: 1,
        size: motion.size,
        color: meta.color,
        glow: meta.light,
      });
    }
  });
  return particles;
}

function buildMotion(mode, index, count) {
  const angle = (Math.PI * 2 * index) / count;
  if (mode === "rocket-row") {
    return {
      vx: (index % 2 === 0 ? 1 : -1) * (4 + Math.random() * 4),
      vy: (Math.random() - 0.5) * 1.6,
      life: 12 + Math.floor(Math.random() * 8),
      size: 3 + Math.random() * 3,
    };
  }
  if (mode === "rocket-col") {
    return {
      vx: (Math.random() - 0.5) * 1.6,
      vy: (index % 2 === 0 ? 1 : -1) * (4 + Math.random() * 4),
      life: 12 + Math.floor(Math.random() * 8),
      size: 3 + Math.random() * 3,
    };
  }
  if (["bomb", "doubleBomb"].includes(mode)) {
    return {
      vx: Math.cos(angle) * (3 + Math.random() * 4.5),
      vy: Math.sin(angle) * (3 + Math.random() * 4.5),
      life: 16 + Math.floor(Math.random() * 10),
      size: 4 + Math.random() * 4,
    };
  }
  if (mode === "rocketColor") {
    const horizontal = index % 2 === 0;
    return {
      vx: horizontal
        ? (index % 4 === 0 ? 1 : -1) * (3 + Math.random() * 5)
        : Math.cos(angle) * 2,
      vy: horizontal
        ? Math.sin(angle) * 1.4
        : (index % 4 === 1 ? 1 : -1) * (3 + Math.random() * 5),
      life: 16 + Math.floor(Math.random() * 8),
      size: 3 + Math.random() * 4,
    };
  }
  if (mode === "colorBomb") {
    return {
      vx: Math.cos(angle) * (2 + Math.random() * 2.5),
      vy: Math.sin(angle) * (2 + Math.random() * 2.5),
      life: 20 + Math.floor(Math.random() * 10),
      size: 4 + Math.random() * 5,
    };
  }
  if (mode === "colorBombWave") {
    const ring = 2 + (index % 3) * 1.5;
    return {
      vx: Math.cos(angle) * ring,
      vy: Math.sin(angle) * ring,
      life: 12 + (index % 3) * 4,
      size: 3 + Math.random() * 3.5,
    };
  }
  if (mode === "rainbowCharge") {
    return {
      vx: Math.cos(angle) * (0.8 + Math.random() * 1.2),
      vy: Math.sin(angle) * (0.8 + Math.random() * 1.2),
      life: 18 + Math.floor(Math.random() * 6),
      size: 3 + Math.random() * 4.5,
    };
  }
  if (mode === "rainbowColor") {
    return {
      vx: Math.cos(angle) * (2 + Math.random() * 3.5),
      vy: Math.sin(angle) * (2 + Math.random() * 3.5),
      life: 18 + Math.floor(Math.random() * 10),
      size: 3 + Math.random() * 5,
    };
  }
  if (mode === "doubleRainbow") {
    return {
      vx: Math.cos(angle) * (4 + Math.random() * 5),
      vy: Math.sin(angle) * (4 + Math.random() * 5),
      life: 22 + Math.floor(Math.random() * 10),
      size: 4 + Math.random() * 6,
    };
  }
  if (mode === "rocketCross") {
    const horizontal = index % 2 === 0;
    return {
      vx: horizontal
        ? (index % 4 === 0 ? 1 : -1) * (4 + Math.random() * 4)
        : (Math.random() - 0.5) * 1.2,
      vy: horizontal
        ? (Math.random() - 0.5) * 1.2
        : (index % 4 === 1 ? 1 : -1) * (4 + Math.random() * 4),
      life: 14 + Math.floor(Math.random() * 8),
      size: 3 + Math.random() * 3,
    };
  }
  if (mode === "rocketBomb") {
    return {
      vx:
        Math.cos(angle) * (4 + Math.random() * 3) + (Math.random() - 0.5) * 1.5,
      vy:
        Math.sin(angle) * (4 + Math.random() * 3) + (Math.random() - 0.5) * 1.5,
      life: 16 + Math.floor(Math.random() * 10),
      size: 4 + Math.random() * 4,
    };
  }

  return {
    vx: Math.cos(angle) * (3 + Math.random() * 3),
    vy: Math.sin(angle) * (3 + Math.random() * 3),
    life: 14 + Math.floor(Math.random() * 10),
    size: 4 + Math.random() * 4,
  };
}

function drawParticles(points) {
  if (!props.enabled || !points.length) {
    return;
  }

  const ctx = uni.createCanvasContext(canvasId, instance?.proxy);
  const particles = makeParticles(points);
  let frame = 0;

  clearTimer();
  timer = setInterval(() => {
    frame += 1;
    ctx.clearRect(0, 0, width.value, height.value);

    particles.forEach((p) => {
      if (p.life <= 0) {
        return;
      }
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.alpha = Math.max(0, p.life / 20);

      ctx.beginPath();
      ctx.setFillStyle(hexToRgba(p.color, p.alpha));
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.setFillStyle(hexToRgba(p.glow, p.alpha * 0.55));
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.draw();

    if (frame > 22) {
      clearTimer();
      ctx.clearRect(0, 0, width.value, height.value);
      ctx.draw();
    }
  }, 16);
}

function hexToRgba(hex, alpha) {
  const value = hex.replace("#", "");
  const normalized =
    value.length === 3
      ? value
          .split("")
          .map((item) => item + item)
          .join("")
      : value;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

watch(
  () => props.trigger,
  () => {
    drawParticles(props.points || []);
  },
);

onBeforeUnmount(() => {
  clearTimer();
});
</script>

<style lang="scss" scoped>
.particle-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}
</style>
