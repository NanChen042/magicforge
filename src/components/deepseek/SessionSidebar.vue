<template>
  <div class="w-[252px] shrink-0 bg-slate-50/75 border-r border-slate-200/75 flex flex-col h-full min-h-0 select-none text-slate-800 font-sans relative z-20 overflow-hidden">

    <!-- 顶部极简操作栏：新建对话 + 搜索切换 + 收起侧栏 -->
    <div class="p-3 pb-2 space-y-2 border-b border-slate-200/55">
      <div class="flex items-center gap-1.5">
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
          v-if="sessions.length > 0"
          type="button"
          @click="toggleSearch"
          class="w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0"
          :class="searchOpen ? 'bg-slate-200/75 text-slate-900' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/50'"
          title="搜索会话"
          aria-label="搜索会话"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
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

      <!-- 可展开轻量搜索框 -->
      <div v-if="searchOpen" class="relative">
        <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          placeholder="搜索历史对话…"
          @keydown.escape="closeSearch"
          class="w-full h-8 pl-8 pr-7 rounded-lg bg-white border border-slate-200/85 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-300/95 transition-colors"
        />
        <button
          v-if="searchQuery"
          type="button"
          @click="searchQuery = ''; searchInputRef?.focus()"
          class="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
          aria-label="清空搜索"
        >
          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <!-- 按置顶与时间精细分组的会话目录 -->
    <div
      class="flex-1 overflow-y-auto px-2 py-2.5 space-y-4 custom-scrollbar"
      @scroll="closeMenu"
    >
      <div v-if="groupedSessions.length === 0" class="text-center py-12 text-xs text-slate-400">
        {{ searchQuery.trim() ? '未找到匹配的会话' : '暂无历史会话' }}
      </div>

      <div v-for="group in groupedSessions" :key="group.label" class="space-y-0.5">
        <div class="px-2.5 pb-1 text-[10.5px] font-medium text-slate-400 tracking-wide">
          {{ group.label }}
        </div>

        <div
          v-for="session in group.items"
          :key="session.id"
          @click="editingId === session.id ? undefined : $emit('select-session', session.id)"
          class="group relative flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[12.5px] transition-colors cursor-pointer"
          :class="currentSessionId === session.id
            ? 'bg-slate-200/70 text-slate-900 font-medium'
            : 'bg-transparent text-slate-600 hover:bg-slate-200/45 hover:text-slate-900'"
        >
          <!-- 行内重命名输入框 -->
          <input
            v-if="editingId === session.id"
            :ref="setEditInputRef"
            v-model="editingTitle"
            type="text"
            maxlength="40"
            @click.stop
            @keydown.enter.prevent="commitRename(session.id)"
            @keydown.escape.prevent="cancelRename"
            @blur="commitRename(session.id)"
            class="flex-1 min-w-0 h-6 px-1.5 rounded bg-white border border-blue-400/70 text-[12.5px] font-medium text-slate-900 focus:outline-none"
          />

          <template v-else>
            <!-- 置顶图钉小徽标 -->
            <svg
              v-if="session.pinned"
              class="w-3 h-3 shrink-0 text-blue-500/80"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M16 3a1 1 0 0 1 .707.293l4 4a1 1 0 0 1-.707 1.707h-1.586l-3.707 3.707.586 3.515a1 1 0 0 1-.279.863l-1.414 1.414a1 1 0 0 1-1.414 0L9 15.328l-4.293 4.293a1 1 0 1 1-1.414-1.414L7.586 13.914 4.414 10.742a1 1 0 0 1 0-1.414l1.414-1.414a1 1 0 0 1 .863-.279l3.515.586L13.914 4.5V3a1 1 0 0 1 1-1H16Z" />
            </svg>

            <!-- 标题平滑切换动画 -->
            <div
              class="flex-1 min-w-0 overflow-hidden whitespace-nowrap"
              :title="session.title || '新对话'"
              @dblclick.stop="startRename(session)"
            >
              <Transition name="title-swap" mode="out-in">
                <span :key="session.title || '新对话'" class="block truncate">
                  {{ session.title || '新对话' }}
                </span>
              </Transition>
            </div>

            <!-- 更多操作按钮（···） -->
            <button
              type="button"
              @click.stop="openMenu(session, $event)"
              class="w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
              :class="activeMenuId === session.id
                ? 'opacity-100 bg-slate-300/60 text-slate-900'
                : currentSessionId === session.id
                  ? 'opacity-70 xl:opacity-0 xl:group-hover:opacity-100 text-slate-500 hover:bg-slate-300/50 hover:text-slate-900'
                  : 'opacity-0 group-hover:opacity-100 text-slate-400 hover:bg-slate-300/50 hover:text-slate-900'"
              title="更多操作"
              aria-label="更多操作"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="19" cy="12" r="1.8" />
              </svg>
            </button>
          </template>
        </div>
      </div>
    </div>

    <!-- 极简底部统计与清空栏（已移除重复的无限画布 / 语音工坊快捷按钮） -->
    <div v-if="sessions.length > 0" class="px-3.5 py-2.5 border-t border-slate-200/55 flex items-center justify-between text-[11px]">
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

    <!-- Teleport ··· 操作菜单，避免被侧栏滚动容器裁剪 -->
    <Teleport to="body">
      <div
        v-if="activeMenuSession"
        ref="menuRef"
        data-session-menu
        class="fixed z-[120] w-36 rounded-xl bg-white border border-slate-200/90 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.18),0_2px_6px_rgba(15,23,42,0.06)] p-1 flex flex-col gap-0.5 text-xs font-sans select-none"
        :style="{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }"
        @click.stop
      >
        <button
          type="button"
          @click="handleMenuTogglePin"
          class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer text-left"
        >
          <svg class="w-3.5 h-3.5 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 17v5" />
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
          </svg>
          <span>{{ activeMenuSession.pinned ? '取消置顶' : '置顶对话' }}</span>
        </button>

        <button
          type="button"
          @click="handleMenuRename"
          class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer text-left"
        >
          <svg class="w-3.5 h-3.5 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          </svg>
          <span>重命名</span>
        </button>

        <div class="my-0.5 border-t border-slate-100" />

        <button
          type="button"
          @click="handleMenuDelete"
          class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
        >
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          <span>删除</span>
        </button>
      </div>
    </Teleport>

  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import type { ChatSession } from '@/composables/useSessionHistory';

