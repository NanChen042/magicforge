<template>
  <!-- Initial streaming skeleton (no items parsed yet) -->
  <div
    v-if="items.length === 0 && isStreaming"
    class="mf-vis-shell mf-vis-item-enter"
    aria-busy="true"
    aria-label="正在生成可视化内容"
  >
    <template v-if="lang === 'layers'">
      <div class="p-4 space-y-2.5">
        <div class="h-11 rounded-xl mf-vis-shimmer" />
        <div class="h-2 w-4 mx-auto rounded-full bg-slate-200/70" />
        <div class="h-11 rounded-xl mf-vis-shimmer" />
      </div>
    </template>
    <template v-else-if="lang === 'compare'">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 my-[1.15rem]">
        <div
          v-for="n in 2"
          :key="n"
          class="rounded-[14px] border border-slate-200/85 bg-white p-3.5 space-y-2.5"
        >
          <div class="h-4 w-24 rounded-md mf-vis-shimmer" />
          <div class="h-3 w-full rounded-md mf-vis-shimmer" />
          <div class="h-3 w-4/5 rounded-md mf-vis-shimmer" />
        </div>
      </div>
    </template>
    <template v-else>
      <div class="divide-y divide-slate-100/90">
        <div v-for="n in 2" :key="n" class="flex items-start gap-3 px-4 py-3.5">
          <div class="w-7 h-6 rounded-md mf-vis-shimmer shrink-0 mt-0.5" />
          <div class="flex-1 min-w-0 space-y-2 pt-0.5">
            <div class="h-3.5 w-28 rounded-md mf-vis-shimmer" />
            <div class="h-3 w-full rounded-md mf-vis-shimmer" />
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- Fallback if fence closed with unparseable content -->
  <pre v-else-if="items.length === 0 && !isStreaming && rawFallback" class="mf-visual-fallback"><code>{{ rawFallback }}</code></pre>

  <!-- Layers stacked architecture diagram -->
  <div v-else-if="lang === 'layers' && items.length > 0" class="mf-layers-card">
    <div v-if="title" class="mf-layers-title">{{ title }}</div>
    <template v-for="(layer, idx) in visibleLayers" :key="idx">
      <div :class="['mf-layer-band mf-vis-item-enter', toneClass(layer.tone, idx)]">
        <div class="mf-layer-title">
          {{ layer.title || '' }}<span v-if="layer.isPartial && !layer.subtitle" class="mf-vis-caret" aria-hidden="true" />
        </div>
        <div v-if="layer.subtitle" class="mf-layer-subtitle">
          {{ layer.subtitle }}<span v-if="layer.isPartial" class="mf-vis-caret" aria-hidden="true" />
        </div>
      </div>
      <div
        v-if="idx < visibleLayers.length - 1 || showLayersPending"
        class="mf-layer-connector"
        aria-hidden="true"
      >
        {{ layer.arrow === 'both' ? '↕' : '↓' }}
      </div>
    </template>
    <div
      v-if="showLayersPending"
      class="mf-layer-band mf-vis-item-enter mf-vis-shimmer border-slate-200/70 min-h-[48px]"
      aria-hidden="true"
    />
  </div>

  <!-- Compare responsive card grid -->
  <div
    v-else-if="lang === 'compare' && items.length > 0"
    :class="['mf-compare-grid', compareColsClass]"
  >
    <div
      v-for="(col, idx) in visibleCompare"
      :key="idx"
      class="mf-compare-card mf-vis-item-enter"
    >
      <div v-if="isSafeHttpUrl(col.image)" class="mf-compare-media">
        <img
          :src="col.image.trim()"
          :alt="col.title || ''"
          loading="lazy"
          @error="hideImageParent"
        />
      </div>
      <div class="mf-compare-body">
        <div class="mf-compare-head">
          <span class="mf-compare-title">
            {{ col.title || '' }}<span v-if="col.isPartial && (!col.points || col.points.length === 0)" class="mf-vis-caret" aria-hidden="true" />
          </span>
          <span v-if="col.badge" class="mf-compare-badge">{{ col.badge }}</span>
        </div>
        <ul v-if="col.points && col.points.length > 0" class="mf-compare-points">
          <li v-for="(pt, pIdx) in col.points" :key="pIdx">
            {{ pt }}<span v-if="col.isPartial && pIdx === col.points.length - 1" class="mf-vis-caret" aria-hidden="true" />
          </li>
        </ul>
      </div>
    </div>

    <div
      v-if="showComparePending"
      class="mf-compare-card mf-vis-item-enter"
      aria-hidden="true"
    >
      <div class="mf-compare-body space-y-2.5">
        <div class="h-4 w-24 rounded-md mf-vis-shimmer" />
        <div class="h-3 w-full rounded-md mf-vis-shimmer" />
        <div class="h-3 w-4/5 rounded-md mf-vis-shimmer" />
      </div>
    </div>
  </div>

  <!-- Showcase unified editorial list (balanced for any item count) -->
  <div
    v-else-if="lang === 'showcase' && items.length > 0"
    class="rounded-2xl border border-slate-200/85 bg-white overflow-hidden divide-y divide-slate-100/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] my-[1.15rem]"
  >
    <div
      v-for="(item, idx) in visibleShowcase"
      :key="idx"
      class="mf-vis-item-enter flex items-start gap-3.5 px-4 py-3.5 transition-colors duration-150 hover:bg-slate-50/70"
    >
      <div v-if="isSafeHttpUrl(item.image)" class="mf-showcase-thumb">
        <img
          :src="item.image.trim()"
          :alt="item.title || ''"
          loading="lazy"
          @error="hideImageParent"
        />
      </div>
      <span
        v-else
        class="w-7 h-6 rounded-md bg-blue-50/90 text-blue-600 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5"
      >
        {{ item.badge || String(idx + 1).padStart(2, '0') }}
      </span>
      <div class="min-w-0 flex-1">
        <div class="text-[14px] font-semibold text-slate-900 leading-snug">
          {{ item.title || '' }}<span v-if="item.isPartial && !item.description" class="mf-vis-caret" aria-hidden="true" />
        </div>
        <p
          v-if="item.description"
          class="mt-1 mb-0 text-[13.5px] leading-relaxed text-slate-600"
        >
          {{ item.description }}<span v-if="item.isPartial" class="mf-vis-caret" aria-hidden="true" />
        </p>
      </div>
    </div>

    <div
      v-if="showShowcasePending"
      class="mf-vis-item-enter flex items-start gap-3.5 px-4 py-3.5"
      aria-hidden="true"
    >
      <div class="w-7 h-6 rounded-md mf-vis-shimmer shrink-0 mt-0.5" />
      <div class="flex-1 min-w-0 space-y-2 pt-0.5">
        <div class="h-3.5 w-28 rounded-md mf-vis-shimmer" />
        <div class="h-3 w-4/5 rounded-md mf-vis-shimmer" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { VisualBlockItem, VisualBlockLang } from '@/utils/markdown';

