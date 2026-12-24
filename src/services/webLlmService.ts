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
let activeContextWindowSize = 4096;

const EXPANDED_CTX_MODEL_IDS = new Set([
  'gemma3-1b-it-q4f16_1-MLC',
  'Llama-3.2-1B-Instruct-q4f16_1-MLC',
]);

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

function estimateWebLlmTokens(text: string): number {
  if (!text) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(ch)) {
      total += 1.45;
    } else if (text.charCodeAt(i) > 127) {
      total += 1.5;
    } else {
      total += 0.35;
    }
  }
  return Math.ceil(total);
}

function sliceByTokenBudget(text: string, maxTokens: number): string {
  if (!text || maxTokens <= 0) return '';
  let total = 0;
  let endIdx = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    let cost = 0.35;
    if (/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(ch)) {
      cost = 1.45;
    } else if (text.charCodeAt(i) > 127) {
      cost = 1.5;
    }
    if (total + cost > maxTokens) break;
    total += cost;
    endIdx = i + 1;
  }
  return text.slice(0, endIdx);
}

function truncateMessageToTokenBudget(
  content: string,
  maxTokens: number,
  contextWindowSize: number,
): string {
  if (estimateWebLlmTokens(content) <= maxTokens) return content;

  const notice = `\n\n[注：受当前浏览器离线模型上下文上限（${contextWindowSize} tokens）限制，已自动截断部分内容；如需分析完整长文档请切换云端模型]`;
  const noticeTokens = estimateWebLlmTokens(notice);
  const availableTokens = Math.max(0, maxTokens - noticeTokens);

  const docMatch = /^([\s\S]*?<attached_documents>\s*)([\s\S]*?)(\s*<\/attached_documents>)([\s\S]*)$/i.exec(content);
  if (docMatch) {
    const prefix = docMatch[1];
    const docBody = docMatch[2];
    const closeTag = docMatch[3];
    const userQuestion = docMatch[4];
    const fixedTokens =
      estimateWebLlmTokens(prefix) +
      estimateWebLlmTokens(closeTag) +
      estimateWebLlmTokens(userQuestion);
    const remainingDocTokens = availableTokens - fixedTokens;
    if (remainingDocTokens >= 64) {
      const clippedDoc = sliceByTokenBudget(docBody, remainingDocTokens);
      return `${prefix}${clippedDoc}${notice}${closeTag}${userQuestion}`;
    }
    // Fall back to keeping user question if document budget is too tiny
    const questionBudget = Math.max(64, maxTokens - noticeTokens);
    return `${sliceByTokenBudget(userQuestion.trimStart(), questionBudget)}${notice}`;
  }

  return `${sliceByTokenBudget(content, availableTokens)}${notice}`;
}

type NormalizedWebLlmMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

