<template>
  <h2
    ref="rootRef"
    class="ssw-root inline-flex items-baseline whitespace-nowrap select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-white/80 focus-visible:outline-offset-6 rounded-lg"
    :role="count > 1 ? 'button' : undefined"
    :tabindex="count > 1 ? 0 : -1"
    :aria-label="count > 1 ? `${prefix}${word}，点击切换贴纸` : `${prefix}${word}`"
    :title="currentSticker?.alt || undefined"
    @click="advance"
    @keydown.enter.prevent="advance"
    @keydown.space.prevent="advance"
  >
    <span class="sr-only">{{ prefix }}{{ word }}</span>
    <span class="ssw-prefix" aria-hidden="true">{{ prefix }}</span>
    <span ref="reelRef" class="ssw-reel" aria-hidden="true">
      <span
        v-if="prevIndex >= 0 && prevSticker"
        :key="`out-${prevCycle}`"
        ref="outWordRef"
        class="ssw-word is-out"
      >
        <span v-if="beforeText" class="ssw-part ssw-before">{{ beforeText }}</span>
        <span class="ssw-slot">
          <span
            class="ssw-stk"
            :class="{ 'ssw-spin': prevSticker.spin }"
            :style="{ transform: `rotate(${tiltFor(prevIndex, prevSticker.tilt)}deg)` }"
          >
            <img
              :src="prevSticker.src"
              :alt="''"
              draggable="false"
              width="320"
              height="320"
              :class="prevSticker.fit === 'contain' ? 'object-contain p-[8%] bg-slate-50' : 'object-cover'"
            />
          </span>
        </span>
        <span v-if="afterText" class="ssw-part ssw-after">{{ afterText }}</span>
      </span>

      <span
        v-if="currentSticker"
        :key="`in-${cycle}`"
        ref="inWordRef"
        class="ssw-word"
      >
        <span v-if="beforeText" ref="beforeRef" class="ssw-part ssw-before">{{ beforeText }}</span>
        <span class="ssw-slot">
          <span
            ref="stkRef"
            class="ssw-stk"
            :class="{ 'ssw-spin': currentSticker.spin }"
            :style="{ transform: `rotate(${currentTilt}deg)` }"
          >
            <img
              :src="currentSticker.src"
              :alt="''"
              draggable="false"
              width="320"
              height="320"
              :class="currentSticker.fit === 'contain' ? 'object-contain p-[8%] bg-slate-50' : 'object-cover'"
            />
          </span>
        </span>
        <span v-if="afterText" ref="afterRef" class="ssw-part ssw-after">{{ afterText }}</span>
      </span>
    </span>
  </h2>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';

export interface StickerSwapItem {
  src: string;
  alt: string;
  spin?: boolean;
  tilt?: number;
  fit?: 'cover' | 'contain';
}

const props = withDefaults(
  defineProps<{
    prefix?: string;
    word?: string;
    stickers: StickerSwapItem[];
    interval?: number;
  }>(),
  {
    prefix: 'Magic',
    word: 'Forge',
    interval: 3200,
  },
);

const DEFAULT_TILTS = [-8, 6, -4, 9];

function wrapIndex(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0;
}

function tiltFor(i: number, tilt?: number): number {
  return typeof tilt === 'number' ? tilt : DEFAULT_TILTS[wrapIndex(i, DEFAULT_TILTS.length)];
}

function splitWordAtO(value: string): [string, string] {
  const slot = value.toUpperCase().indexOf('O');
  return slot < 0 ? [value, ''] : [value.slice(0, slot), value.slice(slot + 1)];
}

const rootRef = ref<HTMLElement | null>(null);
const reelRef = ref<HTMLElement | null>(null);
const inWordRef = ref<HTMLElement | null>(null);
const outWordRef = ref<HTMLElement | null>(null);
const beforeRef = ref<HTMLElement | null>(null);
const afterRef = ref<HTMLElement | null>(null);
const stkRef = ref<HTMLElement | null>(null);

const count = computed(() => props.stickers.length);
const activeIndex = ref(0);
const prevIndex = ref(-1);
const cycle = ref(0);
const prevCycle = ref(0);

