import { ref } from 'vue';
import type { ModelType } from '@/constants/modelConfig';
import type { MLCEngineInterface, InitProgressReport } from '@mlc-ai/web-llm';

export interface WebLlmModelOption {
  id: string;
  name: string;
  sizeLabel: string;
  vramLabel: string;
  type: ModelType;
  description: string;
  recommended?: boolean;
}

/**
 * 经过 @mlc-ai/web-llm 0.2.89 prebuiltAppConfig 校验的轻量级浏览器端模型清单
 */
export const WEBLLM_MODELS: WebLlmModelOption[] = [
  {
    id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    name: 'Qwen2.5 1.5B',
    sizeLabel: '~1.0 GB',
    vramLabel: '低显存友好',
    type: 'chat',
    description: '中文流畅度出色，浏览器秒开首选轻量对话模型',
    recommended: true,
  },
  {
    id: 'Qwen3-1.7B-q4f16_1-MLC',
    name: 'Qwen3 1.7B',
    sizeLabel: '~1.1 GB',
    vramLabel: '~2.0 GB VRAM',
    type: 'reasoning',
    description: '支持本地思考链推理的新一代 Qwen3 轻量模型',
    recommended: true,
  },
  {
    id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC',
    name: 'Qwen2.5 3B',
    sizeLabel: '~1.8 GB',
    vramLabel: '~2.9 GB VRAM',
    type: 'chat',
    description: '更强综合问答与写作能力，适合 4GB+ 显存设备',
  },
  {
    id: 'Qwen3-4B-q4f16_1-MLC',
    name: 'Qwen3 4B',
    sizeLabel: '~2.5 GB',
    vramLabel: '~3.4 GB VRAM',
    type: 'reasoning',
    description: '浏览器端高阶推理主力，质量接近小型桌面模型',
  },
  {
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    name: 'Llama 3.2 1B',
    sizeLabel: '~0.7 GB',
    vramLabel: '~0.9 GB VRAM',
    type: 'chat',
    description: '极速下载、极低显存占用，英文与轻任务响应极快',
  },
  {
    id: 'gemma3-1b-it-q4f16_1-MLC',
    name: 'Gemma 3 1B',
    sizeLabel: '~0.6 GB',
    vramLabel: '~0.7 GB VRAM',
    type: 'chat',
    description: 'Google 超轻量开源模型，核显设备也能顺畅运行',
  },
];

export const webGpuSupported: boolean =
  typeof navigator !== 'undefined' && 'gpu' in navigator;

let webllmModulePromise: Promise<typeof import('@mlc-ai/web-llm')> | null = null;
function loadWebLlmModule() {
  if (!webllmModulePromise) {
    webllmModulePromise = import('@mlc-ai/web-llm');
  }
  return webllmModulePromise;
}

let engineInstance: MLCEngineInterface | null = null;

// Singleton reactive state shared across ModelSelector, ChatPanel, ConfigPanel, and DeepseekDemo
const loadedModelId = ref<string | null>(null);
const loadingModelId = ref<string | null>(null);
const loadProgress = ref(0);
const loadStatusText = ref('');
const loadError = ref('');
const cachedModelIds = ref<string[]>([]);
const checkingCache = ref(false);

type ContentPart = { type: string; text?: string; image_url?: { url: string } };
type ChatMessageInput = { role: string; content: string | ContentPart[] };

function flattenContentToText(content: string | ContentPart[]): string {
  if (typeof content === 'string') return content;
  return content
    .filter((part) => part.type === 'text' && part.text)
    .map((part) => part.text!)
    .join('\n');
}

export function useWebLlm() {
  const refreshCachedModels = async () => {
    if (!webGpuSupported) return [];
    checkingCache.value = true;
    try {
      const webllm = await loadWebLlmModule();
      const checks = await Promise.all(
        WEBLLM_MODELS.map(async (m) => {
          try {
            const exists = await webllm.hasModelInCache(m.id);
            return exists ? m.id : null;
          } catch {
            return null;
          }
        }),
      );
      cachedModelIds.value = checks.filter((id): id is string => Boolean(id));
      return cachedModelIds.value;
    } catch {
      return cachedModelIds.value;
    } finally {
      checkingCache.value = false;
    }
  };

  const unloadModel = async () => {
    if (engineInstance) {
      try {
        await engineInstance.unload();
      } catch {
        // Ignore teardown errors
      }
      engineInstance = null;
    }
    loadedModelId.value = null;
  };

  const loadModel = async (modelId: string): Promise<boolean> => {
    if (!webGpuSupported) {
      loadError.value = '当前浏览器不支持 WebGPU，请使用最新版 Chrome 或 Edge';
      return false;
    }
    if (loadedModelId.value === modelId && engineInstance) {
      loadError.value = '';
      return true;
    }
    if (loadingModelId.value === modelId) {
      return false;
    }

    loadingModelId.value = modelId;
    loadProgress.value = 0;
    loadStatusText.value = '正在初始化 WebGPU 引擎...';
    loadError.value = '';

    try {
      const webllm = await loadWebLlmModule();

      if (engineInstance) {
        await unloadModel();
      }

      const initProgressCallback = (report: InitProgressReport) => {
        const pct = typeof report.progress === 'number'
          ? Math.max(0, Math.min(100, Math.round(report.progress * 100)))
          : 0;
        loadProgress.value = pct;
        loadStatusText.value = report.text || `正在加载模型权重 (${pct}%)...`;
      };

      engineInstance = await webllm.CreateMLCEngine(modelId, {
        initProgressCallback,
      });

      loadedModelId.value = modelId;
      loadProgress.value = 100;
      loadStatusText.value = '模型已就绪，可离线对话';
      await refreshCachedModels();
      return true;
    } catch (err) {
      engineInstance = null;
      loadedModelId.value = null;
      loadError.value = err instanceof Error ? err.message : '浏览器端模型加载失败';
      return false;
    } finally {
      loadingModelId.value = null;
    }
  };

  const deleteCachedModel = async (modelId: string) => {
    if (loadedModelId.value === modelId) {
      await unloadModel();
    }
    const webllm = await loadWebLlmModule();
    await webllm.deleteModelAllInfoInCache(modelId);
    await refreshCachedModels();
  };

  const interrupt = () => {
    if (engineInstance) {
      try {
        engineInstance.interruptGenerate();
      } catch {
        // Ignore interrupt errors
      }
    }
  };

  const chatCompletion = async (params: {
    model: string;
    messages: ChatMessageInput[];
    stream?: boolean;
    temperature?: number;
    max_tokens?: number;
    top_p?: number;
  }): Promise<any> => {
    if (loadedModelId.value !== params.model || !engineInstance) {
      const ok = await loadModel(params.model);
      if (!ok || !engineInstance) {
        throw new Error(loadError.value || '浏览器离线模型尚未就绪');
      }
    }

    const normalizedMessages = params.messages.map((m) => ({
      role: m.role as 'system' | 'user' | 'assistant',
      content: flattenContentToText(m.content),
    }));

    return engineInstance.chat.completions.create({
      messages: normalizedMessages,
      stream: Boolean(params.stream),
      temperature: params.temperature,
      max_tokens: params.max_tokens,
      top_p: params.top_p,
    });
  };

  return {
    models: WEBLLM_MODELS,
    webGpuSupported,
    loadedModelId,
    loadingModelId,
    loadProgress,
    loadStatusText,
    loadError,
    cachedModelIds,
    checkingCache,
    refreshCachedModels,
    loadModel,
    unloadModel,
    deleteCachedModel,
    interrupt,
    chatCompletion,
  };
}
