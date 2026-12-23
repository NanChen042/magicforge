/**
 * 模型类型定义
 */
export type ModelType = 'chat' | 'reasoning' | 'multimodal' | 'ocr' | 'translate' | 'coder';

/**
 * 聊天模型运行时提供方
 */
export type ChatProvider = 'cloud' | 'ollama' | 'lmstudio' | 'webllm';

/**
 * 云端 OpenAI 兼容厂商 ID
 */
export type CloudProviderId = 'siliconflow' | 'deepseek' | 'openrouter' | 'custom';

/**
 * 模型参数协议类型
 */
export type ParamProfile = 'standard' | 'reasoning' | 'multimodal' | 'local';

/**
 * 推理模型思考力度
 */
export type ReasoningEffort = 'low' | 'medium' | 'high';

/**
 * 默认功能槽位（空字符串表示未指定，不使用硬编码兜底）
 */
export interface DefaultModelSlots {
  chat: string;
  reasoning: string;
  vision: string;
}

/**
 * 模型能力与参数协议声明
 */
export interface ModelCapabilityProfile {
  type: ModelType;
  paramProfile: ParamProfile;
  paramProfileLabel: string;
  supportsReasoning: boolean;
  supportsVision: boolean;
  supportsTools: boolean;
  params: {
    temperature: boolean;
    topP: boolean;
    topK: boolean;
    frequencyPenalty: boolean;
    presencePenalty: boolean;
    reasoningEffort: boolean;
  };
  maxTokensLimit: number;
}

/**
 * 云端 OpenAI 兼容厂商预设
 */
export interface CloudProviderPreset {
  id: CloudProviderId;
  name: string;
  baseUrl: string;
  keyUrl: string;
  note: string;
  supportsMedia?: boolean;
}

export const CLOUD_PROVIDER_PRESETS: CloudProviderPreset[] = [
  {
    id: 'siliconflow',
    name: 'SiliconFlow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    keyUrl: 'https://cloud.siliconflow.cn/account/ak',
    note: '支持对话、绘图与语音全模态（推荐）',
    supportsMedia: true,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek 官方',
    baseUrl: 'https://api.deepseek.com/v1',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    note: '官方满血 DeepSeek-V3 / R1（仅对话）',
    supportsMedia: false,
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyUrl: 'https://openrouter.ai/keys',
    note: '聚合 Claude / GPT / Gemini 等全球模型（仅对话）',
    supportsMedia: false,
  },
  {
    id: 'custom',
    name: '自定义兼容',
    baseUrl: '',
    keyUrl: '',
    note: '兼容 OneAPI / NewAPI / 火山 / 通义等',
    supportsMedia: true,
  },
];

/**
 * 根据 Base URL 推断云端厂商预设 ID
 */
export function inferCloudProviderIdByUrl(url: string): CloudProviderId {
  const normalized = (url || '').trim().replace(/\/$/, '');
  const matched = CLOUD_PROVIDER_PRESETS.find((p) => p.baseUrl && p.baseUrl === normalized);
  return matched ? matched.id : 'custom';
}

/**
 * 推荐的 Ollama 本地可拉取模型
 */
export interface RecommendedOllamaModel {
  id: string;
  name: string;
  sizeLabel: string;
  type: ModelType;
  description: string;
}

export const RECOMMENDED_OLLAMA_MODELS: RecommendedOllamaModel[] = [
  {
    id: 'deepseek-r1:8b',
    name: 'DeepSeek-R1 8B',
    sizeLabel: '~4.9 GB',
    type: 'reasoning',
    description: '深度思考逻辑推理主力',
  },
  {
    id: 'qwen3:8b',
    name: 'Qwen3 8B',
    sizeLabel: '~5.2 GB',
    type: 'reasoning',
    description: '通义千问新一代混合推理模型',
  },
  {
    id: 'qwen2.5:7b',
    name: 'Qwen2.5 7B',
    sizeLabel: '~4.7 GB',
    type: 'chat',
    description: '中文综合与日常对话首选',
  },
  {
    id: 'gemma3:4b',
    name: 'Gemma 3 4B',
    sizeLabel: '~3.3 GB',
    type: 'multimodal',
    description: '轻量多模态图文模型',
  },
  {
    id: 'llama3.2:3b',
    name: 'Llama 3.2 3B',
    sizeLabel: '~2.0 GB',
    type: 'chat',
    description: '极速轻量日常对话',
  },
  {
    id: 'qwen2.5-coder:7b',
    name: 'Qwen2.5 Coder 7B',
    sizeLabel: '~4.7 GB',
    type: 'coder',
    description: '本地代码生成与重构专精',
  },
];

