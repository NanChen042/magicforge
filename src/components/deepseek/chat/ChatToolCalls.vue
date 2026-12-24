<template>
  <div v-if="visibleCalls.length > 0" class="mb-2.5 w-full max-w-xl font-sans">
    <!-- Borderless Header Row (collapsed by default; click to inspect steps) -->
    <button
      type="button"
      :aria-expanded="isExpanded"
      @click="isExpanded = !isExpanded"
      class="inline-flex items-center gap-2 py-1 text-left cursor-pointer select-none group/tool"
    >
      <AgentProgress
        v-if="hasRunning"
        :label="headerSummary"
        :elapsed-seconds="runningElapsed"
      />
      <template v-else>
        <!-- Overlapping Pastel Circular Tool Icon Stack -->
        <span class="inline-flex items-center -space-x-1.5 shrink-0">
          <span
            v-for="toolName in uniqueToolNames"
            :key="toolName"
            class="w-6 h-6 rounded-full border ring-2 ring-white flex items-center justify-center"
            :class="getToolVisual(toolName).circle"
          >
            <!-- web_search -->
            <svg
              v-if="toolName === 'web_search'"
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <!-- create_document -->
            <svg
              v-else-if="toolName === 'create_document'"
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
            <!-- generate_image -->
            <svg
              v-else-if="toolName === 'generate_image'"
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" ry="3" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-4.5-4.5L5 21" />
            </svg>
            <!-- local_doc_rag -->
            <svg
              v-else-if="toolName === 'local_doc_rag'"
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <circle cx="11.5" cy="14.5" r="2.5" />
              <path d="m13.5 16.5 2 2" />
            </svg>
            <!-- get_current_time -->
            <svg
              v-else-if="toolName === 'get_current_time'"
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15.5 14" />
            </svg>
            <!-- fallback -->
            <svg
              v-else
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </span>
        </span>

        <span
          class="text-[13.5px] font-medium truncate transition-colors"
          :class="hasError ? 'text-rose-600' : 'text-slate-700 group-hover/tool:text-slate-950'"
        >
          {{ headerSummary }}
        </span>
        <span
          v-if="displayDuration"
          class="text-[12px] font-mono tabular-nums text-slate-400 shrink-0"
        >
          {{ displayDuration }}
        </span>
      </template>

      <svg
        class="w-3.5 h-3.5 text-slate-400 group-hover/tool:text-slate-600 transition-transform duration-200 shrink-0"
        :class="isExpanded ? 'rotate-90' : ''"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="m9 6 6 6-6 6" />
      </svg>
    </button>

    <!-- Single-line Horizontal Step Timeline -->
    <div
      class="grid transition-[grid-template-rows,opacity] duration-250"
      :style="{
        gridTemplateRows: isExpanded ? '1fr' : '0fr',
        opacity: isExpanded ? 1 : 0,
        transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
      }"
    >
      <div class="overflow-hidden">
        <div class="ml-[11px] pl-4 border-l border-slate-200/90 mt-1.5 mb-1.5 space-y-2.5">
          <div
            v-for="call in visibleCalls"
            :key="call.id"
            class="flex items-center justify-between gap-3 text-[13px] leading-snug"
          >
            <!-- Left: Status/Tool Icon + Verb + Muted Mono Target -->
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <span class="w-4 h-4 shrink-0 flex items-center justify-center">
                <span
                  v-if="call.status === 'running'"
                  class="w-3.5 h-3.5 border-[1.5px] border-slate-300 border-t-blue-600 rounded-full animate-spin"
                  title="执行中"
                />
                <svg
                  v-else-if="call.status === 'error'"
                  class="w-[15px] h-[15px] text-rose-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  title="执行失败"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
                <!-- Colored Per-Tool Icons -->
                <svg
                  v-else-if="call.name === 'web_search'"
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <svg
                  v-else-if="call.name === 'create_document'"
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
                <svg
                  v-else-if="call.name === 'generate_image'"
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" ry="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-4.5-4.5L5 21" />
                </svg>
                <svg
                  v-else-if="call.name === 'local_doc_rag'"
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <circle cx="11.5" cy="14.5" r="2.5" />
                  <path d="m13.5 16.5 2 2" />
                </svg>
                <svg
                  v-else-if="call.name === 'get_current_time'"
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15.5 14" />
                </svg>
                <svg
                  v-else
                  class="w-[15px] h-[15px]"
                  :class="getToolVisual(call.name).icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
              </span>

              <span class="text-slate-700 font-medium shrink-0">{{ call.label || call.name }}</span>
              <span
                v-if="call.target"
                class="text-slate-400 font-mono text-[12px] truncate"
                :title="call.target"
              >
                {{ call.target }}
              </span>
            </div>

            <!-- Right: Concise Result Summary or Duration -->
            <span
              v-if="call.detail || call.duration"
              class="shrink-0 text-[12px] tabular-nums max-w-[160px] truncate"
              :class="call.status === 'error' ? 'text-rose-500' : 'text-slate-500'"
              :title="call.detail && call.duration ? `${call.detail} (${call.duration})` : (call.detail || call.duration)"
            >
              {{ call.detail || call.duration }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import AgentProgress from '@/components/ui/AgentProgress.vue';
import type { ToolCallTrace } from '@/core/ai/tools';

const props = withDefaults(defineProps<{
  calls: ToolCallTrace[];
  defaultIsExpanded?: boolean;
  isActive?: boolean;
}>(), {
  defaultIsExpanded: false,
  isActive: false,
});

interface ToolVisual {
  circle: string;
  icon: string;
}

const getToolVisual = (name: string): ToolVisual => {
  switch (name) {
    case 'web_search':
      return {
        circle: 'bg-sky-50 border-sky-200/80 text-sky-500',
        icon: 'text-sky-500',
      };
    case 'create_document':
      return {
        circle: 'bg-violet-50 border-violet-200/80 text-violet-500',
        icon: 'text-violet-500',
      };
    case 'generate_image':
      return {
        circle: 'bg-amber-50 border-amber-200/80 text-amber-500',
        icon: 'text-amber-500',
      };
    case 'local_doc_rag':
      return {
        circle: 'bg-teal-50 border-teal-200/80 text-teal-600',
        icon: 'text-teal-600',
      };
    case 'get_current_time':
      return {
        circle: 'bg-emerald-50 border-emerald-200/80 text-emerald-500',
        icon: 'text-emerald-500',
      };
    default:
      return {
        circle: 'bg-slate-100 border-slate-200/80 text-slate-500',
        icon: 'text-slate-500',
      };
  }
};

const visibleCalls = computed(() => {
  if (!props.calls || props.calls.length === 0) return [];
  if (props.isActive) return props.calls;
  return props.calls.filter((c) => c.status !== 'running');
});

const hasRunning = computed(() => Boolean(props.isActive && visibleCalls.value.some((c) => c.status === 'running')));
const hasError = computed(() => visibleCalls.value.some((c) => c.status === 'error'));

const uniqueToolNames = computed(() => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const call of visibleCalls.value) {
    if (!seen.has(call.name)) {
      seen.add(call.name);
      result.push(call.name);
      if (result.length >= 4) break;
    }
  }
  return result;
});

