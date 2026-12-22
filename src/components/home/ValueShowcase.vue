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
          场景与工作台
        </span>
      </div>
      <h2
        id="scenarios-heading"
        class="text-[26px] sm:text-[36px] lg:text-[40px] font-semibold leading-[1.18] tracking-[-0.03em] text-slate-900"
      >
        从单步对话到<span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500">多模态工作流</span>
      </h2>
      <p class="mt-3 max-w-[560px] text-[13.5px] sm:text-[15px] leading-[1.68] text-slate-500">
        无论是复杂任务的节点自动化编排，还是即刻上手的深度推理、视觉生成与语音创作，都在同一套本地优先工作台中顺畅完成。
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
              节点工作流 · DAG Studio
            </span>
            <h3 class="text-[21px] sm:text-[26px] lg:text-[28px] font-semibold text-slate-900 leading-[1.28] tracking-[-0.025em]">
              用可视化节点，把多模态创作串成可复用流水线
            </h3>
            <p class="text-[13.5px] sm:text-[15px] text-slate-500 leading-[1.72]">
              告别在多个工具间反复复制粘贴。将文本扩写、推理润色、图像生成与语音合成连成有向无环图，一键跑通整条生产链路。
            </p>
          </div>

          <ul class="space-y-3 sm:space-y-3.5">
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">跨模态串联执行：</span>上游节点输出自动流转至下游提示词、画板与语音节点，支持单步调试与断点重跑。
              </p>
            </li>
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">本地优先持久化：</span>所有工作流拓扑与运行结果自动保存至浏览器 IndexedDB，并支持 JSON 导入导出。
              </p>
            </li>
          </ul>

          <div class="pt-0.5">
            <router-link
              to="/workflow"
              class="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-blue-600 hover:text-blue-700 transition-colors group"
            >
              <span>打开节点工作流</span>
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
              一处协同 · Unified Studio
            </span>
            <h3 class="text-[21px] sm:text-[26px] lg:text-[28px] font-semibold text-slate-900 leading-[1.28] tracking-[-0.025em]">
              对话、画板与语音，在一个入口里即时联动
            </h3>
            <p class="text-[13.5px] sm:text-[15px] text-slate-500 leading-[1.72]">
              无需在多套独立界面间来回切换。根据当前灵感随时切入深度推理、视觉出图或超拟人语音合成，让创意从念头到成品一气呵成。
            </p>
          </div>

          <ul class="space-y-3 sm:space-y-3.5">
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">三合一创作流：</span>对话内支持思维链推演、直接生图并一键送入无限画布，以及语音实时录入与播报。
              </p>
            </li>
            <li class="flex items-start gap-2.5 sm:gap-3">
              <svg class="w-[18px] h-[18px] text-blue-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p class="text-[13px] sm:text-[14px] text-slate-500 leading-[1.68]">
                <span class="font-semibold text-slate-800">云端与本地无缝切换：</span>同一套交互体验下，自由切换云端大模型、本机 Ollama / LM Studio 或浏览器离线 WebGPU。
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
            <!-- 3 Real Mode Switch Pills -->
            <div
              role="tablist"
              aria-label="选择体验模式"
              class="flex flex-wrap items-center justify-center gap-2"
            >
              <button
                v-for="mode in launchModes"
                :key="mode.id"
                type="button"
                role="tab"
                :aria-selected="activeMode === mode.id"
                @click="activeMode = mode.id"
                class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer whitespace-nowrap"
                :class="activeMode === mode.id
                  ? 'bg-gradient-to-b from-blue-500 to-blue-600 text-white border border-blue-500/80 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)]'
                  : 'liquid-chip-glass text-slate-700 hover:text-blue-600'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" :class="activeMode === mode.id ? 'text-white' : 'text-blue-600/85'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-for="(d, pIdx) in mode.paths" :key="pIdx" :d="d" />
                </svg>
                <span>{{ mode.label }}</span>
              </button>
            </div>

            <!-- Real Functional Single-Pill Liquid Glass Composer -->
            <LiquidGlass
              variant="clear"
              interactive
              shimmer
              :blur="0"
              :refraction-scale="1.35"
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
                  class="w-9 h-9 rounded-full bg-gradient-to-b from-blue-500 to-blue-600 hover:brightness-105 active:scale-95 text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(37,99,235,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)] transition-all shrink-0 cursor-pointer"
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
      { label: '节点工作流编排', to: '/workflow', paths: ['M6 3v12', 'M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M18 9a9 9 0 0 1-9 9'] },
      { label: '深度思维链推理', to: '/api-demo', paths: ['M9 18h6', 'M10 22h4', 'M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z'] },
      { label: '无限视觉画布', to: '/ai-image', paths: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5z', 'm3 16 5-5 4 4 5-5 4 4', 'M8.5 8.5h.01'] },
      { label: '离线 WebGPU 模型', to: '/api-demo', paths: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'] },
      { label: '独立开发者', to: '/workflow', paths: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'] },
    ],
  },
  {
    id: 'row2',
    reverse: true,
    duration: '20s',
    items: [
      { label: '图生图多版本派生', to: '/ai-image', paths: ['M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9L12 3z'] },
      { label: '播客配音与转写', to: '/ai-audio', paths: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'] },
      { label: '本机 Ollama 接入', to: '/api-demo', paths: ['M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z', 'M4 16a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2z'] },
      { label: '提示词工程模板', to: '/prompt-library', paths: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'] },
    ],
  },
  {
    id: 'row3',
    reverse: false,
    duration: '26s',
    items: [
      { label: '视觉概念设计', to: '/ai-image', paths: ['M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1 0 1.7-.7 1.7-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h2c3.1 0 5.5-2.4 5.5-5.5C22 6.2 17.5 2 12 2z'] },
      { label: '前端与全栈研发', to: '/api-demo', paths: ['M4 4h16v12H4z', 'M8 20h8', 'M12 16v4'] },
      { label: '本地 IndexedDB 持久化', to: '/workflow', paths: ['M12 3c-4.4 0-8 1.3-8 3s3.6 3 8 3 8-1.3 8-3-3.6-3-8-3z', 'M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6', 'M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6'] },
      { label: '多模态内容生产', to: '/workflow', paths: ['m12 2 9 4.5-9 4.5L3 6.5 12 2z', 'm3 12 9 4.5 9-4.5', 'm3 17.5 9 4.5 9-4.5'] },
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
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.44) 0%,
    rgba(255, 255, 255, 0.12) 48%,
    rgba(255, 255, 255, 0.24) 100%
  );
  backdrop-filter: blur(2px) saturate(125%) brightness(1.02);
  -webkit-backdrop-filter: blur(2px) saturate(125%) brightness(1.02);
  box-shadow:
    0 8px 22px -10px rgba(15, 23, 42, 0.15),
    0 1px 3px rgba(15, 23, 42, 0.06),
    0 0 0 0.75px rgba(255, 255, 255, 0.84),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.98),
    inset 0 -1.25px 1.5px rgba(255, 255, 255, 0.52);
}

.liquid-chip-glass:hover {
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.60) 0%,
    rgba(255, 255, 255, 0.20) 48%,
    rgba(255, 255, 255, 0.34) 100%
  );
  box-shadow:
    0 10px 26px -10px rgba(15, 23, 42, 0.18),
    0 1px 4px rgba(15, 23, 42, 0.08),
    0 0 0 0.75px rgba(255, 255, 255, 0.92),
    inset 0 1.5px 1px rgba(255, 255, 255, 1),
    inset 0 -1.25px 1.5px rgba(255, 255, 255, 0.65);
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

