import DeepseekClient from '@/services/DeepseekClient';
import { SiliconFlowClient, type SiliconFlowModel, type SiliconFlowModelSubType, type SpeechRequest } from '@/services/siliconFlowClient';
import { API_CONFIG } from '@/services/deepseekService';
import { useApiStore } from '@/stores/api';
import { isHybridThinkingModel, resolveModelProfile, type ChatProvider, type ReasoningEffort } from '@/constants/modelConfig';
import { useWebLlm } from '@/services/webLlmService';

export type GatewayContentPart = {
  type: string;
  text?: string;
  image_url?: { url: string };
};

export interface GatewayToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface OpenAiToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface GatewayMessage {
  role: string;
  content: string | GatewayContentPart[] | null;
  tool_calls?: GatewayToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface GatewayChatRequest {
  messages: GatewayMessage[];
  model?: string;
  provider?: ChatProvider;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  reasoningEffort?: ReasoningEffort;
  enableThinking?: boolean;
  tools?: OpenAiToolDefinition[];
  toolChoice?: 'auto' | 'none';
  stream?: boolean;
  includeUsage?: boolean;
  signal?: AbortSignal;
}

export interface GatewayImageRequest {
  model: string;
  prompt: string;
  image_size: string;
  batch_size: number;
  num_inference_steps: number;
  guidance_scale?: number;
  negative_prompt?: string;
  seed?: number;
  image?: string;
  images?: Array<{ url: string }>;
  signal?: AbortSignal;
}

export interface GatewayConnectionOverride {
  apiUrl?: string;
  apiKey?: string;
  subType?: SiliconFlowModelSubType;
}

export interface AiTransportAdapter {
  chat(req: GatewayChatRequest): Promise<any>;
  generateImage<T = any>(req: GatewayImageRequest, override?: GatewayConnectionOverride): Promise<T>;
  createSpeech(req: SpeechRequest, override?: GatewayConnectionOverride, signal?: AbortSignal): Promise<Blob>;
  transcribeAudio(file: File, model: string, override?: GatewayConnectionOverride): Promise<{ text: string }>;
  listCloudModels(override?: GatewayConnectionOverride): Promise<SiliconFlowModel[]>;
  interrupt(): void;
}

/**
 * 实时拆分内嵌在正文中的 <think>...</think> 思考过程
 * 兼容 Ollama DeepSeek-R1 / Qwen3 / LM Studio / WebLLM 等无独立 reasoning_content 字段的流
 */
export function splitInlineThinkTags(raw: string): { reasoning: string; content: string } | null {
  const openIdx = raw.indexOf('<think>');
  if (openIdx === -1) return null;
  const closeIdx = raw.indexOf('</think>', openIdx + 7);
  if (closeIdx === -1) {
    return {
      reasoning: raw.slice(openIdx + 7).replace(/^\s+/, ''),
      content: raw.slice(0, openIdx).trim(),
    };
  }
  const reasoning = raw.slice(openIdx + 7, closeIdx).trim();
  const before = raw.slice(0, openIdx).trim();
  const after = raw.slice(closeIdx + 8).replace(/^\s+/, '');
  return {
    reasoning,
    content: before ? `${before}\n${after}` : after,
  };
}

/**
 * 若响应正文内嵌了 <think>...</think>，提取干净的 reasoning 与 content
 */
export function extractThinkFromMessage(rawContent: string, explicitReasoning = ''): {
  content: string;
  reasoning: string;
} {
  if (explicitReasoning) {
    return { content: rawContent, reasoning: explicitReasoning };
  }
  if (!rawContent || !rawContent.includes('<think>')) {
    return { content: rawContent, reasoning: '' };
  }
  const parsed = splitInlineThinkTags(rawContent);
  return parsed ? { content: parsed.content, reasoning: parsed.reasoning } : { content: rawContent, reasoning: '' };
}

class DirectBrowserTransport implements AiTransportAdapter {
  private getStoreContext() {
    const store = useApiStore();
    return {
      provider: store.activeProvider,
      apiUrl: store.apiUrl || API_CONFIG.baseUrl,
      apiKey: store.apiKey || API_CONFIG.apiKey,
      mediaApiUrl: store.mediaApiUrl || store.apiUrl || API_CONFIG.baseUrl,
      mediaApiKey: store.mediaApiKey || store.apiKey || API_CONFIG.apiKey,
      modelName: store.modelName || API_CONFIG.model,
      ollamaUrl: store.ollamaUrl || 'http://localhost:11434',
      lmStudioUrl: store.lmStudioUrl || 'http://localhost:1234',
    };
  }

