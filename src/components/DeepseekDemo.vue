<template>
  <div class="w-full flex-1 flex flex-row min-h-0 relative overflow-hidden bg-transparent">
    
    <!-- 左侧会话历史目录 Sidebar -->
    <div
      class="hidden xl:flex flex-col border-r border-slate-200/75 bg-slate-50/75 min-h-0 z-20 overflow-hidden relative transition-all duration-300 ease-in-out shrink-0"
      :class="showSidebar ? 'w-[252px] opacity-100' : 'w-0 opacity-0 border-r-0 pointer-events-none'"
    >
      <div class="w-[252px] h-full flex flex-col">
        <SessionSidebar
          :sessions="sessions"
          :currentSessionId="currentSessionId"
          @create-new="handleCreateNewSession"
          @select-session="handleSelectSession"
          @delete-session="handleDeleteSession"
          @rename-session="handleRenameSession"
          @toggle-pin="handleTogglePinSession"
          @clear-all="handleClearAllSessions"
          @toggle-collapse="handleCollapseSidebar"
        />
      </div>
    </div>

    <!-- 移动端 / 平板端滑出历史会话抽屉 -->
    <Teleport to="body">
      <div v-if="mobileSidebarOpen" class="fixed inset-0 z-50 xl:hidden">
        <div class="absolute inset-0 bg-slate-900/35 backdrop-blur-xs" @click="mobileSidebarOpen = false" />
        <div class="absolute inset-y-0 left-0 w-[min(82vw,288px)] bg-white shadow-2xl flex flex-col">
          <SessionSidebar
            :sessions="sessions"
            :currentSessionId="currentSessionId"
            @create-new="handleCreateNewSession(); mobileSidebarOpen = false"
            @select-session="(id) => { handleSelectSession(id); mobileSidebarOpen = false }"
            @delete-session="handleDeleteSession"
            @rename-session="handleRenameSession"
            @toggle-pin="handleTogglePinSession"
            @clear-all="handleClearAllSessions"
            @toggle-collapse="mobileSidebarOpen = false"
          />
        </div>
      </div>
    </Teleport>

    <!-- 主内容区域：全屏沉浸式 Chat 界面 -->
    <div class="flex-1 w-full flex flex-col min-w-0 min-h-0 relative bg-transparent">
      <ChatPanel
        ref="chatPanelRef"
        v-model:modelName="modelName"
        :activeProvider="activeProvider"
        :conversationHistory="conversationHistory"
        :reasoningContent="reasoningContent"
        :isProcessing="isProcessing"
        :isThinking="isThinking"
        :error="error"
        :userInput="userInput"
        :isTransforming="isTransforming"
        :hotTopics="hotTopics"
        :isLoadingTopics="isLoadingTopics"
        :showReasoningTab="showReasoningTab"
        :canToggleThinking="canToggleThinking"
        :isThinkingActive="isThinkingActive"
        v-model:thinkingEnabled="thinkingEnabled"
        :availableModels="availableModels"
        :modelsLoading="isLoadingModels"
        :modelLoadError="modelLoadError"
        :ollamaModels="ollamaModels"
        :ollamaStatus="ollamaStatus"
        :ollamaError="ollamaError"
        :lmStudioModels="lmStudioModels"
        :lmStudioStatus="lmStudioStatus"
        :lmStudioError="lmStudioError"
        :pullState="pullState"
        :webLlmModels="webLlm.models"
        :webGpuSupported="webLlm.webGpuSupported"
        :webLlmLoadedId="webLlm.loadedModelId.value"
        :webLlmLoadingId="webLlm.loadingModelId.value"
        :webLlmLoadProgress="webLlm.loadProgress.value"
        :webLlmLoadText="webLlm.loadStatusText.value"
        :webLlmLoadError="webLlm.loadError.value"
        :webLlmCachedIds="webLlm.cachedModelIds.value"
        :followUpSuggestions="followUpSuggestions"
        :isLoadingFollowUp="isLoadingFollowUp"
        :showFollowUp="showFollowUp"
        :supportsVision="supportsVision"
        :uploadedImages="uploadedImages"
        :uploadedDocuments="uploadedDocuments"
        :isParsingDocs="isParsingDocs"
        :isDesktopConfigVisible="showSettingsDrawer"
        :isSidebarVisible="showSidebar"
        :composerMode="composerMode"
        :chatImageSize="chatImageSize"
        v-model:autoToolsEnabled="autoToolsEnabled"
        v-model:webSearchEnabled="webSearchEnabled"
        :isVoiceRecording="isVoiceRecording"
        :isVoiceTranscribing="isVoiceTranscribing"
        :speakingMessageIndex="speakingMessageIndex"
        :ttsLoadingIndex="ttsLoadingIndex"
        @toggle-sidebar="handleToggleSidebar"
        @create-new="handleCreateNewSession"
        @select-model="handleSelectModel"
        @refresh-models="loadAvailableModels"
        @refresh-local="handleRefreshLocal"
        @pull-ollama="handlePullOllama"
        @cancel-pull-ollama="cancelPullOllamaModel"
        @delete-ollama="handleDeleteOllama"
        @open-local-config="apiStore.openSettingsModal('local')"
        @open-cloud-config="apiStore.openSettingsModal('cloud')"
        @open-model-manager="apiStore.openSettingsModal('models')"
        @check-webllm-cache="handleCheckWebLlmCache"
        @load-webllm="handleLoadWebLlm"
        @delete-webllm-cache="handleDeleteWebLlmCache"
        @open-settings="handleOpenSettings"
        @update:userInput="userInput = $event"
        @update:composerMode="composerMode = $event"
        @update:chatImageSize="chatImageSize = $event"
        @send="handleSendMessage"
        @clear="handleClearConversation"
        @optimize="handleOptimize"
        @stop="stopGeneration"
        @select-question="handleSelectQuestion"
        @refresh-topics="handleRefreshTopics"
        @scroll="handleScroll"
        @select-follow-up="handleSelectFollowUp"
        @refresh-follow-up="handleRefreshFollowUp"
        @upload-images="handleUploadImages"
        @remove-image="handleRemoveImage"
        @upload-documents="handleUploadDocuments"
        @remove-document="handleRemoveDocument"
        @regenerate="handleRegenerate"
        @switch-free-model="handleSwitchFreeModel"
        @toggle-voice-input="toggleVoiceInput"
        @speak-message="handleSpeakMessage"
        @open-in-canvas="handleOpenInCanvas"
      />
    </div>

    <!-- 右侧抽屉：系统配置与参数设置 -->
    <el-drawer
      v-model="showSettingsDrawer"
      title="模型与采样参数"
      :with-header="false"
      direction="rtl"
      size="380px"
      append-to-body
      :destroy-on-close="false"
      class="mf-config-drawer"
    >
      <ConfigPanel
        v-model:modelName="modelName"
        :activeProvider="activeProvider"
        v-model:systemPrompt="systemPrompt"
        v-model:temperature="temperature"
        v-model:maxTokens="maxTokens"
        v-model:topP="topP"
        v-model:topK="topK"
        v-model:frequencyPenalty="frequencyPenalty"
        v-model:presencePenalty="presencePenalty"
        v-model:reasoningEffort="reasoningEffort"
        @reset-defaults="handleResetSamplingDefaults"
        @close="showSettingsDrawer = false"
      />
    </el-drawer>

    <!-- 关键词转换模态框 -->
    <TransformModal
      v-if="showTransformModal"
      :userInput="userInput"
      :selectedMode="selectedTransformMode"
      :transformResult="transformResult"
      :isTransforming="isTransforming"
      @close="closeTransformModal"
      @transform="performTransform"
      @apply="handleApplyTransform"
      @update:selectedMode="selectedTransformMode = $event"
      @update:transformResult="updateTransformResult"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { ElMessageBox, ElMessage } from 'element-plus';
