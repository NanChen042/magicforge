<template>
  <section
    aria-labelledby="showcase-heading"
    class="relative w-full max-w-[1060px] mx-auto mb-6 sm:mb-20 py-4 sm:py-12 px-2 sm:px-4 font-sans antialiased"
  >
    <!-- Beat 1: Centered Editorial Header (Open on flowing backdrop, zero muddy box) -->
    <header class="mx-auto flex max-w-[680px] flex-col items-center text-center relative z-10">
      <h2
        id="showcase-heading"
        class="text-[26px] sm:text-[36px] lg:text-[40px] font-semibold leading-[1.18] tracking-[-0.03em] text-slate-900"
      >
        统一路由云端与本地模型，<span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500">按需调度算力</span>
      </h2>
      <p class="mt-3.5 max-w-[520px] text-[13.5px] sm:text-[14.5px] leading-[1.6] text-slate-500">
        基于统一 AI Gateway 接入 OpenAI 兼容云端接口、本机 Ollama / LM Studio 与浏览器 WebGPU，按需自由切换算力引擎。
      </p>
    </header>

    <!-- Beat 2: Interactive 4-Engine Integration Hub + Orthogonal SVG Beams -->
    <div class="relative mt-10 sm:mt-12">
      <!-- Desktop Orthogonal SVG Connectors -->
      <svg
        aria-hidden="true"
        viewBox="0 0 948 214"
        fill="none"
        preserveAspectRatio="none"
        class="pointer-events-none absolute inset-x-0 top-0 hidden h-[214px] w-full md:block"
      >
        <!-- Base tracks -->
        <path
          d="M 192 27 L 254 27 Q 268 27 268 41 L 268 68"
          :stroke="isEngineActive('siliconflow') ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isEngineActive('siliconflow') ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 192 109 L 254 109 Q 268 109 268 95 L 268 68"
          :stroke="isEngineActive('deepseek') ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isEngineActive('deepseek') ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 268 68 L 368 68"
          :stroke="isLeftGroupActive ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isLeftGroupActive ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />

        <path
          d="M 756 27 L 694 27 Q 680 27 680 41 L 680 68"
          :stroke="isEngineActive('ollama') ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isEngineActive('ollama') ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 756 109 L 694 109 Q 680 109 680 95 L 680 68"
          :stroke="isEngineActive('webgpu') ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isEngineActive('webgpu') ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 680 68 L 580 68"
          :stroke="isRightGroupActive ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isRightGroupActive ? 1.7 : 1.15"
          class="transition-colors duration-200"
        />

        <!-- Hub down to bottom junction -->
        <path
          d="M 474 104 L 474 166"
          :stroke="hoveredCard || activeEngine ? '#2563EB' : '#CBD5E1'"
          :stroke-width="hoveredCard || activeEngine ? 1.65 : 1.15"
          class="transition-colors duration-200"
        />

        <!-- Junction to 3 studio cards -->
        <path
          d="M 474 166 L 165 166 Q 151 166 151 180 L 151 214"
          :stroke="isCardPowered('chat') ? '#2563EB' : '#CBD5E1'"
          :stroke-width="isCardPowered('chat') ? 1.65 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 474 166 L 474 214"
          :stroke="isCardPowered('image') ? '#4F46E5' : '#CBD5E1'"
          :stroke-width="isCardPowered('image') ? 1.65 : 1.15"
          class="transition-colors duration-200"
        />
        <path
          d="M 474 166 L 783 166 Q 797 166 797 180 L 797 214"
          :stroke="isCardPowered('audio') ? '#0284C7' : '#CBD5E1'"
          :stroke-width="isCardPowered('audio') ? 1.65 : 1.15"
          class="transition-colors duration-200"
        />

        <!-- Continuous animated cool-spectrum luminous beams -->
        <path
          d="M 192 27 L 254 27 Q 268 27 268 41 L 268 68 L 368 68"
          pathLength="100"
          stroke="#2563EB"
          stroke-width="1.85"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 0s; --beam-dur: 3.4s;"
        />
        <path
          d="M 192 109 L 254 109 Q 268 109 268 95 L 268 68 L 368 68"
          pathLength="100"
          stroke="#0EA5E9"
          stroke-width="1.85"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 0.9s; --beam-dur: 3.4s;"
        />
        <path
          d="M 756 27 L 694 27 Q 680 27 680 41 L 680 68 L 580 68"
          pathLength="100"
          stroke="#14B8A6"
          stroke-width="1.85"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 0.45s; --beam-dur: 3.4s;"
        />
        <path
          d="M 756 109 L 694 109 Q 680 109 680 95 L 680 68 L 580 68"
          pathLength="100"
          stroke="#6366F1"
          stroke-width="1.85"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 1.35s; --beam-dur: 3.4s;"
        />

        <!-- Outgoing hub pulses to cards -->
        <path
          d="M 474 104 L 474 166 L 165 166 Q 151 166 151 180 L 151 214"
          pathLength="100"
          stroke="#2563EB"
          stroke-width="1.8"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 1.7s; --beam-dur: 3.8s;"
        />
        <path
          d="M 474 104 L 474 214"
          pathLength="100"
          stroke="#6366F1"
          stroke-width="1.8"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 2.1s; --beam-dur: 3.2s;"
        />
        <path
          d="M 474 104 L 474 166 L 783 166 Q 797 166 797 180 L 797 214"
          pathLength="100"
          stroke="#0EA5E9"
          stroke-width="1.8"
          stroke-linecap="round"
          class="beam-pulse"
          style="--beam-delay: 2.4s; --beam-dur: 3.8s;"
        />

        <!-- Crisp junction nodes -->
        <circle cx="268" cy="68" r="3.2" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.4" />
        <circle cx="680" cy="68" r="3.2" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.4" />
        <circle cx="474" cy="166" r="3.2" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.4" />
      </svg>

      <!-- Top Integration Row -->
      <div class="relative z-10 grid grid-cols-1 items-center gap-4 md:h-[136px] md:grid-cols-[192px_1fr_192px] md:gap-0">
        <!-- Left Stack: SiliconFlow + DeepSeek -->
        <div class="grid grid-cols-2 gap-3 md:flex md:flex-col md:justify-between md:gap-7">
          <button
            type="button"
            :aria-pressed="selectedEngine === 'siliconflow'"
            @click="toggleEngine('siliconflow')"
            @mouseenter="hoveredEngine = 'siliconflow'"
            @mouseleave="hoveredEngine = null"
            class="engine-card"
            :class="selectedEngine === 'siliconflow' ? 'engine-card-active' : ''"
          >
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2 2 7l10 5 10-5-10-5Z" />
                <path d="m2 17 10 5 10-5" />
                <path d="m2 12 10 5 10-5" />
              </svg>
            </span>
            <span class="min-w-0 text-left">
              <span class="block text-[13px] font-semibold leading-tight text-slate-900 truncate">SiliconFlow</span>
              <span class="block text-[10px] leading-tight text-slate-400 mt-0.5 truncate">云端全模态接口</span>
            </span>
          </button>

          <button
            type="button"
            :aria-pressed="selectedEngine === 'deepseek'"
            @click="toggleEngine('deepseek')"
            @mouseenter="hoveredEngine = 'deepseek'"
            @mouseleave="hoveredEngine = null"
            class="engine-card"
            :class="selectedEngine === 'deepseek' ? 'engine-card-active' : ''"
          >
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3 9.5 9.5 3 12l6.5 2.5L12 21l2.5-6.5L21 12l-6.5-2.5L12 3Z" />
              </svg>
            </span>
            <span class="min-w-0 text-left">
              <span class="block text-[13px] font-semibold leading-tight text-slate-900 truncate">DeepSeek</span>
              <span class="block text-[10px] leading-tight text-slate-400 mt-0.5 truncate">OpenAI 兼容协议</span>
            </span>
          </button>
        </div>

        <!-- Center Hub Pill: Klein Blue Liquid Pill + real MagicForge mark -->
        <div class="flex items-center justify-center py-2 md:py-0">
          <div
            class="rounded-full p-[6px] bg-white/95 border border-white shadow-[0_18px_38px_-10px_rgba(37,99,235,0.34),0_4px_12px_-2px_rgba(15,23,42,0.08)] transition-transform duration-300"
            :class="activeEngine ? 'scale-[1.03]' : ''"
          >
            <div
              class="flex items-center justify-center gap-2.5 rounded-full px-6 py-3 bg-gradient-to-b from-[#2563eb] via-[#1d4ed8] to-[#1e40af] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.38),inset_0_-2px_6px_rgba(15,23,42,0.35)]"
            >
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-xs">
                <img
                  src="@/assets/magicforge-mark.png"
                  alt="MagicForge"
                  class="h-full w-full object-contain"
                />
              </span>
              <span class="text-[18px] font-semibold tracking-[-0.025em] leading-none">
                MagicForge
              </span>
            </div>
          </div>
        </div>

        <!-- Right Stack: Ollama / LM + WebGPU -->
        <div class="grid grid-cols-2 gap-3 md:flex md:flex-col md:justify-between md:gap-7">
          <button
            type="button"
            :aria-pressed="selectedEngine === 'ollama'"
            @click="toggleEngine('ollama')"
            @mouseenter="hoveredEngine = 'ollama'"
            @mouseleave="hoveredEngine = null"
            class="engine-card"
            :class="selectedEngine === 'ollama' ? 'engine-card-active' : ''"
          >
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-100">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3" width="20" height="8" rx="2" />
                <rect x="2" y="13" width="20" height="8" rx="2" />
                <circle cx="6" cy="7" r="1" fill="currentColor" />
                <circle cx="6" cy="17" r="1" fill="currentColor" />
              </svg>
            </span>
            <span class="min-w-0 text-left">
              <span class="block text-[13px] font-semibold leading-tight text-slate-900 truncate">Ollama / LM</span>
              <span class="block text-[10px] leading-tight text-slate-400 mt-0.5 truncate">本机推理 · 免密钥</span>
            </span>
          </button>

          <button
            type="button"
            :aria-pressed="selectedEngine === 'webgpu'"
            @click="toggleEngine('webgpu')"
            @mouseenter="hoveredEngine = 'webgpu'"
            @mouseleave="hoveredEngine = null"
            class="engine-card"
            :class="selectedEngine === 'webgpu' ? 'engine-card-active' : ''"
          >
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <rect x="9" y="9" width="6" height="6" />
                <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
              </svg>
            </span>
            <span class="min-w-0 text-left">
              <span class="block text-[13px] font-semibold leading-tight text-slate-900 truncate">WebGPU</span>
              <span class="block text-[10px] leading-tight text-slate-400 mt-0.5 truncate">浏览器端离线推理</span>
            </span>
          </button>
        </div>
      </div>

      <!-- Beat 3: Bottom 3 Bespoke Optical-Glass Artwork Studio Cards (mobile horizontal snap carousel) -->
      <div class="mt-6 md:mt-[78px] -mx-4 px-4 sm:mx-0 sm:px-0 flex md:grid md:grid-cols-3 gap-3.5 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-pl-4 no-scrollbar pb-2 md:pb-0">
        <router-link
          v-for="card in studioCards"
          :key="card.id"
          :to="card.to"
          @mouseenter="hoveredCard = card.id"
          @mouseleave="hoveredCard = null"
          class="snap-start shrink-0 w-[78vw] max-w-[300px] md:w-auto md:max-w-none group relative flex flex-col overflow-hidden rounded-[22px] border border-white/95 bg-white/88 backdrop-blur-md shadow-[0_14px_38px_-16px_rgba(37,99,235,0.14)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200/90 hover:shadow-[0_22px_48px_-16px_rgba(37,99,235,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          :class="isCardPowered(card.id) && activeEngine ? card.ringClass : ''"
        >
          <!-- Editorial Header -->
          <div class="px-4 pt-4 pb-3 md:px-6 md:pt-6 md:pb-4">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                  :class="card.iconBadgeClass"
                >
                  <svg
                    v-if="card.id === 'chat'"
                    class="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <svg
                    v-else-if="card.id === 'image'"
                    class="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                  <svg
                    v-else
                    class="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                  </svg>
                </span>
                <h3 class="text-[15px] md:text-[16px] font-semibold tracking-[-0.02em] text-slate-900 truncate">
                  {{ card.title }}
                </h3>
              </div>

              <span
                aria-hidden="true"
                class="text-sm text-slate-300 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-blue-600 shrink-0"
              >
                →
              </span>
            </div>

            <p class="mt-2 md:mt-2.5 text-[12px] md:text-[12.5px] leading-[1.55] md:leading-[1.58] text-slate-500 line-clamp-2 md:line-clamp-none">
              {{ card.description }}
            </p>
          </div>

          <!-- Bespoke 3D Optical Glass Artwork -->
          <div class="px-2.5 pb-2.5 md:px-3 md:pb-3 mt-auto">
            <div class="relative aspect-[16/10] md:aspect-[4/3] w-full overflow-hidden rounded-[15px] bg-slate-50 border border-slate-100/80">
              <img
                :src="card.image"
                :alt="card.title"
                loading="lazy"
                class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
            </div>
          </div>
        </router-link>
      </div>

      <!-- Mobile Swipe Hint -->
      <div class="md:hidden mt-1.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 select-none">
        <span>左右滑动查看更多工作区</span>
        <span aria-hidden="true">→</span>
      </div>
    </div>

    <!-- Subtle Bottom Quick Links -->
    <div class="mt-5 sm:mt-9 pt-4 sm:pt-6 border-t border-slate-200/55 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-[13px] font-medium">
      <LiquidGlass
        interactive
        :blur="2"
        :refraction-scale="1"
        class="rounded-full"
        content-class="flex items-center"
      >
        <router-link
          to="/docs"
          class="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-slate-700 hover:text-blue-600 transition-colors"
        >
          <span>开发文档</span>
          <span aria-hidden="true">→</span>
        </router-link>
      </LiquidGlass>
      <LiquidGlass
        interactive
        :blur="2"
        :refraction-scale="1"
        class="rounded-full"
        content-class="flex items-center"
      >
        <router-link
          to="/prompt-library"
          class="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-slate-700 hover:text-blue-600 transition-colors"
        >
          <span>提示词库</span>
          <span aria-hidden="true">→</span>
        </router-link>
      </LiquidGlass>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import LiquidGlass from '@/components/ui/LiquidGlass.vue';
