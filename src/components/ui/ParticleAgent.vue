<template>
  <div
    :class="['overflow-hidden', resolvedBgClass, $attrs.class]"
    @pointermove="handlePointerMove"
    @pointerleave="handlePointerLeave"
  >
    <div class="relative h-full w-full">
      <canvas
        v-if="!webglUnsupported"
        ref="canvasRef"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full"
      />
      <!-- Fallback ambient aura if WebGL is disabled -->
      <div
        v-else
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          class="h-64 w-64 rounded-full blur-3xl animate-pulse"
          :class="theme === 'light'
            ? 'bg-gradient-to-tr from-blue-200/50 via-sky-100/40 to-indigo-100/40'
            : 'bg-gradient-to-tr from-blue-600/25 via-sky-500/15 to-indigo-500/25'"
        />
      </div>

      <div class="absolute inset-0 grid place-items-center pointer-events-none">
        <div ref="slotRef" :class="density === 'mini' ? 'h-[94%] w-full' : 'h-[80%] w-full'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  createFigure,
  UNITS_PER_SLOT,
  type FigureEngine,
  type ParticleAgentState,
  type PointerState,
  type Rig,
} from '@/utils/particleAgentEngine';

defineOptions({
  inheritAttrs: false,
});

const props = withDefaults(defineProps<{
  state?: ParticleAgentState;
  theme?: 'dark' | 'light';
  density?: 'full' | 'mini';
  level?: number;
  followCursor?: boolean;
  paused?: boolean;
  rig?: { readonly current: Rig | null };
  bgClass?: string;
}>(), {
  state: 'idle',
  theme: 'dark',
  density: 'full',
  level: undefined,
  followCursor: true,
  paused: false,
  rig: undefined,
  bgClass: undefined,
});

const resolvedBgClass = computed(() => {
  if (props.bgClass) return props.bgClass;
  return props.theme === 'light' ? 'bg-white' : 'bg-black';
});

const canvasRef = ref<HTMLCanvasElement | null>(null);
const slotRef = ref<HTMLDivElement | null>(null);
const webglUnsupported = ref(false);

const pointerRef: { current: PointerState } = {
  current: { x: 0, y: 0, on: false },
};
const loudnessRef = { current: 0 };

let engine: FigureEngine | null = null;
let resizeObserver: ResizeObserver | null = null;
let voiceRaf = 0;
let motionQuery: MediaQueryList | null = null;
const reducedMotion = ref(false);

const resting = computed(() => props.followCursor && props.state === 'idle');

const setPointer = (x: number, y: number, on: boolean) => {
  pointerRef.current = {
    x,
    y,
    on: on && resting.value,
  };
};

const ripple = (strength = 1) => {
  engine?.ripple(strength);
};

const pulse = () => {
  engine?.pulse();
};

const wake = (dxUnits: number, dyUnits: number, dScale = 0) => {
  engine?.wake(dxUnits, dyUnits, dScale);
};

defineExpose({
  setPointer,
  ripple,
  pulse,
  wake,
});

const handlePointerMove = (event: PointerEvent) => {
  if (event.pointerType === 'touch') return;
  setPointer(event.clientX, event.clientY, true);
};

const handlePointerLeave = () => {
  pointerRef.current = { ...pointerRef.current, on: false };
};

const measureFrame = () => {
  const el = canvasRef.value;
  const home = slotRef.value;
  if (!el || !home || !engine) return;
  const c = el.getBoundingClientRect();
  const s = home.getBoundingClientRect();
  if (!c.width || !c.height) return;
  engine.setFrame(
    c.width,
    c.height,
    s.left - c.left + s.width / 2,
    s.top - c.top + s.height / 2,
    s.height / UNITS_PER_SLOT,
  );
};

const mountEngine = () => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  engine?.destroy();
  engine = null;

  const el = canvasRef.value;
  const home = slotRef.value;
  if (!el || !home) return;

  const figure = createFigure(el, {
    reduced: reducedMotion.value,
    theme: props.theme,
    density: props.density,
    pointer: pointerRef,
    level: loudnessRef,
    rig: props.rig,
  });

  if (!figure) {
    webglUnsupported.value = true;
    return;
  }

  webglUnsupported.value = false;
  engine = figure;
  engine.setState(props.state);
  engine.setPaused(props.paused);

  resizeObserver = new ResizeObserver(measureFrame);
  resizeObserver.observe(el);
  resizeObserver.observe(home);
  measureFrame();
};

const stopVoiceSim = () => {
  if (voiceRaf) {
    cancelAnimationFrame(voiceRaf);
    voiceRaf = 0;
  }
};

const syncVoiceSimulation = () => {
  stopVoiceSim();
  if (props.state !== 'voice') {
    loudnessRef.current = 0;
    return;
  }
  if (props.level !== undefined) {
    loudnessRef.current = props.level;
    return;
  }
  const start = performance.now();
  const tick = (now: number) => {
    const t = (now - start) / 1000;
    const phrase = Math.max(0, Math.sin(t * 1.3)) ** 0.4;
    const syllable = 0.5 + 0.5 * Math.sin(t * 17 + Math.sin(t * 5.3) * 2);
    loudnessRef.current = 0.12 + 0.55 * phrase * syllable;
    voiceRaf = requestAnimationFrame(tick);
  };
  voiceRaf = requestAnimationFrame(tick);
};

watch(() => props.state, (next) => {
  engine?.setState(next);
});

watch(() => props.theme, (next) => {
  engine?.setTheme(next);
});

watch(() => props.paused, (next) => {
  engine?.setPaused(next);
});

watch(resting, (isResting) => {
  if (!isResting) {
    pointerRef.current = { ...pointerRef.current, on: false };
  }
});

watch([() => props.state, () => props.level], () => {
  syncVoiceSimulation();
}, { immediate: true });

const onMotionChange = (event: MediaQueryListEvent) => {
  reducedMotion.value = event.matches;
  mountEngine();
};

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.value = motionQuery.matches;
  motionQuery.addEventListener('change', onMotionChange);

  mountEngine();
});

onUnmounted(() => {
  stopVoiceSim();
  resizeObserver?.disconnect();
  resizeObserver = null;
  engine?.destroy();
  engine = null;
  motionQuery?.removeEventListener('change', onMotionChange);
  motionQuery = null;
});
</script>
