<template>
  <div v-if="show" class="w-full max-w-3xl mx-auto pl-0 sm:pl-10 mt-5 mb-2">
    <div class="flex items-center justify-between gap-2 mb-1">
      <span class="text-[12px] font-medium text-slate-500">继续探索</span>
      <button
        v-if="!isLoading"
        type="button"
        @click="$emit('refresh')"
        class="inline-flex items-center gap-1 text-[11.5px] text-slate-400 hover:text-slate-700 transition-colors px-1.5 py-0.5 rounded-md hover:bg-slate-100 cursor-pointer"
        title="换一组推荐问题"
      >
        <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
        </svg>
        <span>换一批</span>
      </button>
    </div>

    <!-- 加载骨架 -->
    <div v-if="isLoading" class="flex flex-col divide-y divide-slate-100">
      <div v-for="i in 3" :key="i" class="py-2.5 flex items-center gap-2">
        <div class="w-3 h-3 rounded bg-slate-100 animate-pulse shrink-0" />
        <div class="h-3.5 bg-slate-100 rounded animate-pulse" :style="{ width: `${42 + i * 14}%` }" />
      </div>
    </div>

    <!-- 极简纵排发丝线推荐问题列表（StreamingText 风格） -->
    <div v-else class="flex flex-col">
      <button
        v-for="(suggestion, index) in suggestions"
        :key="`${index}-${suggestion}`"
        type="button"
        @click="$emit('select', suggestion)"
        class="follow-up-item -mx-1.5 flex items-center gap-2.5 px-1.5 py-2.5 text-left text-[13px] text-slate-800 hover:bg-slate-50 rounded-lg transition-colors duration-100 cursor-pointer"
        :class="index < suggestions.length - 1 ? 'border-b border-slate-100 rounded-b-none' : ''"
        :style="{ animationDelay: `${index * 70}ms` }"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="shrink-0 text-slate-400"
          aria-hidden="true"
        >
          <path d="M9 10l-5 5 5 5" />
          <path d="M20 4v7a4 4 0 0 1-4 4H4" />
        </svg>
        <span class="min-w-0 flex-1 truncate">{{ suggestion }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  suggestions: string[];
  isLoading: boolean;
  show: boolean;
}>();

defineEmits<{
  select: [suggestion: string];
  refresh: [];
}>();
</script>

<style scoped>
.follow-up-item {
  animation: follow-up-in 320ms cubic-bezier(0.23, 1, 0.32, 1) both;
}

@keyframes follow-up-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .follow-up-item {
    animation: none;
  }
}
</style>
