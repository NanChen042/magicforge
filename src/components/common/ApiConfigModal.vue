<template>
  <el-dialog
    v-model="apiStore.settingsModalOpen"
    width="500px"
    align-center
    :append-to-body="true"
    :show-close="false"
    class="api-config-dialog"
  >
    <template #header>
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white select-none">
        <div class="flex items-center gap-2.5 min-w-0">
          <svg class="w-4 h-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
          </svg>
          <div class="min-w-0">
            <h3 class="text-sm font-semibold text-slate-900 tracking-tight leading-snug">模型与服务配置</h3>
            <p class="text-[11px] text-slate-400 truncate">管理云端 API 凭证与本机 Ollama / LM Studio 端口</p>
          </div>
        </div>

        <button
          type="button"
          @click="apiStore.closeSettingsModal()"
          class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          aria-label="关闭"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </template>

    <div class="px-5 py-4 space-y-4 text-left font-sans bg-white">
      <!-- 2-Tab Segmented Switcher -->
      <div class="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100">
        <button
          type="button"
          @click="activeTab = 'cloud'"
          class="py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer"
          :class="activeTab === 'cloud' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          云端接口
        </button>
        <button
          type="button"
          @click="activeTab = 'local'"
          class="py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
          :class="activeTab === 'local' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <span>本地服务</span>
          <span
            v-if="ollamaStatus === 'connected' || lmStudioStatus === 'connected'"
            class="w-1.5 h-1.5 rounded-full bg-emerald-500"
          />
        </button>
      </div>

      <!-- ==================== TAB 1: 云端接口 ==================== -->
      <template v-if="activeTab === 'cloud'">
        <!-- Cloud Provider Presets -->
        <div class="space-y-1.5">
          <span class="text-xs font-medium text-slate-700 block">一键切换厂商预设</span>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              v-for="preset in CLOUD_PROVIDER_PRESETS"
              :key="preset.id"
              type="button"
              @click="applyPreset(preset)"
              class="px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer truncate"
              :class="isPresetActive(preset)
                ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold'
                : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:border-slate-300 hover:bg-white'"
              :title="preset.note"
            >
              {{ preset.name }}
            </button>
          </div>
          <p v-if="activePreset" class="text-[11px] text-slate-400">{{ activePreset.note }}</p>
        </div>

        <!-- API Key -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label for="global-api-key" class="text-xs font-medium text-slate-700">
              API Key
            </label>
            <a
              v-if="activePreset?.keyUrl"
              :href="activePreset.keyUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] text-blue-600 hover:text-blue-700 font-medium"
            >
              获取密钥 ↗
            </a>
          </div>
          <div class="relative">
            <input
              id="global-api-key"
              v-model="draftKey"
              :type="showKey ? 'text' : 'password'"
              autocomplete="off"
              placeholder="sk-..."
              class="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 pl-3.5 pr-16 py-2.5 text-xs font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
            />
            <button
              type="button"
              @click="showKey = !showKey"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              {{ showKey ? '隐藏' : '显示' }}
            </button>
          </div>
        </div>

        <!-- API Base URL -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label for="global-api-url" class="text-xs font-medium text-slate-700">
              API Base URL
            </label>
            <button
              type="button"
              @click="draftUrl = DEFAULT_API_URL"
              class="text-[11px] text-slate-400 hover:text-blue-600 font-medium transition-colors cursor-pointer"
            >
              恢复默认
            </button>
          </div>
          <input
            id="global-api-url"
            v-model="draftUrl"
            type="text"
            placeholder="https://api.siliconflow.cn/v1"
            class="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
          />
        </div>

        <!-- Test Result Banner -->
        <div
          v-if="testStatus !== 'idle'"
          class="px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed"
          :class="{
            'bg-blue-50/70 border-blue-200/80 text-blue-800': testStatus === 'testing',
            'bg-emerald-50/80 border-emerald-200/80 text-emerald-800': testStatus === 'success',
            'bg-rose-50/80 border-rose-200/80 text-rose-700': testStatus === 'error'
          }"
        >
          {{ testMessage }}
        </div>

        <!-- Privacy Footnote -->
        <div class="flex items-start gap-2 pt-0.5 text-[11px] text-slate-400 leading-relaxed">
          <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
          <span>
            密钥仅保存于当前浏览器会话内存，不写入 LocalStorage。绘画与语音模块依赖 SiliconFlow 兼容接口。
          </span>
        </div>
      </template>

      <!-- ==================== TAB 2: 本地服务 (Ollama + LM Studio) ==================== -->
      <template v-else>
        <!-- Ollama -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-900">Ollama</span>
              <span
                class="px-1.5 py-0.5 text-[10px] font-medium rounded border"
                :class="ollamaStatus === 'connected'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : ollamaStatus === 'checking'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-500'"
              >
                {{ ollamaStatus === 'connected' ? `已连接 · ${ollamaModels.length} 个模型` : ollamaStatus === 'checking' ? '探测中...' : '未检测到服务' }}
              </span>
            </div>
            <button
              type="button"
              @click="draftOllamaUrl = 'http://localhost:11434'"
              class="text-[11px] text-slate-400 hover:text-blue-600 cursor-pointer"
            >
              恢复默认
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input
              v-model="draftOllamaUrl"
              type="text"
              placeholder="http://localhost:11434"
              class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="button"
              @click="refreshOllama(draftOllamaUrl)"
              :disabled="ollamaStatus === 'checking'"
              class="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              探测
            </button>
          </div>
          <p v-if="ollamaStatus === 'disconnected' && ollamaError" class="text-[11px] text-slate-500">
            {{ ollamaError }}
          </p>
        </div>

        <!-- LM Studio -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-900">LM Studio</span>
              <span
                class="px-1.5 py-0.5 text-[10px] font-medium rounded border"
                :class="lmStudioStatus === 'connected'
                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                  : lmStudioStatus === 'checking'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-500'"
              >
                {{ lmStudioStatus === 'connected' ? `已连接 · ${lmStudioModels.length} 个模型` : lmStudioStatus === 'checking' ? '探测中...' : '未检测到服务' }}
              </span>
            </div>
            <button
              type="button"
              @click="draftLmStudioUrl = 'http://localhost:1234'"
              class="text-[11px] text-slate-400 hover:text-blue-600 cursor-pointer"
            >
              恢复默认
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input
              v-model="draftLmStudioUrl"
              type="text"
              placeholder="http://localhost:1234"
              class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="button"
              @click="refreshLmStudio(draftLmStudioUrl)"
              :disabled="lmStudioStatus === 'checking'"
              class="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              探测
            </button>
          </div>
          <p v-if="lmStudioStatus === 'disconnected' && lmStudioError" class="text-[11px] text-slate-500">
            {{ lmStudioError }}
          </p>
        </div>

        <!-- CORS Guide -->
        <div class="rounded-xl border border-slate-200/70 bg-white p-3 space-y-2">
          <button
            type="button"
            @click="showCorsHelp = !showCorsHelp"
            class="w-full flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer"
          >
            <span>Ollama 浏览器跨域 (CORS) 配置说明</span>
            <span class="text-[11px] text-blue-600">{{ showCorsHelp ? '收起' : '展开' }}</span>
          </button>
          <div v-if="showCorsHelp" class="space-y-2 pt-1 text-[11px] text-slate-500">
            <p>执行以下命令允许浏览器直连本机 Ollama，然后重启 Ollama：</p>
            <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ winCorsCmd }}</code>
              <button type="button" @click="copyCmd(winCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
            </div>
            <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ macCorsCmd }}</code>
              <button type="button" @click="copyCmd(macCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 select-none">
        <button
          v-if="activeTab === 'cloud'"
          type="button"
          @click="handleTestConnection"
          :disabled="testStatus === 'testing' || !draftKey.trim()"
          class="px-3.5 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {{ testStatus === 'testing' ? '测试中...' : '测试连接' }}
        </button>
        <button
          v-else
          type="button"
          @click="refreshAllLocal(draftOllamaUrl, draftLmStudioUrl)"
          class="px-3.5 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-all cursor-pointer"
        >
          重新探测全部
        </button>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="apiStore.closeSettingsModal()"
            class="px-4 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-all cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            @click="handleSave"
            class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_-2px_rgba(37,99,235,0.5)] transition-all cursor-pointer"
          >
            保存配置
          </button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useApiStore } from '@/stores/api'
