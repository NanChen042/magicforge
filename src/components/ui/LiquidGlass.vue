<template>
  <component
    :is="as"
    ref="rootRef"
    class="isolate"
    :class="[
      position,
      overflowVisible ? '' : 'overflow-hidden',
      interactive ? 'liquid-glass-interactive-el' : '',
    ]"
    :style="rootStyle"
    @pointermove="handlePointerMove"
    @pointerenter="handlePointerEnter"
    @pointerleave="handlePointerLeave"
  >
    <!-- Per-instance clean single-pass Snell's Law SVG refraction filter (zero alpha darkening) -->
    <svg
      v-if="useRefraction && maps.displacementUrl"
      aria-hidden="true"
      focusable="false"
      class="fixed w-0 h-0 overflow-hidden pointer-events-none"
    >
      <defs>
        <filter
          :id="filterId"
          filterUnits="userSpaceOnUse"
          x="0"
          y="0"
          :width="box.w"
          :height="box.h"
          color-interpolation-filters="sRGB"
        >
          <feImage
            :href="maps.displacementUrl"
            x="0"
            y="0"
            :width="box.w"
            :height="box.h"
            preserveAspectRatio="none"
            result="dispMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dispMap"
            :scale="effectiveScale"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>
      </defs>
    </svg>

    <!-- Optical glass backdrop, tint, specular meniscus rim, and pointer caustic sheen -->
    <div
      aria-hidden="true"
      class="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none z-0"
      :style="surfaceStyle"
    >
      <img
        v-if="maps.specularUrl"
        :src="maps.specularUrl"
        alt=""
        aria-hidden="true"
        class="absolute inset-0 w-full h-full object-fill pointer-events-none opacity-95"
      />
      <div
        v-if="shimmer && !prefersReduced"
        aria-hidden="true"
        class="liquid-rim-glint absolute inset-0 rounded-[inherit] pointer-events-none"
      />
      <div
        v-if="interactive"
        class="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-300"
        :style="sheenStyle"
      />
    </div>

    <!-- Foreground content -->
    <div class="relative z-10 w-full h-full" :class="contentClass">
      <slot />
    </div>
  </component>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { generateLiquidGlassMaps, type LiquidGlassMaps } from '@/utils/liquidGlassMap'

const props = withDefaults(
  defineProps<{
    as?: string
    variant?: 'clear' | 'blue' | 'dark'
    radius?: number
    bezel?: number
    refractionScale?: number
    blur?: number
    interactive?: boolean
    shimmer?: boolean
    overflowVisible?: boolean
    position?: 'relative' | 'fixed' | 'absolute' | 'sticky'
    contentClass?: string
  }>(),
  {
    as: 'div',
    variant: 'clear',
    radius: 9999,
    bezel: undefined,
    refractionScale: 1,
    blur: 1.5,
    interactive: false,
    shimmer: false,
    overflowVisible: false,
    position: 'relative',
    contentClass: 'flex items-center justify-center',
  },
)

const uid = useId().replace(/:/g, '')
const filterId = `lg-${uid}`

const rootRef = ref<HTMLElement | null>(null)
const box = ref({ w: 0, h: 0 })
const maps = ref<LiquidGlassMaps>({ displacementUrl: '', specularUrl: '', maxScale: 0 })

const isHovered = ref(false)
const pointerX = ref(50)
const pointerY = ref(50)

const isChromium = ref(false)
const prefersReduced = ref(false)
let reducedQuery: MediaQueryList | null = null
let resizeObserver: ResizeObserver | null = null

const useRefraction = computed(() => {
  return isChromium.value && !prefersReduced.value && box.value.w >= 4 && box.value.h >= 4
})

const effectiveScale = computed(() => {
  return Math.max(0, maps.value.maxScale * props.refractionScale)
})

const rootStyle = computed(() => {
  if (props.radius >= 999) {
    return { borderRadius: '9999px' }
  }
  return { borderRadius: `${props.radius}px` }
})