import ConfigPanel from './deepseek/ConfigPanel.vue';
import ChatPanel from './deepseek/ChatPanel.vue';
import SessionSidebar from './deepseek/SessionSidebar.vue';
import TransformModal from './deepseek/modals/TransformModal.vue';
import { useDeepseekApi, type GeneratedImageArtifact } from '@/composables/useDeepseekApi';
import { useApiStore } from '@/stores/api';
import { DEFAULT_FREE_IMAGE_MODEL, pickPreferredImageModel, type SiliconFlowModel } from '@/services/siliconFlowClient';
import { imageService, ImageSize } from '@/services/imageService';
import { aiGateway } from '@/core/ai/gateway';
import { useSessionHistory } from '@/composables/useSessionHistory';
import { transcribeAudioLocal } from '@/services/hfLocalAi';
import { usePromptStore } from '@/stores/prompt';
import { useHotTopics } from '@/composables/useHotTopics';
import { useScroll } from '@/composables/useScroll';
import { useTransform } from '@/composables/useTransform';
import { useFollowUpSuggestions } from '@/composables/useFollowUpSuggestions';
import { isHybridThinkingModel, isReasoningModel, isCloudModelFree, getModelConfig, isChatOrLLMModel, inferLocalModelType, supportsVision as checkSupportsVision, type ChatProvider, type ReasoningEffort } from '@/constants/modelConfig';
import { useLocalModels } from '@/services/localModelService';
import { useWebLlm } from '@/services/webLlmService';
import { workspaceStorage } from '@/core/storage/repository';
import { DEFAULT_PROJECT_ID } from '@/core/storage/db';
import { parseDocumentFile, type ParsedDocumentAttachment } from '@/utils/documentParser';
import { formatMessageForCopy } from '@/utils/markdown';

// 图片上传接口
interface UploadedImage {
  file: File;
  preview: string;
  base64?: string;
}

// 定义属性
const props = defineProps({
  initialPrompt: {
    type: String,
    default: ''
  }
});

// 基本设置
const SIDEBAR_PREF_KEY = 'magicforge_chat_sidebar_open';
const showSidebar = ref(false);
const mobileSidebarOpen = ref(false);
const handleToggleSidebar = () => {
  if (typeof window !== 'undefined' && window.innerWidth < 1280) {
    mobileSidebarOpen.value = !mobileSidebarOpen.value;
  } else {
    showSidebar.value = !showSidebar.value;
    localStorage.setItem(SIDEBAR_PREF_KEY, showSidebar.value ? '1' : '0');
  }
};
const handleCollapseSidebar = () => {
  showSidebar.value = false;
  localStorage.setItem(SIDEBAR_PREF_KEY, '0');
};
const userInput = ref("");
const streaming = ref(true);
const temperature = ref(0.7);
const maxTokens = ref(2000);
const topP = ref(0.9);
// SiliconFlow uses -1 to disable top_k. Zero is invalid and causes a 400 response.
const topK = ref(-1);
const frequencyPenalty = ref(0);
const presencePenalty = ref(0);
const storedEffort = localStorage.getItem('magicforge_reasoning_effort');
const reasoningEffort = ref<ReasoningEffort>(
  storedEffort === 'low' || storedEffort === 'high' ? storedEffort : 'medium'
);
watch(reasoningEffort, (val) => {
  localStorage.setItem('magicforge_reasoning_effort', val);
});
const systemPrompt = ref(localStorage.getItem('systemPrompt') || '');
// Remove legacy auto-persisted presets so ordinary conversations return to the clean default style.
const LEGACY_SYSTEM_PROMPTS = new Set([
  '仅输出合法 JSON，不要使用 Markdown，也不要补充解释。',
  '你是一个知识渊博、亲切且专业的 AI 助手，请条理清晰地回答用户的问题。',
]);
if (LEGACY_SYSTEM_PROMPTS.has(systemPrompt.value.trim())) {
  systemPrompt.value = '';
  localStorage.removeItem('systemPrompt');
}
watch(systemPrompt, (newVal) => {
  localStorage.setItem('systemPrompt', newVal || '');
});
const apiStore = useApiStore();
const router = useRouter();
const { modelName, activeProvider, ollamaUrl, lmStudioUrl } = storeToRefs(apiStore);
const {
  ollamaStatus,
  ollamaModels,
  ollamaError,
  lmStudioStatus,
  lmStudioModels,
  lmStudioError,
  pullState,
  refreshAllLocal,
  startPullOllamaModel,
  cancelPullOllamaModel,
  removeOllamaModel,
} = useLocalModels();
const webLlm = useWebLlm();

const availableModels = ref<SiliconFlowModel[]>([]);
const preferredImageModel = ref<string>('');
const composerMode = ref<'chat' | 'image'>('chat');
const chatImageSize = ref<string>(ImageSize.Square);
const autoToolsEnabled = ref(localStorage.getItem('magicforge_auto_tools') !== '0');
watch(autoToolsEnabled, (val) => {
  localStorage.setItem('magicforge_auto_tools', val ? '1' : '0');
});
const webSearchEnabled = ref(localStorage.getItem('magicforge_web_search') !== '0');
watch(webSearchEnabled, (val) => {
  localStorage.setItem('magicforge_web_search', val ? '1' : '0');
});
const thinkingEnabled = ref(localStorage.getItem('magicforge_thinking_enabled') !== '0');
watch(thinkingEnabled, (val) => {
  localStorage.setItem('magicforge_thinking_enabled', val ? '1' : '0');
});
const isLoadingModels = ref(false);
const modelLoadError = ref('');