const props = defineProps<{
  sessions: ChatSession[];
  currentSessionId: string;
}>();

const emit = defineEmits<{
  'create-new': [];
  'select-session': [sessionId: string];
  'delete-session': [sessionId: string];
  'rename-session': [sessionId: string, title: string];
  'toggle-pin': [sessionId: string];
  'clear-all': [];
  'toggle-collapse': [];
}>();

const searchOpen = ref(false);
const searchQuery = ref('');
const searchInputRef = ref<HTMLInputElement | null>(null);

const editingId = ref('');
const editingTitle = ref('');
let editInputEl: HTMLInputElement | null = null;

const setEditInputRef = (el: unknown) => {
  editInputEl = el instanceof HTMLInputElement ? el : null;
};

const activeMenuId = ref('');
const menuPos = ref({ top: 0, left: 0 });
const menuRef = ref<HTMLElement | null>(null);

const activeMenuSession = computed(() =>
  activeMenuId.value ? props.sessions.find((s) => s.id === activeMenuId.value) ?? null : null,
);

const toggleSearch = () => {
  searchOpen.value = !searchOpen.value;
  if (searchOpen.value) {
    nextTick(() => searchInputRef.value?.focus());
  } else {
    searchQuery.value = '';
  }
};

const closeSearch = () => {
  searchOpen.value = false;
  searchQuery.value = '';
};

const closeMenu = () => {
  activeMenuId.value = '';
};

const openMenu = (session: ChatSession, event: MouseEvent) => {
  if (activeMenuId.value === session.id) {
    closeMenu();
    return;
  }
  const btn = event.currentTarget as HTMLElement | null;
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  const menuWidth = 144;
  const menuHeight = 128;
  let left = rect.right - menuWidth + 4;
  if (left < 8) left = 8;
  if (left + menuWidth > window.innerWidth - 8) left = window.innerWidth - menuWidth - 8;
  let top = rect.bottom + 4;
  if (top + menuHeight > window.innerHeight - 12) {
    top = Math.max(12, rect.top - menuHeight - 4);
  }
  menuPos.value = { top, left };
  activeMenuId.value = session.id;
};

