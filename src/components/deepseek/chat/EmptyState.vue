<template>
  <div class="w-full space-y-4">
    <!-- 轻量建议胶囊 + 热门话题 -->
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <button
        type="button"
        @click="$emit('select-mode', 'chat')"
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-blue-600" />
        <span>开启深度思考</span>
      </button>
      <button
        type="button"
        @click="$emit('select-mode', 'image')"
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-sky-500" />
        <span>试着直接画一张图</span>
      </button>
      <button
        type="button"
        @click="$emit('select-mode', 'voice')"
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-indigo-500" />
        <span>按住语音对话</span>
      </button>
    </div>

    <div class="pt-1">
      <div class="flex items-center justify-between mb-2 px-1">
        <span class="text-[11px] font-medium text-slate-400">猜你想问</span>
        <button
          @click="$emit('refresh-topics')"
          :disabled="isLoadingTopics"
          class="group flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-blue-600 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <span>{{ isLoadingTopics ? '换一批中...' : '换一批' }}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-3 w-3 transition-transform"
            :class="isLoadingTopics ? 'animate-spin' : 'group-hover:rotate-180'"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>

      <div v-if="isLoadingTopics" class="flex items-center justify-center min-h-[88px] rounded-xl border border-slate-200/70 border-dashed bg-slate-50/40">
        <span class="text-xs text-slate-400">正在加载灵感话题...</span>
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <button
          v-for="(topic, index) in hotTopics"
          :key="index"
          @click="$emit('select-question', topic)"
          class="group w-full px-3 py-2 text-left bg-slate-50/70 hover:bg-white border border-slate-200/70 hover:border-blue-300 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2"
        >
          <span class="text-xs text-slate-600 group-hover:text-blue-600 truncate">{{ topic }}</span>
          <span class="text-blue-600 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">→</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  hotTopics: string[];
  isLoadingTopics: boolean;
}>();

defineEmits<{
  'select-question': [question: string];
  'refresh-topics': [];
  'select-mode': [mode: 'chat' | 'image' | 'voice'];
}>();
</script>