let skipModelWatchToast = false;
watch(modelName, (newModel) => {
  if (skipModelWatchToast) {
    skipModelWatchToast = false;
    return;
  }
  if (newModel && activeProvider.value === 'cloud') {
    apiStore.setModelName(newModel);
    const config = getModelConfig(newModel);
    const name = config ? config.name : newModel;
    ElMessage.success({
      message: `已切换至 ${name}`,
      duration: 2000,
      plain: true
    });
  }
});

const handleSelectModel = ({ modelId, provider }: { modelId: string; provider: ChatProvider }) => {
  skipModelWatchToast = true;
  apiStore.selectChatModel(modelId, provider);
  const providerLabel =
    provider === 'ollama' ? 'Ollama 本地' :
    provider === 'lmstudio' ? 'LM Studio 本地' :
    provider === 'webllm' ? '浏览器离线 WebGPU' :
    '云端';
  const displayName =
    provider === 'webllm'
      ? (webLlm.models.find((m) => m.id === modelId)?.name || modelId)
      : (getModelConfig(modelId)?.name || modelId);
  ElMessage.success({
    message: `已切换至 ${displayName}（${providerLabel}）`,
    duration: 2200,
    plain: true
  });
  if (provider === 'webllm' && webLlm.loadedModelId.value !== modelId) {
    void handleLoadWebLlm(modelId);
  }
};

const handleRefreshLocal = () => {
  void refreshAllLocal(ollamaUrl.value, lmStudioUrl.value);
};

const handlePullOllama = async (name: string) => {
  const ok = await startPullOllamaModel(ollamaUrl.value, name);
  if (ok) {
    ElMessage.success(`Ollama 模型 ${name} 下载完成，可直接选用`);
  }
};

const handleDeleteOllama = async (name: string) => {
  try {
    await ElMessageBox.confirm(
      `确定从本机 Ollama 删除模型 "${name}"？删除后如需使用需重新拉取。`,
      '删除本地模型',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    );
    await removeOllamaModel(ollamaUrl.value, name);
    ElMessage.success(`已删除本地模型 ${name}`);
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      ElMessage.error(err instanceof Error ? err.message : '删除失败');
    }
  }
};

const handleCheckWebLlmCache = () => {
  void webLlm.refreshCachedModels();
};

const handleLoadWebLlm = async (modelId: string) => {
  if (!webLlm.webGpuSupported) {
    ElMessage.warning('当前浏览器不支持 WebGPU，请使用最新版 Chrome 或 Edge');
    return;
  }
  const ok = await webLlm.loadModel(modelId);
  if (ok) {
    const name = webLlm.models.find((m) => m.id === modelId)?.name || modelId;
    ElMessage.success(`离线模型 ${name} 已加载就绪，可零网络直接对话`);
  } else if (webLlm.loadError.value) {
    ElMessage.error(webLlm.loadError.value);
  }
};

const handleDeleteWebLlmCache = async (modelId: string) => {
  try {
    await ElMessageBox.confirm(
      `确定清除浏览器中缓存的离线模型权重 "${modelId}"？`,
      '清除离线缓存',
      { confirmButtonText: '清除', cancelButtonText: '取消', type: 'warning' }
    );
    await webLlm.deleteCachedModel(modelId);
    ElMessage.success('已清除离线模型缓存');
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      ElMessage.error(err instanceof Error ? err.message : '清除失败');
    }
  }
};
const isSending = ref(false);
const showSettingsDrawer = ref(false);

// 使用会话历史 Composable
const {
  sessions,
  currentSessionId,
  isHydrated,
  startNewSession,
  deleteSession,
  clearAllSessions,
  renameSession,
  togglePinSession,
  generateSessionTitle,
  updateCurrentSession,
  switchSession
} = useSessionHistory();

const handleRenameSession = (sessionId: string, title: string) => {
  renameSession(sessionId, title, 'user');
};

const handleTogglePinSession = (sessionId: string) => {
  togglePinSession(sessionId);
};

const maybeSummarizeCurrentTitle = (userPromptText: string) => {
  const session = sessions.value.find((s) => s.id === currentSessionId.value);
  if (!session) return;
  if (session.titleSource === 'ai' || session.titleSource === 'user') return;
  const lastMessage = conversationHistory[conversationHistory.length - 1];
  if (!lastMessage || lastMessage.role !== 'assistant' || lastMessage.isError || !lastMessage.content?.trim()) return;
  void generateSessionTitle(session.id, {
    userText: userPromptText,
    assistantText: lastMessage.content,
    model: modelName.value,
    provider: activeProvider.value,
    apiKey: apiKey.value,
    apiUrl: apiUrl.value,
  });
};

// 按有无历史记录智能控制侧栏展开/收起（不覆盖用户手动偏好）
watch(
  [isHydrated, () => sessions.value.length],
  ([hydrated, len], oldVal) => {
    if (!hydrated) return;
    const wasHydrated = oldVal?.[0] ?? false;
    const prevLen = oldVal?.[1] ?? 0;
    if (len === 0) {
      showSidebar.value = false;
      return;
    }
    if (!wasHydrated || prevLen === 0) {
      if (localStorage.getItem(SIDEBAR_PREF_KEY) !== '0') {
        showSidebar.value = true;
      }
    }
  },
  { immediate: true }
);

// 判断当前模型是否支持思考过程
const showReasoningTab = computed(() => isReasoningModel(modelName.value));

// 判断当前模型是否支持动态开关思考（混合思考模型如 Qwen3 / DeepSeek-V3.1 / GLM-4.5 / Seed-OSS）
const canToggleThinking = computed(
  () => activeProvider.value === 'cloud' && isHybridThinkingModel(modelName.value),
);

// 当前请求是否真正处于深度思考激活状态
const isThinkingActive = computed(
  () => showReasoningTab.value && (canToggleThinking.value ? thinkingEnabled.value : true),
);

// 判断当前模型是否支持视觉输入
const supportsVision = computed(() => {
  if (activeProvider.value === 'webllm') return false;
  return checkSupportsVision(modelName.value);
});

// 上传的图片列表
const uploadedImages = ref<UploadedImage[]>([]);
// 上传的文档列表（纯前端浏览器解析）
const uploadedDocuments = ref<ParsedDocumentAttachment[]>([]);
const isParsingDocs = ref(false);

// 获取提示词store
const promptStore = usePromptStore();

// 使用API Hooks
const {
  apiKey,
  apiUrl,
  isProcessing,
  error,
  conversationHistory,
  reasoningContent,
  isThinking,
  sendChatMessage,
  streamChatMessage,
  stopGeneration,
  clearHistory
} = useDeepseekApi();

let modelLoadSeq = 0;