/**
 * 模型配置接口
 */
export interface ModelConfig {
  id: string;           // 模型 ID，用于 API 调用
  name: string;         // 显示名称
  type: ModelType;      // 模型类型
  description: string;  // 简短描述
  free: boolean;        // 是否免费
  provider: string;     // 提供商
  capabilities?: {      // 模型支持的参数能力
    temperature?: boolean;
    topP?: boolean;
    topK?: boolean;
    frequencyPenalty?: boolean;
    presencePenalty?: boolean;
  };
}

/**
 * SiliconFlow 常用模型配置列表
 */
export const MODEL_CONFIGS: ModelConfig[] = [
  // ========== 对话型模型 ==========
  {
    id: 'deepseek-ai/DeepSeek-V3',
    name: 'DeepSeek V3',
    type: 'chat',
    description: 'DeepSeek 满血版旗舰对话模型 (671B)',
    free: false,
    provider: 'DeepSeek',
    capabilities: { temperature: true, topP: true, topK: false, frequencyPenalty: true, presencePenalty: true }
  },
  {
    id: 'Qwen/Qwen2.5-72B-Instruct',
    name: 'Qwen2.5 72B',
    type: 'chat',
    description: '通义千问 2.5 72B 满血开源旗舰模型',
    free: false,
    provider: 'Qwen'
  },
  {
    id: 'Qwen/Qwen2.5-32B-Instruct',
    name: 'Qwen2.5 32B',
    type: 'chat',
    description: '通义千问 2.5 32B 平衡性价比与强劲表现',
    free: false,
    provider: 'Qwen'
  },
  {
    id: 'Qwen/Qwen2.5-14B-Instruct',
    name: 'Qwen2.5 14B',
    type: 'chat',
    description: '通义千问 2.5 14B 快速响应模型',
    free: false,
    provider: 'Qwen'
  },
  {
    id: 'Qwen/Qwen2.5-7B-Instruct',
    name: 'Qwen2.5 7B',
    type: 'chat',
    description: '通义千问 2.5 7B，通用对话全免费',
    free: true,
    provider: 'Qwen'
  },
  {
    id: 'THUDM/glm-4-9b-chat',
    name: 'GLM-4 9B Chat',
    type: 'chat',
    description: '智谱 GLM-4 9B 对话模型，128K 上下文',
    free: true,
    provider: 'GLM'
  },
  {
    id: 'internlm/internlm2_5-7b-chat',
    name: 'InternLM2.5 7B',
    type: 'chat',
    description: '书生·浦语 2.5 7B 中英双语免费模型',
    free: true,
    provider: 'InternLM'
  },
  {
    id: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
    name: 'Llama 3.1 8B',
    type: 'chat',
    description: 'Meta 开源 Llama 3.1 8B 极速对话模型',
    free: true,
    provider: 'Meta'
  },

  // ========== 思考型推理模型 ==========
  {
    id: 'deepseek-ai/DeepSeek-R1',
    name: 'DeepSeek R1',
    type: 'reasoning',
    description: 'DeepSeek 满血版 R1 深度逻辑推理模型 (671B)',
    free: false,
    provider: 'DeepSeek',
    capabilities: { temperature: true, topP: true, topK: false, frequencyPenalty: true, presencePenalty: true }
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    name: 'DeepSeek R1 Distill 32B',
    type: 'reasoning',
    description: 'R1 蒸馏 Qwen 32B，高阶数理与深度推理',
    free: false,
    provider: 'DeepSeek'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-14B',
    name: 'DeepSeek R1 Distill 14B',
    type: 'reasoning',
    description: 'R1 蒸馏 Qwen 14B，兼具深度思考与高速率',
    free: false,
    provider: 'DeepSeek'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
    name: 'DeepSeek R1 Distill 7B',
    type: 'reasoning',
    description: 'R1 蒸馏 Qwen 7B，极速免费逻辑推理',
    free: true,
    provider: 'DeepSeek'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B',
    name: 'DeepSeek R1 Distill 1.5B',
    type: 'reasoning',
    description: 'R1 蒸馏轻量模型，超高吞吐低延迟',
    free: true,
    provider: 'DeepSeek'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    name: 'DeepSeek R1 Distill Llama 70B',
    type: 'reasoning',
    description: 'R1 蒸馏 Llama 70B 超大参数推理模型',
    free: false,
    provider: 'DeepSeek'
  },

  // ========== 代码与专精模型 ==========
  {
    id: 'Qwen/Qwen2.5-Coder-32B-Instruct',
    name: 'Qwen2.5 Coder 32B',
    type: 'coder',
    description: '通义千问 32B 旗舰代码编写与架构模型',
    free: false,
    provider: 'Qwen'
  },
  {
    id: 'Qwen/Qwen2.5-Coder-7B-Instruct',
    name: 'Qwen2.5 Coder 7B',
    type: 'coder',
    description: '通义千问代码生成与 Bug 修复模型',
    free: true,
    provider: 'Qwen'
  },

  // ========== 多模态视觉理解模型 ==========
  {
    id: 'Pro/OpenGVLab/InternVL2-8B',
    name: 'InternVL2 8B (Vision)',
    type: 'multimodal',
    description: 'OpenGVLab 视觉多模态大模型，支持高精度图文理解',
    free: false,
    provider: 'OpenGVLab',
    capabilities: { temperature: true, topP: true, topK: true, frequencyPenalty: false, presencePenalty: false }
  },
  {
    id: 'Qwen/Qwen2-VL-72B-Instruct',
    name: 'Qwen2-VL 72B (Vision)',
    type: 'multimodal',
    description: '通义千问2 旗舰视觉大模型，支持细粒度图文交互',
    free: false,
    provider: 'Qwen',
    capabilities: { temperature: true, topP: true, topK: true, frequencyPenalty: true, presencePenalty: true }
  }
];