import {
  DEFAULT_API_URL,
  CLOUD_PROVIDER_PRESETS,
  type CloudProviderPreset,
} from '@/constants/modelConfig'
import { SiliconFlowClient } from '@/services/siliconFlowClient'
import { useLocalModels } from '@/services/localModelService'

const apiStore = useApiStore()
const {
  ollamaStatus,
  ollamaModels,
  ollamaError,
  lmStudioStatus,
  lmStudioModels,
  lmStudioError,
  refreshOllama,
  refreshLmStudio,
  refreshAllLocal,
} = useLocalModels()

const activeTab = ref<'cloud' | 'local'>('cloud')
const draftKey = ref('')
const draftUrl = ref('')
const draftOllamaUrl = ref('http://localhost:11434')
const draftLmStudioUrl = ref('http://localhost:1234')
const showKey = ref(false)
const showCorsHelp = ref(false)
const testStatus = ref<'idle' | 'testing' | 'success' | 'error'>('idle')
const testMessage = ref('')

const winCorsCmd = '[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")'
const macCorsCmd = 'launchctl setenv OLLAMA_ORIGINS "*"'

const activePreset = computed<CloudProviderPreset | undefined>(() => {
  const normalized = draftUrl.value.trim().replace(/\/$/, '')
  return (
    CLOUD_PROVIDER_PRESETS.find((p) => p.baseUrl && p.baseUrl === normalized) ||
    CLOUD_PROVIDER_PRESETS.find((p) => p.id === 'custom')
  )
})