import chatArt from '@/assets/showcase/showcase-chat.jpg';
import canvasArt from '@/assets/showcase/showcase-canvas.jpg';
import audioArt from '@/assets/showcase/showcase-audio.jpg';

type EngineId = 'siliconflow' | 'deepseek' | 'ollama' | 'webgpu';
type CardId = 'chat' | 'image' | 'audio';

const selectedEngine = ref<EngineId | null>(null);
const hoveredEngine = ref<EngineId | null>(null);
const hoveredCard = ref<CardId | null>(null);

const activeEngine = computed(() => hoveredEngine.value ?? selectedEngine.value);

const toggleEngine = (id: EngineId) => {
  selectedEngine.value = selectedEngine.value === id ? null : id;
};

const isEngineActive = (id: EngineId) => activeEngine.value === id;

const isLeftGroupActive = computed(
  () => activeEngine.value === 'siliconflow' || activeEngine.value === 'deepseek',
);

const isRightGroupActive = computed(
  () => activeEngine.value === 'ollama' || activeEngine.value === 'webgpu',
);

const isCardPowered = (card: CardId) => {
  if (hoveredCard.value === card) return true;
  if (!activeEngine.value) return false;
  if (activeEngine.value === 'siliconflow') return true;
  return card === 'chat';
};

