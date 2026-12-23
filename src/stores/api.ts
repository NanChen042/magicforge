import { defineStore } from 'pinia'
import {
  DEFAULT_MODEL_ID,
  DEFAULT_API_URL,
  CLOUD_PROVIDER_PRESETS,
  inferCloudProviderIdByUrl,
  type ChatProvider,
  type CloudProviderId,
  type CloudProviderPreset,
  type DefaultModelSlots,
} from '@/constants/modelConfig'
import type { SiliconFlowModel } from '@/services/siliconFlowClient'
import { updateApiConfig } from '@/services/deepseekService'

export interface CloudProviderConfig {
  baseUrl: string
  apiKey: string
}

export type SettingsModalTab = 'cloud' | 'models' | 'local'

const CLOUD_PROVIDERS_KEY = 'magicforge_cloud_providers_v1'
const REMEMBER_KEYS_KEY = 'magicforge_remember_keys_v1'
const CLOUD_KEYS_LOCAL_KEY = 'magicforge_cloud_keys_local_v1'
const TAVILY_KEY_LOCAL_KEY = 'magicforge_tavily_key_local_v1'
const ACTIVE_CLOUD_PROVIDER_KEY = 'magicforge_active_cloud_provider'
const MEDIA_CLOUD_PROVIDER_KEY = 'magicforge_media_cloud_provider'
const PINNED_MODELS_KEY = 'magicforge_pinned_models_v1'
const DEFAULT_SLOTS_KEY = 'magicforge_default_slots_v1'

const VALID_PROVIDERS: ChatProvider[] = ['cloud', 'ollama', 'lmstudio', 'webllm']
const VALID_CLOUD_IDS: CloudProviderId[] = ['siliconflow', 'deepseek', 'openrouter', 'custom']

