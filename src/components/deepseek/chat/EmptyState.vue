<template>
  <div class="w-full">
    <!-- 极简单行分类胶囊栏（默认只显示一排，点击展开对应精选示例） -->
    <div class="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
      <button
        v-for="cat in categories"
        :key="cat.id"
        type="button"
        @click="toggleCategory(cat.id)"
        class="inline-flex h-8 sm:h-9 items-center gap-1 sm:gap-1.5 rounded-full border px-2.5 sm:px-3.5 text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        :class="activeCategory === cat.id
          ? 'bg-blue-50/80 border-blue-200 text-blue-700'
          : 'bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900'"
      >
        <!-- 写作 -->
        <svg v-if="cat.id === 'write'" class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
        <!-- 学习 -->
        <svg v-else-if="cat.id === 'learn'" class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m22 10-10-5-10 5 10 5Z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
        <!-- 编程 -->
        <svg v-else-if="cat.id === 'code'" class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
        <!-- 绘图 -->
        <svg v-else-if="cat.id === 'draw'" class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
        <!-- 灵感 -->
        <svg v-else class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
        <span>{{ cat.label }}</span>
      </button>
    </div>

    <!-- 点击分类后展开的极简列表面板 -->
    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="activeCategory"
        class="mx-auto mt-3 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_6px_24px_-8px_rgba(15,23,42,0.09)]"
      >
        <div class="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
          <span class="text-xs font-semibold text-slate-700">{{ activeMeta?.label }}</span>
          <div class="flex items-center gap-2">
            <button
              v-if="activeCategory === 'ideas'"
              type="button"
              :disabled="isLoadingTopics"
              @click="$emit('refresh-topics')"
              class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-slate-400 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <svg
                class="w-3 h-3"
                :class="isLoadingTopics ? 'animate-spin' : ''"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
              <span>{{ isLoadingTopics ? '刷新中…' : '换一批' }}</span>
            </button>
            <button
              type="button"
              @click="activeCategory = null"
              class="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="收起推荐列表"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div
          v-if="activeCategory === 'ideas' && isLoadingTopics"
          class="px-4 py-6 text-center text-xs text-slate-400"
        >
          正在加载灵感话题…
        </div>
        <div v-else-if="activePrompts.length === 0" class="px-4 py-6 text-center text-xs text-slate-400">
          暂无推荐话题，点击右上角「换一批」重试
        </div>
        <div v-else class="divide-y divide-slate-100">
          <button
            v-for="(prompt, idx) in activePrompts"
            :key="`${activeCategory}-${idx}`"
            type="button"
            @click="handleSelectPrompt(prompt)"
            class="group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] text-slate-700 hover:bg-slate-50/90 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <span class="truncate">{{ prompt }}</span>
            <svg class="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-blue-500 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

type CategoryId = 'write' | 'learn' | 'code' | 'draw' | 'ideas';

const props = defineProps<{
  hotTopics: string[];
  isLoadingTopics: boolean;
}>();

const emit = defineEmits<{
  'select-question': [question: string];
  'refresh-topics': [];
}>();

const activeCategory = ref<CategoryId | null>(null);

const categories: Array<{ id: CategoryId; label: string; prompts: string[] }> = [
  {
    id: 'write',
    label: '写作',
    prompts: [
      '帮我写一份季度产品复盘报告并导出为 Word 文档',
      '把这段口语化的会议纪要润色成正式周报',
      '写一封简洁有说服力的项目合作邀请邮件',
      '为新上线的功能撰写 3 套不同风格的产品宣传文案',
    ],
  },
  {
    id: 'learn',
    label: '学习',
    prompts: [
      '用通俗的例子解释 Transformer 注意力机制的原理',
      '帮我对比 RESTful、GraphQL 与 gRPC 的适用场景',
      '制定一份 4 周零基础入门 TypeScript 的学习计划',
      '用分层结构图拆解浏览器从输入 URL 到渲染页面的全过程',
    ],
  },
  {
    id: 'code',
    label: '编程',
    prompts: [
      '用 Vue 3 + TypeScript 写一个带防抖和取消请求的搜索 Hook',
      '分析前端高频滚动列表卡顿的常见原因并给出优化方案',
      '帮我设计一套支持多租户隔离的 PostgreSQL RLS 权限策略',
      '写一段 Python 脚本批量重命名文件夹内的图片并按日期归档',
    ],
  },
  {
    id: 'draw',
    label: '绘图',
    prompts: [
      '画一张清晨雾气缭绕的高山湖泊风景插画，极简治愈风',
      '设计一张现代科技感 AI 发布会竖版海报，冷色调光影',
      '画一只戴着圆框眼镜在咖啡馆看书的橘猫，温暖水彩风格',
      '生成一张极简玻璃建筑倒影池夜景摄影，蓝调时刻氛围',
    ],
  },
  {
    id: 'ideas',
    label: '灵感',
    prompts: [],
  },
];

const activeMeta = computed(() =>
  categories.find((cat) => cat.id === activeCategory.value) || null
);

const activePrompts = computed(() => {
  if (!activeCategory.value) return [];
  if (activeCategory.value === 'ideas') return props.hotTopics || [];
  return activeMeta.value?.prompts || [];
});

const toggleCategory = (id: CategoryId) => {
  activeCategory.value = activeCategory.value === id ? null : id;
};

const handleSelectPrompt = (prompt: string) => {
  activeCategory.value = null;
  emit('select-question', prompt);
};
</script>
