<template>
  <section
    aria-labelledby="scenarios-heading"
    class="relative w-full max-w-[1120px] mx-auto mb-12 sm:mb-24 pt-10 sm:pt-16 pb-4 sm:pb-10 px-0 sm:px-4 font-sans antialiased"
  >
    <!-- Editorial Header -->
    <header class="mx-auto flex max-w-[660px] flex-col items-center text-center mb-12 sm:mb-20 px-2">
      <div class="inline-flex items-center gap-2 mb-3">
        <span class="w-4 h-px bg-blue-600/70" aria-hidden="true" />
        <span class="text-[11px] font-medium tracking-[0.14em] text-slate-400">
          能力与场景
        </span>
      </div>
      <h2
        id="scenarios-heading"
        class="text-[26px] sm:text-[36px] lg:text-[40px] font-semibold leading-[1.18] tracking-[-0.03em] text-slate-900"
      >
        探索 MagicForge 的<span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500 whitespace-nowrap">智能协作能力</span>
      </h2>
      <p class="mt-3 max-w-[560px] text-[13.5px] sm:text-[15px] leading-[1.68] text-slate-500">
        以速度、清晰度与可扩展性为核心，为不同阶段的创作者与团队提供顺畅的 AI 提效工具。
      </p>
    </header>

    <div class="flex flex-col gap-16 sm:gap-24">
      <!-- Row 1: Left 3-Row Bidirectional Marquee Chips (Directly on ShaderArt) + Right DAG Workflow Editorial -->
      <article class="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
        <!-- Left Open Marquee Stage -->
        <div
          class="lg:col-span-6 min-w-0 relative overflow-hidden py-4 sm:py-6"
          style="
            -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
            mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
          "
        >
          <div class="flex flex-col gap-3 sm:gap-3.5">
            <div
              v-for="row in marqueeRows"
              :key="row.id"
              class="marquee-container flex overflow-hidden"
            >
              <div
                class="marquee-track flex items-center gap-2.5 sm:gap-3 shrink-0 pr-2.5 sm:pr-3"
                :class="row.reverse ? 'marquee-reverse' : 'marquee-forward'"
                :style="{ '--marquee-duration': row.duration }"
              >
                <router-link
                  v-for="(chip, idx) in [...row.items, ...row.items]"
                  :key="`${row.id}-${idx}`"
                  :to="chip.to"
                  class="liquid-chip-glass inline-flex items-center gap-2 h-10 px-4 rounded-full text-slate-700 hover:text-blue-600 text-[13px] font-medium whitespace-nowrap shrink-0 transition-all"
                >
                  <svg class="w-3.5 h-3.5 text-blue-600/85 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path v-for="(d, pIdx) in chip.paths" :key="pIdx" :d="d" />
                  </svg>
                  <span>{{ chip.label }}</span>
                </router-link>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Open Editorial Column -->
        <div class="lg:col-span-6 flex flex-col justify-center gap-5 sm:gap-6 px-1 sm:px-0">
          <div class="space-y-2.5 sm:space-y-3">
            <span class="inline-block text-[11px] font-mono font-medium tracking-[0.08em] text-blue-600/90">
              智能自动化 · Workflow Automation
            </span>
            <h3 class="text-[21px] sm:text-[26px] lg:text-[28px] font-semibold text-slate-900 leading-[1.28] tracking-[-0.025em]">
              让复杂工作流轻松实现智能自动化
            </h3>
            <p class="text-[13.5px] sm:text-[15px] text-slate-500 leading-[1.72]">
              将重复、耗时的处理环节交由 AI 高效执行，兼顾处理速度与输出稳定度，让你专注在真正有价值的创造上。
            </p>
          </div>

          <ul class="space-y-3 sm:space-y-3.5">
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">智能自动化：</span>以极少人工干预自动推进多步骤任务，减少机械重复，释放高价值创作时间。
              </p>
            </li>
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">流程持续优化：</span>在跨场景协作中提升执行效率与结果一致性，让复杂产出更加可靠可控。
              </p>
            </li>
          </ul>

          <div class="pt-0.5">
            <router-link
              to="/workflow"
              class="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-blue-600 hover:text-blue-700 transition-colors group"
            >
              <span>探索工作流编排</span>
              <svg class="w-4 h-4 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </router-link>
          </div>
        </div>
      </article>

      <!-- Row 2: Left Editorial + Right Open Floating Multimodal Composer (Directly on ShaderArt) -->
      <article class="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
        <!-- Left Open Editorial Column -->
        <div class="lg:col-span-6 flex flex-col justify-center gap-5 sm:gap-6 px-1 sm:px-0">
          <div class="space-y-2.5 sm:space-y-3">
            <span class="inline-block text-[11px] font-mono font-medium tracking-[0.08em] text-blue-600/90">
              交互体验 · Interactive Studio
            </span>
            <h3 class="text-[21px] sm:text-[26px] lg:text-[28px] font-semibold text-slate-900 leading-[1.28] tracking-[-0.025em]">
              将 AI 能力无缝融入日常工作与创作体验
            </h3>
            <p class="text-[13.5px] sm:text-[15px] text-slate-500 leading-[1.72]">
              通过简洁直观的界面与 AI 实时交互，即时生成内容、优化思路并高效管理每一次产出。
            </p>
          </div>

          <ul class="space-y-3 sm:space-y-3.5">
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">上下文智能辅助：</span>随时生成方案、创意与高质量内容，帮助你更快决策并推进任务。
              </p>
            </li>
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">直观可控的交互：</span>在一处流畅完成创作、微调与结果流转，始终掌握工作流的主导权。
              </p>
            </li>
          </ul>

          <div class="pt-0.5">
            <router-link
              to="/api-demo"
              class="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-blue-600 hover:text-blue-700 transition-colors group"
            >
              <span>进入智能对话</span>
              <svg class="w-4 h-4 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </router-link>
          </div>
        </div>

        <!-- Right Open Floating Interactive Multimodal Composer -->
        <div class="lg:col-span-6 order-first lg:order-last min-w-0 flex items-center justify-center py-2 sm:py-6">
          <div class="w-full max-w-[460px] mx-auto flex flex-col gap-3.5">
            <!-- 3 Real Mode Switch Pills inside one unified LiquidGlass segmented capsule -->
            <LiquidGlass
              role="tablist"
              aria-label="选择体验模式"
              variant="clear"
              shimmer
              :blur="0"
              :refraction-scale="1.45"
              class="rounded-full mx-auto"
              content-class="relative grid grid-cols-3 p-1"
            >
              <span
                aria-hidden="true"
                class="launch-mode-lens pointer-events-none absolute top-1 bottom-1 left-1 rounded-full"
                :style="{
                  width: 'calc((100% - 8px) / 3)',
                  transform: `translateX(${activeModeIndex * 100}%)`,
                }"
              />
              <button
                v-for="mode in launchModes"
                :key="mode.id"
                type="button"
                role="tab"
                :aria-selected="activeMode === mode.id"
                @click="activeMode = mode.id"
                class="outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 border-0 relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-full text-[12.5px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap select-none"
                :class="activeMode === mode.id
                  ? 'text-blue-600 font-semibold'
                  : 'text-slate-700 hover:text-blue-600'"
              >
                <svg class="w-3.5 h-3.5 shrink-0 transition-colors duration-200" :class="activeMode === mode.id ? 'text-blue-600' : 'text-blue-600/85'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-for="(d, pIdx) in mode.paths" :key="pIdx" :d="d" />
                </svg>
                <span>{{ mode.label }}</span>
              </button>
            </LiquidGlass>

            <!-- Real Functional Single-Pill Liquid Glass Composer -->
            <LiquidGlass
              variant="clear"
              shimmer
              :blur="0"
              :refraction-scale="1.45"
              class="rounded-full w-full"
              content-class="w-full"
            >
              <form
                class="flex items-center gap-2 rounded-full px-2 py-2 w-full"
                @submit.prevent="handleLaunch"
              >
                <button
                  type="button"
                  @click="fillExamplePrompt"
                  title="填入示例提示词"
                  aria-label="填入示例提示词"
                  class="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-white/55 transition-colors shrink-0 cursor-pointer"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>

                <input
                  v-model="launchPrompt"
                  type="text"
                  :placeholder="currentLaunchMode.placeholder"
                  :aria-label="currentLaunchMode.placeholder"
                  class="flex-1 min-w-0 bg-transparent border-0 text-[13.5px] sm:text-[14px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-0 px-0.5"
                />

                <button
                  type="submit"
                  :aria-label="`发送至${currentLaunchMode.label}`"
                  :title="`发送至${currentLaunchMode.label}`"
                  class="w-9 h-9 rounded-full bg-gradient-to-b from-blue-500 to-blue-600 hover:brightness-105 text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(37,99,235,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)] transition-[filter] shrink-0 cursor-pointer"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </form>
            </LiquidGlass>

            <p class="text-center text-[11.5px] text-slate-400 tracking-wide">
              按 Enter 或点击发送，携带内容直达对应工作区
            </p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePromptStore } from '@/stores/prompt'