const startRename = (session: ChatSession) => {
  closeMenu();
  editingId.value = session.id;
  editingTitle.value = session.title || '';
  nextTick(() => {
    editInputEl?.focus();
    editInputEl?.select();
  });
};

const commitRename = (sessionId: string) => {
  if (editingId.value !== sessionId) return;
  const nextTitle = editingTitle.value.trim();
  const target = props.sessions.find((s) => s.id === sessionId);
  editingId.value = '';
  if (nextTitle && target && nextTitle !== target.title) {
    emit('rename-session', sessionId, nextTitle);
  }
};

const cancelRename = () => {
  editingId.value = '';
  editingTitle.value = '';
};

const handleMenuTogglePin = () => {
  const id = activeMenuId.value;
  closeMenu();
  if (id) emit('toggle-pin', id);
};

const handleMenuRename = () => {
  const target = activeMenuSession.value;
  if (target) startRename(target);
};

const handleMenuDelete = () => {
  const id = activeMenuId.value;
  closeMenu();
  if (id) emit('delete-session', id);
};

const handleGlobalClick = (event: MouseEvent) => {
  if (!activeMenuId.value) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('[data-session-menu]')) return;
  closeMenu();
};

const handleGlobalKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && activeMenuId.value) {
    closeMenu();
  }
};

onMounted(() => {
  document.addEventListener('click', handleGlobalClick);
  document.addEventListener('keydown', handleGlobalKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick);
  document.removeEventListener('keydown', handleGlobalKeydown);
});

const groupedSessions = computed(() => {
  if (!props.sessions || props.sessions.length === 0) return [];

  const q = searchQuery.value.trim().toLowerCase();
  const filtered = q
    ? props.sessions.filter((s) => {
        if ((s.title || '').toLowerCase().includes(q)) return true;
        return Array.isArray(s.messages) && s.messages.some((m) => (m.content || '').toLowerCase().includes(q));
      })
    : props.sessions;

  if (filtered.length === 0) return [];

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const weekStart = todayStart - 6 * 86400000;
  const monthStart = todayStart - 29 * 86400000;

  const pinnedItems: ChatSession[] = [];
  const todayItems: ChatSession[] = [];
  const yesterdayItems: ChatSession[] = [];
  const weekItems: ChatSession[] = [];
  const monthItems: ChatSession[] = [];
  const earlierItems: ChatSession[] = [];

  const sorted = [...filtered].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));

  sorted.forEach((s) => {
    if (s.pinned) {
      pinnedItems.push(s);
      return;
    }
    const time = s.updatedAt || s.createdAt || 0;
    if (time >= todayStart) {
      todayItems.push(s);
    } else if (time >= yesterdayStart) {
      yesterdayItems.push(s);
    } else if (time >= weekStart) {
      weekItems.push(s);
    } else if (time >= monthStart) {
      monthItems.push(s);
    } else {
      earlierItems.push(s);
    }
  });

  const result: Array<{ label: string; items: ChatSession[] }> = [];
  if (pinnedItems.length > 0) result.push({ label: '已置顶', items: pinnedItems });
  if (todayItems.length > 0) result.push({ label: '今天', items: todayItems });
  if (yesterdayItems.length > 0) result.push({ label: '昨天', items: yesterdayItems });
  if (weekItems.length > 0) result.push({ label: '近 7 天', items: weekItems });
  if (monthItems.length > 0) result.push({ label: '近 30 天', items: monthItems });
  if (earlierItems.length > 0) result.push({ label: '更早', items: earlierItems });

  return result;
});
</script>

<style scoped>
.title-swap-enter-active,
.title-swap-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.title-swap-enter-from {
  opacity: 0;
  transform: translateY(2px);
}
.title-swap-leave-to {
  opacity: 0;
  transform: translateY(-2px);
}
</style>
