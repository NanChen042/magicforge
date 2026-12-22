<template>
  <div class="h-screen w-full relative font-sans selection:bg-blue-500/20 selection:text-blue-900 flex flex-col overflow-hidden bg-[#f8fafc]">

    <!-- 全站统一 WebGL 品牌冰蓝流光背景（非首页共用单一实例，切换路由无闪烁） -->
    <ShaderArt
      v-if="!isHomeRoute"
      :global-pointer="true"
      class-name="fixed inset-0 z-0 pointer-events-none"
    />

    <header class="fixed top-0 left-0 right-0 z-50 h-16 border-b border-slate-200/75 bg-white/72 backdrop-blur-xl" @click="closeMenus">
      
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div class="flex justify-between items-center h-full">
          
          <!-- 左侧：品牌 Logo -->
          <router-link to="/" class="flex items-center cursor-pointer shrink-0 select-none" aria-label="MagicForge 首页">
            <img
              src="@/assets/magicforge-logo.png"
              alt="MagicForge 多模态智能 · 释放无限创造力"
              class="h-8 sm:h-9 w-auto object-contain"
            />
          </router-link>

          <!-- 中间：扁平化一级主导航 + 单一互动体验轻量下拉 -->
          <nav class="hidden md:flex items-center gap-0.5 lg:gap-1 ml-6 lg:ml-8 mr-auto h-full" aria-label="主导航">
            <router-link
              v-for="item in directNavItems"
              :key="item.path"
              :to="item.path"
              class="relative h-full px-3 text-sm font-medium transition-colors duration-200 ease-out flex items-center whitespace-nowrap"
              :class="$route.path === item.path ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-950'"
              :aria-current="$route.path === item.path ? 'page' : undefined"
            >
              <span>{{ item.name }}</span>
              <span
                v-if="$route.path === item.path"
                class="absolute left-3 right-3 bottom-0 h-0.5 rounded-t-full bg-blue-600"
                aria-hidden="true"
              ></span>
            </router-link>

            <!-- 互动体验轻量纯文字下拉 -->
            <div
              class="relative h-full flex items-center"
              @mouseenter="openExperienceMenu"
              @mouseleave="scheduleCloseExperienceMenu"
            >
              <button
                type="button"
                class="relative h-full px-3 text-sm font-medium flex items-center gap-1 transition-colors cursor-pointer select-none whitespace-nowrap"
                :class="isExperienceActive
                  ? 'text-blue-600 font-semibold'
                  : (experienceMenuOpen ? 'text-slate-950' : 'text-slate-600 hover:text-slate-950')"
                :aria-expanded="experienceMenuOpen"
                aria-haspopup="true"
                @click.stop="toggleExperienceMenu"
              >
                <span>互动体验</span>
                <svg
                  class="w-3.5 h-3.5 transition-transform duration-200 text-slate-400"
                  :class="{ 'rotate-180 text-slate-600': experienceMenuOpen }"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>

              <span
                v-if="isExperienceActive"
                class="absolute left-3 right-3 bottom-0 h-0.5 rounded-t-full bg-blue-600 pointer-events-none"
                aria-hidden="true"
              ></span>

              <Transition
                enter-active-class="transition duration-150 ease-out"
                enter-from-class="opacity-0 -translate-y-1"
                enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-100 ease-in"
                leave-from-class="opacity-100 translate-y-0"
                leave-to-class="opacity-0 -translate-y-1"
              >
                <div
                  v-if="experienceMenuOpen"
                  class="absolute left-0 top-full pt-1.5 z-50"
                  @click.stop
                >
                  <div class="w-40 rounded-lg border border-slate-200/80 bg-white/95 backdrop-blur-md py-1 shadow-md shadow-slate-900/6">
                    <router-link
                      v-for="item in experienceItems"
                      :key="item.path"
                      :to="item.path"
                      class="flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors"
                      :class="$route.path === item.path ? 'text-blue-600 bg-blue-50/70' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'"
                      @click="closeMenus"
                    >
                      <component
                        :is="item.icon"
                        class="w-4 h-4 shrink-0"
                        :class="$route.path === item.path ? 'text-blue-600' : 'text-slate-400'"
                      />
                      <span>{{ item.name }}</span>
                    </router-link>
                  </div>
                </div>
              </Transition>
            </div>

            <!-- 提示词 -->
            <router-link
              to="/prompt-library"
              class="relative h-full px-3 text-sm font-medium transition-colors duration-200 ease-out flex items-center whitespace-nowrap"
              :class="$route.path === '/prompt-library' ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-950'"
              :aria-current="$route.path === '/prompt-library' ? 'page' : undefined"
            >
              <span>提示词</span>
              <span
                v-if="$route.path === '/prompt-library'"
                class="absolute left-3 right-3 bottom-0 h-0.5 rounded-t-full bg-blue-600"
                aria-hidden="true"
              ></span>
            </router-link>
          </nav>

          <!-- 右侧：帮助中心 + 极简 API 设置图标 + 立即体验直接入口 -->
          <div class="hidden sm:flex items-center gap-1.5 lg:gap-2 ml-4 relative">
            <router-link
              to="/docs"
              class="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors select-none whitespace-nowrap"
              :class="$route.path === '/docs' ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'"
              title="帮助中心与开发文档"
            >
              <svg class="w-4 h-4" :class="$route.path === '/docs' ? 'text-blue-600' : 'text-slate-400'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>帮助中心</span>
            </router-link>

            <!-- 极简 API 凭证设置图标按钮 -->
            <button
              type="button"
              @click.stop="apiStore.openSettingsModal()"
              class="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer select-none"
              :title="apiStore.apiKey ? 'API 凭证已就绪（点击修改）' : 'API 设置'"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-300'"
                aria-hidden="true"
              />
            </button>

            <!-- 单一主行动直达按钮 -->
            <router-link
              to="/api-demo"
              class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-600/15 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>立即体验</span>
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </router-link>
          </div>

          <!-- 移动端汉堡菜单按钮 (仅手机端 < 768px 展示) -->
          <div class="md:hidden flex items-center">
            <button @click="mobileMenuOpen = !mobileMenuOpen" :aria-expanded="mobileMenuOpen" aria-controls="mobile-navigation" aria-label="打开导航菜单" class="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-slate-100 transition-colors cursor-pointer">
              <div class="flex flex-col justify-center items-center gap-[4px] w-4 h-4 relative">
                <span class="w-4 h-[1.5px] bg-slate-700 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'rotate-45' : '-translate-y-[5px]'"></span>
                <span class="w-4 h-[1.5px] bg-slate-700 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'opacity-0' : 'opacity-100'"></span>
                <span class="w-4 h-[1.5px] bg-slate-700 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? '-rotate-45' : 'translate-y-[5px]'"></span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- 移动端抽屉菜单 (仅手机端 < 768px 生效) -->
      <div id="mobile-navigation" class="md:hidden absolute top-full left-0 w-full overflow-hidden transition-all duration-300" :class="mobileMenuOpen ? 'max-h-[620px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'">
        <div class="px-4 pb-6 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xl">
          <nav class="flex flex-col gap-1 mt-2" aria-label="移动端主导航">
            <router-link 
              v-for="item in navItems" 
              :key="item.path" 
              :to="item.path" 
              @click="mobileMenuOpen = false" 
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-md transition-all duration-200" 
              :class="$route.path === item.path ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-600 hover:bg-slate-50'"
              :aria-current="$route.path === item.path ? 'page' : undefined"
            >
              <component :is="item.icon" class="w-4 h-4" :class="$route.path === item.path ? 'text-blue-600' : 'text-slate-400'" />
              <span class="text-xs font-semibold tracking-wide">{{ item.name }}</span>
            </router-link>
            <div class="mt-3 border-t border-slate-100 pt-3 flex items-center gap-2">
              <button
                type="button"
                @click="mobileMenuOpen = false; apiStore.openSettingsModal()"
                class="flex-1 flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <svg class="w-4 h-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                </svg>
                <span>API 凭证设置</span>
                <span class="w-1.5 h-1.5 rounded-full" :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-300'"></span>
              </button>
              <router-link
                to="/api-demo"
                @click="mobileMenuOpen = false"
                class="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                <span>立即体验</span>
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </router-link>
            </div>
          </nav>
        </div>
      </div>
    </header>

    <main class="flex-1 w-full pt-16 box-border relative z-10 overflow-auto flex flex-col min-h-0">
      <!-- 沉浸式应用页面（首页、聊天、画板、语音、游戏、列车、文档）采用 100% 视口无约束布局 -->
      <template v-if="isImmersiveRoute">
        <router-view v-slot="{ Component }">
          <component :is="Component" class="flex-1 min-h-0 w-full" />
        </router-view>
      </template>
      <!-- 标准文档/表单类页面采用居中版心布局 -->
      <div v-else class="max-w-[1600px] mx-auto w-full px-3 md:px-6 flex-1 flex flex-col min-h-0">
        <router-view v-slot="{ Component }">
          <component :is="Component" class="flex-1 min-h-0" />
        </router-view>
      </div>
    </main>

    <footer class="relative z-10 border-t border-slate-200/75 bg-white/75 backdrop-blur-md" v-if="!isImmersiveRoute">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/60 border border-zinc-100 shadow-2xs">
          <div class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </div>
          <span class="text-[11px] font-semibold text-zinc-600 tracking-wide">All systems operational</span>
        </div>
        <div class="flex items-center gap-4 text-xs text-zinc-500 font-medium">
          <span>MagicForge Engine 2.0</span>
          <span>•</span>
          <span class="font-mono">v2.4.0</span>
        </div>
      </div>
    </footer>

    <ApiConfigModal />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useApiStore } from '@/stores/api';