const loadPreferredMediaImageModel = async () => {
  const mediaKey = apiStore.mediaApiKey.trim();
  const mediaUrl = apiStore.mediaApiUrl;
  if (!mediaKey) {
    preferredImageModel.value = '';
    return;
  }
  try {
    const models = await aiGateway.listCloudModels({
      apiUrl: mediaUrl,
      apiKey: mediaKey,
      subType: 'text-to-image',
    });
    let resolved = pickPreferredImageModel(models);
    if (!resolved && mediaUrl.toLowerCase().includes('siliconflow')) {
      resolved = DEFAULT_FREE_IMAGE_MODEL;
    }
    preferredImageModel.value = resolved;
  } catch {
    if (mediaUrl.toLowerCase().includes('siliconflow')) {
      preferredImageModel.value = DEFAULT_FREE_IMAGE_MODEL;
    }
  }
};

const loadAvailableModels = async () => {
  const seq = ++modelLoadSeq;
  if (!apiKey.value.trim()) {
    availableModels.value = [];
    modelLoadError.value = `请先填写 ${apiStore.activeCloudPreset.name} API Key。`;
    void loadPreferredMediaImageModel();
    return;
  }

  isLoadingModels.value = true;
  modelLoadError.value = '';
  try {
    const models = await aiGateway.listCloudModels({ apiUrl: apiUrl.value, apiKey: apiKey.value });
    if (seq !== modelLoadSeq) return;
    if (apiStore.activeCloudProviderId === apiStore.mediaCloudProviderId) {
      let resolvedImageModel = pickPreferredImageModel(models);
      if (!resolvedImageModel && apiStore.mediaApiUrl.toLowerCase().includes('siliconflow')) {
        resolvedImageModel = DEFAULT_FREE_IMAGE_MODEL;
      }
      preferredImageModel.value = resolvedImageModel;
    } else {
      void loadPreferredMediaImageModel();
    }
    const chatModels = models
      .filter((model) => isChatOrLLMModel(model.id))
      .sort((a, b) => a.id.localeCompare(b.id));
    availableModels.value = chatModels;
    apiStore.setCloudModelCache(apiStore.activeCloudProviderId, models);

    if (activeProvider.value === 'cloud' && !chatModels.some((model) => model.id === modelName.value)) {
      const slotChat = apiStore.defaultSlots.chat;
      const configuredDefault = import.meta.env.VITE_DEEPSEEK_MODEL;
      const nextModel =
        (slotChat ? chatModels.find((model) => model.id === slotChat) : undefined) ||
        chatModels.find((model) => model.id === configuredDefault) ||
        chatModels[0];
      if (nextModel) apiStore.setModelName(nextModel.id);
    }
  } catch (err) {
    if (seq !== modelLoadSeq) return;
    availableModels.value = [];
    modelLoadError.value = err instanceof Error ? err.message : '无法获取模型列表。';
    console.warn('Unable to load the authorized model list.', err);
  } finally {
    if (seq === modelLoadSeq) {
      isLoadingModels.value = false;
    }
  }
};

watch([apiKey, apiUrl, () => apiStore.activeCloudProviderId, () => apiStore.mediaApiKey, () => apiStore.mediaCloudProviderId], () => {
  void loadAvailableModels();
});

let isSwitchingSession = false;
let isSessionDirty = false;
let persistDebounceTimer: number | null = null;

const flushPersistSession = () => {
  const hadPending = isSessionDirty || persistDebounceTimer !== null;
  if (persistDebounceTimer !== null) {
    window.clearTimeout(persistDebounceTimer);
    persistDebounceTimer = null;
  }
  isSessionDirty = false;
  if (hadPending && !isSwitchingSession && conversationHistory.length > 0) {
    updateCurrentSession(conversationHistory, modelName.value);
  }
};

const applySessionMessages = (messages: typeof conversationHistory) => {
  if (persistDebounceTimer !== null) {
    window.clearTimeout(persistDebounceTimer);
    persistDebounceTimer = null;
  }
  isSessionDirty = false;
  isSwitchingSession = true;
  conversationHistory.splice(0, conversationHistory.length, ...messages);
  nextTick(() => {
    isSwitchingSession = false;
  });
};

const resetActiveTurnState = () => {
  flushPersistSession();
  stopGeneration();
  isSending.value = false;
  reasoningContent.value = '';
  error.value = '';
  clearSuggestions();
};

// IndexedDB 异步加载完成后，将当前会话历史恢复至 conversationHistory
watch(isHydrated, (hydrated) => {
  if (!hydrated || conversationHistory.length > 0) return;
  const current = sessions.value.find(s => s.id === currentSessionId.value);
  if (current && current.messages.length > 0) {
    applySessionMessages(current.messages);
  }
}, { immediate: true });

// 防抖回写到 SessionHistory / IndexedDB（避免流式每个 token 都触发全量写库）
watch(conversationHistory, (newMsgs) => {
  if (isSwitchingSession || newMsgs.length === 0) return;
  isSessionDirty = true;
  if (isProcessing.value) {
    if (persistDebounceTimer !== null) return;
    persistDebounceTimer = window.setTimeout(() => {
      persistDebounceTimer = null;
      isSessionDirty = false;
      if (!isSwitchingSession && conversationHistory.length > 0) {
        updateCurrentSession(conversationHistory, modelName.value);
      }
    }, 600);
    return;
  }
  flushPersistSession();
}, { deep: true });

watch(isProcessing, (running, prev) => {
  if (prev && !running) {
    flushPersistSession();
  }
});

const handleCloudSyncedRefresh = () => {
  if (isProcessing.value || isSending.value) return;
  const current = sessions.value.find((s) => s.id === currentSessionId.value);
  if (current && current.messages.length > 0) {
    applySessionMessages(current.messages);
  }
};

onMounted(() => {
  window.addEventListener('magicforge:cloud-synced', handleCloudSyncedRefresh);
});

// 切换选中的历史会话
const handleSelectSession = (sessionId: string) => {
  if (sessionId === currentSessionId.value) return;
  resetActiveTurnState();
  const s = switchSession(sessionId);
  if (s) {
    applySessionMessages(s.messages);
  }
};

// 新建对话（仅进入干净草稿态，首条消息发送后才创建历史记录）
const handleCreateNewSession = () => {
  resetActiveTurnState();
  startNewSession();
  applySessionMessages([]);
};

// 删除单个会话
const handleDeleteSession = (sessionId: string) => {
  const isDeletingCurrent = currentSessionId.value === sessionId;
  if (isDeletingCurrent) {
    resetActiveTurnState();
  }
  deleteSession(sessionId);
  if (isDeletingCurrent) {
    applySessionMessages([]);
  }
};

// 清空所有历史会话
const handleClearAllSessions = () => {
  ElMessageBox.confirm(
    '此操作将永久清空所有历史对话记录，不可恢复。',
    '清空全部历史会话',
    {
      confirmButtonText: '确定清空',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    resetActiveTurnState();
    clearAllSessions();
    applySessionMessages([]);
  }).catch(() => {});
};

