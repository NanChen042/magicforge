<template>
  <span
    class="mf-logo-wrap relative inline-flex items-center justify-center select-none shrink-0"
    :class="{
      'mf-logo-animated': animated,
      'mf-logo-entrance': animated && !skipEntrance,
    }"
    aria-hidden="true"
  >
    <span class="mf-logo-aurora pointer-events-none" />
    <img
      :src="markUrl"
      alt=""
      draggable="false"
      class="relative z-10 w-auto object-contain pointer-events-none"
      :style="{ height: `${size}px` }"
    />
  </span>
</template>

<script setup lang="ts">
import markUrl from '@/assets/magicforge-mark.png';

withDefaults(
  defineProps<{
    size?: number;
    animated?: boolean;
    skipEntrance?: boolean;
  }>(),
  {
    size: 44,
    animated: true,
    skipEntrance: false,
  },
);
</script>

<style scoped>
.mf-logo-entrance {
  animation: mf-logo-enter 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.mf-logo-aurora {
  position: absolute;
  inset: -26% -30% -20%;
  border-radius: 9999px;
  background: radial-gradient(
    ellipse at 52% 55%,
    rgba(56, 189, 248, 0.22) 0%,
    rgba(99, 102, 241, 0.14) 44%,
    rgba(168, 85, 247, 0.08) 68%,
    transparent 84%
  );
  filter: blur(14px);
  opacity: 0.52;
}

.mf-logo-animated .mf-logo-aurora {
  animation: mf-aurora-breathe 8s ease-in-out infinite;
}

@keyframes mf-logo-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes mf-aurora-breathe {
  0%, 100% {
    opacity: 0.42;
    transform: scale(0.95);
  }
  50% {
    opacity: 0.72;
    transform: scale(1.06);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mf-logo-entrance,
  .mf-logo-animated .mf-logo-aurora {
    animation: none !important;
  }
}
</style>
