import { ref, watch, onMounted, onUnmounted } from 'vue';
import { DEFAULT_PROJECT_ID } from '@/core/storage/db';
import { sanitizeMessagesForPersistence, workspaceStorage } from '@/core/storage/repository';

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
}

export function useSessionHistory() {
  const sessions = ref<ChatSession[]>([]);
  const currentSessionId = ref<string>('');
  const isHydrated = ref(false);

  const persistThread = (session: ChatSession) => {
    if (!isHydrated.value) return;
    void workspaceStorage.saveThread({
      id: session.id,
      projectId: DEFAULT_PROJECT_ID,
      title: session.title,
      modelName: session.modelName,
      messages: sanitizeMessagesForPersistence(session.messages),
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }).catch((err) => {
      console.error('写入 IndexedDB 会话失败:', err);
    });
  };

  // 从 IndexedDB 加载（首次自动迁移旧版 localStorage）
  const loadSessions = async () => {
    try {
      const records = await workspaceStorage.listThreads(DEFAULT_PROJECT_ID);
      sessions.value = records.map((r) => ({
        id: r.id,
        title: r.title,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        messages: r.messages,
        modelName: r.modelName,
      }));
      const savedId = workspaceStorage.getActiveThreadId();
      if (savedId && sessions.value.some((s) => s.id === savedId)) {
        currentSessionId.value = savedId;
      } else if (sessions.value.length > 0) {
        currentSessionId.value = sessions.value[0].id;
      }
    } catch (e) {
      console.error('加载历史会话失败:', e);
      sessions.value = [];
    } finally {
      isHydrated.value = true;
    }
  };

  // 创建新会话
  const createNewSession = (initialModel?: string): ChatSession => {
    const newSession: ChatSession = {
      id: 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      title: '新对话',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      modelName: initialModel,
    };
    sessions.value.unshift(newSession);
    currentSessionId.value = newSession.id;
    workspaceStorage.setActiveThreadId(newSession.id);
    persistThread(newSession);
    return newSession;
  };

  // 删除某个会话
  const deleteSession = (sessionId: string) => {
    sessions.value = sessions.value.filter((s) => s.id !== sessionId);
    void workspaceStorage.deleteThread(sessionId).catch((err) => {
      console.error('删除会话失败:', err);
    });
    if (currentSessionId.value === sessionId) {
      if (sessions.value.length > 0) {
        currentSessionId.value = sessions.value[0].id;
        workspaceStorage.setActiveThreadId(currentSessionId.value);
      } else {
        createNewSession();
      }
    }
  };

  // 清空所有历史会话
  const clearAllSessions = () => {
    sessions.value = [];
    currentSessionId.value = '';
    void workspaceStorage.clearThreads(DEFAULT_PROJECT_ID).then(() => {
      if (sessions.value.length === 0) {
        createNewSession();
      }
    }).catch((err) => {
      console.error('清空历史会话失败:', err);
    });
  };

  // 更新当前会话的消息列表并更新标题
  const updateCurrentSession = (messages: Message[], modelName?: string) => {
    if (!currentSessionId.value) {
      createNewSession(modelName);
    }
    const session = sessions.value.find((s) => s.id === currentSessionId.value);
    if (session) {
      session.messages = sanitizeMessagesForPersistence(messages);
      session.updatedAt = Date.now();
      if (modelName) session.modelName = modelName;

      const firstUserMsg = messages.find((m) => m.role === 'user');
      if (firstUserMsg && (session.title === '新对话' || !session.title)) {
        session.title = firstUserMsg.content.trim().slice(0, 24) || '新对话';
      }
      persistThread(session);
    }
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
    if (sessions.value.length === 0) {
      createNewSession();
    }
  });

  onUnmounted(() => {
    window.removeEventListener('magicforge:cloud-synced', handleCloudSynced);
  });

  watch(currentSessionId, (id) => {
    if (isHydrated.value && id) {
      workspaceStorage.setActiveThreadId(id);
    }
  });

  return {
    sessions,
    currentSessionId,
    isHydrated,
    createNewSession,
    deleteSession,
    clearAllSessions,
    updateCurrentSession,
    switchSession,
  };
}
