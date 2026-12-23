<template>
  <div
    ref="rootRef"
    class="relative inline-flex"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <!-- Compact ChatGPT-style Source Pill -->
    <button
      type="button"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
      class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#f1f2f4] hover:bg-[#e5e7eb] text-[11.5px] font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer select-none"
    >
      <img
        v-if="firstSource && !failedFavicons[firstSource.domain]"
        :src="faviconUrl(firstSource.domain)"
        alt=""
        class="w-3.5 h-3.5 rounded-full object-cover shrink-0 bg-white"
        @error="markFaviconFailed(firstSource.domain)"
      />
      <svg
        v-else
        class="w-3.5 h-3.5 text-slate-400 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
      </svg>

      <span class="max-w-[120px] truncate">{{ primaryLabel }}</span>
      <span v-if="sources.length > 1" class="text-slate-400 font-mono text-[11px]">
        +{{ sources.length - 1 }}
      </span>
    </button>

    <!-- Floating Hover Popover Card -->
    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 translate-y-1 scale-[0.98]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-1 scale-[0.98]"
    >
      <div
        v-if="isOpen"
        class="absolute left-0 bottom-full mb-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.06)] p-2 z-40"
      >
        <div class="max-h-[320px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
          <a
            v-for="src in sources"
            :key="src.url"
            :href="src.url"
            target="_blank"
            rel="noopener noreferrer"
            class="block px-3 py-2.5 rounded-xl hover:bg-slate-50/90 transition-colors"
          >
            <!-- Row 1: Favicon + domain -->
            <div class="flex items-center gap-1.5 min-w-0">
              <img
                v-if="!failedFavicons[src.domain]"
                :src="faviconUrl(src.domain)"
                alt=""
                class="w-4 h-4 rounded-[4px] object-cover shrink-0 bg-slate-100"
                @error="markFaviconFailed(src.domain)"
              />
              <span
                v-else
                class="w-4 h-4 rounded-[4px] bg-slate-100 text-slate-500 text-[9px] font-bold flex items-center justify-center shrink-0 uppercase"
              >
                {{ (src.domain || '?').slice(0, 1) }}
              </span>
              <span class="text-[12px] text-slate-500 truncate">
                {{ src.domain || src.url }}
              </span>
            </div>

            <!-- Row 2: Bold title -->
            <div class="mt-1 text-[13.5px] font-semibold text-slate-900 leading-snug line-clamp-2">
              {{ src.title }}
            </div>

            <!-- Row 3: Optional snippet -->
            <p
              v-if="src.snippet"
              class="mt-1 text-[12px] text-slate-500 leading-relaxed line-clamp-2"
            >
              {{ src.snippet }}
            </p>

            <!-- Row 4: Optional published date -->
            <div
              v-if="src.publishedDate"
              class="mt-1 text-[11px] text-slate-400"
            >
              {{ src.publishedDate }}
            </div>
          </a>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import type { WebSourceItem } from '@/core/ai/tools';

const props = defineProps<{
  sources: WebSourceItem[];
}>();

const rootRef = ref<HTMLElement | null>(null);
const isOpen = ref(false);
const failedFavicons = reactive<Record<string, boolean>>({});
let closeTimer: number | null = null;

const firstSource = computed(() => props.sources[0] || null);

const primaryLabel = computed(() => {
  const first = firstSource.value;
  if (!first) return '来源';
  if (first.domain) return first.domain;
  return first.title || '来源';
});

const faviconUrl = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;

const markFaviconFailed = (domain: string) => {
  failedFavicons[domain] = true;
};

const clearCloseTimer = () => {
  if (closeTimer !== null) {
    window.clearTimeout(closeTimer);
    closeTimer = null;
  }
};

const handleMouseEnter = () => {
  clearCloseTimer();
  isOpen.value = true;
};

const handleMouseLeave = () => {
  clearCloseTimer();
  closeTimer = window.setTimeout(() => {
    isOpen.value = false;
  }, 160);
};

const handleOutsideClick = (e: MouseEvent) => {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleOutsideClick);
});

onUnmounted(() => {
  clearCloseTimer();
  document.removeEventListener('click', handleOutsideClick);
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 2px;
}
</style>
