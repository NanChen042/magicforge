<template>
  <!-- 3. 全模态光路中枢：基于 Magic UI AnimatedBeam + Animate UI Vue 动态图标的开放式视觉表达 -->
  <section class="relative pb-20 sm:pb-28 font-sans select-none">
    <div class="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">

      <!-- 居中极简中文标题（无大写英文装饰眉标） -->
      <div class="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-2.5">
        <h3 class="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-[-0.03em]">
          一条光路，贯通全模态引擎
        </h3>
        <p class="text-sm sm:text-[15px] text-slate-500 leading-relaxed font-normal">
          底层模型能力与统一会话凭证在中枢实时调度，无缝流向每一个创作工坊。
        </p>
      </div>

      <!-- 开放式无外框节点舞台 -->
      <div
        ref="containerRef"
        class="relative max-w-4xl mx-auto py-8 sm:py-12 px-2 sm:px-6"
      >
        <!-- 径向遮罩极细建筑点阵背景 -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 opacity-60"
          style="
            background-image: radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px);
            background-size: 24px 24px;
            -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, black 35%, transparent 100%);
            mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, black 35%, transparent 100%);
          "
        />

        <!-- 8 条 AnimatedBeam 光束（位于圆形节点下层，悬停对应节点时高亮光路） -->
        <template v-if="containerRef && centerNodeRef">
          <AnimatedBeam
            v-for="(engine, idx) in leftEngines"
            :key="`beam-left-${engine.id}`"
            :container-ref="containerRef"
            :from-ref="leftNodeRefs[idx]"
            :to-ref="centerNodeRef"
            :curvature="beamCurvatures[idx]"
            :delay="idx * 0.55"
            :duration="3.2 + idx * 0.22"
            :highlighted="hoveredId === engine.id"
            :gradient-start-color="engine.beamStart"
            :gradient-stop-color="engine.beamStop"
            path-color="#cbd5e1"
            :path-opacity="0.4"
          />
          <AnimatedBeam
            v-for="(studio, idx) in rightStudios"
            :key="`beam-right-${studio.id}`"
            :container-ref="containerRef"
            :from-ref="centerNodeRef"
            :to-ref="rightNodeRefs[idx]"
            :curvature="-beamCurvatures[idx]"
            :delay="0.28 + idx * 0.55"
            :duration="3.35 + idx * 0.2"
            :highlighted="hoveredId === studio.id"
            :gradient-start-color="studio.beamStart"
            :gradient-stop-color="studio.beamStop"
            path-color="#cbd5e1"
            :path-opacity="0.4"
          />
        </template>

        <!-- 三列悬浮节点布局：左底层能力 -> 中枢核心 -> 右创作工坊 -->
        <div class="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-10">

          <!-- 左侧 4 个底层能力与模型层 -->
          <div class="flex flex-col justify-between gap-7 sm:gap-9">
            <div
              v-for="(engine, idx) in leftEngines"
              :key="engine.id"
              tabindex="0"
              class="group flex flex-col sm:flex-row items-center sm:justify-end gap-1.5 sm:gap-3.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              @mouseenter="hoveredId = engine.id"
              @mouseleave="hoveredId = null"
              @focusin="hoveredId = engine.id"
              @focusout="hoveredId = null"
            >
              <div class="hidden sm:block text-right">
                <div class="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors tracking-tight">
                  {{ engine.name }}
                </div>
                <div class="text-[11px] text-slate-400 font-normal">
                  {{ engine.tag }}
                </div>
              </div>

              <div
                :ref="(el) => setLeftNodeRef(idx, el)"
                :title="`${engine.name} · ${engine.tag}`"
                class="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white border border-slate-900/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_20px_-6px_rgba(15,23,42,0.12)] flex items-center justify-center text-slate-700 shrink-0 transition-all duration-300 group-hover:scale-105 group-hover:-translate-y-0.5 group-hover:border-blue-400/80 group-hover:text-blue-600 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-6px_rgba(37,99,235,0.22)]"
              >
                <AnimateIcon
                  :name="engine.icon"
                  :active="hoveredId === engine.id"
                  class="w-4 h-4 sm:w-5 sm:h-5"
                />
              </div>

              <span class="sm:hidden text-[10px] font-medium text-slate-500 group-hover:text-blue-600 text-center leading-tight">
                {{ engine.shortName }}
              </span>
            </div>
          </div>

          <!-- 中心 MagicForge 核心光球（使用项目真实品牌标识） -->
          <div class="flex flex-col items-center justify-center">
            <div
              ref="centerNodeRef"
              class="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-white border border-blue-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_14px_40px_-10px_rgba(37,99,235,0.28),0_0_0_8px_rgba(37,99,235,0.04)] flex items-center justify-center"
            >
              <img
                :src="magicforgeMark"
                alt="MagicForge"
                class="w-8 h-8 sm:w-11 sm:h-11 object-contain select-none"
                draggable="false"
              />
            </div>
          </div>

          <!-- 右侧 4 个可点击直达工作台 -->
          <div class="flex flex-col justify-between gap-7 sm:gap-9">
            <router-link
              v-for="(studio, idx) in rightStudios"
              :key="studio.id"
              :to="studio.path"
              class="group flex flex-col sm:flex-row items-center sm:justify-start gap-1.5 sm:gap-3.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              @mouseenter="hoveredId = studio.id"
              @mouseleave="hoveredId = null"
              @focusin="hoveredId = studio.id"
              @focusout="hoveredId = null"
            >
              <div
                :ref="(el) => setRightNodeRef(idx, el)"
                class="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white border border-slate-900/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_20px_-6px_rgba(15,23,42,0.12)] flex items-center justify-center text-slate-700 shrink-0 transition-all duration-300 group-hover:scale-105 group-hover:-translate-y-0.5 group-hover:border-blue-400/80 group-hover:text-blue-600 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-6px_rgba(37,99,235,0.22)]"
              >
                <AnimateIcon
                  :name="studio.icon"
                  :active="hoveredId === studio.id"
                  class="w-4 h-4 sm:w-5 sm:h-5"
                />
              </div>

              <div class="hidden sm:block text-left">
                <div class="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors flex items-center gap-1">
                  <span>{{ studio.name }}</span>
                  <svg class="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
                <div class="text-[11px] text-slate-400 font-normal">
                  {{ studio.tag }}
                </div>
              </div>

              <span class="sm:hidden text-[10px] font-medium text-slate-600 group-hover:text-blue-600 text-center leading-tight">
                {{ studio.name }}
              </span>
            </router-link>
          </div>

        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { type ComponentPublicInstance, ref } from 'vue'
