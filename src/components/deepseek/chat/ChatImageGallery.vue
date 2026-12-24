<template>
  <div v-if="images.length > 0" class="my-1.5 w-full">
    <!-- Single image frameless canvas (exact natural aspect ratio, zero cropping) -->
    <div
      v-if="images.length === 1"
      class="w-fit max-w-full overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200/85"
      :class="compact ? 'max-w-[260px]' : 'max-w-[460px]'"
    >
      <div
        role="button"
        tabindex="0"
        :aria-label="`查看图片：${images[0].prompt || '生成图片'}`"
        @click="openLightbox(0)"
        @keydown.enter.prevent="openLightbox(0)"
        class="group/tile relative block w-fit max-w-full cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :class="isShowingCutout(images[0].url) ? 'gallery-checkerboard' : 'bg-slate-100'"
        :style="!loadedMap[images[0].url] && !errorMap[images[0].url] ? singleAspectStyle : undefined"
      >
        <!-- Shimmer skeleton -->
        <div
          v-if="!loadedMap[images[0].url] && !errorMap[images[0].url]"
          aria-hidden="true"
          class="absolute inset-0 z-10 min-h-[180px] min-w-[200px] bg-slate-100 overflow-hidden"
        >
          <div class="bento-shimmer absolute inset-0" />
        </div>

        <img
          v-if="!errorMap[images[0].url]"
          :src="getDisplayUrl(images[0].url)"
          :alt="images[0].prompt || '图片'"
          @load="markLoaded(images[0].url)"
          @error="markError(images[0].url)"
          class="block w-auto h-auto max-w-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:scale-[1.03] group-hover/tile:brightness-[0.96]"
          :class="[
            compact ? 'max-h-[280px]' : 'max-h-[460px]',
            loadedMap[images[0].url] ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0',
          ]"
        />
        <div
          v-else
          class="flex h-44 w-full items-center justify-center bg-slate-100 text-xs text-slate-400"
        >
          图片加载失败
        </div>

        <!-- Inline local cutout progress indicator -->
        <div
          v-if="cuttingUrl === images[0].url"
          class="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3"
        >
          <span class="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <span class="h-3 w-3 animate-spin rounded-full border-[1.5px] border-white/80 border-t-transparent" />
            <span>{{ cuttingStatus || '正在本地抠图…' }}</span>
          </span>
        </div>

        <!-- Hover-only floating corner pills -->
        <template v-if="showActions && loadedMap[images[0].url]">
          <div
            class="pointer-events-none absolute inset-x-0 top-0 flex justify-end gap-1.5 p-2.5 opacity-0 transition-opacity duration-200 group-hover/tile:pointer-events-auto group-hover/tile:opacity-100"
          >
            <button
              type="button"
              :disabled="Boolean(cuttingUrl)"
              @click.stop="toggleCutout(images[0].url)"
              class="rounded-full px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md transition cursor-pointer disabled:opacity-60"
              :class="isShowingCutout(images[0].url) ? 'bg-teal-600/85 hover:bg-teal-600' : 'bg-zinc-950/60 hover:bg-zinc-950/80'"
              title="浏览器本地 RMBG-1.4 / MODNet 去背景（免 Key）"
            >
              {{ isShowingCutout(images[0].url) ? '原图' : (cuttingUrl === images[0].url ? '抠图中…' : '抠图') }}
            </button>
            <button
              type="button"
              @click.stop="downloadImage(images[0])"
              class="rounded-full bg-zinc-950/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
            >
              下载
            </button>
            <button
              type="button"
              @click.stop="$emit('open-in-canvas', images[0])"
              class="rounded-full bg-zinc-950/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
            >
              送入画布 ↗
            </button>
          </div>
          <div
            v-if="images[0].model || images[0].seed !== null"
            class="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-zinc-950/55 px-2.5 py-0.5 font-mono text-[10.5px] text-white/90 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover/tile:opacity-100"
          >
            {{ shortModel(images[0].model) }}<template v-if="images[0].seed !== null"> · #{{ images[0].seed }}</template>
          </div>
        </template>
      </div>
    </div>

    <!-- 2-image even split grid -->
    <div
      v-else-if="images.length === 2"
      class="grid aspect-[16/9] w-full grid-cols-2 gap-1.5 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/85"
      :class="compact ? 'max-w-[360px]' : 'max-w-[540px]'"
    >
      <div
        v-for="(item, idx) in images"
        :key="`${item.url}-${idx}`"
        role="button"
        tabindex="0"
        :aria-label="`查看图片 ${idx + 1}`"
        @click="openLightbox(idx)"
        @keydown.enter.prevent="openLightbox(idx)"
        class="group/tile relative h-full w-full cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
        :class="isShowingCutout(item.url) ? 'gallery-checkerboard' : 'bg-slate-100'"
      >
        <div
          v-if="!loadedMap[item.url] && !errorMap[item.url]"
          aria-hidden="true"
          class="absolute inset-0 z-10 overflow-hidden bg-slate-100"
        >
          <div class="bento-shimmer absolute inset-0" />
        </div>
        <img
          v-if="!errorMap[item.url]"
          :src="getDisplayUrl(item.url)"
          :alt="item.prompt || `图片 ${idx + 1}`"
          @load="markLoaded(item.url)"
          @error="markError(item.url)"
          class="h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:scale-[1.03] group-hover/tile:brightness-[0.96]"
          :class="loadedMap[item.url] ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'"
        />
        <div v-else class="flex h-full w-full items-center justify-center text-xs text-slate-400">
          加载失败
        </div>

        <div
          v-if="showActions && loadedMap[item.url]"
          class="pointer-events-none absolute inset-x-0 top-0 flex justify-end gap-1.5 p-2 opacity-0 transition-opacity duration-200 group-hover/tile:pointer-events-auto group-hover/tile:opacity-100"
        >
          <button
            type="button"
            @click.stop="downloadImage(item)"
            class="rounded-full bg-zinc-950/60 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
          >
            下载
          </button>
          <button
            type="button"
            @click.stop="$emit('open-in-canvas', item)"
            class="rounded-full bg-zinc-950/60 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
          >
            画布 ↗
          </button>
        </div>
      </div>
    </div>

    <!-- 3+ image asymmetric Bento grid (7-col primary left + two 5-col stacked right) -->
    <div
      v-else
      class="grid aspect-[16/10] w-full grid-cols-12 grid-rows-2 gap-1.5 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/85"
      :class="compact ? 'max-w-[400px]' : 'max-w-[580px]'"
    >
      <div
        v-for="(item, idx) in previewThree"
        :key="`${item.url}-${idx}`"
        role="button"
        tabindex="0"
        :aria-label="`查看图片 ${idx + 1}`"
        @click="openLightbox(idx)"
        @keydown.enter.prevent="openLightbox(idx)"
        class="group/tile relative h-full w-full cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
        :class="[idx === 0 ? 'col-span-7 row-span-2' : 'col-span-5 row-span-1', isShowingCutout(item.url) ? 'gallery-checkerboard' : 'bg-slate-100']"
      >
        <div
          v-if="!loadedMap[item.url] && !errorMap[item.url]"
          aria-hidden="true"
          class="absolute inset-0 z-10 overflow-hidden bg-slate-100"
        >
          <div class="bento-shimmer absolute inset-0" />
        </div>
        <img
          v-if="!errorMap[item.url]"
          :src="getDisplayUrl(item.url)"
          :alt="item.prompt || `图片 ${idx + 1}`"
          @load="markLoaded(item.url)"
          @error="markError(item.url)"
          class="h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:scale-[1.03] group-hover/tile:brightness-[0.96]"
          :class="loadedMap[item.url] ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'"
        />
        <div v-else class="flex h-full w-full items-center justify-center text-xs text-slate-400">
          加载失败
        </div>

        <!-- +N overflow counter on 3rd tile -->
        <div
          v-if="idx === 2 && images.length > 3"
          class="absolute inset-0 flex items-center justify-center bg-zinc-950/45 text-lg font-semibold text-white backdrop-blur-[2px]"
        >
          +{{ images.length - 3 }}
        </div>

        <div
          v-else-if="showActions && loadedMap[item.url]"
          class="pointer-events-none absolute inset-x-0 top-0 flex justify-end gap-1 p-2 opacity-0 transition-opacity duration-200 group-hover/tile:pointer-events-auto group-hover/tile:opacity-100"
        >
          <button
            type="button"
            @click.stop="downloadImage(item)"
            class="rounded-full bg-zinc-950/60 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
          >
            下载
          </button>
          <button
            type="button"
            @click.stop="$emit('open-in-canvas', item)"
            class="rounded-full bg-zinc-950/60 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md transition hover:bg-zinc-950/80 cursor-pointer"
          >
            画布 ↗
          </button>
        </div>
      </div>
    </div>

    <!-- Minimalist Fullscreen Lightbox -->
    <Teleport to="body">
      <div
        v-if="activeItem && lightboxIndex !== null"
        role="dialog"
        aria-modal="true"
        :aria-label="activeItem.prompt || '图片预览'"
        @click="closeLightbox"
        class="bento-modal-backdrop fixed inset-0 z-[100] flex h-dvh w-screen flex-col justify-between bg-zinc-950/88 p-4 backdrop-blur-xl sm:p-6"
      >
        <!-- Floating Top Bar -->
        <div
          @click.stop
          class="mx-auto flex w-full max-w-[960px] items-center justify-between gap-3"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span class="shrink-0 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-zinc-200 backdrop-blur-md">
              {{ lightboxIndex + 1 }} / {{ images.length }}
            </span>
            <span v-if="activeItem.prompt" class="truncate text-xs font-medium text-zinc-300">
              {{ activeItem.prompt }}
            </span>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <template v-if="showActions">
              <button
                type="button"
                :disabled="Boolean(cuttingUrl)"
                @click="toggleCutout(activeItem.url)"
                class="rounded-full px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition cursor-pointer disabled:opacity-60"
                :class="isShowingCutout(activeItem.url) ? 'bg-teal-500/85 hover:bg-teal-500' : 'bg-white/10 hover:bg-white/20'"
              >
                {{ isShowingCutout(activeItem.url) ? '查看原图' : (cuttingUrl === activeItem.url ? (cuttingStatus || '抠图中…') : '一键抠图') }}
              </button>
              <button
                type="button"
                @click="downloadImage(activeItem)"
                class="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-100 backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
              >
                下载
              </button>
              <button
                type="button"
                @click="handleOpenInCanvasFromModal(activeItem)"
                class="rounded-full bg-blue-500/85 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-blue-500 cursor-pointer"
              >
                送入无限画布 ↗
              </button>
            </template>

            <button
              type="button"
              @click="closeLightbox"
              aria-label="关闭预览"
              class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-zinc-200 backdrop-blur-md transition hover:scale-105 hover:bg-white/20 hover:text-white active:scale-95"
            >
              <svg viewBox="0 0 18 18" fill="none" class="h-4 w-4" aria-hidden="true">
                <path d="M4.5 4.5l9 9m0-9-9 9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Bounded Image Stage -->
        <div
          @touchstart="handleTouchStart"
          @touchend="handleTouchEnd"
          class="relative my-auto flex min-h-0 flex-1 items-center justify-center py-4"
        >
          <button
            v-if="images.length > 1"
            type="button"
            @click.stop="stepLightbox(-1)"
            aria-label="上一张"
            class="absolute left-0 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 active:scale-95 sm:left-3"
          >
            <svg viewBox="0 0 20 20" fill="none" class="h-[18px] w-[18px]" aria-hidden="true">
              <path d="M12.25 4.75 7 10l5.25 5.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <div
            :key="`${activeItem.url}-${lightboxIndex}`"
            @click.stop
            class="bento-modal-frame relative flex max-h-[72dvh] max-w-[min(88vw,900px)] items-center justify-center overflow-hidden rounded-2xl shadow-[0_24px_64px_-12px_rgba(0,0,0,0.7)] ring-1 ring-white/15"
            :class="isShowingCutout(activeItem.url) ? 'gallery-checkerboard' : 'bg-zinc-900/60'"
          >
            <img
              :src="getDisplayUrl(activeItem.url)"
              :alt="activeItem.prompt || '图片预览'"
              class="block h-auto max-h-[72dvh] w-auto max-w-[min(88vw,900px)] object-contain select-none"
            />
          </div>

          <button
            v-if="images.length > 1"
            type="button"
            @click.stop="stepLightbox(1)"
            aria-label="下一张"
            class="absolute right-0 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 active:scale-95 sm:right-3"
          >
            <svg viewBox="0 0 20 20" fill="none" class="h-[18px] w-[18px]" aria-hidden="true">
              <path d="M7.75 4.75 13 10l-5.25 5.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>

        <!-- Floating Thumbnail Dock -->
        <div
          v-if="images.length > 1"
          @click.stop
          class="mx-auto flex items-center justify-center gap-2 rounded-2xl bg-white/[0.08] p-1.5 backdrop-blur-md ring-1 ring-white/10"
        >
          <button
            v-for="(thumb, idx) in images"
            :key="`thumb-${thumb.url}-${idx}`"
            type="button"
            @click="lightboxIndex = idx"
            :aria-label="`查看第 ${idx + 1} 张`"
            :aria-current="idx === lightboxIndex"
            class="h-10 w-14 cursor-pointer overflow-hidden rounded-xl transition-all duration-200"
            :class="idx === lightboxIndex ? 'scale-105 opacity-100 ring-1 ring-white/90' : 'opacity-45 hover:opacity-85'"
          >
            <img :src="thumb.url" :alt="thumb.prompt || `缩略图 ${idx + 1}`" class="h-full w-full object-cover" />
          </button>
        </div>
        <div v-else class="h-2" />
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { GeneratedImageArtifact } from '@/composables/useDeepseekApi';
import { removeImageBackgroundLocal } from '@/services/hfLocalAi';

