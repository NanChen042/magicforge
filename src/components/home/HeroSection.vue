<template>
  <!-- Hero Section: 透出全站冰蓝流光 + 21st.dev 级排版与 BlurFade 编排 + 黑白 WebGL ParticleAgent -->
  <section
    class="relative w-full min-h-0 lg:h-screen pt-24 pb-8 sm:pt-28 sm:pb-10 lg:pt-16 lg:pb-0 bg-transparent text-slate-900 overflow-hidden flex flex-col justify-between"
    @pointermove="handleStagePointerMove"
    @pointerleave="handleStagePointerLeave"
  >
    <!-- 径向遮罩建筑点阵（底层静态模糊块已交由全局 WebGL 流光接管） -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div
        class="absolute inset-0 opacity-45"
        style="
          background-image: radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px);
          background-size: 28px 28px;
          -webkit-mask-image: radial-gradient(ellipse 75% 70% at 58% 48%, black 30%, transparent 100%);
          mask-image: radial-gradient(ellipse 75% 70% at 58% 48%, black 30%, transparent 100%);
        "
      />
    </div>

    <!-- 主视觉双栏舞台（移动端：纯净排版直达；桌面端：左文右粒子双栏） -->
    <div class="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex-1 flex items-center py-2 sm:py-6 lg:py-4">
      <div class="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">

        <!-- 左侧文案区 -->
        <div class="lg:col-span-7 space-y-4 sm:space-y-5 text-center lg:text-left select-none">
          <!-- 极简结构眉毛标签 -->
          <div
            class="blur-fade-in inline-flex items-center gap-2.5 justify-center lg:justify-start"
            style="--delay: 60ms;"
          >
            <span class="w-5 h-px bg-blue-600/75" aria-hidden="true" />
            <span class="text-[11px] font-mono font-medium tracking-[0.18em] text-slate-400">
              MagicForge Workspace
            </span>
          </div>

          <!-- 主标题：两行克制字重排版 + 金属流光扫掠 -->
          <h1 class="hero-display-font text-[1.95rem] sm:text-5xl lg:text-[2.85rem] xl:text-[3.4rem] font-semibold tracking-[-0.035em] leading-[1.18] text-slate-900">
            <span class="blur-fade-in block" style="--delay: 140ms;">云端与本地协同的</span>
            <span
              class="blur-fade-in mt-1 inline-flex flex-wrap items-baseline justify-center lg:justify-start gap-x-1.5"
              style="--delay: 230ms;"
            >
              <span class="shimmer-brand font-bold tracking-[-0.04em]">MagicForge</span>
              <span class="whitespace-nowrap text-slate-900">多模态 AI 工作台</span>
            </span>
          </h1>

          <!-- 精炼副标题 -->
          <p
            class="blur-fade-in text-[13.5px] sm:text-base lg:text-[17px] text-slate-500 max-w-xl mx-auto lg:mx-0 leading-[1.65] sm:leading-[1.75] font-normal"
            style="--delay: 330ms;"
          >
            通过统一模型网关接入云端 API、本机服务与浏览器 WebGPU，将深度推理、节点画布与语音工作流整合在本地优先的可扩展架构中。
          </p>

          <!-- Blur WordFlip 核心能力平滑翻牌 -->
          <div
            class="blur-fade-in h-5 sm:h-6 flex items-center justify-center lg:justify-start gap-2.5 text-xs sm:text-sm"
            style="--delay: 410ms;"
            aria-hidden="true"
          >
            <span class="text-slate-400 font-normal">核心能力</span>
            <span class="text-slate-300">/</span>
            <Transition name="blur-flip" mode="out-in">
              <span :key="currentCapability" class="inline-block font-medium text-blue-600">
                {{ currentCapability }}
              </span>
            </Transition>
          </div>
          <span class="sr-only">MagicForge 支持三轨统一模型网关、节点画布与视觉生成、语音合成与实时转写，以及本地优先存储与离线推理。</span>

          <!-- 液态玻璃行动按钮群 -->
          <div
            class="blur-fade-in pt-1.5 flex flex-row flex-wrap gap-2.5 sm:gap-3 justify-center lg:justify-start items-center"
            style="--delay: 500ms;"
          >
            <LiquidGlass
              variant="blue"
              interactive
              shimmer
              :blur="0"
              :refraction-scale="1.45"
              class="rounded-full"
              content-class="flex items-center"
            >
              <router-link
                to="/api-demo"
                class="group relative overflow-hidden rounded-full px-5 sm:px-6 min-h-[44px] py-2.5 sm:py-3 text-white text-sm font-medium flex items-center gap-2 cursor-pointer font-sans"
              >
                <div class="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
                <span class="relative z-10 tracking-wide">进入工作台</span>
                <svg class="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </router-link>
            </LiquidGlass>

            <LiquidGlass
              variant="clear"
              interactive
              shimmer
              :blur="0"
              :refraction-scale="1.45"
              class="rounded-full"
              content-class="flex items-center"
            >
              <router-link
                to="/prompt-library"
                class="group rounded-full px-4 sm:px-5 min-h-[44px] py-2.5 sm:py-3 text-slate-700 hover:text-slate-950 text-sm font-medium flex items-center gap-2 cursor-pointer"
              >
                <svg class="w-4 h-4 text-slate-500 group-hover:text-blue-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span class="tracking-wide">提示词库</span>
              </router-link>
            </LiquidGlass>
          </div>
        </div>

        <!-- 桌面端专属粒子智能体（移动端完全不挂载 WebGL 画布） -->
        <div class="hidden lg:flex lg:col-span-5 relative flex-col items-center">
          <div
            v-if="externalAgent"
            ref="slotAnchorRef"
            title="点击触发粒子脉冲"
            class="relative z-10 h-[min(450px,54vh)] w-full cursor-pointer"
            @click="emit('agent-click')"
          />
          <ParticleAgent
            v-else-if="isDesktopViewport"
            ref="inlineAgentRef"
            :state="currentState"
            theme="light"
            bg-class="bg-transparent"
            class="relative z-10 h-[min(450px,54vh)] w-full cursor-pointer"
            @click="handleInlineClick"
          />
        </div>

      </div>
    </div>

    <!-- 桌面端专属：底部 12 状态液态玻璃交互控制栏 -->
    <div class="hidden lg:flex relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-5 justify-center">
      <LiquidGlass
        role="radiogroup"
        aria-label="智能体粒子状态切换"
        shimmer
        :blur="0"
        :refraction-scale="1.45"
        class="rounded-full max-w-full"
        content-class="inline-flex max-w-full flex-wrap justify-center gap-1 p-1.5"
      >
        <button
          v-for="item in PARTICLE_AGENT_STATES"
          :key="item.id"
          :id="`hero-agent-state-${item.id}`"
          type="button"
          role="radio"
          :aria-checked="currentState === item.id"
          :title="`${item.labelZh} (${item.label})：${item.noteZh}`"
          @click="selectState(item.id)"
          class="rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer select-none shrink-0 whitespace-nowrap"
          :class="currentState === item.id
            ? 'hero-state-droplet'
            : 'text-slate-700 hover:text-blue-600 hover:bg-white/55'"
        >
          {{ item.labelZh }}
        </button>
      </LiquidGlass>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import ParticleAgent from '../ui/ParticleAgent.vue'