function fitMessagesToContextWindow(
  messages: NormalizedWebLlmMessage[],
  maxPromptTokens: number,
  contextWindowSize: number,
): { messages: NormalizedWebLlmMessage[]; estimatedTokens: number } {
  if (messages.length === 0) {
    return { messages: [], estimatedTokens: 0 };
  }

  const systemMessages: NormalizedWebLlmMessage[] = [];
  const convMessages: NormalizedWebLlmMessage[] = [];
  let inLeadingSystem = true;
  for (const msg of messages) {
    if (inLeadingSystem && msg.role === 'system') {
      systemMessages.push(msg);
    } else {
      inLeadingSystem = false;
      convMessages.push(msg);
    }
  }

  const systemOut: NormalizedWebLlmMessage[] = [];
  let usedTokens = 0;
  if (systemMessages.length > 0) {
    const mergedSystem = systemMessages.map((m) => m.content).filter(Boolean).join('\n\n');
    if (mergedSystem) {
      const systemCap = Math.floor(maxPromptTokens * 0.2);
      const trimmedSystem = truncateMessageToTokenBudget(mergedSystem, systemCap, contextWindowSize);
      systemOut.push({ role: 'system', content: trimmedSystem });
      usedTokens += estimateWebLlmTokens(trimmedSystem) + 6;
    }
  }

  const remainingBudget = Math.max(64, maxPromptTokens - usedTokens);
  if (convMessages.length === 0) {
    return { messages: systemOut, estimatedTokens: usedTokens };
  }

  const latestRaw = convMessages[convMessages.length - 1];
  const latestContent = truncateMessageToTokenBudget(
    latestRaw.content,
    Math.max(32, remainingBudget - 12),
    contextWindowSize,
  );
  const latestMsg: NormalizedWebLlmMessage = { role: latestRaw.role, content: latestContent };
  let convUsedTokens = estimateWebLlmTokens(latestMsg.content) + 6;

  const olderKept: NormalizedWebLlmMessage[] = [];
  for (let i = convMessages.length - 2; i >= 0; i -= 1) {
    const candidate = convMessages[i];
    const msgTokens = estimateWebLlmTokens(candidate.content) + 6;
    if (convUsedTokens + msgTokens > remainingBudget) break;
    olderKept.push(candidate);
    convUsedTokens += msgTokens;
  }

  olderKept.reverse();
  const orderedConv = [...olderKept, latestMsg];

  // Drop leading assistant messages so the non-system sequence starts with user (required by Gemma)
  while (orderedConv.length > 1 && orderedConv[0].role === 'assistant') {
    const dropped = orderedConv.shift()!;
    convUsedTokens -= estimateWebLlmTokens(dropped.content) + 6;
  }

  return {
    messages: [...systemOut, ...orderedConv],
    estimatedTokens: Math.max(0, usedTokens + convUsedTokens),
  };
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

  let inFlightLoad: { modelId: string; promise: Promise<boolean> } | null = null;
  let loadGeneration = 0;

  const unloadModel = async () => {
    loadGeneration += 1;
    inFlightLoad = null;
    if (engineInstance) {
      try {
        await engineInstance.unload();
      } catch {
        // Ignore teardown errors
      }
      engineInstance = null;
    }
    activeContextWindowSize = 4096;
    loadedModelId.value = null;
    loadingModelId.value = null;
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
    if (inFlightLoad && inFlightLoad.modelId === modelId) {
      return inFlightLoad.promise;
    }

    const gen = ++loadGeneration;
    loadingModelId.value = modelId;
    loadProgress.value = 0;
    loadStatusText.value = '正在初始化 WebGPU 引擎...';
    loadError.value = '';

    const promise = (async () => {
      let createdEngine: MLCEngineInterface | null = null;
      let nextCtxSize = 4096;

      try {
        const webllm = await loadWebLlmModule();
        if (gen !== loadGeneration) return false;

        if (engineInstance) {
          const prev = engineInstance;
          engineInstance = null;
          loadedModelId.value = null;
          try {
            await prev.unload();
          } catch {
            // Ignore teardown errors
          }
          if (gen !== loadGeneration) return false;
        }

        const initProgressCallback = (report: InitProgressReport) => {
          if (gen !== loadGeneration) return;
          const pct = typeof report.progress === 'number'
            ? Math.max(0, Math.min(100, Math.round(report.progress * 100)))
            : 0;
          loadProgress.value = pct;
          loadStatusText.value = report.text || `正在加载模型权重 (${pct}%)...`;
        };

        if (EXPANDED_CTX_MODEL_IDS.has(modelId)) {
          try {
            createdEngine = await webllm.CreateMLCEngine(
              modelId,
              { initProgressCallback },
              { context_window_size: 8192 },
            );
            nextCtxSize = 8192;
          } catch {
            createdEngine = await webllm.CreateMLCEngine(modelId, {
              initProgressCallback,
            });
            nextCtxSize = 4096;
          }
        } else {
          createdEngine = await webllm.CreateMLCEngine(modelId, {
            initProgressCallback,
          });
          nextCtxSize = 4096;
        }

        if (gen !== loadGeneration) {
          await createdEngine.unload().catch(() => {});
          return false;
        }

        engineInstance = createdEngine;
        activeContextWindowSize = nextCtxSize;
        loadedModelId.value = modelId;
        loadProgress.value = 100;
        loadStatusText.value = '模型已就绪，可离线对话';
        await refreshCachedModels();
        return true;
      } catch (err) {
        if (gen === loadGeneration) {
          engineInstance = null;
          loadedModelId.value = null;
          loadError.value = err instanceof Error ? err.message : '浏览器端模型加载失败';
        }
        return false;
      } finally {
        if (gen === loadGeneration) {
          loadingModelId.value = null;
          inFlightLoad = null;
        }
      }
    })();

    inFlightLoad = { modelId, promise };
    return promise;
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

    const normalizedMessages: NormalizedWebLlmMessage[] = params.messages.map((m) => ({
      role: m.role as 'system' | 'user' | 'assistant',
      content: flattenContentToText(m.content),
    }));

    const basePromptBudget = Math.max(1024, activeContextWindowSize - 768);
    const fitted = fitMessagesToContextWindow(
      normalizedMessages,
      basePromptBudget,
      activeContextWindowSize,
    );
    const safeMaxTokens = Math.min(
      params.max_tokens ?? 1024,
      Math.max(256, activeContextWindowSize - fitted.estimatedTokens - 64),
    );

    try {
      return await engineInstance.chat.completions.create({
        messages: fitted.messages,
        stream: Boolean(params.stream),
        temperature: params.temperature,
        max_tokens: safeMaxTokens,
        top_p: params.top_p,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/exceed context window size|ContextWindowSizeExceededError/i.test(msg)) {
        throw err;
      }

      const match = /prompt tokens:\s*(\d+)[\s\S]*?context window size:\s*(\d+)/i.exec(msg);
      const reportedPrompt = match ? Number(match[1]) : fitted.estimatedTokens * 1.5;
      const reportedWindow = match ? Number(match[2]) : activeContextWindowSize;
      activeContextWindowSize = reportedWindow;

      const tightBudget = Math.max(
        512,
        Math.floor(
          (reportedWindow - 512) *
            Math.min(0.75, fitted.estimatedTokens / Math.max(1, reportedPrompt)) *
            0.85,
        ),
      );
      const retried = fitMessagesToContextWindow(
        normalizedMessages,
        tightBudget,
        reportedWindow,
      );
      const retryMaxTokens = Math.min(
        params.max_tokens ?? 1024,
        Math.max(256, Math.floor(reportedWindow * 0.25)),
      );

      return await engineInstance.chat.completions.create({
        messages: retried.messages,
        stream: Boolean(params.stream),
        temperature: params.temperature,
        max_tokens: retryMaxTokens,
        top_p: params.top_p,
      });
    }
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
