export const GAME_CONFIG = {
  gridRows: 8,
  gridCols: 8,
  elementKinds: 6,
  baseTargetScore: 50,
  levelTargetStep: 10,
  clearAnimationMs: 180,
  fallAnimationMs: 180,
  swapAnimationMs: 120,
  shuffleAnimationMs: 220,
};

export const MATCH_SCORE_RULES = {
  line3: 3,
  line4: 7,
  line5: 12,
  square4: 9,
  cross5: 14,
  extraCell: 3,
};

export const SPECIAL_COMBO_SCORE_RULES = {
  rocketCross: 18,
  rocketBomb: 24,
  doubleBomb: 30,
  rocketColor: 22,
  colorBomb: 28,
  rainbowColor: 36,
  doubleRainbow: 60,
};

export const TILE_THEMES = [
  { icon: "🍎", color: "#ef6a5b", light: "#ffd8d2" },
  { icon: "🍋", color: "#d8a83c", light: "#ffeab8" },
  { icon: "🍃", color: "#6ea35f", light: "#dbf0c9" },
  { icon: "💧", color: "#5f95cc", light: "#d7e7ff" },
  { icon: "🍇", color: "#8b6ec2", light: "#e7dbff" },
  { icon: "⭐", color: "#d68145", light: "#ffe0cb" },
];

export const DEFAULT_SETTINGS = {
  soundOn: true,
  effectsOn: true,
};

export function calcTargetScore(level = 1) {
  return GAME_CONFIG.baseTargetScore + GAME_CONFIG.levelTargetStep * level;
}