/**
 * SiliconFlow 官方限速免费 LLM 白名单（小写精确匹配，不含 Pro/、LoRA/ 等付费前缀）
 */
const SILICONFLOW_FREE_MODEL_IDS = new Set<string>([
  'qwen/qwen3-8b',
  'qwen/qwen2.5-7b-instruct',
  'qwen/qwen2.5-coder-7b-instruct',
  'qwen/qwen2-7b-instruct',
  'qwen/qwen2-1.5b-instruct',
  'qwen/qwen1.5-7b-chat',
  'deepseek-ai/deepseek-r1-distill-qwen-7b',
  'deepseek-ai/deepseek-r1-distill-qwen-1.5b',
  'thudm/glm-4-9b-chat',
  'thudm/glm-4-9b-0414',
  'thudm/glm-z1-9b-0414',
  'thudm/glm-4.1v-9b-thinking',
  'thudm/chatglm3-6b',
  'zai-org/glm-4-9b-chat',
  'internlm/internlm2_5-7b-chat',
  'meta-llama/meta-llama-3.1-8b-instruct',
  '01-ai/yi-1.5-9b-chat-16k',
  '01-ai/yi-1.5-6b-chat',
  'mistralai/mistral-7b-instruct-v0.2',
]);

/**
 * 严格判定云端模型是否属于免费档位，避免 "27B".includes("7b") 或 Pro/、LoRA/ 误判
 */
export function isCloudModelFree(modelId: string, providerId?: CloudProviderId): boolean {
  const lower = (modelId || '').trim().toLowerCase();
  if (!lower) return false;
  if (lower.startsWith('pro/') || lower.startsWith('lora/') || lower.startsWith('vendor/')) {
    return false;
  }
  if (lower.endsWith(':free')) {
    return true;
  }
  if (providerId && providerId !== 'siliconflow') {
    return false;
  }
  return SILICONFLOW_FREE_MODEL_IDS.has(lower);
}

/**
 * 过滤非聊天/文本生成的模型（如向量嵌入、重排序、图片生成、音频模型等）
 */