function normalizeBaseUrl(url: string, fallback = ''): string {
  const normalized = (url || '')
    .trim()
    .replace(/\/$/, '')
    .replace(/\/(chat\/completions|images\/generations|audio\/(speech|transcriptions)|models)$/i, '')
  return normalized || fallback
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

const initialRememberKeys = localStorage.getItem(REMEMBER_KEYS_KEY) !== '0'

function persistCloudProviderKeys(
  providers: Record<CloudProviderId, CloudProviderConfig>,
  remember: boolean,
) {
  if (!remember) {
    localStorage.removeItem(CLOUD_KEYS_LOCAL_KEY)
    return
  }
  const keys: Record<CloudProviderId, string> = {
    siliconflow: providers.siliconflow.apiKey,
    deepseek: providers.deepseek.apiKey,
    openrouter: providers.openrouter.apiKey,
    custom: providers.custom.apiKey,
  }
  localStorage.setItem(CLOUD_KEYS_LOCAL_KEY, JSON.stringify(keys))
}

function createInitialCloudProviders(): Record<CloudProviderId, CloudProviderConfig> {
  const savedUrls = safeParseJson<Partial<Record<CloudProviderId, string>>>(
    localStorage.getItem(CLOUD_PROVIDERS_KEY),
    {},
  )
  const savedKeys = initialRememberKeys
    ? safeParseJson<Partial<Record<CloudProviderId, string>>>(
        localStorage.getItem(CLOUD_KEYS_LOCAL_KEY),
        {},
      )
    : {}
  const legacyUrl = localStorage.getItem('apiUrl') || import.meta.env.VITE_DEEPSEEK_BASE_URL || ''
  const legacyProviderId = legacyUrl ? inferCloudProviderIdByUrl(legacyUrl) : 'siliconflow'

  const result: Record<CloudProviderId, CloudProviderConfig> = {
    siliconflow: { baseUrl: 'https://api.siliconflow.cn/v1', apiKey: '' },
    deepseek: { baseUrl: 'https://api.deepseek.com/v1', apiKey: '' },
    openrouter: { baseUrl: 'https://openrouter.ai/api/v1', apiKey: '' },
    custom: { baseUrl: '', apiKey: '' },
  }

  for (const id of VALID_CLOUD_IDS) {
    if (typeof savedUrls[id] === 'string' && savedUrls[id]?.trim()) {
      result[id].baseUrl = normalizeBaseUrl(savedUrls[id]!)
    }
    if (typeof savedKeys[id] === 'string' && savedKeys[id]?.trim()) {
      result[id].apiKey = savedKeys[id]!.trim()
    }
  }

  // Migrate legacy single apiUrl into the matched cloud provider if not already persisted.
  if (legacyUrl && !savedUrls[legacyProviderId]) {
    result[legacyProviderId].baseUrl = normalizeBaseUrl(legacyUrl, result[legacyProviderId].baseUrl)
  }

  // Load build-time env key only when the provider has no locally saved key.
  const envKey = import.meta.env.VITE_DEEPSEEK_API_KEY || ''
  if (envKey && !result[legacyProviderId].apiKey) {
    result[legacyProviderId].apiKey = envKey
  }

  return result
}

function createInitialPinnedModels(): Record<CloudProviderId, string[]> {
  const raw = safeParseJson<Partial<Record<CloudProviderId, unknown>>>(
    localStorage.getItem(PINNED_MODELS_KEY),
    {},
  )
  const result: Record<CloudProviderId, string[]> = {
    siliconflow: [],
    deepseek: [],
    openrouter: [],
    custom: [],
  }
  for (const id of VALID_CLOUD_IDS) {
    const arr = raw[id]
    if (Array.isArray(arr)) {
      result[id] = arr.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    }
  }
  return result
}

function createInitialDefaultSlots(): DefaultModelSlots {
  const raw = safeParseJson<Partial<DefaultModelSlots>>(
    localStorage.getItem(DEFAULT_SLOTS_KEY),
    {},
  )
  return {
    chat: typeof raw.chat === 'string' ? raw.chat : '',
    reasoning: typeof raw.reasoning === 'string' ? raw.reasoning : '',
    vision: typeof raw.vision === 'string' ? raw.vision : '',
  }
}

function persistCloudProviderUrls(providers: Record<CloudProviderId, CloudProviderConfig>) {
  const urls: Record<CloudProviderId, string> = {
    siliconflow: providers.siliconflow.baseUrl,
    deepseek: providers.deepseek.baseUrl,
    openrouter: providers.openrouter.baseUrl,
    custom: providers.custom.baseUrl,
  }
  localStorage.setItem(CLOUD_PROVIDERS_KEY, JSON.stringify(urls))
}

const storedProvider = localStorage.getItem('magicforge_chat_provider') as ChatProvider | null
const initialProvider: ChatProvider =
  storedProvider && VALID_PROVIDERS.includes(storedProvider) ? storedProvider : 'cloud'

const initialCloudProviders = createInitialCloudProviders()

const storedCloudId = localStorage.getItem(ACTIVE_CLOUD_PROVIDER_KEY) as CloudProviderId | null
const legacyBaseUrl = localStorage.getItem('apiUrl') || import.meta.env.VITE_DEEPSEEK_BASE_URL || DEFAULT_API_URL
const initialActiveCloudId: CloudProviderId =
  storedCloudId && VALID_CLOUD_IDS.includes(storedCloudId)
    ? storedCloudId
    : inferCloudProviderIdByUrl(legacyBaseUrl)

const storedMediaId = localStorage.getItem(MEDIA_CLOUD_PROVIDER_KEY) as CloudProviderId | null
const initialMediaCloudId: CloudProviderId =
  storedMediaId && VALID_CLOUD_IDS.includes(storedMediaId) ? storedMediaId : 'siliconflow'

const initialOllamaUrl = (localStorage.getItem('magicforge_ollama_url') || 'http://localhost:11434').replace(/\/$/, '')
const initialLmStudioUrl = (localStorage.getItem('magicforge_lmstudio_url') || 'http://localhost:1234')
  .replace(/\/$/, '')
  .replace(/\/v1$/i, '')

const initialApiUrl = initialCloudProviders[initialActiveCloudId].baseUrl || DEFAULT_API_URL
const initialApiKey = initialCloudProviders[initialActiveCloudId].apiKey || ''
const initialModelName = localStorage.getItem('modelName') || import.meta.env.VITE_DEEPSEEK_MODEL || DEFAULT_MODEL_ID

// Keep legacy deepseekService API_CONFIG synchronized from the single store source of truth.
updateApiConfig({
  apiKey: initialApiKey,
  baseUrl: initialApiUrl,
  model: initialModelName,
})

export const useApiStore = defineStore('api', {
  state: () => ({
    // Backward-compatible active cloud fields (always synchronized with cloudProviders[activeCloudProviderId])
    apiUrl: initialApiUrl,
    apiKey: initialApiKey,
    modelName: initialModelName,
    activeProvider: initialProvider as ChatProvider,
    // Layer 1: Independent per-provider cloud configs (persisted locally only when rememberKeysLocally is enabled)
    rememberKeysLocally: initialRememberKeys,
    tavilyApiKey: initialRememberKeys ? (localStorage.getItem(TAVILY_KEY_LOCAL_KEY) || '') : '',
    cloudProviders: initialCloudProviders,
    activeCloudProviderId: initialActiveCloudId as CloudProviderId,
    mediaCloudProviderId: initialMediaCloudId as CloudProviderId,
    // Layer 3: In-memory model cache + persisted curated pinned IDs & default role slots
    cloudModelCache: {
      siliconflow: [] as SiliconFlowModel[],
      deepseek: [] as SiliconFlowModel[],
      openrouter: [] as SiliconFlowModel[],
      custom: [] as SiliconFlowModel[],
    } as Record<CloudProviderId, SiliconFlowModel[]>,
    pinnedCloudModels: createInitialPinnedModels(),
    defaultSlots: createInitialDefaultSlots(),
    // Local services
    ollamaUrl: initialOllamaUrl,
    lmStudioUrl: initialLmStudioUrl,
    // Settings modal state
    settingsModalOpen: false,
    settingsModalTab: 'cloud' as SettingsModalTab,
  }),

  getters: {
    activeCloudPreset(state): CloudProviderPreset {
      return (
        CLOUD_PROVIDER_PRESETS.find((p) => p.id === state.activeCloudProviderId) ||
        CLOUD_PROVIDER_PRESETS[0]
      )
    },
    mediaApiUrl(state): string {
      return state.cloudProviders[state.mediaCloudProviderId]?.baseUrl || state.apiUrl
    },
    mediaApiKey(state): string {
      const dedicated = state.cloudProviders[state.mediaCloudProviderId]?.apiKey || ''
      return dedicated.trim() ? dedicated : state.apiKey
    },
    activePinnedModels(state): string[] {
      return state.pinnedCloudModels[state.activeCloudProviderId] || []
    },
    activeCloudModels(state): SiliconFlowModel[] {
      return state.cloudModelCache[state.activeCloudProviderId] || []
    },
    configuredCloudProviders(state): CloudProviderId[] {
      return VALID_CLOUD_IDS.filter((id) => Boolean(state.cloudProviders[id]?.apiKey.trim()))
    },
  },

  actions: {
    syncActiveCloudFields() {
      const current = this.cloudProviders[this.activeCloudProviderId]
      this.apiUrl = current.baseUrl || DEFAULT_API_URL
      this.apiKey = current.apiKey || ''
      localStorage.setItem('apiUrl', this.apiUrl)
      updateApiConfig({ baseUrl: this.apiUrl, apiKey: this.apiKey })
    },

    setCloudProviderConfig(providerId: CloudProviderId, patch: { baseUrl?: string; apiKey?: string }) {
      const target = this.cloudProviders[providerId]
      if (!target) return
      if (patch.baseUrl !== undefined) {
        const preset = CLOUD_PROVIDER_PRESETS.find((p) => p.id === providerId)
        target.baseUrl = normalizeBaseUrl(patch.baseUrl, preset?.baseUrl || '')
        persistCloudProviderUrls(this.cloudProviders)
      }
      if (patch.apiKey !== undefined) {
        target.apiKey = patch.apiKey.trim()
        persistCloudProviderKeys(this.cloudProviders, this.rememberKeysLocally)
      }
      if (providerId === this.activeCloudProviderId) {
        this.syncActiveCloudFields()
      }
    },

    setRememberKeysLocally(remember: boolean) {
      this.rememberKeysLocally = remember
      localStorage.setItem(REMEMBER_KEYS_KEY, remember ? '1' : '0')
      persistCloudProviderKeys(this.cloudProviders, remember)
      if (!remember) {
        localStorage.removeItem(TAVILY_KEY_LOCAL_KEY)
      } else if (this.tavilyApiKey.trim()) {
        localStorage.setItem(TAVILY_KEY_LOCAL_KEY, this.tavilyApiKey.trim())
      }
    },

    setTavilyApiKey(key: string) {
      const cleaned = (key || '').trim()
      this.tavilyApiKey = cleaned
      if (this.rememberKeysLocally && cleaned) {
        localStorage.setItem(TAVILY_KEY_LOCAL_KEY, cleaned)
      } else {
        localStorage.removeItem(TAVILY_KEY_LOCAL_KEY)
      }
    },

    setActiveCloudProvider(providerId: CloudProviderId) {
      if (!VALID_CLOUD_IDS.includes(providerId)) return
      this.activeCloudProviderId = providerId
      localStorage.setItem(ACTIVE_CLOUD_PROVIDER_KEY, providerId)
      this.syncActiveCloudFields()
    },

    setMediaCloudProvider(providerId: CloudProviderId) {
      if (!VALID_CLOUD_IDS.includes(providerId)) return
      this.mediaCloudProviderId = providerId
      localStorage.setItem(MEDIA_CLOUD_PROVIDER_KEY, providerId)
    },

    setApiUrl(url: string) {
      this.setCloudProviderConfig(this.activeCloudProviderId, { baseUrl: url || DEFAULT_API_URL })
    },

    setApiKey(key: string) {
      this.setCloudProviderConfig(this.activeCloudProviderId, { apiKey: key })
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

    setCloudModelCache(providerId: CloudProviderId, models: SiliconFlowModel[]) {
      if (!VALID_CLOUD_IDS.includes(providerId)) return
      this.cloudModelCache[providerId] = models
    },

    isModelPinned(modelId: string, providerId?: CloudProviderId): boolean {
      const targetId = providerId ?? this.activeCloudProviderId
      return (this.pinnedCloudModels[targetId] || []).includes(modelId)
    },

    togglePinnedCloudModel(modelId: string, providerId?: CloudProviderId) {
      const targetId = providerId ?? this.activeCloudProviderId
      const list = this.pinnedCloudModels[targetId] || []
      const idx = list.indexOf(modelId)
      if (idx >= 0) {
        list.splice(idx, 1)
      } else {
        list.push(modelId)
      }
      this.pinnedCloudModels[targetId] = [...list]
      localStorage.setItem(PINNED_MODELS_KEY, JSON.stringify(this.pinnedCloudModels))
    },

    setDefaultSlot(slot: keyof DefaultModelSlots, modelId: string) {
      this.defaultSlots[slot] = (modelId || '').trim()
      localStorage.setItem(DEFAULT_SLOTS_KEY, JSON.stringify(this.defaultSlots))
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

    openSettingsModal(tab: SettingsModalTab = 'cloud') {
      this.settingsModalTab = tab
      this.settingsModalOpen = true
    },

    closeSettingsModal() {
      this.settingsModalOpen = false
    },
  },
})
