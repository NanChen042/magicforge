<template>
  <div class="h-screen w-full relative font-sans selection:bg-blue-500/20 selection:text-blue-900 flex flex-col overflow-hidden bg-[#f8fafc]">

    <!-- 全站统一 WebGL 品牌冰蓝流光背景（非首页共用单一实例，切换路由无闪烁） -->
    <ShaderArt
      v-if="!isHomeRoute"
      :global-pointer="true"
      class-name="fixed inset-0 z-0 pointer-events-none"
    />

    <header
      class="fixed top-0 left-0 right-0 z-50 h-16 pointer-events-none"
      @click="closeMenus"
    >
      <!-- 滚动/打开菜单时平滑淡入白底（不加 backdrop-blur，避免成为 backdrop root 导致子级 LiquidGlass 变暗） -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 transition-all duration-300 ease-out"
        :class="headerBackdropClass"
      />
      
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div class="flex justify-between items-center h-full">
          
          <!-- 左侧：纯净无边框品牌 Logo（不套玻璃泡，保持品牌识别锐利） -->
          <router-link to="/" class="flex items-center cursor-pointer shrink-0 select-none pointer-events-auto" aria-label="MagicForge 首页">
            <img
              src="@/assets/magicforge-logo.png"
              alt="MagicForge 多模态 AI 工作台"
              class="h-8 sm:h-9 w-auto object-contain"
            />
          </router-link>

          <!-- 中间：桌面端光学 LiquidGlass 胶囊导航（文字全部常显 + 高亮立体白胶囊） -->
          <LiquidGlass
            as="nav"
            aria-label="主导航"
            :overflow-visible="true"
            shimmer
            :blur="0.9"
            :refraction-scale="1.25"
            class="hidden md:flex ml-6 lg:ml-8 mr-auto rounded-full pointer-events-auto"
            content-class="flex items-center gap-1 p-1.5"
          >
            <router-link
              v-for="item in directNavItems"
              :key="item.path"
              :to="item.path"
              :aria-current="route.path === item.path ? 'page' : undefined"
              class="nav-pill-tab"
              :class="route.path === item.path ? 'nav-pill-active' : 'nav-pill-idle'"
            >
              <span>{{ item.name }}</span>
            </router-link>

            <!-- 互动体验轻量下拉 -->
            <div
              class="relative flex items-center"
              @mouseenter="openExperienceMenu"
              @mouseleave="scheduleCloseExperienceMenu"
            >
              <button
                type="button"
                :aria-expanded="experienceMenuOpen"
                aria-haspopup="true"
                @click.stop="toggleExperienceMenu"
                class="nav-pill-tab gap-1 cursor-pointer"
                :class="isExperienceActive ? 'nav-pill-active' : 'nav-pill-idle'"
              >
                <span>互动体验</span>
                <svg
                  class="w-3.5 h-3.5 transition-transform duration-200 text-slate-400"
                  :class="{ 'rotate-180 text-slate-700': experienceMenuOpen, 'text-blue-500': isExperienceActive }"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>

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
                  class="absolute left-0 top-full pt-2.5 z-50"
                  @click.stop
                >
                  <div class="w-44 rounded-2xl border border-black/[0.06] bg-white/95 backdrop-blur-xl py-1.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.16)]">
                    <router-link
                      v-for="item in experienceItems"
                      :key="item.path"
                      :to="item.path"
                      class="flex items-center gap-2.5 mx-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors"
                      :class="route.path === item.path ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80'"
                      @click="closeMenus"
                    >
                      <component
                        :is="item.icon"
                        class="w-4 h-4 shrink-0"
                        :class="route.path === item.path ? 'text-blue-600' : 'text-slate-400'"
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
              :aria-current="route.path === '/prompt-library' ? 'page' : undefined"
              class="nav-pill-tab"
              :class="route.path === '/prompt-library' ? 'nav-pill-active' : 'nav-pill-idle'"
            >
              <span>提示词</span>
            </router-link>
          </LiquidGlass>

          <!-- 右侧：同款光学 LiquidGlass 胶囊（帮助中心文字常显 + API 设置圆钮） -->
          <LiquidGlass
            :blur="0.9"
            :refraction-scale="1.15"
            class="hidden sm:flex ml-4 rounded-full pointer-events-auto"
            content-class="flex items-center gap-1.5 p-1.5"
          >
            <router-link
              to="/docs"
              :aria-current="route.path === '/docs' ? 'page' : undefined"
              class="nav-pill-tab gap-1.5"
              :class="route.path === '/docs' ? 'nav-pill-active' : 'nav-pill-idle'"
              title="帮助中心与开发文档"
            >
              <svg class="w-4 h-4 shrink-0" :class="route.path === '/docs' ? 'text-blue-600' : 'text-[#161618]/65'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>帮助中心</span>
            </router-link>

            <button
              type="button"
              class="nav-pill-icon-btn cursor-pointer"
              :title="apiStore.apiKey ? 'API 凭证已就绪（点击修改）' : 'API 设置'"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
              @click.stop="apiStore.openSettingsModal()"
            >
              <svg class="w-4 h-4 text-[#161618]/78" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-400'"
                aria-hidden="true"
              />
            </button>
          </LiquidGlass>

          <!-- 移动端右上角：液态玻璃 API 按钮 + 44×44 汉堡菜单 -->
          <div class="md:hidden flex items-center gap-2 pointer-events-auto">
            <LiquidGlass
              as="button"
              type="button"
              interactive
              :blur="2"
              :refraction-scale="0.9"
              class="sm:hidden w-10 h-10 rounded-full cursor-pointer select-none"
              content-class="relative flex items-center justify-center w-full h-full text-slate-700 hover:text-blue-600"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
              @click.stop="apiStore.openSettingsModal()"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-400'"
                aria-hidden="true"
              />
            </LiquidGlass>
            <LiquidGlass
              as="button"
              type="button"
              interactive
              :blur="2"
              :refraction-scale="0.95"
              :aria-expanded="mobileMenuOpen"
              aria-controls="mobile-navigation"
              aria-label="打开导航菜单"
              class="w-11 h-11 rounded-full cursor-pointer"
              content-class="flex items-center justify-center w-full h-full"
              @click="mobileMenuOpen = !mobileMenuOpen"
            >
              <div class="flex flex-col justify-center items-center gap-[5px] w-5 h-5 relative">
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'rotate-45' : '-translate-y-[5.5px]'"></span>
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'opacity-0' : 'opacity-100'"></span>
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? '-rotate-45' : 'translate-y-[5.5px]'"></span>
              </div>
            </LiquidGlass>
          </div>
        </div>
      </div>
    </header>

    <!-- 移动端抽屉遮罩与菜单（Teleport 至 body 避免 header 层叠透穿，带平滑淡入滑动） -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="mobileMenuOpen" class="md:hidden fixed inset-0 top-16 z-[60]">
          <div
            class="absolute inset-0 bg-slate-900/35 backdrop-blur-xs"
            @click="mobileMenuOpen = false"
          />
          <div
            id="mobile-navigation"
            class="relative z-10 w-full max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 pt-3 pb-6 bg-white border-b border-slate-200 shadow-2xl"
          >
          <nav class="flex flex-col gap-1" aria-label="移动端主导航">
            <router-link
              v-for="item in mobileCoreItems"
              :key="item.path"
              :to="item.path"
              @click="mobileMenuOpen = false"
              class="flex items-center gap-3 px-3.5 min-h-[44px] py-2.5 rounded-lg transition-colors"
              :class="$route.path === item.path ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'"
              :aria-current="$route.path === item.path ? 'page' : undefined"
            >
              <component :is="item.icon" class="w-4 h-4 shrink-0" :class="$route.path === item.path ? 'text-blue-600' : 'text-slate-400'" />
              <span class="text-sm font-medium">{{ item.name }}</span>
            </router-link>

            <div class="my-1.5 border-t border-slate-100 pt-1.5">
              <div class="px-3.5 py-1 text-[11px] font-medium text-slate-400">扩展实验</div>
              <router-link
                v-for="item in experienceItems"
                :key="item.path"
                :to="item.path"
                @click="mobileMenuOpen = false"
                class="flex items-center gap-3 px-3.5 min-h-[44px] py-2.5 rounded-lg transition-colors"
                :class="$route.path === item.path ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'"
                :aria-current="$route.path === item.path ? 'page' : undefined"
              >
                <component :is="item.icon" class="w-4 h-4 shrink-0" :class="$route.path === item.path ? 'text-blue-600' : 'text-slate-400'" />
                <span class="text-sm font-medium">{{ item.name }}</span>
              </router-link>
            </div>

            <div class="mt-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                @click="mobileMenuOpen = false; apiStore.openSettingsModal()"
                class="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 min-h-[44px] py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <svg class="w-4 h-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                </svg>
                <span>API 凭证设置</span>
                <span class="w-1.5 h-1.5 rounded-full" :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-300'"></span>
              </button>
            </div>
          </nav>
        </div>
      </div>
      </Transition>
    </Teleport>

    <main
      ref="mainRef"
      class="flex-1 w-full box-border relative z-10 overflow-auto flex flex-col min-h-0"
      :class="isHomeRoute ? '' : 'pt-16'"
      @scroll.passive="handleMainScroll"
    >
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

    <!-- 移动端底部悬浮液态玻璃 Tab 栏（Apple HIG 光学清透玻璃 + 流体变形滑动透镜 + 自适应极性） -->
    <Teleport to="body">
      <LiquidGlass
        v-if="showMobileTabBar && !mobileMenuOpen"
        as="nav"
        position="fixed"
        :variant="mobileTabOverDark ? 'dark' : 'clear'"
        shimmer
        aria-label="移动端快捷导航"
        :blur="0.9"
        :refraction-scale="1.4"
        class="md:hidden left-1/2 -translate-x-1/2 bottom-[max(16px,env(safe-area-inset-bottom))] z-[45] w-[calc(100vw-32px)] max-w-[356px] rounded-full"
        content-class="relative p-1.5 grid grid-cols-5 gap-0.5 w-full"
      >
        <!-- 流体变形滑动玻璃透镜指示器 -->
        <span
          v-show="activeMobileTabIndex >= 0"
          aria-hidden="true"
          class="fluid-tab-droplet pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-full"
          :class="[
            mobileTabOverDark ? 'fluid-tab-droplet-dark' : 'fluid-tab-droplet-light',
            tabDropletMorphing ? 'fluid-tab-morph' : '',
          ]"
          :style="{
            width: 'calc((100% - 12px) / 5)',
            transform: `translateX(${Math.max(0, activeMobileTabIndex) * 100}%)`,
          }"
        />

        <router-link
          v-for="tab in mobileTabItems"
          :key="tab.path"
          :to="tab.path"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-full text-[10px] font-medium transition-colors duration-200 select-none active:scale-95"
          :class="$route.path === tab.path
            ? (mobileTabOverDark ? 'text-white font-semibold' : 'text-blue-600 font-semibold')
            : (mobileTabOverDark
              ? 'text-white/78 hover:text-white'
              : 'text-slate-800 hover:text-slate-950')"
          :aria-current="$route.path === tab.path ? 'page' : undefined"
        >
          <component :is="tab.icon" class="w-[18px] h-[18px] shrink-0" />
          <span class="leading-none">{{ tab.shortName }}</span>
        </router-link>
      </LiquidGlass>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useApiStore } from '@/stores/api';
