<template>
  <svg
    v-if="svgWidth > 0 && svgHeight > 0 && pathD"
    fill="none"
    :width="svgWidth"
    :height="svgHeight"
    xmlns="http://www.w3.org/2000/svg"
    :class="['pointer-events-none absolute top-0 left-0 transform-gpu', $attrs.class]"
    :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
    aria-hidden="true"
  >
    <!-- 静态底层轨道 -->
    <path
      :d="pathD"
      :stroke="pathColor"
      :stroke-width="pathWidth"
      :stroke-opacity="highlighted ? Math.min(pathOpacity + 0.25, 0.75) : pathOpacity"
      stroke-linecap="round"
    />

    <!-- 柔和发光底晕 -->
    <path
      v-if="!reducedMotion"
      :d="pathD"
      pathLength="100"
      :stroke="`url(#${gradientId})`"
      :stroke-width="highlighted ? pathWidth * 3.2 : pathWidth * 2.4"
      :stroke-opacity="highlighted ? 0.34 : 0.18"
      stroke-linecap="round"
      :class="['beam-stroke', reverse ? 'beam-reverse' : 'beam-forward']"
      :style="beamStyle"
    />

    <!-- 沿着实际曲线行进的高亮渐变光束 -->
    <path
      :d="pathD"
      pathLength="100"
      :stroke="`url(#${gradientId})`"
      :stroke-width="highlighted ? pathWidth + 0.75 : pathWidth + 0.25"
      :stroke-opacity="reducedMotion ? 0.45 : 1"
      stroke-linecap="round"
      :class="reducedMotion ? undefined : ['beam-stroke', reverse ? 'beam-reverse' : 'beam-forward']"
      :style="reducedMotion ? undefined : beamStyle"
    />

    <defs>
      <linearGradient
        :id="gradientId"
        gradientUnits="userSpaceOnUse"
        :x1="coords.startX"
        :y1="coords.startY"
        :x2="coords.endX"
        :y2="coords.endY"
      >
        <stop offset="0%" :stop-color="gradientStartColor" />
        <stop offset="50%" :stop-color="gradientStartColor" />
        <stop offset="100%" :stop-color="gradientStopColor" />
      </linearGradient>
    </defs>
  </svg>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<{
  containerRef: HTMLElement | null
  fromRef: HTMLElement | null
  toRef: HTMLElement | null
  curvature?: number
  reverse?: boolean
  highlighted?: boolean
  pathColor?: string
  pathWidth?: number
  pathOpacity?: number
  gradientStartColor?: string
  gradientStopColor?: string
  delay?: number
  duration?: number
  startXOffset?: number
  startYOffset?: number
  endXOffset?: number
  endYOffset?: number
}>(), {
  curvature: 0,
  reverse: false,
  highlighted: false,
  pathColor: '#cbd5e1',
  pathWidth: 1.75,
  pathOpacity: 0.35,
  gradientStartColor: '#38bdf8',
  gradientStopColor: '#2563eb',
  delay: 0,
  duration: 3.6,
  startXOffset: 0,
  startYOffset: 0,
  endXOffset: 0,
  endYOffset: 0,
})

const gradientId = useId()
const pathD = ref('')
const svgWidth = ref(0)
const svgHeight = ref(0)
const coords = ref({ startX: 0, startY: 0, endX: 1, endY: 0 })
const reducedMotion = ref(false)

let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null

const beamStyle = computed(() => ({
  '--beam-duration': `${props.duration}s`,
  '--beam-delay': `${props.delay}s`,
}))

const updatePath = () => {
  const container = props.containerRef
  const from = props.fromRef
  const to = props.toRef
  if (!container || !from || !to) return

  const containerRect = container.getBoundingClientRect()
  const rectA = from.getBoundingClientRect()
  const rectB = to.getBoundingClientRect()
  if (!containerRect.width || !containerRect.height) return

  svgWidth.value = containerRect.width
  svgHeight.value = containerRect.height

  const startX = rectA.left - containerRect.left + rectA.width / 2 + props.startXOffset
  const startY = rectA.top - containerRect.top + rectA.height / 2 + props.startYOffset
  const endX = rectB.left - containerRect.left + rectB.width / 2 + props.endXOffset
  const endY = rectB.top - containerRect.top + rectB.height / 2 + props.endYOffset

  coords.value = { startX, startY, endX, endY }

  const controlX = (startX + endX) / 2
  const controlY = (startY + endY) / 2 + props.curvature

  pathD.value = `M ${startX.toFixed(1)},${startY.toFixed(1)} Q ${controlX.toFixed(1)},${controlY.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`
}

const bindObserver = () => {
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(() => {
    updatePath()
  })
  if (props.containerRef) resizeObserver.observe(props.containerRef)
  if (props.fromRef) resizeObserver.observe(props.fromRef)
  if (props.toRef) resizeObserver.observe(props.toRef)
}

watch(
  () => [
    props.containerRef,
    props.fromRef,
    props.toRef,
    props.curvature,
    props.startXOffset,
    props.startYOffset,
    props.endXOffset,
    props.endYOffset,
  ],
  async () => {
    await nextTick()
    bindObserver()
    updatePath()
  },
)

const onMotionChange = (event: MediaQueryListEvent) => {
  reducedMotion.value = event.matches
}

onMounted(async () => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)

  await nextTick()
  bindObserver()
  updatePath()
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  motionQuery?.removeEventListener('change', onMotionChange)
  motionQuery = null
})
</script>

<style scoped>
.beam-stroke {
  stroke-dasharray: 26 120;
  will-change: stroke-dashoffset;
}

.beam-forward {
  stroke-dashoffset: 126;
  animation: beam-travel-forward var(--beam-duration, 3.6s) cubic-bezier(0.22, 1, 0.36, 1) var(--beam-delay, 0s) infinite;
}

.beam-reverse {
  stroke-dashoffset: -26;
  animation: beam-travel-reverse var(--beam-duration, 3.6s) cubic-bezier(0.22, 1, 0.36, 1) var(--beam-delay, 0s) infinite;
}

@keyframes beam-travel-forward {
  0% {
    stroke-dashoffset: 126;
  }
  100% {
    stroke-dashoffset: -26;
  }
}

@keyframes beam-travel-reverse {
  0% {
    stroke-dashoffset: -26;
  }
  100% {
    stroke-dashoffset: 126;
  }
}

@media (prefers-reduced-motion: reduce) {
  .beam-stroke {
    animation: none;
    stroke-dasharray: none;
  }
}
</style>
