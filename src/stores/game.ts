import { defineStore } from "pinia";
import { ref } from "vue";

export const useGameStore = defineStore("game", () => {
  const level = ref(1);
  const score = ref(0);

  function resetRound() {
    score.value = 0;
  }

  return {
    level,
    score,
    resetRound,
  };
});