import ApiConfigModal from '@/components/common/ApiConfigModal.vue';
import ShaderArt from '@/components/ui/ShaderArt.vue';
import LiquidGlass from '@/components/ui/LiquidGlass.vue';
import { 
  House, 
  ChatDotRound, 
  Picture, 
  Connection,
  Microphone, 
  MagicStick, 
  Film, 
  Document,
  Reading 
} from '@element-plus/icons-vue';

const route = useRoute();
const apiStore = useApiStore();
const mainRef = ref<HTMLElement | null>(null);
const isScrolled = ref(false);
const mobileMenuOpen = ref(false);
const experienceMenuOpen = ref(false);
const mobileTabOverDark = ref(false);
let closeGroupTimer: ReturnType<typeof setTimeout> | null = null;

const handleMainScroll = () => {
  isScrolled.value = (mainRef.value?.scrollTop ?? 0) > 20;
};

// Mobile bottom tab fluid droplet stretch state
const tabDropletMorphing = ref(false);
let tabMorphTimer: ReturnType<typeof setTimeout> | null = null;

const handleFooterOverlap = (event: Event) => {
  mobileTabOverDark.value = Boolean((event as CustomEvent<boolean>).detail);
};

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
  window.addEventListener('mf:footer-overlap', handleFooterOverlap);
});