import ApiConfigModal from '@/components/common/ApiConfigModal.vue';
import ShaderArt from '@/components/ui/ShaderArt.vue';
import { 
  House, 
  ChatDotRound, 
  Picture, 
  Microphone, 
  MagicStick, 
  Film, 
  Document,
  Reading 
} from '@element-plus/icons-vue';

const route = useRoute();
const apiStore = useApiStore();
const mobileMenuOpen = ref(false);
const experienceMenuOpen = ref(false);
let closeGroupTimer: ReturnType<typeof setTimeout> | null = null;

const clearCloseTimer = () => {
  if (closeGroupTimer !== null) {
    clearTimeout(closeGroupTimer);
    closeGroupTimer = null;
  }
};

const openExperienceMenu = () => {
  clearCloseTimer();
  experienceMenuOpen.value = true;
};

const scheduleCloseExperienceMenu = () => {
  clearCloseTimer();
  closeGroupTimer = setTimeout(() => {
    experienceMenuOpen.value = false;
  }, 140);
};

const toggleExperienceMenu = () => {
  clearCloseTimer();
  experienceMenuOpen.value = !experienceMenuOpen.value;
};

const closeMenus = () => {
  clearCloseTimer();
  experienceMenuOpen.value = false;
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closeMenus();
    mobileMenuOpen.value = false;
  }
};