// 使用 Composables
const { hotTopics, isLoading: isLoadingTopics, fetchHotTopics, refreshHotTopics } = useHotTopics();
const { shouldAutoScroll, handleScroll: handleScrollEvent, scrollToBottom, resetAutoScroll } = useScroll();
const {
  showTransformModal,
  isTransforming,
  transformResult,
  selectedTransformMode,
  performTransform: performTransformInternal,
  applyTransform,
  updateTransformResult,
  openTransformModal,
  closeTransformModal
} = useTransform();

// 后续问题推荐
const {
  suggestions: followUpSuggestions,
  isLoading: isLoadingFollowUp,
  generateSuggestions,
  refreshSuggestions,
  clearSuggestions
} = useFollowUpSuggestions();

// 是否显示后续问题推荐
const showFollowUp = computed(() => {
  return conversationHistory.length > 0 
    && !isProcessing.value 
    && !isThinking.value 
    && followUpSuggestions.value.length > 0;
});

// 引用
const chatPanelRef = ref<InstanceType<typeof ChatPanel> | null>(null);

// 在组件挂载时初始化数据
onMounted(() => {
  // 确保初始状态下滚动到底部
  nextTick(() => {
    scrollToBottomHelper(true);
  });

  // 获取热搜话题与静默探测本机模型服务（Ollama / LM Studio）
  fetchHotTopics();
  void loadAvailableModels();
  void refreshAllLocal(ollamaUrl.value, lmStudioUrl.value);

  // 只有当prompt库中有提示词时才设置输入内容
  if (promptStore.promptText) {
    userInput.value = promptStore.promptText;
    promptStore.clearPromptText();
  } else if (props.initialPrompt) {
    userInput.value = props.initialPrompt;
  }
});

// 监听对话历史和思维内容变化
watch([conversationHistory, reasoningContent], async () => {
  await nextTick();

  // 只有在用户没有手动滚动离开底部时才自动滚动
  if (shouldAutoScroll.value) {
    scrollToBottomHelper(false);
  }
}, { deep: true });

/**
 * 滚动到底部辅助函数
 */
const scrollToBottomHelper = (forceScroll = false) => {
  if (!chatPanelRef.value) return;

  const container = chatPanelRef.value.chatContainerRef ?? null;
  scrollToBottom(container, forceScroll);
};

/**
 * 处理滚动事件
 */
const handleScroll = (event: Event) => {
  handleScrollEvent(event);
};

const handleOpenSettings = () => {
  showSettingsDrawer.value = !showSettingsDrawer.value;
};

const handleResetSamplingDefaults = () => {
  temperature.value = 0.7;
  maxTokens.value = 2000;
  topP.value = 0.9;
  topK.value = -1;
  frequencyPenalty.value = 0;
  presencePenalty.value = 0;
  reasoningEffort.value = 'medium';
};


/**
 * 刷新热门话题（使用 AI 生成）
 */
const handleRefreshTopics = () => {
  refreshHotTopics(apiKey.value, modelName.value);
};

/**
 * 设置示例问题
 */
const handleSelectQuestion = (question: string) => {
  userInput.value = question;
  nextTick(() => {
    const inputElement = document.getElementById('message-input');
    if (inputElement) {
      inputElement.focus();
    }
  });
};

/**
 * 清空对话确认
 */
const handleClearConversation = () => {
  if (conversationHistory.length === 0) {
    ElMessage({
      type: 'info',
      message: '当前没有对话记录'
    });
    return;
  }

  ElMessageBox.confirm(
    '此操作将删除所有对话历史、思维过程和输入内容，且不可撤销。',
    '清空所有对话',
    {
      confirmButtonText: '确定清空',
      cancelButtonText: '取消',
      type: 'warning',
      dangerouslyUseHTMLString: false
    }
  )
    .then(() => {
      // 使用 composable 提供的 clearHistory 方法
      clearHistory();
      if (currentSessionId.value) {
        deleteSession(currentSessionId.value);
      }
      
      // 重置其他状态
      showTransformModal.value = false;
      isSending.value = false;
      userInput.value = '';
      
      // 清空后续问题推荐
      clearSuggestions();

      ElMessage({
        type: 'success',
        message: '对话已清空'
      });
    })
    .catch(() => {
      ElMessage({
        type: 'info',
        message: '已取消清空操作'
      });
    });
};

/**
 * 执行关键词转换
 */
const performTransform = async () => {
  await performTransformInternal(
    userInput.value,
    apiKey.value,
    modelName.value
  );
};

/**
 * 应用转换结果
 */
const handleApplyTransform = () => {
  const text = applyTransform();
  if (text) {
    userInput.value = text;
    nextTick(() => {
      const inputElement = document.getElementById('message-input');
      if (inputElement) {
        inputElement.focus();
      }
    });
  }
};

/**
 * 打开优化模态框
 */
const handleOptimize = () => {
  openTransformModal();
};

/**
 * 选择后续问题
 */
const handleSelectFollowUp = (question: string) => {
  const cleaned = question.trim();
  if (!cleaned || isProcessing.value || isSending.value) return;
  if (composerMode.value === 'image') {
    composerMode.value = 'chat';
  }
  clearSuggestions();
  userInput.value = cleaned;
  void handleSendMessage();
};

/**
 * 刷新后续问题推荐
 */
const handleRefreshFollowUp = () => {
  if (activeProvider.value !== 'cloud' || !apiKey.value.trim()) return;
  refreshSuggestions(apiKey.value, modelName.value);
};

/**
 * 处理图片上传
 */
const handleUploadImages = async (files: File[]) => {
  for (const file of files) {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      ElMessage.warning(`${file.name} 不是有效的图片文件`);
      continue;
    }

    // 检查文件大小 (限制 10MB)
    if (file.size > 10 * 1024 * 1024) {
      ElMessage.warning(`${file.name} 超过 10MB 大小限制`);
      continue;
    }

    // 创建预览 URL
    const preview = URL.createObjectURL(file);

    // 转换为 base64
    const base64 = await fileToBase64(file);

    uploadedImages.value.push({
      file,
      preview,
      base64
    });
  }

  // 限制最多 4 张图片
  if (uploadedImages.value.length > 4) {
    const discarded = uploadedImages.value.slice(0, uploadedImages.value.length - 4);
    discarded.forEach(img => {
      if (img.preview) URL.revokeObjectURL(img.preview);
    });
    uploadedImages.value = uploadedImages.value.slice(-4);
    ElMessage.info('最多支持 4 张图片');
  }
};

/**
 * 移除上传的图片
 */
const handleRemoveImage = (index: number) => {
  const removed = uploadedImages.value.splice(index, 1);
  // 释放预览 URL
  if (removed[0]?.preview) {
    URL.revokeObjectURL(removed[0].preview);
  }
};

