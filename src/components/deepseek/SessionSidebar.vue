<template>
  <div class="w-[252px] shrink-0 bg-slate-50/75 border-r border-slate-200/75 flex flex-col h-full min-h-0 select-none text-slate-800 font-sans relative z-20 overflow-hidden">

    <!-- 顶部极简操作栏：新建对话 + 收起侧栏（不再重复放置品牌 Logo） -->
    <div class="p-3 flex items-center gap-1.5 border-b border-slate-200/60">
      <button
        type="button"
        @click="$emit('create-new')"
        class="flex-1 h-9 flex items-center justify-center gap-1.5 px-3 bg-white hover:bg-blue-50/60 text-slate-800 hover:text-blue-600 border border-slate-200/90 hover:border-blue-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
      >
        <svg class="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        <span>新对话</span>
      </button>

      <button
        type="button"
        @click="$emit('toggle-collapse')"
        class="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-lg transition-colors cursor-pointer shrink-0"
        title="收起历史边栏"
        aria-label="收起历史边栏"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <path d="M15 9l-3 3 3 3" />
        </svg>
      </button>
    </div>

    <!-- 按时间分组的干净历史会话目录 -->
    <div class="flex-1 overflow-y-auto px-2.5 py-2 space-y-4 custom-scrollbar">
      <div v-if="groupedSessions.length === 0" class="text-center py-12 text-xs text-slate-400">
        暂无历史会话
      </div>

      <div v-for="group in groupedSessions" :key="group.label" class="space-y-1">
        <div class="px-2.5 pt-1 text-[10px] font-semibold text-slate-400 tracking-wide">
          {{ group.label }}
        </div>

        <div
          v-for="session in group.items"
          :key="session.id"
          @click="$emit('select-session', session.id)"
          class="group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer"
          :class="currentSessionId === session.id
            ? 'bg-white text-slate-900 font-medium border border-slate-200/80 shadow-2xs'
            : 'bg-transparent text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 border border-transparent'"
        >
          <span class="truncate flex-1 pr-2">{{ session.title || '新对话' }}</span>

          <button
            type="button"
            @click.stop="$emit('delete-session', session.id)"
            class="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity rounded-md cursor-pointer"
            title="删除该会话"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 底部专业工坊直达 + 清空按钮 -->
    <div class="p-3 border-t border-slate-200/70 space-y-2">
      <div class="grid grid-cols-2 gap-1.5">
        <router-link
          to="/ai-image?tab=canvas"
          class="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white hover:bg-blue-50/70 border border-slate-200/80 text-[11px] font-medium text-slate-600 hover:text-blue-600 transition-colors"
        >
          <span>无限画布</span>
        </router-link>
        <router-link
          to="/ai-audio"
          class="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white hover:bg-blue-50/70 border border-slate-200/80 text-[11px] font-medium text-slate-600 hover:text-blue-600 transition-colors"
        >
          <span>语音工坊</span>
        </router-link>
      </div>

      <div v-if="sessions.length > 0" class="flex items-center justify-between px-1 pt-0.5 text-[11px]">
        <span class="font-mono text-slate-400">{{ sessions.length }} 个会话</span>
        <button
          type="button"
          @click="$emit('clear-all')"
          class="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
          title="清空所有会话"
        >
          清空全部
        </button>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ChatSession } from '@/composables/useSessionHistory';

const props = defineProps<{
  sessions: ChatSession[];
  currentSessionId: string;
}>();

defineEmits<{
  'create-new': [];
  'select-session': [sessionId: string];
  'delete-session': [sessionId: string];
  'clear-all': [];
  'toggle-collapse': [];
}>();

const groupedSessions = computed(() => {
  if (!props.sessions || props.sessions.length === 0) return [];

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  const todayItems: ChatSession[] = [];
  const yesterdayItems: ChatSession[] = [];
  const earlierItems: ChatSession[] = [];

  props.sessions.forEach((s) => {
    const time = s.updatedAt || s.createdAt || 0;
    if (time >= todayStart) {
      todayItems.push(s);
    } else if (time >= yesterdayStart) {
      yesterdayItems.push(s);
    } else {
      earlierItems.push(s);
    }
  });

  const result = [];
  if (todayItems.length > 0) result.push({ label: '今天', items: todayItems });
  if (yesterdayItems.length > 0) result.push({ label: '昨天', items: yesterdayItems });
  if (earlierItems.length > 0) result.push({ label: '此前', items: earlierItems });

  return result;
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
  border-radius: 4px;
}
</style>