export function isChatOrLLMModel(modelId: string): boolean {
  if (!modelId) return false;
  // 排除 embedding, rerank, image/diffusion, tts/asr, ocr, audio, video 等非对话模型
  const excludePattern = /(bge|embedding|embed|rerank|reranker|bce|kolors|flux|diffusion|wanx|z-image|playground|-image\b|image-edit|cosyvoice|whisper|sensevoice|telespeech|tts|ttsd|asr|audio|speech|ocr|clip|i2v|t2v|video)/i;
  return !excludePattern.test(modelId);
}

/**
 * 获取友好的模型展示名称
 */
export function getModelDisplayName(modelId: string): string {
  const config = getModelConfig(modelId);
  if (config) return config.name;
  // 解析 vendor/name 格式
  const parts = modelId.split('/');
  return parts.length > 1 ? parts.slice(1).join('/') : modelId;
}

/**
 * 默认模型 ID
 */
export const DEFAULT_MODEL_ID = '';

/**
 * 默认 API 地址
 */
export const DEFAULT_API_URL = 'https://api.siliconflow.cn/v1';

/**
 * 根据模型 ID 获取模型配置
 */
export function getModelConfig(modelId: string): ModelConfig | undefined {
  return MODEL_CONFIGS.find(m => m.id === modelId);
}

/**
 * 解析模型能力与参数协议声明（同时支持已知模型与动态 /models ID）
 */
export function resolveModelProfile(modelId: string, provider: ChatProvider = 'cloud'): ModelCapabilityProfile {
  const config = getModelConfig(modelId);
  const id = (modelId || '').trim();
  const lower = id.toLowerCase();
  const reasoning = isReasoningModel(id);
  const vision = isMultimodalModel(id);
  const isStrictOpenAiReasoning = /^(openai\/)?(o1|o3|o4)/i.test(id) || /(^|\/)o[134](-|$)/i.test(id);

  if (provider !== 'cloud') {
    const inferredType = inferLocalModelType(id);
    return {
      type: inferredType,
      paramProfile: 'local',
      paramProfileLabel: '本地推理协议',
      supportsReasoning: reasoning,
      supportsVision: provider !== 'webllm' && vision,
      supportsTools: false,
      params: {
        temperature: true,
        topP: true,
        topK: false,
        frequencyPenalty: false,
        presencePenalty: false,
        reasoningEffort: false,
      },
      maxTokensLimit: 8000,
    };
  }

  if (isStrictOpenAiReasoning) {
    return {
      type: 'reasoning',
      paramProfile: 'reasoning',
      paramProfileLabel: '深度推理协议',
      supportsReasoning: true,
      supportsVision: vision,
      supportsTools: true,
      params: {
        temperature: false,
        topP: false,
        topK: false,
        frequencyPenalty: false,
        presencePenalty: false,
        reasoningEffort: true,
      },
      maxTokensLimit: 16000,
    };
  }

  if (reasoning) {
    return {
      type: 'reasoning',
      paramProfile: 'reasoning',
      paramProfileLabel: '深度推理协议',
      supportsReasoning: true,
      supportsVision: vision,
      supportsTools: true,
      params: {
        temperature: config?.capabilities?.temperature ?? true,
        topP: config?.capabilities?.topP ?? true,
        topK: false,
        frequencyPenalty: false,
        presencePenalty: false,
        reasoningEffort: true,
      },
      maxTokensLimit: 16000,
    };
  }

  if (vision) {
    return {
      type: 'multimodal',
      paramProfile: 'multimodal',
      paramProfileLabel: '多模态视觉协议',
      supportsReasoning: false,
      supportsVision: true,
      supportsTools: true,
      params: {
        temperature: config?.capabilities?.temperature ?? true,
        topP: config?.capabilities?.topP ?? true,
        topK: config?.capabilities?.topK ?? true,
        frequencyPenalty: config?.capabilities?.frequencyPenalty ?? true,
        presencePenalty: config?.capabilities?.presencePenalty ?? true,
        reasoningEffort: false,
      },
      maxTokensLimit: 8000,
    };
  }

  const inferredType: ModelType =
    config?.type ||
    (/(coder|deepseek-coder|codellama|starcoder)/i.test(lower) ? 'coder' : 'chat');

  return {
    type: inferredType,
    paramProfile: 'standard',
    paramProfileLabel: '标准对话协议',
    supportsReasoning: false,
    supportsVision: false,
    supportsTools: true,
    params: {
      temperature: config?.capabilities?.temperature ?? true,
      topP: config?.capabilities?.topP ?? true,
      topK: config?.capabilities?.topK ?? true,
      frequencyPenalty: config?.capabilities?.frequencyPenalty ?? true,
      presencePenalty: config?.capabilities?.presencePenalty ?? true,
      reasoningEffort: false,
    },
    maxTokensLimit: 8000,
  };
}

