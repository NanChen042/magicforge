<template>
  <div class="h-screen w-full relative font-sans selection:bg-blue-500/20 selection:text-blue-900 flex flex-col overflow-hidden bg-[#f8fafc]">

    <!-- 全站统一 WebGL 品牌冰蓝流光背景（非首页共用单一实例，切换路由无闪烁） -->
    <ShaderArt
      v-if="!isHomeRoute"
      :global-pointer="true"
      class-name="fixed inset-0 z-0 pointer-events-none"
    />

    <header
      class="fixed top-0 left-0 right-0 z-50 h-16 bg-transparent pointer-events-none"
      @click="closeMenus"
    >
      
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

          <!-- 中间：桌面端悬浮液态玻璃胶囊导航（带流体变形滑动液滴指示器） -->
          <LiquidGlass
            as="nav"
            aria-label="主导航"
            :overflow-visible="true"
            shimmer
            :blur="1.5"
            :refraction-scale="1.2"
            class="hidden md:flex h-11 ml-6 lg:ml-8 mr-auto rounded-full pointer-events-auto"
            content-class="h-full"
          >
            <div ref="desktopNavInnerRef" class="relative flex items-center h-full px-1.5 gap-0.5">
              <!-- 流体滑动液滴指示器 -->
              <span
                v-show="navIndicator.visible"
                aria-hidden="true"
                class="fluid-nav-droplet pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full"
                :class="navDropletMorphing ? 'fluid-nav-morph' : ''"
                :style="{
                  width: `${navIndicator.width}px`,
                  transform: `translate3d(${navIndicator.left}px, 0, 0)`,
                }"
              />

              <router-link
                v-for="item in directNavItems"
                :key="item.path"
                :to="item.path"
                :data-nav-active="route.path === item.path ? 'true' : undefined"
                class="relative z-10 h-8 px-3.5 rounded-full text-sm font-medium transition-colors duration-200 ease-out flex items-center whitespace-nowrap"
                :class="route.path === item.path
                  ? 'text-blue-600 font-semibold'
                  : 'text-slate-700 hover:text-slate-950'"
                :aria-current="route.path === item.path ? 'page' : undefined"
              >
                <span>{{ item.name }}</span>
              </router-link>

              <!-- 互动体验轻量纯文字下拉 -->
              <div
                :data-nav-active="isExperienceActive ? 'true' : undefined"
                class="relative z-10 h-8 flex items-center"
                @mouseenter="openExperienceMenu"
                @mouseleave="scheduleCloseExperienceMenu"
              >
                <button
                  type="button"
                  class="relative h-8 px-3.5 rounded-full text-sm font-medium flex items-center gap-1 transition-colors cursor-pointer select-none whitespace-nowrap"
                  :class="isExperienceActive
                    ? 'text-blue-600 font-semibold'
                    : (experienceMenuOpen ? 'text-slate-950' : 'text-slate-700 hover:text-slate-950')"
                  :aria-expanded="experienceMenuOpen"
                  aria-haspopup="true"
                  @click.stop="toggleExperienceMenu"
                >
                  <span>互动体验</span>
                  <svg
                    class="w-3.5 h-3.5 transition-transform duration-200 text-slate-500"
                    :class="{ 'rotate-180 text-slate-700': experienceMenuOpen }"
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
                    <div class="w-44 rounded-2xl border border-white/90 bg-white/92 backdrop-blur-xl py-1.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.16)]">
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
                :data-nav-active="route.path === '/prompt-library' ? 'true' : undefined"
                class="relative z-10 h-8 px-3.5 rounded-full text-sm font-medium transition-colors duration-200 ease-out flex items-center whitespace-nowrap"
                :class="route.path === '/prompt-library'
                  ? 'text-blue-600 font-semibold'
                  : 'text-slate-700 hover:text-slate-950'"
                :aria-current="route.path === '/prompt-library' ? 'page' : undefined"
              >
                <span>提示词</span>
              </router-link>
            </div>
          </LiquidGlass>

          <!-- 右侧：帮助中心 + 液态玻璃 API 设置图标 + 液态玻璃主行动按钮 -->
          <div class="hidden sm:flex items-center gap-2 ml-4 relative pointer-events-auto">
            <LiquidGlass
              :blur="2"
              :refraction-scale="0.85"
              interactive
              class="rounded-full"
              content-class="flex items-center"
            >
              <router-link
                to="/docs"
                class="flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-colors select-none whitespace-nowrap"
                :class="$route.path === '/docs' ? 'text-blue-600 font-semibold' : 'text-slate-700 hover:text-slate-950'"
                title="帮助中心与开发文档"
              >
                <svg class="w-4 h-4" :class="$route.path === '/docs' ? 'text-blue-600' : 'text-slate-500'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span>帮助中心</span>
              </router-link>
            </LiquidGlass>

            <!-- 液态玻璃 API 凭证设置图标按钮 -->
            <LiquidGlass
              as="button"
              type="button"
              interactive
              :blur="2"
              :refraction-scale="0.9"
              class="w-9 h-9 rounded-full cursor-pointer select-none"
              content-class="relative flex items-center justify-center w-full h-full text-slate-700 hover:text-blue-600"
              :title="apiStore.apiKey ? 'API 凭证已就绪（点击修改）' : 'API 设置'"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
              @click.stop="apiStore.openSettingsModal()"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-400'"
                aria-hidden="true"
              />
            </LiquidGlass>

            <!-- 单一主行动直达按钮 -->
            <LiquidGlass
              variant="blue"
              interactive
              shimmer
              :blur="1.5"
              :refraction-scale="1.05"
              class="rounded-full"
              content-class="flex items-center"
            >
              <router-link
                to="/api-demo"
                class="px-4.5 py-2 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>立即体验</span>
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </router-link>
            </LiquidGlass>
          </div>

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

    <!-- 移动端抽屉遮罩与菜单（Teleport 至 body 避免 header backdrop-blur 造成层叠透穿） -->
    <Teleport to="body">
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

            <div class="mt-2 border-t border-slate-100 pt-3 flex items-center gap-2.5">
              <button
                type="button"
                @click="mobileMenuOpen = false; apiStore.openSettingsModal()"
                class="flex-1 flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 min-h-[44px] py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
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
                class="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 min-h-[44px] py-2.5 text-xs font-semibold text-white transition-colors"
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
    </Teleport>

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

    <!-- 移动端底部悬浮液态玻璃 Tab 栏（带流体变形滑动液滴 + 深蓝页脚自适应极性） -->
    <Teleport to="body">
      <LiquidGlass
        v-if="showMobileTabBar && !mobileMenuOpen"
        as="nav"
        position="fixed"
        :variant="mobileTabOverDark ? 'dark' : 'clear'"
        shimmer
        aria-label="移动端快捷导航"
        :blur="1.5"
        :refraction-scale="1.35"
        class="md:hidden left-1/2 -translate-x-1/2 bottom-[max(12px,env(safe-area-inset-bottom))] z-[45] w-[calc(100vw-24px)] max-w-[380px] rounded-full"
        content-class="relative p-1.5 grid grid-cols-5 gap-0.5 w-full"
      >
        <!-- 流体变形滑动液滴指示器 -->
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
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-full text-[10px] font-medium transition-colors duration-200 select-none active:scale-95"
          :class="$route.path === tab.path
            ? 'text-blue-600 font-semibold'
            : (mobileTabOverDark
              ? 'text-white/95 hover:text-white'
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
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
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
const mobileMenuOpen = ref(false);
const experienceMenuOpen = ref(false);
const mobileTabOverDark = ref(false);
let closeGroupTimer: ReturnType<typeof setTimeout> | null = null;

// Desktop nav fluid droplet indicator
const desktopNavInnerRef = ref<HTMLElement | null>(null);
const navIndicator = ref({ left: 0, width: 0, visible: false });
const navDropletMorphing = ref(false);
let navMorphTimer: ReturnType<typeof setTimeout> | null = null;

// Mobile bottom tab fluid droplet stretch state
const tabDropletMorphing = ref(false);
let tabMorphTimer: ReturnType<typeof setTimeout> | null = null;

const updateNavIndicator = (animateMorph = false) => {
  const container = desktopNavInnerRef.value;
  if (!container) {
    return;
  }
  const targetEl = container.querySelector<HTMLElement>('[data-nav-active="true"]');
  if (!targetEl || targetEl.offsetWidth === 0) {
    navIndicator.value = { left: 0, width: 0, visible: false };
    return;
  }
  const cRect = container.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();
  const left = Math.round((tRect.left - cRect.left) * 10) / 10;
  const width = Math.round(tRect.width * 10) / 10;

  const changed =
    navIndicator.value.visible &&
    (Math.abs(navIndicator.value.left - left) > 2 ||
      Math.abs(navIndicator.value.width - width) > 2);
  navIndicator.value = {
    left,
    width,
    visible: true,
  };
  if (animateMorph && changed) {
    navDropletMorphing.value = true;
    if (navMorphTimer !== null) clearTimeout(navMorphTimer);
    navMorphTimer = setTimeout(() => {
      navDropletMorphing.value = false;
    }, 220);
  }
};

const handleWindowResize = () => {
  updateNavIndicator(false);
};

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
  window.addEventListener('resize', handleWindowResize, { passive: true });
  window.addEventListener('mf:footer-overlap', handleFooterOverlap);
  nextTick(() => updateNavIndicator(false));
});

