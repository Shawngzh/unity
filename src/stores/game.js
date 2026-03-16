import { defineStore } from "pinia";
import {
  calcTargetScore,
  DEFAULT_SETTINGS,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from "@/utils";

export const useGameStore = defineStore("game", {
  state: () => ({
    level: 1,
    score: 0,
    targetScore: calcTargetScore(1),
    bestScore: 0,
    settings: {
      ...DEFAULT_SETTINGS,
    },
  }),
  actions: {
    hydrateFromStorage() {
      const progress = loadProgress(null);
      if (progress) {
        this.level = progress.level ?? this.level;
        this.score = progress.score ?? this.score;
        this.bestScore = progress.bestScore ?? this.bestScore;
      }

      const settings = loadSettings(null);
      if (settings) {
        this.settings = {
          ...this.settings,
          ...settings,
        };
      }

      this.targetScore = calcTargetScore(this.level);
    },
    persistProgress() {
      saveProgress({
        level: this.level,
        score: this.score,
        bestScore: this.bestScore,
      });
    },
    persistSettings() {
      saveSettings({
        ...this.settings,
      });
    },
    setLevel(level) {
      this.level = level;
      this.targetScore = calcTargetScore(level);
      this.persistProgress();
    },
    addScore(points) {
      this.score += points;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      this.persistProgress();
    },
    resetRound() {
      this.score = 0;
      this.targetScore = calcTargetScore(this.level);
      this.persistProgress();
    },
    toggleSound() {
      this.settings.soundOn = !this.settings.soundOn;
      this.persistSettings();
    },
    toggleEffects() {
      this.settings.effectsOn = !this.settings.effectsOn;
      this.persistSettings();
    },
  },
});