/**
 * 获取模型配置参数支持能力
 */
export function getModelCapabilities(modelId: string, provider: ChatProvider = 'cloud') {
  return resolveModelProfile(modelId, provider).params;
}

/**
 * 判断模型是否为支持动态开关思考的混合推理模型（可通过 enable_thinking: true/false 控制，无需切换模型）
 */
export function isHybridThinkingModel(modelId: string): boolean {
  if (!modelId) return false;
  const lower = modelId.toLowerCase();
  // 专用始终思考模型（如 DeepSeek-R1 / QwQ / o1 / o3 / -Thinking）不支持关闭思考
  if (/(deepseek-r1|(^|\/|-)r1(-|$)|qwq|reasoner|-thinking\b|(^|\/)o[134](-|$))/i.test(lower)) {
    return false;
  }
  return /(qwen3|deepseek-v3\.[1-9]|glm-4\.[5-9]|glm-5|seed-oss|hunyuan-a13b|kimi-k2)/i.test(lower);
}

/**
 * 判断模型是否支持思考过程
 */
export function isReasoningModel(modelId: string): boolean {
  if (!modelId) return false;
  if (isHybridThinkingModel(modelId)) return true;
  const config = getModelConfig(modelId);
  if (config) return config.type === 'reasoning';
  const lower = modelId.toLowerCase();
  return (
    lower.includes('r1') ||
    lower.includes('reasoner') ||
    lower.includes('qwq') ||
    lower.includes('qwen3') ||
    lower.includes('deepseek-r1') ||
    lower.includes('thinking') ||
    /(^|\/)o[134](-|$)/i.test(modelId)
  );
}

/**
 * 推断本地/离线模型能力类型
 */
export function inferLocalModelType(modelId: string): ModelType {
  const lower = (modelId || '').toLowerCase();
  if (/(r1|qwq|qwen3|reasoning|reasoner|thinking)/i.test(lower)) return 'reasoning';
  if (/(vl|vision|llava|gemma3|minicpm-v|glm-4v|internvl)/i.test(lower)) return 'multimodal';
  if (/(coder|deepseek-coder|codellama|starcoder)/i.test(lower)) return 'coder';
  return 'chat';
}

/**
 * 判断模型是否支持多模态
 */
export function isMultimodalModel(modelId: string): boolean {
  if (!modelId) return false;
  const config = getModelConfig(modelId);
  if (config) return config.type === 'multimodal';
  return /(vl|vision|internvl|llava|minicpm-v|glm-4v|gpt-4o|claude-3|claude-4|gemini|qwen2\.5-vl|qwen-vl|pixtral)/i.test(modelId);
}

/**
 * 判断模型是否支持视觉输入（图片）
 */
export function supportsVision(modelId: string): boolean {
  return isMultimodalModel(modelId);
}

/**
 * 获取模型类型标签
 */
export function getModelTypeLabel(type: ModelType): string {
  const labels: Record<ModelType, string> = {
    chat: '对话',
    reasoning: '思考',
    multimodal: '多模态',
    ocr: 'OCR',
    translate: '翻译',
    coder: '代码'
  };
  return labels[type];
}

/**
 * 获取模型类型颜色
 */
export function getModelTypeColor(type: ModelType): string {
  const colors: Record<ModelType, string> = {
    chat: 'bg-blue-100 text-blue-700',
    reasoning: 'bg-purple-100 text-purple-700',
    multimodal: 'bg-emerald-100 text-emerald-700',
    ocr: 'bg-orange-100 text-orange-700',
    translate: 'bg-cyan-100 text-cyan-700',
    coder: 'bg-pink-100 text-pink-700'
  };
  return colors[type];
}
