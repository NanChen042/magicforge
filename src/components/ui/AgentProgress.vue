<template>
  <span
    role="status"
    :aria-label="`${label}，处理中`"
    class="inline-flex items-center gap-2.5 text-[13px] text-slate-500 select-none"
  >
    <span aria-hidden="true" class="ap-grid">
      <span
        v-for="cell in GRID_CELLS"
        :key="cell.id"
        class="ap-cell"
        :style="{ animationDelay: `${cell.delay}s` }"
      />
    </span>
    <span class="font-sans font-medium text-slate-600">{{ label }}</span>
    <span aria-hidden="true" class="font-mono text-[12px] tabular-nums text-slate-400">
      {{ formattedElapsed }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';

const GRID_CELLS = [
  { id: 'top-left', delay: 0 },
  { id: 'top-center', delay: 0.14 },
  { id: 'top-right', delay: 0.28 },
  { id: 'middle-left', delay: 0.42 },
  { id: 'middle-center', delay: 0.56 },
  { id: 'middle-right', delay: 0.7 },
  { id: 'bottom-left', delay: 0.84 },
  { id: 'bottom-center', delay: 0.98 },
  { id: 'bottom-right', delay: 1.12 },
];

const props = withDefaults(defineProps<{
  label?: string;
  elapsedSeconds?: number;
  initialSeconds?: number;
  running?: boolean;
}>(), {
  label: '正在思考',
  elapsedSeconds: undefined,
  initialSeconds: 0,
  running: true,
});

function formatElapsed(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = (safeSeconds % 60).toFixed(1);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

const internalSeconds = ref(props.initialSeconds);
let timer: number | null = null;

const stopTimer = () => {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
};

watch(
  () => [props.elapsedSeconds, props.running, props.initialSeconds] as const,
  ([controlled, running, initial]) => {
    stopTimer();
    if (controlled !== undefined || !running) return;
    const startedAt = performance.now() - initial * 1000;
    timer = window.setInterval(() => {
      internalSeconds.value = (performance.now() - startedAt) / 1000;
    }, 100);
  },
  { immediate: true },
);

onUnmounted(() => {
  stopTimer();
});

const formattedElapsed = computed(() =>
  formatElapsed(props.elapsedSeconds !== undefined ? props.elapsedSeconds : internalSeconds.value),
);
</script>

<style scoped>
.ap-grid {
  display: grid;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2px;
}

.ap-cell {
  border-radius: 1px;
  background-color: currentColor;
  animation: ap-pulse 1.55s cubic-bezier(0.77, 0, 0.175, 1) infinite;
}

@keyframes ap-pulse {
  0%, 100% {
    opacity: 0.28;
    transform: scale(0.72);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ap-cell {
    animation-name: ap-pulse-reduced;
  }
}

@keyframes ap-pulse-reduced {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 0.8; }
}
</style>
