<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="['animate-icon', { 'is-active': active }, $attrs.class]"
    aria-hidden="true"
  >
    <!-- 1. CPU: 底层文本与推理引擎 -->
    <template v-if="name === 'cpu'">
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="2.5"
        fill="currentColor"
        fill-opacity="0.08"
      />
      <rect
        class="ai-cpu-core"
        x="9"
        y="9"
        width="6"
        height="6"
        rx="1"
        fill="currentColor"
        fill-opacity="0.16"
      />
      <path class="ai-cpu-pin ai-pin-1" d="M15 2v2M9 2v2" />
      <path class="ai-cpu-pin ai-pin-2" d="M15 20v2M9 20v2" />
      <path class="ai-cpu-pin ai-pin-3" d="M2 15h2M2 9h2" />
      <path class="ai-cpu-pin ai-pin-4" d="M20 15h2M20 9h2" />
    </template>

    <!-- 2. Sparkles: 视觉生成 -->
    <template v-else-if="name === 'sparkles'">
      <path
        class="ai-sparkle-main"
        fill="currentColor"
        fill-opacity="0.12"
        d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
      />
      <path class="ai-sparkle-sub ai-sub-1" d="M20 3v4M22 5h-4" />
      <path class="ai-sparkle-sub ai-sub-2" d="M4 17v2M5 18H3" />
    </template>

    <!-- 3. AudioLines: 语音引擎 -->
    <template v-else-if="name === 'audio-lines'">
      <path class="ai-bar ai-bar-1" d="M2 10v4" />
      <path class="ai-bar ai-bar-2" d="M6 6v12" />
      <path class="ai-bar ai-bar-3" d="M10 3v18" />
      <path class="ai-bar ai-bar-4" d="M14 8v8" />
      <path class="ai-bar ai-bar-5" d="M18 5v14" />
      <path class="ai-bar ai-bar-6" d="M22 10v4" />
    </template>

    <!-- 4. SlidersHorizontal: 提示词编排与参数微调 -->
    <template v-else-if="name === 'sliders'">
      <path d="M3 6h18M3 12h18M3 18h18" stroke-opacity="0.35" />
      <g class="ai-slider-row ai-slider-1">
        <path d="M3 6h10" />
        <circle cx="15" cy="6" r="2.1" fill="white" />
      </g>
      <g class="ai-slider-row ai-slider-2">
        <path d="M3 12h5" />
        <circle cx="9.5" cy="12" r="2.1" fill="white" />
      </g>
      <g class="ai-slider-row ai-slider-3">
        <path d="M3 18h12" />
        <circle cx="16.5" cy="18" r="2.1" fill="white" />
      </g>
    </template>

    <!-- 5. MessageCircleMore: 智能对话 -->
    <template v-else-if="name === 'message-more'">
      <path
        class="ai-msg-bubble"
        fill="currentColor"
        fill-opacity="0.09"
        d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"
      />
      <circle class="ai-msg-dot ai-dot-1" cx="8.5" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <circle class="ai-msg-dot ai-dot-2" cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <circle class="ai-msg-dot ai-dot-3" cx="15.5" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </template>

    <!-- 6. Paintbrush: 灵感画板 -->
    <template v-else-if="name === 'brush'">
      <g class="ai-brush-group">
        <path
          fill="currentColor"
          fill-opacity="0.1"
          d="m14.622 17.897-10.68-2.913"
        />
        <path
          fill="currentColor"
          fill-opacity="0.1"
          d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"
        />
        <path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15" />
      </g>
    </template>

    <!-- 7. Volume2: 智能语音 -->
    <template v-else-if="name === 'volume'">
      <path
        fill="currentColor"
        fill-opacity="0.1"
        d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"
      />
      <path class="ai-vol-wave ai-vol-inner" d="M16 9a5 5 0 0 1 0 6" />
      <path class="ai-vol-wave ai-vol-outer" d="M19.364 18.364a9 9 0 0 0 0-12.728" />
    </template>

    <!-- 8. Clapperboard: 互动叙事 -->
    <template v-else-if="name === 'clapperboard'">
      <path
        fill="currentColor"
        fill-opacity="0.09"
        d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
      />
      <g class="ai-clapper-top">
        <path
          fill="currentColor"
          fill-opacity="0.14"
          d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"
        />
        <path d="m6.2 5.3 3.1 3.9" />
        <path d="m12.4 3.4 3.1 4" />
      </g>
    </template>
  </svg>
</template>