const handleUploadDocuments = async (files: File[]) => {
  if (files.length === 0) return;
  const remainingSlots = 4 - uploadedDocuments.value.length;
  if (remainingSlots <= 0) {
    ElMessage.warning('最多同时附加 4 个文档');
    return;
  }
  const batch = files.slice(0, remainingSlots);
  if (files.length > remainingSlots) {
    ElMessage.info(`最多支持 4 个文档，已截取前 ${remainingSlots} 个`);
  }

  isParsingDocs.value = true;
  try {
    for (const file of batch) {
      try {
        const parsed = await parseDocumentFile(file);
        uploadedDocuments.value.push(parsed);
      } catch (err) {
        const message = err instanceof Error ? err.message : `解析「${file.name}」失败`;
        ElMessage.warning(message);
      }
    }
  } finally {
    isParsingDocs.value = false;
  }
};

const handleRemoveDocument = (index: number) => {
  uploadedDocuments.value.splice(index, 1);
};

/**
 * 将文件转换为 base64
 */
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 移除 data:image/xxx;base64, 前缀
      const commaIndex = result.indexOf(',');
      const base64 = commaIndex >= 0 ? result.substring(commaIndex + 1) : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * 清空上传的图片
 */
const clearUploadedImages = () => {
  uploadedImages.value.forEach(img => {
    if (img.preview) {
      URL.revokeObjectURL(img.preview);
    }
  });
  uploadedImages.value = [];
};

/**
 * 发送消息
 */
const handleSendMessage = async () => {
  if (isSending.value) {
    return;
  }

  isSending.value = true;

  try {
    const rawInput = userInput.value.trim();
    const hasDocs = composerMode.value === 'chat' && uploadedDocuments.value.length > 0;
    const hasImages = composerMode.value === 'chat' && uploadedImages.value.length > 0;
    if (!rawInput && !hasDocs && !hasImages) {
      return;
    }

    if (composerMode.value === 'image') {
      if (!apiStore.mediaApiKey.trim()) {
        ElMessage.warning('对话内画图需要配置媒体厂商 API Key（推荐 SiliconFlow）');
        apiStore.openSettingsModal('cloud');
        return;
      }
      if (!preferredImageModel.value.trim()) {
        await loadPreferredMediaImageModel();
      }
    } else if (activeProvider.value === 'cloud' && !apiKey.value.trim()) {
      ElMessage.warning('请先配置云端 API Key，或在模型选择器中切换至「本地服务 / 浏览器离线」免费对话');
      apiStore.openSettingsModal('cloud');
      return;
    } else if (activeProvider.value === 'webllm' && !webLlm.webGpuSupported) {
      ElMessage.error('当前浏览器不支持 WebGPU，请切换至云端或本地服务模型');
      return;
    }

    if (composerMode.value === 'chat' && hasImages && !supportsVision.value) {
      const visionSlot = apiStore.defaultSlots.vision;
      if (
        activeProvider.value === 'cloud' &&
        visionSlot &&
        availableModels.value.some((m) => m.id === visionSlot)
      ) {
        modelName.value = visionSlot;
        ElMessage.success(`已自动切换至默认视觉模型：${visionSlot}`);
      } else {
        ElMessage.warning('已附加图片，但当前模型不支持识图，请先在右下角切换至带「视觉」标识的模型');
        return;
      }
    }

    if (composerMode.value === 'chat' && !modelName.value.trim()) {
      ElMessage.warning('请先在顶部模型选择器中选择一个模型');
      return;
    }

    if (composerMode.value === 'image' && !preferredImageModel.value.trim()) {
      ElMessage.warning('当前 API Key 下未检测到可用的图像生成模型');
      return;
    }

    const input = rawInput || (
      hasImages && hasDocs
        ? '请结合我上传的图片和文档内容进行分析'
        : hasImages
          ? '请描述并分析我上传的图片内容'
          : '请阅读并总结我上传的文档内容'
    );
    const docsPayload = hasDocs ? [...uploadedDocuments.value] : undefined;

    // 清除旧的思维内容
    reasoningContent.value = "";

    // 清空输入框
    userInput.value = "";

    // 重置自动滚动状态，确保新消息时滚动到底部
    resetAutoScroll();

    // 自动滚动到最新内容
    await nextTick();
    scrollToBottomHelper(true);

    // 对话内三合一：画图模式直接生成图像卡片
    if (composerMode.value === 'image') {
      conversationHistory.push({
        role: 'user',
        content: `🎨 生成图像：${input}`,
      });
      const assistantIndex = conversationHistory.length;
      conversationHistory.push({
        role: 'assistant',
        content: '',
        isGeneratingImage: true,
        pendingImagePrompt: input,
        pendingImageSize: chatImageSize.value,
      });

      await nextTick();
      scrollToBottomHelper(true);

      const targetModel = preferredImageModel.value.trim();
      try {
        const res = await imageService.generateImage({
          model: targetModel,
          prompt: input,
          image_size: chatImageSize.value,
          batch_size: 1,
          num_inference_steps: 25,
          guidance_scale: 7.5,
        });
        const url = res.images?.[0]?.url || '';
        const artifact: GeneratedImageArtifact = {
          url,
          prompt: input,
          model: targetModel,
          seed: res.seed ?? null,
          imageSize: chatImageSize.value,
        };
        conversationHistory[assistantIndex].isGeneratingImage = false;
        conversationHistory[assistantIndex].generatedImage = artifact;
        conversationHistory[assistantIndex].generatedImages = [artifact];
      } catch (imgErr: any) {
        const msg = String(imgErr?.message || '');
        conversationHistory[assistantIndex].isGeneratingImage = false;
        conversationHistory[assistantIndex].isError = true;
        conversationHistory[assistantIndex].error = msg || '图像生成失败';
        ElMessage.error(msg || '图像生成失败');
      }

      await nextTick();
      scrollToBottomHelper(true);
      return;
    }

    // 根据是否流式处理选择不同的发送方法
    if (streaming.value) {
      isThinking.value = true;
      const originalInput = input;

      // 准备图片数据
      const images = uploadedImages.value
        .filter(img => img.base64)
        .map(img => ({
          base64: img.base64!,
          mimeType: img.file.type || 'image/jpeg'
        }));

      // 图片预览 URL 列表
      const imageUrls = uploadedImages.value.map(img => img.preview);

      await streamChatMessage(input, {
        onContent: () => {
          nextTick(() => {
            scrollToBottomHelper();
          });
        },
        onReasoning: () => {
          // 思维内容更新
        },
        onError: (error: any) => {
          console.error("流式请求出错:", error);
        },
        onComplete: () => {
          isThinking.value = false;
          maybeSummarizeCurrentTitle(originalInput);
          // 生成后续问题推荐（仅云端有 Key 时触发）
          const lastMessage = conversationHistory[conversationHistory.length - 1];
          if (activeProvider.value === 'cloud' && apiKey.value.trim() && lastMessage && lastMessage.role === 'assistant') {
            generateSuggestions(
              originalInput,
              lastMessage.content,
              apiKey.value,
              modelName.value
            );
          }
        }
      }, {
        temperature: temperature.value,
        maxTokens: maxTokens.value,
        model: modelName.value,
        systemPrompt: systemPrompt.value,
        topP: topP.value,
        topK: topK.value,
        frequencyPenalty: frequencyPenalty.value,
        presencePenalty: presencePenalty.value,
        reasoningEffort: reasoningEffort.value,
        images: images.length > 0 ? images : undefined,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        documents: docsPayload,
        enableTools: autoToolsEnabled.value,
        enableWebSearch: webSearchEnabled.value,
        enableThinking: canToggleThinking.value ? thinkingEnabled.value : undefined,
        preferredImageModel: apiStore.activeCloudProviderId === apiStore.mediaCloudProviderId ? preferredImageModel.value : '',
        defaultImageSize: chatImageSize.value
      });

      // 清空上传的图片与文档
      uploadedImages.value = [];
      uploadedDocuments.value = [];
    } else {
      // 准备图片数据
      const images = uploadedImages.value
        .filter(img => img.base64)
        .map(img => ({
          base64: img.base64!,
          mimeType: img.file.type || 'image/jpeg'
        }));

      // 图片预览 URL 列表
      const imageUrls = uploadedImages.value.map(img => img.preview);

      await sendChatMessage(input, {
        temperature: temperature.value,
        maxTokens: maxTokens.value,
        model: modelName.value,
        systemPrompt: systemPrompt.value,
        topP: topP.value,
        topK: topK.value,
        frequencyPenalty: frequencyPenalty.value,
        presencePenalty: presencePenalty.value,
        reasoningEffort: reasoningEffort.value,
        images: images.length > 0 ? images : undefined,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        documents: docsPayload,
        enableTools: autoToolsEnabled.value,
        enableWebSearch: webSearchEnabled.value,
        enableThinking: canToggleThinking.value ? thinkingEnabled.value : undefined,
        preferredImageModel: apiStore.activeCloudProviderId === apiStore.mediaCloudProviderId ? preferredImageModel.value : '',
        defaultImageSize: chatImageSize.value
      });

      // 清空上传的图片与文档
      uploadedImages.value = [];
      uploadedDocuments.value = [];

      // 非流式模式也生成后续问题与标题总结
      maybeSummarizeCurrentTitle(input);
      const lastMessage = conversationHistory[conversationHistory.length - 1];
      if (activeProvider.value === 'cloud' && apiKey.value.trim() && lastMessage && lastMessage.role === 'assistant') {
        generateSuggestions(
          input,
          lastMessage.content,
          apiKey.value,
          modelName.value
        );
      }
    }

    await nextTick();
    scrollToBottomHelper();
  } catch (err) {
    console.error("发送消息时出错:", err);
  } finally {
    isSending.value = false;
  }
};

