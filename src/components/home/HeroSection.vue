<template>
  <!-- Hero Section: 纯净浅色极光 + 21st.dev 级排版与 BlurFade 编排 + 黑白 WebGL ParticleAgent -->
  <section
    class="relative w-full min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-white text-slate-900 overflow-hidden flex flex-col justify-between"
    @pointermove="handleStagePointerMove"
    @pointerleave="handleStagePointerLeave"
  >
    <!-- 柔和浅蓝/天青极光环境晕与径向遮罩建筑点阵 -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div class="absolute -top-28 left-[8%] h-[520px] w-[520px] rounded-full bg-sky-200/30 blur-[120px]" />
      <div class="absolute top-[18%] right-[6%] h-[560px] w-[560px] rounded-full bg-blue-200/25 blur-[130px]" />
      <div class="absolute -bottom-20 left-[32%] h-[380px] w-[460px] rounded-full bg-indigo-100/25 blur-[110px]" />
      <div
        class="absolute inset-0 opacity-55"
        style="
          background-image: radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px);
          background-size: 28px 28px;
          -webkit-mask-image: radial-gradient(ellipse 75% 70% at 58% 48%, black 30%, transparent 100%);
          mask-image: radial-gradient(ellipse 75% 70% at 58% 48%, black 30%, transparent 100%);
        "
      />
      <div class="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/80 to-transparent" />
    </div>

    <!-- 主视觉双栏舞台 -->
    <div class="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex-1 flex items-center py-4 sm:py-6 lg:py-4">
      <div class="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">

        <!-- 左侧：编辑级排版、BlurFade 入场编排、TextShimmer 与 Blur WordFlip -->
        <div class="lg:col-span-7 space-y-5 text-center lg:text-left select-none">
          <!-- 极简结构眉毛标签 -->
          <div
            class="blur-fade-in inline-flex items-center gap-2.5 justify-center lg:justify-start"
            style="--delay: 60ms;"
          >
            <span class="w-5 h-px bg-blue-600/75" aria-hidden="true" />
            <span class="text-[11px] font-mono font-medium tracking-[0.22em] uppercase text-slate-400">
              MAGICFORGE · STUDIO
            </span>
          </div>

          <!-- 主标题：两行克制字重排版 + 金属流光扫掠 -->
          <h1 class="hero-display-font text-[2.15rem] sm:text-5xl lg:text-[2.85rem] xl:text-[3.4rem] font-semibold tracking-[-0.035em] leading-[1.16] text-slate-900">
            <span class="blur-fade-in block" style="--delay: 140ms;">用代码与灵感，锻造</span>
            <span
              class="blur-fade-in mt-1.5 inline-flex flex-wrap items-baseline justify-center lg:justify-start gap-x-1.5"
              style="--delay: 230ms;"
            >
              <span class="shimmer-brand font-bold tracking-[-0.04em]">MagicForge</span>
              <span class="whitespace-nowrap text-slate-900">的全新维度</span>
            </span>
          </h1>

          <!-- 精炼副标题 -->
          <p
            class="blur-fade-in text-[15px] sm:text-base lg:text-[17px] text-slate-500 max-w-xl mx-auto lg:mx-0 leading-[1.75] font-normal"
            style="--delay: 330ms;"
          >
            融合思维链推理、多模态创作与互动叙事引擎，将复杂模型能力凝练为直观优雅的创作体验。
          </p>

          <!-- Blur WordFlip 核心能力平滑翻牌 -->
          <div
            class="blur-fade-in h-6 flex items-center justify-center lg:justify-start gap-2.5 text-xs sm:text-sm"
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
          <span class="sr-only">MagicForge 支持深度思维链推理、FLUX 多模态视觉创作、CosyVoice 拟真声纹和无限流互动叙事。</span>

          <!-- 高光精密质感行动按钮群 -->
          <div
            class="blur-fade-in pt-1.5 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start items-center"
            style="--delay: 500ms;"
          >
            <router-link
              to="/api-demo"
              class="group relative overflow-hidden rounded-full px-6 py-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_-10px_rgba(37,99,235,0.65)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_14px_28px_-10px_rgba(37,99,235,0.75)] transition-all flex items-center gap-2 cursor-pointer font-sans"
            >
              <div class="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
              <span class="relative z-10 tracking-wide">立即开始探索</span>
              <svg class="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </router-link>

            <router-link
              to="/prompt-library"
              class="group rounded-full px-5 py-3 bg-white/80 hover:bg-white text-slate-600 hover:text-slate-950 text-sm font-medium border border-slate-900/[0.09] hover:border-slate-900/20 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
            >
              <svg class="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span class="tracking-wide">提示词工程库</span>
            </router-link>
          </div>
        </div>

        <!-- 右侧：桌面端预留锚点槽位由全页统一画布无缝飞行渲染，移动端降级内联渲染 -->
        <div class="lg:col-span-5 relative flex flex-col items-center">
          <div
            v-if="externalAgent"
            ref="slotAnchorRef"
            title="点击触发粒子脉冲"
            class="relative z-10 h-[300px] sm:h-[360px] lg:h-[min(450px,54vh)] w-full cursor-pointer"
            @click="emit('agent-click')"
          />
          <ParticleAgent
            v-else
            ref="inlineAgentRef"
            :state="currentState"
            theme="light"
            bg-class="bg-transparent"
            class="relative z-10 h-[300px] sm:h-[360px] lg:h-[min(450px,54vh)] w-full cursor-pointer"
            @click="handleInlineClick"
          />
        </div>

      </div>
    </div>

    <!-- 底部状态交互控制栏：磨砂玻璃全圆角胶囊 + 完整 12 个官方动作切换 -->
    <div class="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-4 sm:pb-5 flex justify-center">
      <div
        role="radiogroup"
        aria-label="智能体粒子状态切换"
        class="inline-flex max-w-full flex-wrap justify-center gap-1 rounded-full border border-slate-900/[0.07] bg-white/80 p-1.5 backdrop-blur-xl shadow-[0_8px_30px_-12px_rgba(15,23,42,0.12)]"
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
          class="rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer select-none"
          :class="currentState === item.id
            ? 'bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_-2px_rgba(37,99,235,0.5)]'
            : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50/70'"
        >
          {{ item.labelZh }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import ParticleAgent from '../ui/ParticleAgent.vue'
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
  '深度思维链推理',
  'FLUX 多模态视觉创作',
  'CosyVoice 拟真声纹',
  '无限流互动叙事',
]
const capabilityIndex = ref(0)
const currentCapability = computed(() => capabilities[capabilityIndex.value])

const internalState = ref<ParticleAgentState>('idle')
const currentState = computed(() => props.activeState ?? internalState.value)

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
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  flipInterval = setInterval(() => {
    capabilityIndex.value = (capabilityIndex.value + 1) % capabilities.length
  }, 2600)
})

onUnmounted(() => {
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
