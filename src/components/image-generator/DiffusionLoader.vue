<template>
  <div class="diffusion-loader relative w-full h-full overflow-hidden bg-slate-50 select-none">
    <!-- 潜空间漂移流体色块 -->
    <div
      aria-hidden="true"
      class="dl-blob dl-blob-1 pointer-events-none absolute -top-1/4 -left-1/4 w-[85%] h-[85%] rounded-full bg-radial from-blue-400/35 via-sky-300/20 to-transparent blur-2xl"
    />
    <div
      aria-hidden="true"
      class="dl-blob dl-blob-2 pointer-events-none absolute -bottom-1/4 -right-1/4 w-[85%] h-[85%] rounded-full bg-radial from-indigo-400/30 via-blue-300/20 to-transparent blur-2xl"
    />
    <div
      aria-hidden="true"
      class="dl-blob dl-blob-3 pointer-events-none absolute inset-[12%] rounded-full bg-radial from-cyan-300/25 via-sky-200/15 to-transparent blur-2xl"
    />

    <!-- 细腻磨砂底纹 + 玻璃扫光 -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 backdrop-blur-[18px] bg-white/35"
    />
    <div
      aria-hidden="true"
      class="dl-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent skew-x-[-18deg]"
    />

    <!-- 极简显影阶段信息与 2px 进度条 -->
    <div
      class="relative z-10 h-full w-full flex flex-col items-center justify-center text-center"
      :class="compact ? 'p-4 gap-2.5' : 'p-6 gap-3.5'"
    >
      <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/75 backdrop-blur-md border border-white/80 shadow-2xs">
        <span class="relative flex h-1.5 w-1.5">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
          <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-600" />
        </span>
        <span class="text-xs font-medium text-slate-700">{{ stageLabel }}</span>
      </div>

      <div class="w-36 sm:w-44 space-y-1.5">
        <div class="w-full h-[2px] rounded-full bg-slate-900/10 overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300 rounded-full"
            :style="{ width: `${Math.max(4, Math.min(100, progress))}%` }"
          />
        </div>
        <div class="text-[11px] font-mono tabular-nums text-slate-500">
          {{ progress }}% · 约 {{ estimatedTime }}s
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{
  progress?: number;
  estimatedTime?: number;
  compact?: boolean;
}>(), {
  progress: 0,
  estimatedTime: 12,
  compact: false,
});

const stageLabel = computed(() => {
  if (props.progress < 30) return '解析画面构图';
  if (props.progress < 75) return '潜空间去噪中';
  return '细节显影中';
});
</script>

<style scoped>
.dl-blob-1 {
  animation: dl-drift-a 6.5s ease-in-out infinite alternate;
}
.dl-blob-2 {
  animation: dl-drift-b 7.5s ease-in-out infinite alternate;
}
.dl-blob-3 {
  animation: dl-drift-c 5.5s ease-in-out infinite alternate;
}
.dl-sheen {
  animation: dl-sweep 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

@keyframes dl-drift-a {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(22%, 16%) scale(1.18); }
}
@keyframes dl-drift-b {
  0% { transform: translate(0, 0) scale(1.05); }
  100% { transform: translate(-20%, -18%) scale(0.92); }
}
@keyframes dl-drift-c {
  0% { transform: scale(0.9) rotate(0deg); opacity: 0.7; }
  100% { transform: scale(1.15) rotate(25deg); opacity: 1; }
}
@keyframes dl-sweep {
  0% { transform: translateX(-120%) skewX(-18deg); }
  100% { transform: translateX(340%) skewX(-18deg); }
}

@media (prefers-reduced-motion: reduce) {
  .dl-blob,
  .dl-sheen {
    animation: none !important;
  }
}
</style>