onUnmounted(() => {
  clearCloseTimer();
  if (tabMorphTimer !== null) clearTimeout(tabMorphTimer);
  window.removeEventListener('click', closeMenus);
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('mf:footer-overlap', handleFooterOverlap);
});

watch(
  () => route.path,
  () => {
    mobileMenuOpen.value = false;
    mobileTabOverDark.value = false;
    isScrolled.value = false;
    closeMenus();
    if (activeMobileTabIndex.value >= 0) {
      tabDropletMorphing.value = true;
      if (tabMorphTimer !== null) clearTimeout(tabMorphTimer);
      tabMorphTimer = setTimeout(() => {
        tabDropletMorphing.value = false;
      }, 220);
    }
  },
  { flush: 'post' },
);

const isHomeRoute = computed(() => route.path === '/');

const headerBackdropClass = computed(() => {
  if (mobileMenuOpen.value) {
    return 'bg-white border-b border-slate-200/90 opacity-100 pointer-events-auto';
  }
  if (isScrolled.value || !isHomeRoute.value) {
    return 'bg-white/94 border-b border-slate-200/75 shadow-[0_6px_24px_-14px_rgba(15,23,42,0.12)] opacity-100 pointer-events-auto';
  }
  return 'bg-transparent border-b border-transparent opacity-0';
});