const props = withDefaults(defineProps<{
  images: GeneratedImageArtifact[];
  showActions?: boolean;
  compact?: boolean;
}>(), {
  showActions: true,
  compact: false,
});

const emit = defineEmits<{
  'open-in-canvas': [artifact: GeneratedImageArtifact];
}>();

const loadedMap = reactive<Record<string, boolean>>({});
const errorMap = reactive<Record<string, boolean>>({});
const cutoutMap = ref<Record<string, string>>({});
const showingCutoutMap = ref<Record<string, boolean>>({});
const cuttingUrl = ref<string | null>(null);
const cuttingStatus = ref('');
const lightboxIndex = ref<number | null>(null);
let touchStartX: number | null = null;
let prevBodyOverflow = '';

const isShowingCutout = (url: string) => Boolean(showingCutoutMap.value[url] && cutoutMap.value[url]);
const getDisplayUrl = (url: string) => (isShowingCutout(url) ? cutoutMap.value[url] : url);

const toggleCutout = async (url: string) => {
  if (cutoutMap.value[url]) {
    showingCutoutMap.value = {
      ...showingCutoutMap.value,
      [url]: !showingCutoutMap.value[url],
    };
    return;
  }
  if (cuttingUrl.value) return;
  cuttingUrl.value = url;
  cuttingStatus.value = '准备本地抠图…';
  try {
    const cutoutUrl = await removeImageBackgroundLocal(url, (p) => {
      cuttingStatus.value = p.message;
    });
    cutoutMap.value = { ...cutoutMap.value, [url]: cutoutUrl };
    showingCutoutMap.value = { ...showingCutoutMap.value, [url]: true };
    ElMessage.success('本地抠图完成，已切换为透明背景 PNG');
  } catch (err: any) {
    ElMessage.error(err?.message || '本地抠图失败，请稍后重试');
  } finally {
    cuttingUrl.value = null;
    cuttingStatus.value = '';
  }
};