  private getCloudClient(override?: GatewayConnectionOverride) {
    const ctx = this.getStoreContext();
    return new SiliconFlowClient({
      apiUrl: override?.apiUrl || ctx.apiUrl,
      apiKey: override?.apiKey ?? ctx.apiKey,
    });
  }

  private getMediaCloudClient(override?: GatewayConnectionOverride) {
    const ctx = this.getStoreContext();
    return new SiliconFlowClient({
      apiUrl: override?.apiUrl || ctx.mediaApiUrl,
      apiKey: override?.apiKey ?? ctx.mediaApiKey,
    });
  }

  private resolveChatEndpoint(provider: ChatProvider, ctx: ReturnType<DirectBrowserTransport['getStoreContext']>, overrideUrl?: string) {
    if (overrideUrl) return overrideUrl;
    if (provider === 'ollama') {
      return `${ctx.ollamaUrl.replace(/\/$/, '').replace(/\/(api|v1)$/i, '')}/v1`;
    }
    if (provider === 'lmstudio') {
      return `${ctx.lmStudioUrl.replace(/\/$/, '').replace(/\/v1$/i, '')}/v1`;
    }
    return ctx.apiUrl;
  }

  async chat(req: GatewayChatRequest): Promise<any> {
    const ctx = this.getStoreContext();
    const provider: ChatProvider = req.provider ?? (req.baseUrl ? 'cloud' : ctx.provider);
    const model = (req.model ?? ctx.modelName ?? '').trim();
    if (!model) {
      throw new Error('请先在模型选择器中选择一个可用模型');
    }
    const profile = resolveModelProfile(model, provider);
    const caps = profile.params;

    if (provider === 'webllm') {
      const webLlm = useWebLlm();
      const webMessages = req.messages
        .filter((m) => m.role !== 'tool')
        .map((m) => ({
          role: m.role,
          content: m.content ?? '',
        }));
      return webLlm.chatCompletion({
        model,
        messages: webMessages,
        stream: Boolean(req.stream),
        temperature: caps.temperature ? (req.temperature ?? API_CONFIG.temperature) : undefined,
        max_tokens: Math.min(req.maxTokens ?? API_CONFIG.maxTokens, profile.maxTokensLimit),
        top_p: caps.topP ? (req.topP ?? API_CONFIG.topP) : undefined,
      });
    }

    const baseURL = this.resolveChatEndpoint(provider, ctx, req.baseUrl);
    const apiKey = provider === 'cloud' ? (req.apiKey ?? ctx.apiKey) : '';
    const hybridThinking = provider === 'cloud' && isHybridThinkingModel(model);
    const isSiliconFlow = provider === 'cloud' && baseURL.toLowerCase().includes('siliconflow');
    const stream = Boolean(req.stream);
    const includeUsage = stream && provider === 'cloud' && req.includeUsage !== false;
    const enableTools = provider === 'cloud' && profile.supportsTools && Boolean(req.tools && req.tools.length > 0);

    // SiliconFlow docs: DeepSeek-V3.1 must disable thinking when invoking Function Calling
    let effectiveEnableThinking = hybridThinking ? req.enableThinking : undefined;
    if (isSiliconFlow && enableTools && /deepseek-v3\.1/i.test(model)) {
      effectiveEnableThinking = false;
    }

    const thinkingBudget =
      isSiliconFlow && (hybridThinking || profile.supportsReasoning) && effectiveEnableThinking !== false
        ? (req.reasoningEffort === 'low' ? 1024 : req.reasoningEffort === 'high' ? 12288 : 4096)
        : undefined;

    const client = new DeepseekClient({
      apiKey,
      baseURL,
      model,
      temperature: caps.temperature ? (req.temperature ?? API_CONFIG.temperature) : undefined,
      maxTokens: Math.min(req.maxTokens ?? API_CONFIG.maxTokens, profile.maxTokensLimit),
      topP: caps.topP ? (req.topP ?? API_CONFIG.topP) : undefined,
      topK: provider === 'cloud' && caps.topK ? req.topK : undefined,
      frequencyPenalty: provider === 'cloud' && caps.frequencyPenalty ? req.frequencyPenalty : undefined,
      presencePenalty: provider === 'cloud' && caps.presencePenalty ? req.presencePenalty : undefined,
      enableThinking: effectiveEnableThinking,
      thinkingBudget,
      reasoningEffort:
        provider === 'cloud' && caps.reasoningEffort && effectiveEnableThinking !== false
          ? req.reasoningEffort
          : undefined,
    });

    return client.chat.completions.create({
      messages: req.messages,
      stream,
      ...(enableTools ? { tools: req.tools, tool_choice: req.toolChoice || 'auto' } : {}),
      ...(includeUsage ? { stream_options: { include_usage: true } } : {}),
      ...(req.signal ? { signal: req.signal } : {}),
    });
  }

