<script setup>
const COLORS = ["#34d399", "#10b981", "#fbbf24", "#fafafa"];
const PIECES = 60;

const random = (min, max) => min + Math.random() * (max - min);

const pieces = Array.from({ length: PIECES }, (_, index) => ({
  left: `${random(0, 100)}%`,
  width: `${random(6, 10)}px`,
  height: `${random(8, 16)}px`,
  backgroundColor: COLORS[index % COLORS.length],
  animationDelay: `${random(0, 0.6)}s`,
  animationDuration: `${random(2, 3.2)}s`,
  "--drift": `${random(-80, 80)}px`,
  "--spin": `${random(360, 1080)}deg`,
}));
</script>

<template>
  <div class="fixed inset-0 overflow-hidden pointer-events-none z-50" aria-hidden="true">
    <span v-for="(style, index) in pieces" :key="index" class="confetti-piece" :style="style"></span>
  </div>
</template>

<style scoped>
.confetti-piece {
  position: absolute;
  top: -20px;
  border-radius: 2px;
  opacity: 0;
  animation: confetti-fall linear forwards;
}

@keyframes confetti-fall {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg);
  }
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(var(--drift), 105vh) rotate(var(--spin));
  }
}

@media (prefers-reduced-motion: reduce) {
  .confetti-piece {
    display: none;
  }
}
</style>