const studioCards: Array<{
  id: CardId;
  to: string;
  title: string;
  description: string;
  image: string;
  iconBadgeClass: string;
  ringClass: string;
}> = [
  {
    id: 'chat',
    to: '/api-demo',
    title: '智能对话与推理',
    description: '支持云端、本机与浏览器三轨模型切换，完整支持流式输出与思维链解析。',
    image: chatArt,
    iconBadgeClass: 'bg-blue-50 text-blue-600 border-blue-100',
    ringClass: 'ring-2 ring-blue-500/35',
  },
  {
    id: 'image',
    to: '/ai-image',
    title: '视觉画板与无限画布',
    description: '基于无限画布管理多模型生成结果，支持图生图派生、参数复用与 IndexedDB 本地持久化。',
    image: canvasArt,
    iconBadgeClass: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    ringClass: 'ring-2 ring-indigo-500/35',
  },
  {
    id: 'audio',
    to: '/ai-audio',
    title: '语音合成与转写',
    description: '集成多音色语音合成与实时音频转写，提供可视化波形播放与跨模块联动。',
    image: audioArt,
    iconBadgeClass: 'bg-sky-50 text-sky-600 border-sky-100',
    ringClass: 'ring-2 ring-sky-500/35',
  },
];
</script>

<style scoped>
.engine-card {
  position: relative;
  z-index: 10;
  display: flex;
  height: 54px;
  width: 100%;
  align-items: center;
  gap: 0.625rem;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.92);
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 251, 255, 0.66) 100%);
  -webkit-backdrop-filter: blur(16px) saturate(185%);
  backdrop-filter: blur(16px) saturate(185%);
  padding: 0 0.75rem;
  box-shadow:
    0 8px 22px -10px rgba(37, 99, 235, 0.14),
    0 1px 2px rgba(15, 23, 42, 0.04),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.96);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  cursor: pointer;
}

.engine-card:hover {
  border-color: rgba(96, 165, 250, 0.75);
  box-shadow: 0 12px 26px -8px rgba(37, 99, 235, 0.2);
}

.engine-card-active {
  border-color: rgba(59, 130, 246, 0.8);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14), 0 12px 26px -8px rgba(37, 99, 235, 0.22);
}

.beam-pulse {
  stroke-dasharray: 16 84;
  stroke-dashoffset: 16;
  opacity: 0;
  animation: beam-flow var(--beam-dur, 3.4s) ease-in-out var(--beam-delay, 0s) infinite;
}

@keyframes beam-flow {
  0% {
    stroke-dashoffset: 16;
    opacity: 0;
  }
  18% {
    opacity: 0.92;
  }
  72% {
    opacity: 0.92;
  }
  100% {
    stroke-dashoffset: -100;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .beam-pulse {
    animation: none;
    opacity: 0;
  }
}
</style>