const isExpanded = ref(props.defaultIsExpanded || hasError.value);

const runningElapsed = ref(0);
let runningTimer: number | null = null;

const stopRunningTimer = () => {
  if (runningTimer !== null) {
    window.clearInterval(runningTimer);
    runningTimer = null;
  }
};

watch(hasRunning, (running) => {
  if (running) {
    runningElapsed.value = 0;
    const startedAt = performance.now();
    stopRunningTimer();
    runningTimer = window.setInterval(() => {
      runningElapsed.value = (performance.now() - startedAt) / 1000;
    }, 100);
  } else {
    stopRunningTimer();
  }
}, { immediate: true });

watch(hasError, (err) => {
  if (err) {
    isExpanded.value = true;
  }
});

onUnmounted(() => {
  stopRunningTimer();
});

const parseDurationMs = (raw?: string): number => {
  if (!raw) return 0;
  const text = raw.trim();
  if (!text) return 0;
  let total = 0;
  const minMatch = text.match(/([\d.]+)\s*m(?!s)/i);
  if (minMatch) total += parseFloat(minMatch[1]) * 60000;
  const secMatch = text.match(/([\d.]+)\s*s\b/i);
  if (secMatch) total += parseFloat(secMatch[1]) * 1000;
  const msMatch = text.match(/([\d.]+)\s*ms\b/i);
  if (msMatch) total += parseFloat(msMatch[1]);
  return Number.isFinite(total) ? total : 0;
};

const displayDuration = computed(() => {
  if (visibleCalls.value.length === 1 && visibleCalls.value[0]?.duration) {
    return visibleCalls.value[0].duration;
  }
  if (visibleCalls.value.length > 1) {
    const sumMs = visibleCalls.value.reduce((acc, call) => acc + parseDurationMs(call.duration), 0);
    if (sumMs > 0) {
      return sumMs < 1000 ? `${Math.round(sumMs)}ms` : `${(sumMs / 1000).toFixed(1)}s`;
    }
  }
  if (runningElapsed.value > 0) {
    const safe = Math.max(0, runningElapsed.value);
    const minutes = Math.floor(safe / 60);
    const seconds = (safe % 60).toFixed(1);
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  }
  return '';
});

const headerSummary = computed(() => {
  if (hasRunning.value) {
    const runningCall = visibleCalls.value.find((c) => c.status === 'running');
    const nameLabel = runningCall?.label || runningCall?.name || '工具';
    return `正在执行 ${nameLabel}`;
  }
  if (hasError.value && visibleCalls.value.length === 1) {
    return `工具调用失败（${visibleCalls.value[0].label || visibleCalls.value[0].name}）`;
  }
  if (visibleCalls.value.length === 1) {
    return `已调用 ${visibleCalls.value[0].label || visibleCalls.value[0].name}`;
  }
  return `已调用 ${visibleCalls.value.length} 项工具`;
});
</script>