import magicforgeMark from '@/assets/magicforge-mark.png'
import AnimateIcon, { type AnimateIconName } from '../ui/AnimateIcon.vue'
import AnimatedBeam from '../ui/AnimatedBeam.vue'

interface LeftEngineItem {
  id: string
  name: string
  shortName: string
  tag: string
  icon: AnimateIconName
  beamStart: string
  beamStop: string
}

interface RightStudioItem {
  id: string
  name: string
  path: string
  tag: string
  icon: AnimateIconName
  beamStart: string
  beamStop: string
}

const containerRef = ref<HTMLElement | null>(null)
const centerNodeRef = ref<HTMLElement | null>(null)
const leftNodeRefs = ref<(HTMLElement | null)[]>([null, null, null, null])
const rightNodeRefs = ref<(HTMLElement | null)[]>([null, null, null, null])
const hoveredId = ref<string | null>(null)

const resolveEl = (el: Element | ComponentPublicInstance | null): HTMLElement | null => {
  if (!el) return null
  if (el instanceof HTMLElement) return el
  return '$el' in el && el.$el instanceof HTMLElement ? el.$el : null
}

const setLeftNodeRef = (idx: number, el: Element | ComponentPublicInstance | null) => {
  leftNodeRefs.value[idx] = resolveEl(el)
}

const setRightNodeRef = (idx: number, el: Element | ComponentPublicInstance | null) => {
  rightNodeRefs.value[idx] = resolveEl(el)
}

const beamCurvatures = [42, 14, -14, -42]

const leftEngines: LeftEngineItem[] = [
  {
    id: 'llm',
    name: '文本与推理',
    shortName: '文本推理',
    tag: 'DeepSeek · Qwen · GLM',
    icon: 'cpu',
    beamStart: '#38bdf8',
    beamStop: '#2563eb',
  },
  {
    id: 'vision',
    name: '视觉生成',
    shortName: '视觉生成',
    tag: 'FLUX · Kolors',
    icon: 'sparkles',
    beamStart: '#60a5fa',
    beamStop: '#4f46e5',
  },
  {
    id: 'speech',
    name: '语音引擎',
    shortName: '语音引擎',
    tag: 'CosyVoice2 · ASR',
    icon: 'audio-lines',
    beamStart: '#38bdf8',
    beamStop: '#0284c7',
  },
  {
    id: 'prompt',
    name: '提示词编排',
    shortName: '提示编排',
    tag: '角色设定 · 参数微调',
    icon: 'sliders',
    beamStart: '#818cf8',
    beamStop: '#2563eb',
  },
]

const rightStudios: RightStudioItem[] = [
  {
    id: 'chat',
    name: '智能对话',
    path: '/api-demo',
    tag: '多模型流式问答',
    icon: 'message-more',
    beamStart: '#38bdf8',
    beamStop: '#2563eb',
  },
  {
    id: 'image',
    name: '灵感画板',
    path: '/ai-image',
    tag: '文生图与风格创作',
    icon: 'brush',
    beamStart: '#60a5fa',
    beamStop: '#4f46e5',
  },
  {
    id: 'audio',
    name: '智能语音',
    path: '/ai-audio',
    tag: '声音克隆与转写',
    icon: 'volume',
    beamStart: '#38bdf8',
    beamStop: '#0284c7',
  },
  {
    id: 'scenario',
    name: '互动叙事',
    path: '/scenario',
    tag: '永恒之刃 · 13号列车',
    icon: 'clapperboard',
    beamStart: '#818cf8',
    beamStop: '#2563eb',
  },
]
</script>