const isImmersiveRoute = computed(() => {
  const immersivePaths = ['/', '/api-demo', '/ai-image', '/workflow', '/ai-audio', '/prompt-library', '/game', '/scenario', '/docs'];
  return immersivePaths.includes(route.path);
});

const showMobileTabBar = computed(() => {
  return ['/', '/prompt-library', '/docs'].includes(route.path);
});

const navItems = [
  { path: '/', name: '首页', description: '返回平台主视觉', icon: House },
  { path: '/api-demo', name: '智能对话', description: '多引擎流式推理', icon: ChatDotRound },
  { path: '/ai-image', name: '灵感画板', description: '多模型生图与画布', icon: Picture },
  { path: '/workflow', name: '工作流', description: '多模态 DAG 节点编排', icon: Connection },
  { path: '/ai-audio', name: '智能语音', description: '语音合成与转写', icon: Microphone },
  { path: '/game', name: '永恒之刃', description: 'AI 驱动赛博战术 RPG 推演', icon: MagicStick },
  { path: '/scenario', name: '第13号列车', description: '近地轨道无限流互动小说', icon: Film },
  { path: '/prompt-library', name: '提示词工程', description: '高阶 Prompt 模板精选库', icon: Document },
  { path: '/docs', name: '帮助中心', description: '开发文档与 API 接入参考', icon: Reading }
];

const directNavItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[4]];
const experienceItems = [navItems[5], navItems[6]];
const mobileCoreItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[4], navItems[7], navItems[8]];
const mobileTabItems = [
  { ...navItems[0], shortName: '首页' },
  { ...navItems[1], shortName: '对话' },
  { ...navItems[2], shortName: '画板' },
  { ...navItems[3], shortName: '工作流' },
  { ...navItems[4], shortName: '语音' },
];

const isExperienceActive = computed(() => {
  return experienceItems.some((item) => item.path === route.path);
});

const activeMobileTabIndex = computed(() => {
  return mobileTabItems.findIndex((item) => item.path === route.path);
});
</script>

<style scoped>
/* Sculpted tactile nav pills inspired by ExpandingTabs (labels always visible) */
.nav-pill-tab {
  position: relative;
  display: inline-flex;
  height: 36px;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  border-radius: 9999px;
  font-size: 13.5px;
  letter-spacing: 0.01em;
  outline: none;
  user-select: none;
  transition:
    background-color 0.25s ease,
    color 0.2s ease,
    box-shadow 0.28s ease,
    padding 0.28s cubic-bezier(0.32, 1.32, 0.56, 1),
    transform 0.28s cubic-bezier(0.32, 1.32, 0.56, 1);
}

.nav-pill-idle {
  padding-inline: 14px;
  font-weight: 500;
  color: rgba(22, 22, 24, 0.75);
}

.nav-pill-idle:hover {
  color: #161618;
  background-color: rgba(248, 248, 250, 0.9);
  box-shadow:
    0 3px 9px rgba(32, 32, 36, 0.08),
    0 1px 1px rgba(32, 32, 36, 0.05),
    inset 0 2px 0 rgba(255, 255, 255, 0.92);
}

.nav-pill-active {
  padding-inline: 16px;
  font-weight: 600;
  color: #2563eb;
  background-color: #fcfcfd;
  box-shadow:
    0 7px 18px rgba(32, 32, 36, 0.14),
    0 1px 2px rgba(32, 32, 36, 0.08),
    inset 0 2px 0 rgba(255, 255, 255, 0.98);
}

.nav-pill-tab:active {
  transform: scale(0.95);
}

.nav-pill-icon-btn {
  position: relative;
  display: inline-flex;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background-color: #f8f8fa;
  box-shadow:
    0 3px 9px rgba(32, 32, 36, 0.09),
    0 1px 1px rgba(32, 32, 36, 0.06),
    inset 0 2px 0 rgba(255, 255, 255, 0.92);
  transition:
    background-color 0.22s ease,
    box-shadow 0.25s ease,
    transform 0.28s cubic-bezier(0.32, 1.32, 0.56, 1);
}

.nav-pill-icon-btn:hover {
  background-color: #fcfcfd;
  transform: scale(1.05);
}

.nav-pill-icon-btn:active {
  transform: scale(0.94);
}

.fluid-tab-droplet {
  transition: transform 0.48s cubic-bezier(0.32, 1.38, 0.52, 1);
  transform-origin: center;
}

.fluid-tab-droplet-light {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(241, 247, 255, 0.48) 100%
  );
  box-shadow:
    0 4px 12px -3px rgba(37, 99, 235, 0.18),
    0 0 0 0.75px rgba(255, 255, 255, 0.88),
    inset 0 1.5px 1px rgba(255, 255, 255, 1),
    inset 0 -1px 1px rgba(186, 230, 253, 0.4);
}

.fluid-tab-droplet-dark {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0.13) 100%
  );
  box-shadow:
    0 4px 14px -2px rgba(15, 23, 42, 0.22),
    0 0 0 0.75px rgba(255, 255, 255, 0.36),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.78),
    inset 0 -1px 1px rgba(186, 230, 253, 0.32);
}

.fluid-tab-morph {
  scale: 1.22 0.86;
}

@media (prefers-reduced-motion: reduce) {
  .nav-pill-tab,
  .nav-pill-icon-btn,
  .fluid-tab-droplet {
    transition: none;
  }
  .fluid-tab-morph {
    scale: 1 1;
  }
}
</style>