.marquee-container:hover .liquid-chip-glass {
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.44) 0%,
    rgba(255, 255, 255, 0.12) 48%,
    rgba(255, 255, 255, 0.24) 100%
  );
  backdrop-filter: blur(2px) saturate(125%) brightness(1.02);
  -webkit-backdrop-filter: blur(2px) saturate(125%) brightness(1.02);
  box-shadow:
    0 8px 22px -10px rgba(15, 23, 42, 0.15),
    0 1px 3px rgba(15, 23, 42, 0.06),
    0 0 0 0.75px rgba(255, 255, 255, 0.84),
    inset 0 1.5px 1px rgba(255, 255, 255, 0.98),
    inset 0 -1.25px 1.5px rgba(255, 255, 255, 0.52);
}

.liquid-chip-glass:hover {
  background: linear-gradient(
    168deg,
    rgba(255, 255, 255, 0.60) 0%,
    rgba(255, 255, 255, 0.20) 48%,
    rgba(255, 255, 255, 0.34) 100%
  );
  box-shadow:
    0 10px 26px -10px rgba(15, 23, 42, 0.18),
    0 1px 4px rgba(15, 23, 42, 0.08),
    0 0 0 0.75px rgba(255, 255, 255, 0.92),
    inset 0 1.5px 1px rgba(255, 255, 255, 1),
    inset 0 -1.25px 1.5px rgba(255, 255, 255, 0.65);
}

.marquee-track {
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
}
</style>
