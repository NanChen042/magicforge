<template>
  <div class="ig-wrap" :class="compact ? 'w-full h-full' : 'w-full'" :style="compact ? undefined : wrapStyle">
    <div
      class="ig-canvas"
      :class="compact ? 'w-full h-full rounded-none border-0' : 'w-full rounded-[16px]'"
      :style="compact ? undefined : canvasStyle"
      role="img"
      :aria-label="prompt ? `正在生成图像：${prompt}` : '正在生成图像'"
    >
      <span class="ig-dots" aria-hidden="true" />
      <span class="ig-glow" aria-hidden="true" />
      <span class="ig-sweep" aria-hidden="true" />
      <span v-if="formattedResolution" class="ig-res">{{ formattedResolution }}</span>
    </div>

    <div v-if="showMeta" class="ig-meta">
      <div class="ig-meta-top">
        <span class="ig-label">正在生成图像</span>
        <span v-if="hasNumericProgress" class="ig-pct">
          {{ clampedProgress }}%<template v-if="estimatedTime"> · 约 {{ estimatedTime }}s</template>
        </span>
      </div>
      <span v-if="prompt" class="ig-prompt">“{{ prompt }}”</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{
  prompt?: string;
  resolution?: string;
  progress?: number;
  estimatedTime?: number;
  compact?: boolean;
  showMeta?: boolean;
}>(), {
  prompt: '',
  resolution: '',
  progress: undefined,
  estimatedTime: undefined,
  compact: false,
  showMeta: true,
});

const hasNumericProgress = computed(() => typeof props.progress === 'number' && Number.isFinite(props.progress));

const clampedProgress = computed(() => {
  if (!hasNumericProgress.value) return 0;
  return Math.max(4, Math.min(100, Math.round(props.progress as number)));
});

const formattedResolution = computed(() => {
  const raw = (props.resolution || '').trim();
  if (!raw) return '1024 × 1024';
  return raw.replace(/\s*[xX×*]\s*/, ' × ');
});

const parsedDims = computed(() => {
  const match = /^(\d+)\s*[xX×*]\s*(\d+)$/.exec((props.resolution || '').trim());
  if (!match) return { w: 1024, h: 1024 };
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (w <= 0 || h <= 0) return { w: 1024, h: 1024 };
  return { w, h };
});

const wrapStyle = computed(() => {
  const ratio = parsedDims.value.w / parsedDims.value.h;
  const maxW = ratio < 0.65 ? 190 : ratio < 0.9 ? 235 : ratio > 1.25 ? 320 : 260;
  return { width: `${maxW}px`, maxWidth: '100%' };
});

const canvasStyle = computed(() => ({
  aspectRatio: `${parsedDims.value.w} / ${parsedDims.value.h}`,
}));
</script>

<style scoped>
.ig-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-family: inherit;
  user-select: none;
}

.ig-canvas {
  position: relative;
  overflow: hidden;
  background: #f5f8ff;
  border: 1px solid rgba(37, 99, 235, 0.1);
}

.ig-dots {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(37, 99, 235, 0.22) 1.15px, transparent 1.15px);
  background-size: 14px 14px;
  -webkit-mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, #000 45%, rgba(0, 0, 0, 0.45) 100%);
  mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, #000 45%, rgba(0, 0, 0, 0.45) 100%);
  animation: ig-dot-breathe 3.6s ease-in-out infinite alternate;
}

.ig-glow {
  position: absolute;
  inset: -30%;
  pointer-events: none;
  background:
    radial-gradient(circle at 35% 35%, rgba(37, 99, 235, 0.26), transparent 52%),
    radial-gradient(circle at 70% 68%, rgba(56, 189, 248, 0.26), transparent 55%);
  filter: blur(24px);
  animation: ig-glow-drift 7s ease-in-out infinite alternate;
}

.ig-sweep {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.ig-sweep::after {
  content: "";
  position: absolute;
  inset: -20% 0;
  width: 65%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.28) 25%,
    rgba(255, 255, 255, 0.82) 50%,
    rgba(191, 219, 254, 0.48) 65%,
    transparent 100%
  );
  transform: translateX(-120%) skewX(-18deg);
  animation: ig-sweep-pass 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

.ig-res {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 2px 7px;
  border-radius: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
  color: #475569;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.24);
}

.ig-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-inline: 2px;
}

.ig-meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ig-label {
  font-size: 12.5px;
  font-weight: 500;
  background: linear-gradient(110deg, #334155 35%, #2563eb 50%, #334155 65%);
  background-size: 260% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: ig-label-shimmer 2.8s linear infinite;
}

.ig-pct {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: #64748b;
}

.ig-prompt {
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

@keyframes ig-dot-breathe {
  0% { opacity: 0.6; }
  100% { opacity: 1; }
}

@keyframes ig-glow-drift {
  0% { transform: translate(-4%, -3%) scale(1); }
  100% { transform: translate(5%, 4%) scale(1.08); }
}

@keyframes ig-label-shimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: -160% 50%; }
}

@keyframes ig-sweep-pass {
  0% { transform: translateX(-120%) skewX(-18deg); }
  100% { transform: translateX(220%) skewX(-18deg); }
}

@media (prefers-reduced-motion: reduce) {
  .ig-dots,
  .ig-glow,
  .ig-sweep::after,
  .ig-label {
    animation: none !important;
  }
}
</style>
