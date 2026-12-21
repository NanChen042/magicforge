<template>
  <div
    :class="['agent-visualizer inline-flex items-center justify-center select-none', `state-${state}`, `size-${size}`]"
    role="img"
    :aria-label="`Agent state: ${state}`"
  >
    <!-- 1. Grid: 点阵扩散脉冲（灵感画板潜空间渲染 / 深度思考） -->
    <div
      v-if="variant === 'grid'"
      class="grid place-items-center"
      :style="{
        gridTemplateColumns: `repeat(${gridCount}, minmax(0, 1fr))`,
        gap: size === 'sm' ? '4px' : size === 'lg' ? '7px' : '5px',
      }"
    >
      <span
        v-for="cell in gridCells"
        :key="cell.index"
        class="av-grid-dot rounded-full"
        :class="[
          size === 'sm' ? 'w-1.5 h-1.5' : size === 'lg' ? 'w-2.5 h-2.5' : 'w-2 h-2',
          isActiveState ? 'bg-blue-600' : 'bg-slate-400',
        ]"
        :style="{ '--cell-delay': `${cell.delay}s` }"
      />
    </div>

    <!-- 2. Bar: 律动音柱（可由实时 Web Audio levels 驱动，或按状态律动） -->
    <div
      v-else-if="variant === 'bar'"
      class="inline-flex items-center justify-center"
      :class="size === 'sm' ? 'h-5 gap-1' : size === 'lg' ? 'h-14 gap-1.5' : 'h-8 gap-1'"
    >
      <span
        v-for="(bar, idx) in barItems"
        :key="idx"
        class="av-bar-pill rounded-full transition-all duration-100"
        :class="[
          size === 'sm' ? 'w-1' : size === 'lg' ? 'w-1.5' : 'w-1',
          isActiveState ? 'bg-blue-600' : 'bg-slate-300',
        ]"
        :style="bar.style"
      />
    </div>

    <!-- 3. Radial: 径向声环（适用于实时拾音与声音播报态） -->
    <div
      v-else-if="variant === 'radial'"
      class="relative flex items-center justify-center"
      :class="size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-28 h-28' : 'w-20 h-20'"
    >
      <span
        v-for="(spoke, idx) in radialSpokes"
        :key="idx"
        class="av-radial-spoke absolute rounded-full origin-bottom"
        :class="isActiveState ? 'bg-blue-600' : 'bg-slate-300'"
        :style="spoke.style"
      />
      <span
        class="rounded-full bg-blue-600/12 border border-blue-500/30"
        :class="size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-9 h-9' : 'w-6 h-6'"
      />
    </div>

    <!-- 4. Aura: 浅色背景专属呼吸能量光晕 -->
    <div
      v-else-if="variant === 'aura'"
      class="relative flex items-center justify-center"
      :class="size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-24 h-24' : 'w-16 h-16'"
    >
      <span
        class="av-aura-outer absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500/25 via-sky-400/25 to-indigo-500/25 blur-md"
      />
      <span
        class="av-aura-inner relative rounded-full bg-gradient-to-tr from-blue-600 via-sky-500 to-indigo-500 shadow-[0_8px_24px_-6px_rgba(37,99,235,0.45)]"
        :class="size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-10 h-10' : 'w-6 h-6'"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type VisualizerVariant = 'grid' | 'bar' | 'radial' | 'aura'
export type VisualizerState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'rendering'

const props = withDefaults(defineProps<{
  variant?: VisualizerVariant
  state?: VisualizerState
  levels?: number[]
  size?: 'sm' | 'md' | 'lg'
}>(), {
  variant: 'grid',
  state: 'idle',
  levels: undefined,
  size: 'md',
})

const isActiveState = computed(() => props.state !== 'idle')

// 1. Grid 配置
const gridCount = computed(() => (props.size === 'lg' ? 7 : 5))
const gridCells = computed(() => {
  const n = gridCount.value
  const center = (n - 1) / 2
  const cells: { index: number; delay: number }[] = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const dist = Math.hypot(r - center, c - center)
      cells.push({
        index: r * n + c,
        delay: Number((dist * 0.14).toFixed(2)),
      })
    }
  }
  return cells
})

