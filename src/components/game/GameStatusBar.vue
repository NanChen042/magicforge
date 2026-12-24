<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../../stores/game'
import { useApiStore } from '@/stores/api'
import ModelSelector from '@/components/deepseek/ModelSelector.vue'

const props = withDefaults(defineProps<{
  playerName: string
  sceneId: number | undefined
  modelName: string
  isGenerating: boolean
  availableModels?: Array<{ id: string; name?: string }>
  ollamaModels?: any[]
  ollamaStatus?: any
  lmStudioModels?: any[]
  lmStudioStatus?: any
  webLlmModels?: any[]
  webGpuSupported?: boolean
  webLlmLoadedId?: string | null
  webLlmLoadingId?: string | null
  webLlmLoadProgress?: number
  webLlmLoadText?: string
  webLlmLoadError?: string
  webLlmCachedIds?: string[]
}>(), {
  availableModels: () => [],
  ollamaModels: () => [],
  ollamaStatus: 'idle',
  lmStudioModels: () => [],
  lmStudioStatus: 'idle',
  webLlmModels: () => [],
  webGpuSupported: false,
  webLlmLoadedId: null,
  webLlmLoadingId: null,
  webLlmLoadProgress: 0,
  webLlmLoadText: '',
  webLlmLoadError: '',
  webLlmCachedIds: () => [],
})

const emit = defineEmits<{
  'update:modelName': [model: string]
  selectModel: [payload: { modelId: string; provider: any }]
  refreshModels: []
  refreshLocal: []
  loadWebllm: [modelId: string]
  backToHomepage: []
  showHelp: []
  retryCurrentScene: []
}>()

const apiStore = useApiStore()
const gameStore = useGameStore()
const avatarInitial = computed(() => (props.playerName || '主').slice(0, 1).toUpperCase())
</script>

<template>
  <div class="bg-white/90 backdrop-blur-md rounded-xs border border-zinc-200 shadow-2xs p-3 sm:p-4 transition-all duration-200 relative z-30">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      
      <!-- 玩家与剧本身份信息 (Left Deck) -->
      <div class="flex items-center gap-3 min-w-0">
        <!-- 身份图标/标识 -->
        <div class="relative shrink-0">
          <div class="w-8 h-8 rounded-xs bg-blue-50 text-blue-700 border border-blue-200/80 flex items-center justify-center font-mono font-bold text-xs shadow-2xs">
            {{ avatarInitial }}
          </div>
          <div 
            class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white"
            :class="isGenerating ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'"
            :title="isGenerating ? 'AI 推理生成中...' : '推演系统就绪'"
          ></div>
        </div>

        <!-- 名字与世界线徽章 -->
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-bold text-zinc-900 text-sm tracking-tight truncate">
              {{ playerName }}
            </span>
            <span class="text-xs font-medium px-1.5 py-0.5 rounded-xs bg-zinc-100 text-zinc-700 border border-zinc-200/80 shrink-0 tabular-nums">
              第 {{ sceneId || 1 }} 幕
            </span>
          </div>

          <div class="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
            <span class="text-blue-600 font-semibold truncate">{{ gameStore.activeScript?.title?.split('·')[0] }}</span>
            <span class="text-zinc-300">/</span>
            <span class="text-xs text-zinc-400 truncate font-normal">{{ gameStore.activeScript?.badge }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧控制群 (Right Action HUD) -->
      <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 text-xs">
        
        <ModelSelector
          compact
          :model-value="modelName"
          :active-provider="apiStore.activeProvider"
          :available-models="availableModels"
          :ollama-models="ollamaModels"
          :ollama-status="ollamaStatus"
          :lm-studio-models="lmStudioModels"
          :lm-studio-status="lmStudioStatus"
          :web-llm-models="webLlmModels"
          :web-gpu-supported="webGpuSupported"
          :web-llm-loaded-id="webLlmLoadedId"
          :web-llm-loading-id="webLlmLoadingId"
          :web-llm-load-progress="webLlmLoadProgress"
          :web-llm-load-text="webLlmLoadText"
          :web-llm-load-error="webLlmLoadError"
          :web-llm-cached-ids="webLlmCachedIds"
          placement="right"
          @select-model="emit('selectModel', $event)"
          @refresh-models="emit('refreshModels')"
          @refresh-local="emit('refreshLocal')"
          @open-cloud-config="apiStore.openSettingsModal('cloud')"
          @open-local-config="apiStore.openSettingsModal('local')"
          @open-model-manager="apiStore.openSettingsModal('models')"
          @load-webllm="emit('loadWebllm', $event)"
          @update:model-value="emit('update:modelName', $event)"
        />

        <div class="flex items-center gap-1.5">
          <!-- 重新推演 -->
          <button
            @click="emit('retryCurrentScene')"
            :disabled="isGenerating"
            class="px-2.5 py-1 rounded-xs text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 border border-zinc-200 transition-colors disabled:opacity-40 cursor-pointer"
            title="重新推演当前幕"
          >
            重试
          </button>

          <!-- 切换世界线 / 返回 -->
          <button
            @click="emit('backToHomepage')"
            class="px-2.5 py-1 rounded-xs text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 border border-zinc-200 transition-colors cursor-pointer"
            title="返回剧本选择页面"
          >
            切换剧本
          </button>

          <!-- 查看手册 -->
          <button
            @click="emit('showHelp')"
            class="px-2.5 py-1 rounded-xs bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors font-bold cursor-pointer"
            title="打开推演图鉴与手册"
          >
            手册
          </button>
        </div>

      </div>

    </div>
  </div>
</template>
