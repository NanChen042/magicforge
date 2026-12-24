import { reactive, ref } from 'vue';
import { inferLocalModelType, type ModelType } from '@/constants/modelConfig';

export interface LocalModelInfo {
  id: string;
  name: string;
  provider: 'ollama' | 'lmstudio';
  sizeBytes?: number;
  sizeLabel?: string;
  parameterSize?: string;
  quantization?: string;
  family?: string;
  type: ModelType;
  modifiedAt?: string;
}

export interface PullProgressState {
  active: boolean;
  modelName: string;
  status: string;
  completed: number;
  total: number;
  percent: number | null;
  error: string;
}

export type LocalServiceStatus = 'idle' | 'checking' | 'connected' | 'disconnected';

interface OllamaTagModel {
  name: string;
  model?: string;
  modified_at?: string;
  size?: number;
  details?: {
    family?: string;
    parameter_size?: string;
    quantization_level?: string;
  };
}

interface LmStudioModelItem {
  id: string;
  object?: string;
  owned_by?: string;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0 || !Number.isFinite(bytes)) return '';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function normalizeRootUrl(url: string, fallback: string): string {
  const trimmed = (url || '').trim().replace(/\/$/, '').replace(/\/(api|v1)$/i, '');
  return trimmed || fallback;
}

function formatConnectionError(err: unknown, serviceName: string): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return `${serviceName} 探测超时`;
  }
  if (err instanceof TypeError) {
    return `无法连接 ${serviceName}（请确认服务已启动且已允许浏览器 CORS 跨域）`;
  }
  return err instanceof Error ? err.message : `连接 ${serviceName} 失败`;
}

async function detectOllama(
  baseUrl = 'http://localhost:11434',
  timeoutMs = 1800,
): Promise<LocalModelInfo[]> {
  const cleanUrl = normalizeRootUrl(baseUrl, 'http://localhost:11434');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${cleanUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Ollama 返回状态异常 (${response.status})`);
    }
    const payload = (await response.json()) as { models?: OllamaTagModel[] };
    const list = Array.isArray(payload.models) ? payload.models : [];

    return list.map((m) => {
      const id = m.name || m.model || '';
      return {
        id,
        name: id,
        provider: 'ollama' as const,
        sizeBytes: m.size,
        sizeLabel: formatBytes(m.size),
        parameterSize: m.details?.parameter_size,
        quantization: m.details?.quantization_level,
        family: m.details?.family,
        type: inferLocalModelType(id),
        modifiedAt: m.modified_at,
      };
    });
  } catch (err) {
    throw new Error(formatConnectionError(err, 'Ollama'));
  } finally {
    clearTimeout(timer);
  }
}

async function detectLmStudio(
  baseUrl = 'http://localhost:1234',
  timeoutMs = 1800,
): Promise<LocalModelInfo[]> {
  const cleanUrl = normalizeRootUrl(baseUrl, 'http://localhost:1234');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${cleanUrl}/v1/models`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`LM Studio 返回状态异常 (${response.status})`);
    }
    const payload = (await response.json()) as { data?: LmStudioModelItem[] };
    const list = Array.isArray(payload.data) ? payload.data : [];

    return list
      .filter((m) => m.id && !/(embed|bge|rerank)/i.test(m.id))
      .map((m) => ({
        id: m.id,
        name: m.id,
        provider: 'lmstudio' as const,
        type: inferLocalModelType(m.id),
      }));
  } catch (err) {
    throw new Error(formatConnectionError(err, 'LM Studio'));
  } finally {
    clearTimeout(timer);
  }
}