const isPresetActive = (preset: CloudProviderPreset) => {
  const normalized = draftUrl.value.trim().replace(/\/$/, '')
  if (preset.id === 'custom') {
    return !CLOUD_PROVIDER_PRESETS.some((p) => p.baseUrl && p.baseUrl === normalized)
  }
  return preset.baseUrl === normalized
}

const applyPreset = (preset: CloudProviderPreset) => {
  if (preset.baseUrl) {
    draftUrl.value = preset.baseUrl
  }
  testStatus.value = 'idle'
  testMessage.value = ''
}

watch(() => apiStore.settingsModalOpen, (open) => {
  if (open) {
    activeTab.value = apiStore.settingsModalTab || 'cloud'
    draftKey.value = apiStore.apiKey
    draftUrl.value = apiStore.apiUrl || DEFAULT_API_URL
    draftOllamaUrl.value = apiStore.ollamaUrl || 'http://localhost:11434'
    draftLmStudioUrl.value = apiStore.lmStudioUrl || 'http://localhost:1234'
    showKey.value = false
    testStatus.value = 'idle'
    testMessage.value = ''
  }
})

const handleTestConnection = async () => {
  if (!draftKey.value.trim()) {
    ElMessage.warning('请先填入 API Key')
    return
  }

  testStatus.value = 'testing'
  testMessage.value = '正在校验 API 连通性与可用模型列表...'

  try {
    const client = new SiliconFlowClient({
      apiUrl: draftUrl.value || DEFAULT_API_URL,
      apiKey: draftKey.value.trim()
    })
    const models = await client.listModels()
    testStatus.value = 'success'
    testMessage.value = `连接成功！已检测到 ${models.length} 个可用模型。`
  } catch (err) {
    testStatus.value = 'error'
    testMessage.value = err instanceof Error ? `连接失败：${err.message}` : '连接失败，请检查地址与密钥'
  }
}

const copyCmd = async (cmd: string) => {
  try {
    await navigator.clipboard.writeText(cmd)
    ElMessage.success('已复制命令')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}

const handleSave = () => {
  apiStore.setApiUrl(draftUrl.value || DEFAULT_API_URL)
  apiStore.setApiKey(draftKey.value)
  apiStore.setOllamaUrl(draftOllamaUrl.value)
  apiStore.setLmStudioUrl(draftLmStudioUrl.value)
  apiStore.closeSettingsModal()
  ElMessage.success('模型与服务配置已保存')
}
</script>