import LiquidGlass from '../ui/LiquidGlass.vue'
import { PARTICLE_AGENT_STATES, type ParticleAgentState } from '@/utils/particleAgentEngine'

const props = withDefaults(defineProps<{
  externalAgent?: boolean
  activeState?: ParticleAgentState
}>(), {
  externalAgent: false,
  activeState: undefined,
})

const emit = defineEmits<{
  (e: 'update:active-state', state: ParticleAgentState): void
  (e: 'agent-click'): void
}>()

const capabilities = [
  '三轨统一模型网关',
  '节点画布与视觉生成',
  '语音合成与实时转写',
  '本地优先存储与离线推理',
]
const capabilityIndex = ref(0)
const currentCapability = computed(() => capabilities[capabilityIndex.value])

const internalState = ref<ParticleAgentState>('idle')
const currentState = computed(() => props.activeState ?? internalState.value)

const isDesktopViewport = ref(false)
let desktopMediaQuery: MediaQueryList | null = null

const slotAnchorRef = ref<HTMLDivElement | null>(null)
const inlineAgentRef = ref<InstanceType<typeof ParticleAgent> | null>(null)

const selectState = (next: ParticleAgentState) => {
  internalState.value = next
  emit('update:active-state', next)
}

const handleInlineClick = () => {
  inlineAgentRef.value?.pulse()
  inlineAgentRef.value?.ripple(1.4)
  emit('agent-click')
}

