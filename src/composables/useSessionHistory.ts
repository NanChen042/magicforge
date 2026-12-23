import { ref, watch, onMounted, onUnmounted } from 'vue';
import { DEFAULT_PROJECT_ID } from '@/core/storage/db';
import { sanitizeMessagesForPersistence, workspaceStorage } from '@/core/storage/repository';
import { aiGateway, extractThinkFromMessage } from '@/core/ai/gateway';
import { formatMessageForCopy } from '@/utils/markdown';
import type { ChatProvider } from '@/constants/modelConfig';

export interface Message {
  role: string;
  content: string;
  images?: string[];
  reasoning?: string;
  generatedImage?: {
    url: string;
    prompt: string;
    model?: string;
    seed: number | null;
    imageSize?: string;
  };
  isGeneratingImage?: boolean;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_hit_tokens?: number;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  modelName?: string;
  pinned?: boolean;
  titleSource?: 'placeholder' | 'ai' | 'user';
}

function makePlaceholderTitle(raw: string): string {
  const cleaned = (raw || '')
    .replace(/^🎨\s*生成图像[：:]\s*/i, '')
    .replace(/[#*`>~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '新对话';
  return cleaned.length > 18 ? `${cleaned.slice(0, 18)}…` : cleaned;
}

function cleanGeneratedTitle(raw: string): string {
  const firstLine = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0) || '';
  const stripped = firstLine
    .replace(/^(?:对话标题|标题|title)\s*[:：]\s*/i, '')
    .replace(/^\d+[.、)\]]\s*/, '')
    .replace(/^[\s"'“”‘’「」『』【】《》\[\]()]+/, '')
    .replace(/[\s"'“”‘’「」『』【】《》\[\]()。.!！?？;；,，:：]+$/, '')
    .trim();
  if (stripped.length < 2) return '';
  return stripped.length > 22 ? stripped.slice(0, 22) : stripped;
}

export function useSessionHistory() {
  const sessions = ref<ChatSession[]>([]);
  const currentSessionId = ref<string>('');
  const isHydrated = ref(false);
  const pendingTitleIds = new Set<string>();

  const persistThread = (session: ChatSession) => {
    if (!isHydrated.value) return;
    void workspaceStorage.saveThread({
      id: session.id,
      projectId: DEFAULT_PROJECT_ID,
      title: session.title,
      modelName: session.modelName,
      messages: sanitizeMessagesForPersistence(session.messages),
      pinned: session.pinned,
      titleSource: session.titleSource,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }).catch((err) => {
      console.error('写入 IndexedDB 会话失败:', err);
    });
  };

  // 从 IndexedDB 加载（首次自动迁移旧版 localStorage，并静默清理历史遗留的空草稿）
  const loadSessions = async () => {
    try {
      const records = await workspaceStorage.listThreads(DEFAULT_PROJECT_ID);
      const nonEmpty = records.filter((r) => Array.isArray(r.messages) && r.messages.length > 0);
      const emptyRecords = records.filter((r) => !Array.isArray(r.messages) || r.messages.length === 0);

      for (const empty of emptyRecords) {
        void workspaceStorage.deleteThread(empty.id).catch((err) => {
          console.error('清理空草稿会话失败:', err);
        });
      }

      sessions.value = nonEmpty.map((r) => ({
        id: r.id,
        title: r.title,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        messages: r.messages,
        modelName: r.modelName,
        pinned: r.pinned,
        titleSource: r.titleSource,
      }));

      const savedId = workspaceStorage.getActiveThreadId();
      if (savedId && sessions.value.some((s) => s.id === savedId)) {
        currentSessionId.value = savedId;
      } else {
        currentSessionId.value = '';
        if (savedId) {
          workspaceStorage.setActiveThreadId('');
        }
      }
    } catch (e) {
      console.error('加载历史会话失败:', e);
      sessions.value = [];
      currentSessionId.value = '';
    } finally {
      isHydrated.value = true;
    }
  };

  // 进入干净的新对话草稿态（不写入列表，也不落库，直到发出首条消息）
  const startNewSession = () => {
    currentSessionId.value = '';
    workspaceStorage.setActiveThreadId('');
  };

  // 首条消息到达时才真正创建会话记录并落库
  const materializeSession = (messages: Message[], initialModel?: string): ChatSession => {
    const firstUserMsg = messages.find((m) => m.role === 'user');
    const title = makePlaceholderTitle(firstUserMsg?.content || '');
    const now = Date.now();
    const newSession: ChatSession = {
      id: 'session_' + now + '_' + Math.random().toString(36).substring(2, 7),
      title,
      createdAt: now,
      updatedAt: now,
      messages: sanitizeMessagesForPersistence(messages),
      modelName: initialModel,
      pinned: false,
      titleSource: 'placeholder',
    };
    sessions.value.unshift(newSession);
    currentSessionId.value = newSession.id;
    workspaceStorage.setActiveThreadId(newSession.id);
    persistThread(newSession);
    return newSession;
  };

  // 重命名会话（不改变 updatedAt 以免打乱时间排序）
  const renameSession = (sessionId: string, newTitle: string, source: 'user' | 'ai' = 'user') => {
    const cleaned = newTitle.trim().slice(0, 40);
    if (!cleaned) return;
    const session = sessions.value.find((s) => s.id === sessionId);
    if (!session) return;
    if (source === 'ai' && session.titleSource === 'user') return;
    session.title = cleaned;
    session.titleSource = source;
    persistThread(session);
  };

  // 置顶 / 取消置顶会话（不改变 updatedAt）
  const togglePinSession = (sessionId: string) => {
    const session = sessions.value.find((s) => s.id === sessionId);
    if (!session) return;
    session.pinned = !session.pinned;
    persistThread(session);
  };

  // 后台静默调用轻量非思考请求总结精准标题（失败静默保留占位标题）
  const generateSessionTitle = async (
    sessionId: string,
    params: {
      userText: string;
      assistantText: string;
      model?: string;
      provider?: ChatProvider;
      apiKey?: string;
      apiUrl?: string;
    },
  ) => {
    if (pendingTitleIds.has(sessionId)) return;
    const session = sessions.value.find((s) => s.id === sessionId);
    if (!session) return;
    if (session.titleSource === 'user' || session.titleSource === 'ai') return;

    const provider = params.provider ?? 'cloud';
    const model = (params.model || '').trim();
    if (provider === 'webllm') return;
    if (provider === 'cloud' && !params.apiKey?.trim()) return;
    if (!model) return;

    const cleanUser = (params.userText || '').trim().slice(0, 300);
    const cleanAssistant = formatMessageForCopy(params.assistantText || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 360);
    if (!cleanUser && !cleanAssistant) return;

    pendingTitleIds.add(sessionId);
    try {
      const res = await aiGateway.chat({
        model,
        provider,
        apiKey: params.apiKey,
        baseUrl: params.apiUrl,
        stream: false,
        maxTokens: 32,
        temperature: 0.3,
        enableThinking: false,
        toolChoice: 'none',
        messages: [
          {
            role: 'system',
            content: '你是对话标题助手。根据用户的首条提问和助手回复摘要，生成一个简洁准确的中文标题（6到14个字）。只输出标题本身，不要引号、前缀、编号或结尾标点。',
          },
          {
            role: 'user',
            content: `提问：${cleanUser}\n回答摘要：${cleanAssistant}`,
          },
        ],
      });
      const rawContent = String(res?.choices?.[0]?.message?.content || '');
      const { content } = extractThinkFromMessage(rawContent);
      const cleaned = cleanGeneratedTitle(content);
      if (cleaned) {
        renameSession(sessionId, cleaned, 'ai');
      }
    } catch (err) {
      console.debug('自动生成会话标题失败（已保留占位标题）:', err);
    } finally {
      pendingTitleIds.delete(sessionId);
    }
  };

  // 删除某个会话
  const deleteSession = (sessionId: string) => {
    sessions.value = sessions.value.filter((s) => s.id !== sessionId);
    void workspaceStorage.deleteThread(sessionId).catch((err) => {
      console.error('删除会话失败:', err);
    });
    if (currentSessionId.value === sessionId) {
      currentSessionId.value = '';
      workspaceStorage.setActiveThreadId('');
    }
  };

  // 清空所有历史会话
  const clearAllSessions = () => {
    sessions.value = [];
    currentSessionId.value = '';
    workspaceStorage.setActiveThreadId('');
    void workspaceStorage.clearThreads(DEFAULT_PROJECT_ID).catch((err) => {
      console.error('清空历史会话失败:', err);
    });
  };

  // 更新当前会话的消息列表并更新标题
  const updateCurrentSession = (messages: Message[], modelName?: string) => {
    if (messages.length === 0) return;

    const existing = currentSessionId.value
      ? sessions.value.find((s) => s.id === currentSessionId.value)
      : undefined;

    if (!existing) {
      materializeSession(messages, modelName);
      return;
    }

    existing.messages = sanitizeMessagesForPersistence(messages);
    existing.updatedAt = Date.now();
    if (modelName) existing.modelName = modelName;

    const firstUserMsg = messages.find((m) => m.role === 'user');
    if (firstUserMsg && (existing.title === '新对话' || !existing.title)) {
      existing.title = makePlaceholderTitle(firstUserMsg.content);
      if (!existing.titleSource) existing.titleSource = 'placeholder';
    }
    persistThread(existing);
  };

  // 切换选中会话
  const switchSession = (sessionId: string): ChatSession | undefined => {
    const found = sessions.value.find((s) => s.id === sessionId);
    if (found) {
      currentSessionId.value = sessionId;
      workspaceStorage.setActiveThreadId(sessionId);
      return found;
    }
  };

  const handleCloudSynced = () => {
    void loadSessions();
  };

  onMounted(async () => {
    window.addEventListener('magicforge:cloud-synced', handleCloudSynced);
    await loadSessions();
  });

  onUnmounted(() => {
    window.removeEventListener('magicforge:cloud-synced', handleCloudSynced);
  });

  watch(currentSessionId, (id) => {
    if (isHydrated.value) {
      workspaceStorage.setActiveThreadId(id);
    }
  });

  return {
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
    switchSession,
  };
}