onMounted(() => {
  window.addEventListener('click', closeMenus);
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  clearCloseTimer();
  window.removeEventListener('click', closeMenus);
  window.removeEventListener('keydown', handleKeydown);
});

watch(() => route.path, () => {
  mobileMenuOpen.value = false;
  closeMenus();
});

const isHomeRoute = computed(() => route.path === '/');

const isImmersiveRoute = computed(() => {
  const immersivePaths = ['/', '/api-demo', '/ai-image', '/ai-audio', '/game', '/scenario', '/docs'];
  return immersivePaths.includes(route.path);
});

const navItems = [
  { path: '/', name: '首页', description: '返回平台主视觉', icon: House },
  { path: '/api-demo', name: '智能对话', description: 'DeepSeek-R1 思维链推理', icon: ChatDotRound },
  { path: '/ai-image', name: '灵感画板', description: 'FLUX / Kolors 多模型生图', icon: Picture },
  { path: '/ai-audio', name: '智能语音', description: 'CosyVoice2 合成与转写', icon: Microphone },
  { path: '/game', name: '永恒之刃', description: 'AI 驱动赛博战术 RPG 推演', icon: MagicStick },
  { path: '/scenario', name: '第13号列车', description: '近地轨道无限流互动小说', icon: Film },
  { path: '/prompt-library', name: '提示词工程', description: '高阶 Prompt 模板精选库', icon: Document },
  { path: '/docs', name: '帮助中心', description: '开发文档与 API 接入参考', icon: Reading }
];

const directNavItems = [navItems[0], navItems[1], navItems[2], navItems[3]];
const experienceItems = [navItems[4], navItems[5]];

const isExperienceActive = computed(() => {
  return experienceItems.some((item) => item.path === route.path);
});
</script>

<style scoped>
</style>