const previewThree = computed(() => props.images.slice(0, 3));
const singleAspectStyle = computed(() => {
  const size = props.images[0]?.imageSize || '';
  const match = /^(\d+)\s*[xX×*]\s*(\d+)$/.exec(size.trim());
  if (!match) return { width: '240px', aspectRatio: '1 / 1' };
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (w <= 0 || h <= 0) return { width: '240px', aspectRatio: '1 / 1' };
  const ratio = w / h;
  const widthPx = ratio < 0.65 ? 200 : ratio < 0.9 ? 260 : ratio > 1.25 ? 360 : 280;
  return { width: `${widthPx}px`, aspectRatio: `${w} / ${h}` };
});
const activeItem = computed(() =>
  lightboxIndex.value !== null ? props.images[lightboxIndex.value] || null : null,
);

const markLoaded = (url: string) => {
  loadedMap[url] = true;
};

const markError = (url: string) => {
  errorMap[url] = true;
};

const shortModel = (model?: string) => {
  if (!model) return 'AI 绘图';
  const parts = model.split('/');
  return parts[parts.length - 1] || model;
};

const downloadImage = async (artifact: GeneratedImageArtifact) => {
  const cutout = isShowingCutout(artifact.url);
  const src = cutout ? cutoutMap.value[artifact.url] : artifact.url;
  const filename = `magicforge-chat-${artifact.seed ?? Date.now()}${cutout ? '-cutout' : ''}.png`;
  try {
    const res = await fetch(src);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};

const openLightbox = (index: number) => {
  lightboxIndex.value = index;
};

const closeLightbox = () => {
  lightboxIndex.value = null;
};

const stepLightbox = (delta: number) => {
  if (lightboxIndex.value === null || props.images.length === 0) return;
  lightboxIndex.value = (lightboxIndex.value + delta + props.images.length) % props.images.length;
};

const handleOpenInCanvasFromModal = (artifact: GeneratedImageArtifact) => {
  closeLightbox();
  emit('open-in-canvas', artifact);
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowRight') stepLightbox(1);
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
};

const handleTouchStart = (e: TouchEvent) => {
  touchStartX = e.touches[0]?.clientX ?? null;
};

const handleTouchEnd = (e: TouchEvent) => {
  const start = touchStartX;
  const end = e.changedTouches[0]?.clientX;
  touchStartX = null;
  if (start !== null && end !== undefined && Math.abs(end - start) > 48) {
    stepLightbox(end < start ? 1 : -1);
  }
};

watch(lightboxIndex, (idx, prev) => {
  if (idx !== null && prev === null) {
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
  } else if (idx === null && prev !== null) {
    document.body.style.overflow = prevBodyOverflow;
    window.removeEventListener('keydown', handleKeyDown);
  }
});

onUnmounted(() => {
  if (lightboxIndex.value !== null) {
    document.body.style.overflow = prevBodyOverflow;
    window.removeEventListener('keydown', handleKeyDown);
  }
});
</script>

<style scoped>
.bento-shimmer {
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.78) 50%, transparent 100%);
  animation: bento-shimmer 1.3s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}

.gallery-checkerboard {
  background-color: #f8fafc;
  background-image:
    linear-gradient(45deg, #cbd5e1 25%, transparent 25%),
    linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #cbd5e1 75%),
    linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);
  background-size: 16px 16px;
  background-position: 0 0, 0 8px, 8px -8px, -8px 0;
}

.bento-modal-backdrop {
  animation: bento-modal-fade 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.bento-modal-frame {
  animation: bento-modal-scale 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes bento-shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

@keyframes bento-modal-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes bento-modal-scale {
  from { opacity: 0; transform: scale(0.97); }
  to { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .bento-shimmer,
  .bento-modal-backdrop,
  .bento-modal-frame {
    animation: none !important;
  }
}
</style>