import LiquidGlass from '../ui/LiquidGlass.vue'

interface ScenarioChip {
  label: string
  to: string
  paths: string[]
}

const marqueeRows: { id: string; reverse: boolean; duration: string; items: ScenarioChip[] }[] = [
  {
    id: 'row1',
    reverse: false,
    duration: '24s',
    items: [
      { label: '研发工程师', to: '/api-demo', paths: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'] },
      { label: '产品设计', to: '/ai-image', paths: ['m12 2 9 4.5-9 4.5L3 6.5 12 2z', 'm3 12 9 4.5 9-4.5', 'm3 17.5 9 4.5 9-4.5'] },
      { label: '视觉创作者', to: '/ai-image', paths: ['M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1 0 1.7-.7 1.7-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h2c3.1 0 5.5-2.4 5.5-5.5C22 6.2 17.5 2 12 2z'] },
      { label: '独立开发者', to: '/workflow', paths: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'] },
      { label: '技术团队', to: '/workflow', paths: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.87'] },
    ],
  },
  {
    id: 'row2',
    reverse: true,
    duration: '20s',
    items: [
      { label: '内容营销', to: '/prompt-library', paths: ['M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9L12 3z'] },
      { label: '项目管理', to: '/workflow', paths: ['M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2', 'M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z', 'M9 14l2 2 4-4'] },
      { label: '创业者', to: '/api-demo', paths: ['M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z', 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z'] },
      { label: '企业协作', to: '/workflow', paths: ['M3 21h18', 'M5 21V7l8-4v18', 'M19 21V11l-6-4'] },
    ],
  },
  {
    id: 'row3',
    reverse: false,
    duration: '26s',
    items: [
      { label: '提示词工程', to: '/prompt-library', paths: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'] },
      { label: '多模态工作流', to: '/workflow', paths: ['M6 3v12', 'M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M18 9a9 9 0 0 1-9 9'] },
      { label: '音视频制作', to: '/ai-audio', paths: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'] },
      { label: '个人效率', to: '/api-demo', paths: ['M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z', 'M9 18h6', 'M10 22h4'] },
    ],
  },
]

type LaunchModeId = 'chat' | 'image' | 'audio'

interface LaunchMode {
  id: LaunchModeId
  label: string
  placeholder: string
  examples: string[]
  paths: string[]
}

const launchModes: LaunchMode[] = [
  {
    id: 'chat',
    label: '深度思考',
    placeholder: '输入一个复杂问题或代码需求...',
    examples: [
      '帮我设计一套本地优先的多模态工作流状态机方案',
      '对比 WebGPU 与本机 Ollama 在推理延迟和隐私上的取舍',
    ],
    paths: ['M9 18h6', 'M10 22h4', 'M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z'],
  },
  {
    id: 'image',
    label: '灵感生图',
    placeholder: '描述你想生成的视觉画面...',
    examples: [
      '一座悬浮在云海中的玻璃图书馆，柔和晨光穿透棱镜，极简建筑摄影',
      '赛博雨夜里的蓝宝石透明机械花朵，景深虚化，电影级布光',
    ],
    paths: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5z', 'm3 16 5-5 4 4 5-5 4 4', 'M8.5 8.5h.01'],
  },
  {
    id: 'audio',
    label: '语音合成',
    placeholder: '输入想合成为语音的文稿...',
    examples: [
      '欢迎来到 MagicForge 多模态工作台，连接云端算力与本地推理。',
      '今天的播客我们将聊聊如何用可视化节点编排 AI 创作流水线。',
    ],
    paths: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'],
  },
]

const router = useRouter()
const promptStore = usePromptStore()

const activeMode = ref<LaunchModeId>('chat')
const launchPrompt = ref('')
const exampleIndex = ref<Record<LaunchModeId, number>>({ chat: 0, image: 0, audio: 0 })

const activeModeIndex = computed(() => {
  return Math.max(0, launchModes.findIndex((m) => m.id === activeMode.value))
})

const currentLaunchMode = computed<LaunchMode>(() => {
  return launchModes.find((m) => m.id === activeMode.value) ?? launchModes[0]
})

const fillExamplePrompt = () => {
  const mode = currentLaunchMode.value
  const idx = exampleIndex.value[mode.id] % mode.examples.length
  launchPrompt.value = mode.examples[idx]
  exampleIndex.value[mode.id] = idx + 1
}

const handleLaunch = () => {
  const text = launchPrompt.value.trim()
  if (activeMode.value === 'chat') {
    if (text) {
      promptStore.setPromptText(text)
    }
    void router.push('/api-demo')
    return
  }
  if (activeMode.value === 'image') {
    void router.push(text ? { path: '/ai-image', query: { prompt: text } } : '/ai-image')
    return
  }
  void router.push(text ? { path: '/ai-audio', query: { text } } : '/ai-audio')
}
</script>

<style scoped>
.liquid-chip-glass {
  position: relative;
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.16) 0%,
    rgba(255, 255, 255, 0.03) 52%,
    rgba(255, 255, 255, 0.10) 100%
  );
  backdrop-filter: saturate(125%) brightness(1.02);
  -webkit-backdrop-filter: saturate(125%) brightness(1.02);
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.06),
    0 10px 26px -12px rgba(15, 23, 42, 0.18),
    0 0 0 0.75px rgba(255, 255, 255, 0.88),
    inset 0 1.5px 0.75px rgba(255, 255, 255, 0.98),
    inset 0 -1.25px 1.75px rgba(255, 255, 255, 0.58);
}

.liquid-chip-glass:hover {
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0.08) 52%,
    rgba(255, 255, 255, 0.18) 100%
  );
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.06),
    0 10px 26px -12px rgba(15, 23, 42, 0.2),
    0 0 0 0.75px rgba(255, 255, 255, 0.94),
    inset 0 1.5px 0.75px rgba(255, 255, 255, 1),
    inset 0 -1.25px 1.75px rgba(255, 255, 255, 0.68);
}

.launch-mode-lens {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.68) 0%,
    rgba(255, 255, 255, 0.32) 100%
  );
  box-shadow:
    0 4px 14px -4px rgba(15, 23, 42, 0.16),
    0 0 0 0.75px rgba(255, 255, 255, 0.9),
    inset 0 1px 0.75px rgba(255, 255, 255, 1);
  transition: transform 0.42s cubic-bezier(0.32, 1.32, 0.52, 1);
  will-change: transform;
}

.marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
}

.marquee-forward {
  animation: mf-marquee-left var(--marquee-duration, 24s) linear infinite;
}

.marquee-reverse {
  animation: mf-marquee-right var(--marquee-duration, 20s) linear infinite;
}

.marquee-container:hover .marquee-track {
  animation-play-state: paused;
}

@keyframes mf-marquee-left {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

@keyframes mf-marquee-right {
  from {
    transform: translateX(-50%);
  }
  to {
    transform: translateX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-forward,
  .marquee-reverse {
    animation: none;
  }
  .launch-mode-lens {
    transition: none;
  }
}
</style>