const props = defineProps<{
  lang: VisualBlockLang;
  title: string;
  items: VisualBlockItem[];
  isStreaming: boolean;
  hasPendingItem: boolean;
  rawFallback: string;
}>();

const LAYER_TONES = new Set(['blue', 'indigo', 'emerald', 'amber', 'violet', 'slate']);
const DEFAULT_LAYER_CYCLE = ['blue', 'indigo', 'emerald', 'violet', 'amber', 'slate'];

const isSafeHttpUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^https?:\/\//i.test(url.trim());

const hideImageParent = (event: Event) => {
  const img = event.target as HTMLElement | null;
  if (img?.parentElement) {
    img.parentElement.style.display = 'none';
  }
};

const toneClass = (tone: string | undefined, idx: number) => {
  const resolved = tone && LAYER_TONES.has(tone)
    ? tone
    : DEFAULT_LAYER_CYCLE[idx % DEFAULT_LAYER_CYCLE.length];
  return `mf-tone-${resolved}`;
};

const visibleLayers = computed(() => props.items.slice(0, 8));
const visibleCompare = computed(() => props.items.slice(0, 3));
const visibleShowcase = computed(() => props.items.slice(0, 8));

const showLayersPending = computed(
  () => props.isStreaming && props.hasPendingItem && props.items.length > 0 && props.items.length < 8,
);
const showComparePending = computed(
  () => props.isStreaming && props.hasPendingItem && props.items.length > 0 && props.items.length < 3,
);
const showShowcasePending = computed(
  () => props.isStreaming && props.hasPendingItem && props.items.length > 0 && props.items.length < 8,
);

const compareColsClass = computed(() => {
  const count = visibleCompare.value.length + (showComparePending.value ? 1 : 0);
  if (count >= 3) return 'mf-compare-3';
  if (count === 2) return 'mf-compare-2';
  return 'mf-compare-1';
});
</script>

<style scoped>
.mf-vis-shell {
  margin: 1.15rem 0;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.85);
  background: #ffffff;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.mf-vis-item-enter {
  animation: mf-vis-enter 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes mf-vis-enter {
  from {
    opacity: 0;
    transform: translateY(7px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mf-vis-caret {
  display: inline-block;
  width: 2px;
  height: 0.95em;
  margin-left: 3px;
  vertical-align: -0.12em;
  border-radius: 9999px;
  background-color: #1e293b;
  animation: mf-vis-blink 900ms ease-in-out infinite;
}

@keyframes mf-vis-blink {
  0%, 45% { opacity: 1; }
  55%, 100% { opacity: 0.15; }
}

.mf-vis-shimmer {
  background: linear-gradient(
    90deg,
    #f1f5f9 0%,
    #e2e8f0 45%,
    #f8fafc 55%,
    #f1f5f9 100%
  );
  background-size: 220% 100%;
  animation: mf-vis-sweep 1.5s linear infinite;
}

@keyframes mf-vis-sweep {
  0% { background-position: 120% 0; }
  100% { background-position: -100% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .mf-vis-item-enter,
  .mf-vis-caret,
  .mf-vis-shimmer {
    animation: none !important;
  }
}
</style>