async function pullOllamaModel(
  baseUrl: string,
  modelName: string,
  onProgress: (state: Partial<PullProgressState>) => void,
  signal?: AbortSignal,
): Promise<void> {
  const cleanUrl = normalizeRootUrl(baseUrl, 'http://localhost:11434');
  const target = modelName.trim();
  if (!target) {
    throw new Error('请输入要拉取的 Ollama 模型名称');
  }

  const response = await fetch(`${cleanUrl}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: target, stream: true }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `拉取模型失败 (${response.status})`);
  }

  if (!response.body) {
    throw new Error('Ollama 未返回流式下载进度');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        let data: { status?: string; completed?: number; total?: number; error?: string };
        try {
          data = JSON.parse(trimmed);
        } catch {
          continue;
        }
        if (data.error) {
          throw new Error(data.error);
        }
        const completed = typeof data.completed === 'number' ? data.completed : 0;
        const total = typeof data.total === 'number' ? data.total : 0;
        const percent = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : null;
        onProgress({
          status: data.status || '下载中...',
          completed,
          total,
          percent,
        });
      }
    }

    if (buffer.trim()) {
      try {
        const tail = JSON.parse(buffer.trim()) as { error?: string; status?: string };
        if (tail.error) throw new Error(tail.error);
      } catch (err) {
        if (err instanceof Error && !err.message.includes('JSON')) throw err;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function deleteOllamaModel(baseUrl: string, modelName: string): Promise<void> {
  const cleanUrl = normalizeRootUrl(baseUrl, 'http://localhost:11434');
  const response = await fetch(`${cleanUrl}/api/delete`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: modelName.trim() }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `删除模型失败 (${response.status})`);
  }
}

// Singleton reactive state shared across ModelSelector, ApiConfigModal, and DeepseekDemo
const ollamaStatus = ref<LocalServiceStatus>('idle');
const ollamaModels = ref<LocalModelInfo[]>([]);
const ollamaError = ref('');

const lmStudioStatus = ref<LocalServiceStatus>('idle');
const lmStudioModels = ref<LocalModelInfo[]>([]);
const lmStudioError = ref('');

const pullState = reactive<PullProgressState>({
  active: false,
  modelName: '',
  status: '',
  completed: 0,
  total: 0,
  percent: null,
  error: '',
});

let pullAbortController: AbortController | null = null;

export function useLocalModels() {
  const refreshOllama = async (url = 'http://localhost:11434') => {
    ollamaStatus.value = 'checking';
    ollamaError.value = '';
    try {
      const models = await detectOllama(url);
      ollamaModels.value = models;
      ollamaStatus.value = 'connected';
      return models;
    } catch (err) {
      ollamaModels.value = [];
      ollamaStatus.value = 'disconnected';
      ollamaError.value = err instanceof Error ? err.message : 'Ollama 未连接';
      return [];
    }
  };

  const refreshLmStudio = async (url = 'http://localhost:1234') => {
    lmStudioStatus.value = 'checking';
    lmStudioError.value = '';
    try {
      const models = await detectLmStudio(url);
      lmStudioModels.value = models;
      lmStudioStatus.value = 'connected';
      return models;
    } catch (err) {
      lmStudioModels.value = [];
      lmStudioStatus.value = 'disconnected';
      lmStudioError.value = err instanceof Error ? err.message : 'LM Studio 未连接';
      return [];
    }
  };

  const refreshAllLocal = async (
    ollamaUrl = 'http://localhost:11434',
    lmStudioUrl = 'http://localhost:1234',
  ) => {
    await Promise.allSettled([
      refreshOllama(ollamaUrl),
      refreshLmStudio(lmStudioUrl),
    ]);
  };

  let pullGeneration = 0;

  const startPullOllamaModel = async (url: string, modelName: string) => {
    const target = modelName.trim();
    if (!target) return false;
    const gen = ++pullGeneration;
    if (pullState.active && pullAbortController) {
      pullAbortController.abort();
    }
    const ctrl = new AbortController();
    pullAbortController = ctrl;
    pullState.active = true;
    pullState.modelName = target;
    pullState.status = '正在连接 Ollama 仓库...';
    pullState.completed = 0;
    pullState.total = 0;
    pullState.percent = null;
    pullState.error = '';

    try {
      await pullOllamaModel(
        url,
        target,
        (partial) => {
          if (gen !== pullGeneration) return;
          if (partial.status !== undefined) pullState.status = partial.status;
          if (partial.completed !== undefined) pullState.completed = partial.completed;
          if (partial.total !== undefined) pullState.total = partial.total;
          if (partial.percent !== undefined) pullState.percent = partial.percent;
        },
        ctrl.signal,
      );
      if (gen !== pullGeneration) return false;
      pullState.status = '下载完成';
      pullState.percent = 100;
      await refreshOllama(url);
      return true;
    } catch (err) {
      if (gen !== pullGeneration) return false;
      if (err instanceof DOMException && err.name === 'AbortError') {
        pullState.status = '已取消下载';
        pullState.error = '';
      } else {
        pullState.error = err instanceof Error ? err.message : '模型拉取失败';
      }
      return false;
    } finally {
      if (gen === pullGeneration) {
        pullState.active = false;
        pullAbortController = null;
      }
    }
  };

  const cancelPullOllamaModel = () => {
    pullGeneration += 1;
    if (pullAbortController) {
      pullAbortController.abort();
      pullAbortController = null;
    }
    pullState.active = false;
    pullState.status = '已取消下载';
  };

  const removeOllamaModel = async (url: string, modelName: string) => {
    await deleteOllamaModel(url, modelName);
    await refreshOllama(url);
  };

  return {
    ollamaStatus,
    ollamaModels,
    ollamaError,
    lmStudioStatus,
    lmStudioModels,
    lmStudioError,
    pullState,
    refreshOllama,
    refreshLmStudio,
    refreshAllLocal,
    startPullOllamaModel,
    cancelPullOllamaModel,
    removeOllamaModel,
  };
}