const syncDesktopViewport = () => {
  isDesktopViewport.value = desktopMediaQuery?.matches ?? false
}

const handleStagePointerMove = (event: PointerEvent) => {
  if (props.externalAgent || event.pointerType === 'touch') return
  inlineAgentRef.value?.setPointer(event.clientX, event.clientY, true)
}

const handleStagePointerLeave = () => {
  if (props.externalAgent) return
  inlineAgentRef.value?.setPointer(0, 0, false)
}

defineExpose({
  getSlotElement: () => slotAnchorRef.value,
})

let flipInterval: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  desktopMediaQuery = window.matchMedia('(min-width: 1024px)')
  syncDesktopViewport()
  desktopMediaQuery.addEventListener('change', syncDesktopViewport)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  flipInterval = setInterval(() => {
    capabilityIndex.value = (capabilityIndex.value + 1) % capabilities.length
  }, 2600)
})

onUnmounted(() => {
  desktopMediaQuery?.removeEventListener('change', syncDesktopViewport)
  desktopMediaQuery = null
  if (flipInterval) {
    clearInterval(flipInterval)
  }
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap');

.hero-display-font {
  font-family: 'Plus Jakarta Sans', 'Noto Sans SC', system-ui, -apple-system, sans-serif;
}

.hero-state-droplet {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.68) 0%, rgba(255, 255, 255, 0.32) 100%);
  box-shadow:
    0 4px 14px -4px rgba(15, 23, 42, 0.16),
    0 0 0 0.75px rgba(255, 255, 255, 0.9),
    inset 0 1px 0.75px rgba(255, 255, 255, 1);
  color: #2563eb;
  font-weight: 600;
}

/* TextShimmer：稳定字基线 + 周期性冷天青金属扫光 */
.shimmer-brand {
  display: inline-block;
  background-image: linear-gradient(
    110deg,
    #0f172a 0%,
    #1d4ed8 32%,
    #2563eb 45%,
    #38bdf8 50%,
    #2563eb 55%,
    #1d4ed8 68%,
    #0f172a 100%
  );
  background-size: 240% auto;
  background-position: 100% 50%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: text-shimmer 4.8s ease-in-out infinite;
}

@keyframes text-shimmer {
  0%,
  20% {
    background-position: 100% 50%;
  }
  70%,
  100% {
    background-position: 0% 50%;
  }
}

/* Staggered BlurFade 入场：配合右侧粒子聚焦成型的电影感节奏 */
.blur-fade-in {
  animation: blur-fade-in 780ms cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 0ms) both;
}

@keyframes blur-fade-in {
  from {
    opacity: 0;
    transform: translateY(14px);
    filter: blur(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
    filter: blur(0);
  }
}

/* Blur WordFlip：纵向平滑模糊翻牌切换 */
.blur-flip-enter-active,
.blur-flip-leave-active {
  transition:
    opacity 420ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

.blur-flip-enter-from {
  opacity: 0;
  transform: translateY(8px);
  filter: blur(6px);
}

.blur-flip-leave-to {
  opacity: 0;
  transform: translateY(-8px);
  filter: blur(6px);
}

@media (prefers-reduced-motion: reduce) {
  .shimmer-brand,
  .blur-fade-in {
    animation: none;
  }
  .blur-flip-enter-active,
  .blur-flip-leave-active {
    transition: none;
  }
}
</style>