/**
 * 重新生成最近一次回答
 */
const handleRegenerate = async () => {
  if (isSending.value || isProcessing.value) return;
  if (conversationHistory.length < 2) return;

  const lastIndex = conversationHistory.length - 1;
  if (conversationHistory[lastIndex].role !== 'assistant') return;

  const userMsgIndex = lastIndex - 1;
  if (userMsgIndex < 0 || conversationHistory[userMsgIndex].role !== 'user') return;

  const lastUserPrompt = conversationHistory[userMsgIndex].content.replace(/^🎨\s*生成图像[：:]\s*/i, '');

  // 移除最近一条 AI 回答和对应用户消息，重新触发发送流程
  conversationHistory.splice(userMsgIndex, 2);

  userInput.value = lastUserPrompt;
  await handleSendMessage();
};

/**
 * 一键切换为全免费模型并重新发起推演
 */
const handleSwitchFreeModel = async () => {
  const freeCandidate = availableModels.value.find((m) =>
    isCloudModelFree(m.id, apiStore.activeCloudProviderId),
  );
  if (!freeCandidate) {
    ElMessage.info('当前未检测到可用的免费云端模型，请在模型选择器中手动切换其他模型或本地/离线引擎');
    return;
  }
  modelName.value = freeCandidate.id;
  apiStore.setModelName(freeCandidate.id);
  ElMessage({
    type: 'success',
    message: `已切换为免费模型：${freeCandidate.id}，正在重新请求...`
  });
  await handleRegenerate();
};

// ========================= 三合一多模态扩展：语音录入 + TTS 朗读 + 送入无限画布 =========================
const isVoiceRecording = ref(false);
const isVoiceTranscribing = ref(false);
let voiceStream: MediaStream | null = null;
let voiceRecorder: MediaRecorder | null = null;
let voiceChunks: Blob[] = [];

const cleanupVoiceRecorder = () => {
  if (voiceStream) {
    voiceStream.getTracks().forEach((t) => t.stop());
    voiceStream = null;
  }
  voiceRecorder = null;
};

const toggleVoiceInput = async () => {
  if (isVoiceTranscribing.value) return;

  if (isVoiceRecording.value && voiceRecorder) {
    voiceRecorder.stop();
    isVoiceRecording.value = false;
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    ElMessage.error('当前浏览器不支持麦克风录音');
    return;
  }

  if (!apiStore.mediaApiKey.trim()) {
    ElMessage.info('未配置云端密钥，将使用浏览器离线 Whisper 识别');
  }

  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');

    voiceRecorder = mimeType
      ? new MediaRecorder(voiceStream, { mimeType })
      : new MediaRecorder(voiceStream);
    voiceChunks = [];

    voiceRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        voiceChunks.push(ev.data);
      }
    };

    voiceRecorder.onstop = async () => {
      const type = mimeType || 'audio/webm';
      const blob = new Blob(voiceChunks, { type });
      cleanupVoiceRecorder();
      if (blob.size === 0) return;

      isVoiceTranscribing.value = true;
      try {
        let recognizedText = '';
        if (apiStore.mediaApiKey.trim()) {
          const file = new File([blob], `chat_voice_${Date.now()}.webm`, { type });
          const res = await aiGateway.transcribeAudio(file, 'FunAudioLLM/SenseVoiceSmall', {
            apiUrl: apiStore.mediaApiUrl,
            apiKey: apiStore.mediaApiKey,
          });
          recognizedText = res.text?.trim() || '';
        } else {
          const res = await transcribeAudioLocal(blob, { language: 'chinese' });
          recognizedText = res.text?.trim() || '';
        }
        if (recognizedText) {
          userInput.value = userInput.value
            ? `${userInput.value.trim()} ${recognizedText}`
            : recognizedText;
          nextTick(() => document.getElementById('message-input')?.focus());
        } else {
          ElMessage.info('未识别到有效语音内容');
        }
      } catch (err: any) {
        ElMessage.error(err?.message || '语音转写失败');
      } finally {
        isVoiceTranscribing.value = false;
      }
    };

    voiceRecorder.start(100);
    isVoiceRecording.value = true;
  } catch {
    cleanupVoiceRecorder();
    ElMessage.error('无法访问麦克风，请检查浏览器权限');
  }
};

