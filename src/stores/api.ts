import { defineStore } from 'pinia'
import { DEFAULT_MODEL_ID, DEFAULT_API_URL, type ChatProvider } from '@/constants/modelConfig'
import { updateApiConfig } from '@/services/deepseekService'

const VALID_PROVIDERS: ChatProvider[] = ['cloud', 'ollama', 'lmstudio', 'webllm']
const storedProvider = localStorage.getItem('magicforge_chat_provider') as ChatProvider | null
const initialProvider: ChatProvider = storedProvider && VALID_PROVIDERS.includes(storedProvider) ? storedProvider : 'cloud'
const initialOllamaUrl = (localStorage.getItem('magicforge_ollama_url') || 'http://localhost:11434').replace(/\/$/, '')
const initialLmStudioUrl = (localStorage.getItem('magicforge_lmstudio_url') || 'http://localhost:1234').replace(/\/$/, '').replace(/\/v1$/i, '')

const initialApiUrl = localStorage.getItem('apiUrl') || import.meta.env.VITE_DEEPSEEK_BASE_URL || DEFAULT_API_URL
const initialApiKey = import.meta.env.VITE_DEEPSEEK_API_KEY || ''
const initialModelName = localStorage.getItem('modelName') || import.meta.env.VITE_DEEPSEEK_MODEL || DEFAULT_MODEL_ID

// Keep legacy deepseekService API_CONFIG synchronized from the single store source of truth.
updateApiConfig({
  apiKey: initialApiKey,
  baseUrl: initialApiUrl,
  model: initialModelName,
})

export const useApiStore = defineStore('api', {
  state: () => ({
    apiUrl: initialApiUrl,
    // Load the build-time environment value, but never persist user-entered keys in localStorage.
    apiKey: initialApiKey,
    modelName: initialModelName,
    activeProvider: initialProvider as ChatProvider,
    ollamaUrl: initialOllamaUrl,
    lmStudioUrl: initialLmStudioUrl,
    settingsModalOpen: false,
    settingsModalTab: 'cloud' as 'cloud' | 'local',
  }),

  actions: {
    setApiUrl(url: string) {
      const normalized = url.trim().replace(/\/$/, '').replace(/\/(chat\/completions|images\/generations|audio\/(speech|transcriptions)|models)$/i, '')
      this.apiUrl = normalized || DEFAULT_API_URL
      localStorage.setItem('apiUrl', this.apiUrl)
      updateApiConfig({ baseUrl: this.apiUrl })
    },

    setApiKey(key: string) {
      this.apiKey = key.trim()
      updateApiConfig({ apiKey: this.apiKey })
    },

    setModelName(name: string) {
      this.modelName = name
      localStorage.setItem('modelName', name)
      updateApiConfig({ model: name })
    },

    setActiveProvider(provider: ChatProvider) {
      this.activeProvider = provider
      localStorage.setItem('magicforge_chat_provider', provider)
    },

    setOllamaUrl(url: string) {
      const normalized = url.trim().replace(/\/$/, '').replace(/\/(api|v1)$/i, '')
      this.ollamaUrl = normalized || 'http://localhost:11434'
      localStorage.setItem('magicforge_ollama_url', this.ollamaUrl)
    },

    setLmStudioUrl(url: string) {
      const normalized = url.trim().replace(/\/$/, '').replace(/\/v1$/i, '')
      this.lmStudioUrl = normalized || 'http://localhost:1234'
      localStorage.setItem('magicforge_lmstudio_url', this.lmStudioUrl)
    },

    selectChatModel(modelId: string, provider: ChatProvider) {
      this.setActiveProvider(provider)
      this.setModelName(modelId)
    },

    openSettingsModal(tab: 'cloud' | 'local' = 'cloud') {
      this.settingsModalTab = tab
      this.settingsModalOpen = true
    },

    closeSettingsModal() {
      this.settingsModalOpen = false
    }
  }
});