// 2. Bar 配置
const barItems = computed(() => {
  const hasLevels = Array.isArray(props.levels) && props.levels.length > 0
  const count = hasLevels
    ? props.levels!.length
    : (props.size === 'sm' ? 5 : props.size === 'lg' ? 16 : 9)
  const maxPx = props.size === 'sm' ? 18 : props.size === 'lg' ? 48 : 28

  return Array.from({ length: count }, (_, idx) => {
    if (hasLevels) {
      const lv = Math.min(1, Math.max(0.08, props.levels![idx] ?? 0.08))
      return {
        style: {
          height: `${Math.round(4 + lv * maxPx)}px`,
          '--bar-delay': '0s',
        },
      }
    }
    const centerRatio = 1 - Math.abs(idx - (count - 1) / 2) / (count / 2 + 0.5)
    const basePx = Math.round(6 + centerRatio * (maxPx * 0.72))
    return {
      style: {
        height: `${basePx}px`,
        '--bar-delay': `${(idx * 0.08).toFixed(2)}s`,
      },
    }
  })
})

// 3. Radial 配置
const radialSpokes = computed(() => {
  const count = props.size === 'lg' ? 24 : 16
  const radius = props.size === 'sm' ? 14 : props.size === 'lg' ? 36 : 24
  const hasLevels = Array.isArray(props.levels) && props.levels.length > 0

  return Array.from({ length: count }, (_, idx) => {
    const angle = (360 / count) * idx
    const level = hasLevels
      ? Math.min(1, Math.max(0.1, props.levels![idx % props.levels!.length] ?? 0.1))
      : 0.45
    const spokeHeight = props.size === 'sm'
      ? Math.round(4 + level * 6)
      : props.size === 'lg'
        ? Math.round(7 + level * 14)
        : Math.round(5 + level * 10)

    return {
      style: {
        width: props.size === 'lg' ? '3px' : '2px',
        height: `${spokeHeight}px`,
        transform: `rotate(${angle}deg) translateY(-${radius}px)`,
        '--spoke-delay': `${((idx / count) * 1.1).toFixed(2)}s`,
      },
    }
  })
})
</script>

<style scoped>
/* Grid 脉冲 */
.state-idle .av-grid-dot {
  opacity: 0.25;
}
.state-listening .av-grid-dot,
.state-thinking .av-grid-dot,
.state-speaking .av-grid-dot,
.state-rendering .av-grid-dot {
  animation: av-grid-ripple 1.45s cubic-bezier(0.4, 0, 0.2, 1) var(--cell-delay, 0s) infinite;
}

@keyframes av-grid-ripple {
  0%, 100% {
    transform: scale(0.72);
    opacity: 0.22;
  }
  45% {
    transform: scale(1.18);
    opacity: 1;
  }
}

/* Bar 律动 */
.state-thinking .av-bar-pill,
.state-speaking .av-bar-pill,
.state-rendering .av-bar-pill {
  animation: av-bar-pulse 0.95s ease-in-out var(--bar-delay, 0s) infinite;
}

@keyframes av-bar-pulse {
  0%, 100% {
    transform: scaleY(0.55);
    opacity: 0.65;
  }
  50% {
    transform: scaleY(1.15);
    opacity: 1;
  }
}

/* Radial 声环 */
.state-listening .av-radial-spoke,
.state-speaking .av-radial-spoke,
.state-thinking .av-radial-spoke,
.state-rendering .av-radial-spoke {
  animation: av-radial-pulse 1.2s ease-in-out var(--spoke-delay, 0s) infinite;
}

@keyframes av-radial-pulse {
  0%, 100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}

/* Aura 呼吸光晕 */
.av-aura-outer {
  animation: av-aura-breathe 2.6s ease-in-out infinite;
}
.av-aura-inner {
  animation: av-aura-core 2.6s ease-in-out infinite;
}
.state-thinking .av-aura-outer,
.state-rendering .av-aura-outer,
.state-speaking .av-aura-outer {
  animation-duration: 1.4s;
}
.state-thinking .av-aura-inner,
.state-rendering .av-aura-inner,
.state-speaking .av-aura-inner {
  animation-duration: 1.4s;
}

@keyframes av-aura-breathe {
  0%, 100% {
    transform: scale(0.9);
    opacity: 0.55;
  }
  50% {
    transform: scale(1.22);
    opacity: 0.95;
  }
}

@keyframes av-aura-core {
  0%, 100% {
    transform: scale(0.94);
  }
  50% {
    transform: scale(1.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .av-grid-dot,
  .av-bar-pill,
  .av-radial-spoke,
  .av-aura-outer,
  .av-aura-inner {
    animation: none !important;
  }
}
</style>