const surfaceStyle = computed(() => {
  const backdrop =
    useRefraction.value && maps.value.displacementUrl
      ? `url(#${filterId}) blur(${props.blur}px) saturate(185%) brightness(1.06)`
      : 'blur(12px) saturate(190%) brightness(1.06)'

  let background =
    'linear-gradient(155deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.09) 50%, rgba(219,234,254,0.18) 100%)'
  let boxShadow =
    '0 10px 28px -10px rgba(15,23,42,0.14), 0 2px 6px -1px rgba(37,99,235,0.08), 0 0 0 0.75px rgba(15,23,42,0.07), inset 0 1px 0.5px rgba(255,255,255,0.95), inset 0 -1px 0.5px rgba(255,255,255,0.45)'

  if (props.variant === 'blue') {
    background =
      'linear-gradient(162deg, rgba(59,130,246,0.74) 0%, rgba(37,99,235,0.80) 52%, rgba(29,78,216,0.86) 100%)'
    boxShadow =
      '0 10px 24px -8px rgba(37,99,235,0.48), 0 2px 6px -1px rgba(29,78,216,0.22), 0 0 0 0.75px rgba(29,78,216,0.25), inset 0 1.25px 0.75px rgba(255,255,255,0.72), inset 0 -1px 1.5px rgba(15,23,42,0.22)'
  } else if (props.variant === 'dark') {
    background =
      'linear-gradient(155deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.07) 52%, rgba(186,230,253,0.14) 100%)'
    boxShadow =
      '0 12px 30px -10px rgba(15,23,42,0.26), 0 0 0 0.75px rgba(255,255,255,0.28), inset 0 1.25px 0.75px rgba(255,255,255,0.78), inset 0 -1px 1px rgba(186,230,253,0.35)'
  }

  return {
    backdropFilter: backdrop,
    WebkitBackdropFilter: 'blur(12px) saturate(190%) brightness(1.06)',
    background,
    boxShadow,
  }
})

const sheenStyle = computed(() => {
  return {
    opacity: isHovered.value ? 1 : 0,
    background: `radial-gradient(120px circle at ${pointerX.value}% ${pointerY.value}%, rgba(255,255,255,0.42), transparent 70%)`,
  }
})

const rebuildMaps = () => {
  const { w, h } = box.value
  if (w < 4 || h < 4) {
    return
  }
  maps.value = generateLiquidGlassMaps(w, h, props.radius, props.bezel)
}

const handlePointerMove = (e: PointerEvent) => {
  if (!props.interactive || !rootRef.value || e.pointerType === 'touch') return
  const rect = rootRef.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  pointerX.value = ((e.clientX - rect.left) / rect.width) * 100
  pointerY.value = ((e.clientY - rect.top) / rect.height) * 100
}

const handlePointerEnter = (e: PointerEvent) => {
  if (!props.interactive || e.pointerType === 'touch') return
  isHovered.value = true
}

const handlePointerLeave = () => {
  isHovered.value = false
}

const syncReducedMotion = () => {
  prefersReduced.value = reducedQuery?.matches ?? false
}

watch(
  () => [props.radius, props.bezel],
  () => rebuildMaps(),
)

onMounted(() => {
  isChromium.value =
    /Chrome|Chromium|Edg/i.test(navigator.userAgent) && !/Firefox/i.test(navigator.userAgent)
  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncReducedMotion()
  reducedQuery.addEventListener('change', syncReducedMotion)

  const el = rootRef.value
  if (el) {
    const updateSize = (w: number, h: number) => {
      const rw = Math.round(w)
      const rh = Math.round(h)
      if (rw !== box.value.w || rh !== box.value.h) {
        box.value = { w: rw, h: rh }
        rebuildMaps()
      }
    }

    const rect = el.getBoundingClientRect()
    updateSize(rect.width, rect.height)

    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect
        updateSize(cr.width, cr.height)
      }
    })
    resizeObserver.observe(el)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  reducedQuery?.removeEventListener('change', syncReducedMotion)
  reducedQuery = null
})
</script>

<style scoped>
.liquid-glass-interactive-el {
  transition: transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.liquid-glass-interactive-el:active {
  transform: scale(1.025, 0.945);
}

.liquid-rim-glint {
  background: linear-gradient(
    112deg,
    transparent 28%,
    rgba(255, 255, 255, 0.42) 48%,
    rgba(186, 230, 253, 0.22) 52%,
    transparent 70%
  );
  background-size: 260% 100%;
  background-position: 180% 0;
  animation: liquid-glint 7.2s ease-in-out infinite;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  padding: 1.5px;
}

@keyframes liquid-glint {
  0%,
  35% {
    background-position: 180% 0;
  }
  72%,
  100% {
    background-position: -80% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .liquid-glass-interactive-el:active {
    transform: none;
  }
  .liquid-rim-glint {
    animation: none;
    opacity: 0;
  }
}
</style>