const currentSticker = computed(() =>
  count.value > 0 ? props.stickers[wrapIndex(activeIndex.value, count.value)] : null,
);
const prevSticker = computed(() =>
  prevIndex.value >= 0 && count.value > 0
    ? props.stickers[wrapIndex(prevIndex.value, count.value)]
    : null,
);
const currentTilt = computed(() => tiltFor(activeIndex.value, currentSticker.value?.tilt));
const splitParts = computed(() => splitWordAtO(props.word));
const beforeText = computed(() => splitParts.value[0]);
const afterText = computed(() => splitParts.value[1]);

let isBusy = false;
let isVisible = false;
let hasPlayedIntro = false;
let isReducedMotion = false;
let isUnmounted = false;
let timerId: number | null = null;
let mediaQuery: MediaQueryList | null = null;
let observer: IntersectionObserver | null = null;
let activeAnimations: Animation[] = [];

const cancelActiveAnimations = () => {
  for (let i = 0; i < activeAnimations.length; i++) {
    activeAnimations[i].cancel();
  }
  activeAnimations = [];
};

const trackAnimation = (anim: Animation) => {
  activeAnimations.push(anim);
  return anim.finished.catch(() => undefined);
};

const playIntroEntrance = () => {
  if (hasPlayedIntro || isUnmounted || isReducedMotion) return;
  hasPlayedIntro = true;

  const beforeEl = beforeRef.value;
  const afterEl = afterRef.value;
  const stkEl = stkRef.value;
  const tilt = currentTilt.value;
  const jobs: Promise<unknown>[] = [];

  if (beforeEl) {
    jobs.push(
      trackAnimation(
        beforeEl.animate(
          [{ transform: 'translateX(0.26em)' }, { transform: 'translateX(0)' }],
          { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
        ),
      ),
    );
  }
  if (afterEl) {
    jobs.push(
      trackAnimation(
        afterEl.animate(
          [{ transform: 'translateX(-0.26em)' }, { transform: 'translateX(0)' }],
          { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
        ),
      ),
    );
  }
  if (stkEl) {
    jobs.push(
      trackAnimation(
        stkEl.animate(
          [
            { transform: `scale(0) rotate(${tilt - 24}deg)` },
            { transform: `scale(1) rotate(${tilt}deg)` },
          ],
          {
            duration: 460,
            delay: 90,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            fill: 'both',
          },
        ),
      ),
    );
  }

  void Promise.all(jobs).then(() => {
    activeAnimations = [];
  });
};

const playSwapTransition = async () => {
  await nextTick();
  if (isUnmounted) return;

  const inEl = inWordRef.value;
  const outEl = outWordRef.value;
  const beforeEl = beforeRef.value;
  const afterEl = afterRef.value;
  const stkEl = stkRef.value;
  const tilt = currentTilt.value;

  const finish = () => {
    if (isUnmounted) return;
    activeAnimations = [];
    prevIndex.value = -1;
    isBusy = false;
  };

  if (!inEl) {
    finish();
    return;
  }

  if (isReducedMotion) {
    const jobs: Promise<unknown>[] = [];
    if (outEl) {
      jobs.push(
        trackAnimation(
          outEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'both' }),
        ),
      );
    }
    jobs.push(
      trackAnimation(
        inEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'both' }),
      ),
    );
    await Promise.all(jobs);
    finish();
    return;
  }

  const jobs: Promise<unknown>[] = [];

  // Beat 2: Reel roll up (400ms)
  if (outEl) {
    jobs.push(
      trackAnimation(
        outEl.animate(
          [
            { transform: 'translateY(0%)', opacity: 1 },
            { transform: 'translateY(-100%)', opacity: 0 },
          ],
          { duration: 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
        ),
      ),
    );
  }

  jobs.push(
    trackAnimation(
      inEl.animate(
        [
          { transform: 'translateY(100%)', opacity: 0.2 },
          { transform: 'translateY(0%)', opacity: 1 },
        ],
        { duration: 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
      ),
    ),
  );

  // Beat 3: Gap opens (220ms, starting at 300ms)
  if (beforeEl) {
    jobs.push(
      trackAnimation(
        beforeEl.animate(
          [{ transform: 'translateX(0.26em)' }, { transform: 'translateX(0)' }],
          {
            duration: 220,
            delay: 300,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        ),
      ),
    );
  }
  if (afterEl) {
    jobs.push(
      trackAnimation(
        afterEl.animate(
          [{ transform: 'translateX(-0.26em)' }, { transform: 'translateX(0)' }],
          {
            duration: 220,
            delay: 300,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        ),
      ),
    );
  }

  // Beat 4: Sticker pops in with spring overshoot (420ms, starting at 380ms)
  if (stkEl) {
    jobs.push(
      trackAnimation(
        stkEl.animate(
          [
            { transform: `scale(0) rotate(${tilt - 24}deg)` },
            { transform: `scale(1) rotate(${tilt}deg)` },
          ],
          {
            duration: 420,
            delay: 380,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            fill: 'both',
          },
        ),
      ),
    );
  }

  await Promise.all(jobs);
  finish();
};

const advance = async () => {
  if (isBusy || count.value < 2 || isUnmounted) return;
  isBusy = true;
  cancelActiveAnimations();

  const currentEl = stkRef.value;
  const tilt = currentTilt.value;

  // Beat 1: Pop off (140ms)
  if (!isReducedMotion && currentEl) {
    await trackAnimation(
      currentEl.animate(
        [
          { transform: `scale(1) rotate(${tilt}deg)` },
          { transform: `scale(0) rotate(${tilt}deg)` },
        ],
        { duration: 140, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
      ),
    );
    if (isUnmounted) return;
  }

  const nextIdx = wrapIndex(activeIndex.value + 1, count.value);
  prevIndex.value = activeIndex.value;
  prevCycle.value = cycle.value;
  activeIndex.value = nextIdx;
  cycle.value += 1;

  await playSwapTransition();
};

const handleMotionChange = () => {
  isReducedMotion = Boolean(mediaQuery?.matches);
};

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  isReducedMotion = mediaQuery.matches;
  mediaQuery.addEventListener('change', handleMotionChange);

  if (rootRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        const latest = entries.length > 0 ? entries[entries.length - 1] : null;
        isVisible = Boolean(latest?.isIntersecting);
        if (isVisible && !hasPlayedIntro) {
          playIntroEntrance();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(rootRef.value);
  }

  if (props.interval > 0 && count.value >= 2) {
    timerId = window.setInterval(() => {
      if (isVisible && !document.hidden && !isBusy) {
        void advance();
      }
    }, props.interval);
  }
});

onUnmounted(() => {
  isUnmounted = true;
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  observer?.disconnect();
  observer = null;
  mediaQuery?.removeEventListener('change', handleMotionChange);
  mediaQuery = null;
  cancelActiveAnimations();
});
</script>

<style scoped>
.ssw-prefix {
  display: inline-block;
}

.ssw-reel {
  position: relative;
  display: inline-block;
  overflow: hidden;
  padding: 0.16em 0;
  margin: -0.16em 0;
  vertical-align: baseline;
}

.ssw-word {
  display: inline-block;
  white-space: nowrap;
}

.ssw-word.is-out {
  position: absolute;
  left: 0;
  right: 0;
  top: 0.16em;
  pointer-events: none;
}

.ssw-part {
  display: inline-block;
  will-change: transform;
}

.ssw-slot {
  position: relative;
  display: inline-block;
  width: 0.64em;
  height: 0.64em;
  margin: 0 0.03em;
  vertical-align: -0.055em;
}

.ssw-stk {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: #ffffff;
  padding: 0.045em;
  box-shadow: 0 0.04em 0.1em rgba(15, 23, 42, 0.28);
  will-change: transform;
}

.ssw-stk > img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  border-radius: 9999px;
  user-select: none;
  -webkit-user-drag: none;
}

.ssw-spin > img {
  animation: ssw-spin 7s linear infinite;
}

@keyframes ssw-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ssw-spin > img {
    animation: none;
  }
}
</style>