onUnmounted(() => {
  clearCloseTimer();
  if (navMorphTimer !== null) clearTimeout(navMorphTimer);
  if (tabMorphTimer !== null) clearTimeout(tabMorphTimer);
  window.removeEventListener('click', closeMenus);
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', handleWindowResize);
  window.removeEventListener('mf:footer-overlap', handleFooterOverlap);
});

watch(
  () => route.path,
  () => {
    mobileMenuOpen.value = false;
    mobileTabOverDark.value = false;
    closeMenus();
    nextTick(() => {
      requestAnimationFrame(() => updateNavIndicator(true));
    });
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
.fluid-nav-droplet {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.84) 0%,
    rgba(241, 247, 255, 0.72) 100%
  );
  box-shadow:
    0 2px 10px -2px rgba(37, 99, 235, 0.2),
    inset 0 1px 0.75px rgba(255, 255, 255, 1),
    inset 0 -1px 0.75px rgba(186, 230, 253, 0.4);
  transition:
    transform 0.46s cubic-bezier(0.32, 1.38, 0.52, 1),
    width 0.42s cubic-bezier(0.32, 1.24, 0.52, 1);
  transform-origin: center;
}

.fluid-nav-morph {
  scale: 1.12 0.88;
}

.fluid-tab-droplet {
  transition: transform 0.48s cubic-bezier(0.32, 1.38, 0.52, 1);
  transform-origin: center;
}

.fluid-tab-droplet-light {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.86) 0%,
    rgba(239, 246, 255, 0.74) 100%
  );
  box-shadow:
    0 4px 12px -3px rgba(37, 99, 235, 0.22),
    0 0 0 0.75px rgba(255, 255, 255, 0.9),
    inset 0 1.5px 1px rgba(255, 255, 255, 1),
    inset 0 -1px 1px rgba(186, 230, 253, 0.42);
}

.fluid-tab-droplet-dark {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.92) 0%,
    rgba(239, 246, 255, 0.84) 100%
  );
  box-shadow:
    0 4px 14px -2px rgba(15, 23, 42, 0.26),
    inset 0 1.5px 1px rgba(255, 255, 255, 1);
}

.fluid-tab-morph {
  scale: 1.22 0.86;
}

@media (prefers-reduced-motion: reduce) {
  .fluid-nav-droplet,
  .fluid-tab-droplet {
    transition: none;
  }
  .fluid-nav-morph,
  .fluid-tab-morph {
    scale: 1 1;
  }
}
</style>