  async generateImage<T = any>(req: GatewayImageRequest, override?: GatewayConnectionOverride): Promise<T> {
    if (!req.model?.trim()) {
      throw new Error('请先选择一个可用的图像模型');
    }
    const { signal, ...body } = req;
    return this.getMediaCloudClient(override).generateImage<T>(body, signal);
  }

  async createSpeech(req: SpeechRequest, override?: GatewayConnectionOverride, signal?: AbortSignal): Promise<Blob> {
    return this.getMediaCloudClient(override).createSpeech(req, signal);
  }

  async transcribeAudio(file: File, model: string, override?: GatewayConnectionOverride): Promise<{ text: string }> {
    return this.getMediaCloudClient(override).transcribeAudio(file, model);
  }

  async listCloudModels(override?: GatewayConnectionOverride): Promise<SiliconFlowModel[]> {
    return this.getCloudClient(override).listModels(override?.subType);
  }

  interrupt(): void {
    const store = useApiStore();
    if (store.activeProvider === 'webllm') {
      useWebLlm().interrupt();
    }
  }
}

class AiGateway {
  private transport: AiTransportAdapter;

  constructor(initialTransport: AiTransportAdapter) {
    this.transport = initialTransport;
  }

  /**
   * 替换底层传输适配器（预留云端 BFF 代理 / Tauri 桌面端原生传输接入点）
   */
  setTransport(adapter: AiTransportAdapter): void {
    this.transport = adapter;
  }

  getTransport(): AiTransportAdapter {
    return this.transport;
  }

  chat(req: GatewayChatRequest): Promise<any> {
    return this.transport.chat(req);
  }

  generateImage<T = any>(req: GatewayImageRequest, override?: GatewayConnectionOverride): Promise<T> {
    return this.transport.generateImage<T>(req, override);
  }

  createSpeech(req: SpeechRequest, override?: GatewayConnectionOverride, signal?: AbortSignal): Promise<Blob> {
    return this.transport.createSpeech(req, override, signal);
  }

  transcribeAudio(file: File, model: string, override?: GatewayConnectionOverride): Promise<{ text: string }> {
    return this.transport.transcribeAudio(file, model, override);
  }

  listCloudModels(override?: GatewayConnectionOverride): Promise<SiliconFlowModel[]> {
    return this.transport.listCloudModels(override);
  }

  interrupt(): void {
    this.transport.interrupt();
  }
}

export const aiGateway = new AiGateway(new DirectBrowserTransport());