// TTS 朗读控制
const speakingMessageIndex = ref<number | null>(null);
const ttsLoadingIndex = ref<number | null>(null);
let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

const stopSpeaking = () => {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  speakingMessageIndex.value = null;
};

const stripMarkdownForSpeech = (md: string) => {
  return formatMessageForCopy(md)
    .replace(/```[\s\S]*?```/g, ' 代码块已略过 ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
};

let ttsSeq = 0;

const handleSpeakMessage = async (index: number, rawContent: string) => {
  if (speakingMessageIndex.value === index) {
    ttsSeq += 1;
    stopSpeaking();
    return;
  }
  const mediaKey = apiStore.mediaApiKey.trim();
  if (!mediaKey) {
    ElMessage.warning('使用语音朗读请先配置媒体厂商 API Key（推荐 SiliconFlow）');
    apiStore.openSettingsModal('cloud');
    return;
  }

  const speechInput = stripMarkdownForSpeech(rawContent);
  if (!speechInput) return;

  const seq = ++ttsSeq;
  stopSpeaking();
  ttsLoadingIndex.value = index;

  try {
    const blob = await aiGateway.createSpeech(
      {
        model: 'FunAudioLLM/CosyVoice2-0.5B',
        input: speechInput,
        voice: 'alex',
        response_format: 'mp3',
        speed: 1.0,
      },
      { apiUrl: apiStore.mediaApiUrl, apiKey: mediaKey }
    );
    if (seq !== ttsSeq) return;

    activeAudioUrl = URL.createObjectURL(blob);
    activeAudioEl = new Audio(activeAudioUrl);
    speakingMessageIndex.value = index;

    activeAudioEl.onended = () => {
      if (seq === ttsSeq) stopSpeaking();
    };
    activeAudioEl.onerror = () => {
      if (seq === ttsSeq) {
        stopSpeaking();
        ElMessage.error('语音播放失败');
      }
    };
    await activeAudioEl.play();
  } catch (err: any) {
    if (seq === ttsSeq) {
      stopSpeaking();
      ElMessage.error(err?.message || '语音合成失败');
    }
  } finally {
    if (seq === ttsSeq) {
      ttsLoadingIndex.value = null;
    }
  }
};

// 将对话内生成的画作通过统一 IndexedDB 存储层送入 /ai-image 无限画布精修
const handleOpenInCanvas = async (artifact: GeneratedImageArtifact) => {
  const size = artifact.imageSize || '1024x1024';
  const [rw, rh] = size.includes('x') ? size.split('x').map(Number) : [1024, 1024];
  const nodeW = 264;
  const nodeH = rw > 0 && rh > 0 ? Math.round((nodeW * rh) / rw) : 264;
  const now = Date.now();
  const id = `node_${now}_${Math.random().toString(36).slice(2, 7)}`;

  const existing = await workspaceStorage.loadCanvasNodes().catch(() => []);
  const maxRight = existing.length > 0 ? Math.max(...existing.map((n) => n.x + n.width)) : -16;

  const newNode = {
    id,
    kind: 'generated' as const,
    url: artifact.url,
    x: existing.length > 0 ? maxRight + 64 : 48,
    y: 48,
    width: nodeW,
    height: nodeH,
    prompt: artifact.prompt,
    model: artifact.model,
    seed: artifact.seed,
    imageSize: size,
    createdAt: now,
  };

  try {
    await workspaceStorage.appendCanvasNode(newNode);
    await workspaceStorage.saveAsset({
      id: `asset_${id}`,
      projectId: DEFAULT_PROJECT_ID,
      kind: 'image',
      name: artifact.prompt.slice(0, 32) || '对话生成图像',
      url: artifact.url,
      prompt: artifact.prompt,
      model: artifact.model,
      seed: artifact.seed,
      metadata: { imageSize: size },
      createdAt: now,
    });
  } catch (err) {
    console.error('保存画布节点到 IndexedDB 失败:', err);
  }

  router.push({ path: '/ai-image', query: { tab: 'canvas' } });
};

onUnmounted(() => {
  window.removeEventListener('magicforge:cloud-synced', handleCloudSyncedRefresh);
  flushPersistSession();
  ttsSeq += 1;
  clearUploadedImages();
  stopSpeaking();
  cleanupVoiceRecorder();
});
</script>

<style scoped>
/* 全局 Markdown 样式覆盖 */
:deep(.markdown-body) {
  font-family: -apple-system, BlinkMacSystemFont, "Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", "Segoe UI", Helvetica, Arial, sans-serif;
  font-size: 15px;
  line-height: 1.75;
  word-wrap: break-word;
  color: #374151;
  max-width: 100%;
}

/* 代码高亮主题 - VS Code Dark+ */
:deep(.hljs) {
  background: transparent !important;
  color: #d4d4d4 !important;
  padding: 0 !important;
}

:deep(.hljs-keyword) { color: #569cd6; }
:deep(.hljs-string) { color: #ce9178; }
:deep(.hljs-number) { color: #b5cea8; }
:deep(.hljs-function) { color: #dcdcaa; }
:deep(.hljs-comment) { color: #6a9955; font-style: italic; }
:deep(.hljs-class) { color: #4ec9b0; }
:deep(.hljs-variable) { color: #9cdcfe; }
:deep(.hljs-operator) { color: #d4d4d4; }
:deep(.hljs-punctuation) { color: #d4d4d4; }
:deep(.hljs-property) { color: #9cdcfe; }
:deep(.hljs-attr) { color: #9cdcfe; }
:deep(.hljs-selector-class) { color: #d7ba7d; }
:deep(.hljs-selector-id) { color: #d7ba7d; }
:deep(.hljs-tag) { color: #569cd6; }
:deep(.hljs-name) { color: #569cd6; }
:deep(.hljs-attribute) { color: #9cdcfe; }
:deep(.hljs-built_in) { color: #4ec9b0; }
:deep(.hljs-type) { color: #4ec9b0; }
:deep(.hljs-params) { color: #9cdcfe; }
:deep(.hljs-literal) { color: #569cd6; }
:deep(.hljs-symbol) { color: #b5cea8; }
:deep(.hljs-meta) { color: #9cdcfe; }
:deep(.hljs-title) { color: #dcdcaa; }
</style>

<style>
.mf-config-drawer {
  max-width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  box-shadow: -8px 0 32px rgba(15, 23, 42, 0.08) !important;
}

.mf-config-drawer .el-drawer__body {
  padding: 0 !important;
  min-height: 0 !important;
  flex: 1 1 auto !important;
  overflow: hidden !important;
  display: flex;
  flex-direction: column;
}
</style>