<script setup lang="ts">
export type AnimateIconName =
  | 'cpu'
  | 'sparkles'
  | 'audio-lines'
  | 'sliders'
  | 'message-more'
  | 'brush'
  | 'volume'
  | 'clapperboard'

defineOptions({
  inheritAttrs: false,
})

withDefaults(defineProps<{
  name: AnimateIconName
  active?: boolean
}>(), {
  active: false,
})
</script>

<style scoped>
.animate-icon * {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
}

/* 1. CPU */
.is-active .ai-cpu-core {
  animation: ai-cpu-pulse 1.1s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}
.is-active .ai-cpu-pin {
  animation: ai-pin-glow 1.2s ease-in-out infinite;
}
.is-active .ai-pin-2 { animation-delay: 0.15s; }
.is-active .ai-pin-3 { animation-delay: 0.3s; }
.is-active .ai-pin-4 { animation-delay: 0.45s; }

@keyframes ai-cpu-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.18); }
}
@keyframes ai-pin-glow {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.38; }
}

/* 2. Sparkles */
.is-active .ai-sparkle-main {
  animation: ai-sparkle-spin 1s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.is-active .ai-sparkle-sub {
  animation: ai-twinkle 0.9s ease-in-out infinite;
}
.is-active .ai-sub-2 {
  animation-delay: 0.3s;
}

@keyframes ai-sparkle-spin {
  0% { transform: scale(1) rotate(0deg); }
  45% { transform: scale(1.12) rotate(14deg); }
  100% { transform: scale(1) rotate(0deg); }
}
@keyframes ai-twinkle {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(0.55); opacity: 0.35; }
}

/* 3. AudioLines */
.is-active .ai-bar {
  animation: ai-wave 0.9s ease-in-out infinite;
}
.is-active .ai-bar-1 { animation-delay: 0s; }
.is-active .ai-bar-2 { animation-delay: 0.12s; }
.is-active .ai-bar-3 { animation-delay: 0.24s; }
.is-active .ai-bar-4 { animation-delay: 0.36s; }
.is-active .ai-bar-5 { animation-delay: 0.48s; }
.is-active .ai-bar-6 { animation-delay: 0.6s; }

@keyframes ai-wave {
  0%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.45); }
}

/* 4. SlidersHorizontal */
.ai-slider-row {
  transform-box: view-box;
}
.is-active .ai-slider-1 { transform: translateX(-3px); }
.is-active .ai-slider-2 { transform: translateX(4px); }
.is-active .ai-slider-3 { transform: translateX(-2.5px); }

/* 5. MessageCircleMore */
.is-active .ai-msg-bubble {
  transform: translateY(-0.8px);
}
.is-active .ai-msg-dot {
  animation: ai-dot-bounce 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}
.is-active .ai-dot-1 { animation-delay: 0s; }
.is-active .ai-dot-2 { animation-delay: 0.14s; }
.is-active .ai-dot-3 { animation-delay: 0.28s; }

@keyframes ai-dot-bounce {
  0%, 100% { transform: translateY(0); }
  45% { transform: translateY(-2.4px); }
}

/* 6. Paintbrush */
.ai-brush-group {
  transform-origin: 4px 20px;
}
.is-active .ai-brush-group {
  animation: ai-brush-sweep 0.9s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes ai-brush-sweep {
  0% { transform: rotate(0deg); }
  35% { transform: rotate(-10deg) translate(-0.5px, -0.5px); }
  70% { transform: rotate(6deg); }
  100% { transform: rotate(0deg); }
}

/* 7. Volume2 */
.is-active .ai-vol-inner {
  animation: ai-sound-arc 1.05s ease-out infinite;
}
.is-active .ai-vol-outer {
  animation: ai-sound-arc 1.05s ease-out 0.18s infinite;
}

@keyframes ai-sound-arc {
  0% { transform: translateX(-1px) scale(0.92); opacity: 0.35; }
  50% { transform: translateX(1.2px) scale(1.06); opacity: 1; }
  100% { transform: translateX(0) scale(1); opacity: 0.85; }
}

/* 8. Clapperboard */
.ai-clapper-top {
  transform-box: view-box;
  transform-origin: 3px 11px;
}
.is-active .ai-clapper-top {
  animation: ai-clap 0.85s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes ai-clap {
  0% { transform: rotate(0deg); }
  35% { transform: rotate(-18deg); }
  65% { transform: rotate(4deg); }
  100% { transform: rotate(0deg); }
}

@media (prefers-reduced-motion: reduce) {
  .animate-icon * {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}
</style>
