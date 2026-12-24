import { aiGateway, extractThinkFromMessage } from '@/core/ai/gateway';
import { normalizeImageSizeForModel } from '@/constants/imageGeneratorConfig';
import type {
  NodeExecuteContext,
  NodeRunOutput,
  WorkflowNodeInstance,
  WorkflowNodeKind,
  WorkflowNodeSchema,
} from './types';

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function genNodeId(kind: WorkflowNodeKind): string {
  return `wf_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

class WorkflowNodeRegistry {
  private schemas = new Map<WorkflowNodeKind, WorkflowNodeSchema>();

  register(schema: WorkflowNodeSchema): void {
    this.schemas.set(schema.kind, schema);
  }

  get(kind: WorkflowNodeKind): WorkflowNodeSchema | undefined {
    return this.schemas.get(kind);
  }

  list(): WorkflowNodeSchema[] {
    return Array.from(this.schemas.values());
  }

  createNode(kind: WorkflowNodeKind, x: number, y: number, titleOverride?: string): WorkflowNodeInstance {
    const schema = this.schemas.get(kind);
    if (!schema) {
      throw new Error(`未注册的工作流节点类型: ${kind}`);
    }
    return {
      id: genNodeId(kind),
      kind,
      title: titleOverride || schema.label,
      x,
      y,
      config: schema.defaultConfig(),
    };
  }
}

export const workflowNodeRegistry = new WorkflowNodeRegistry();

workflowNodeRegistry.register({
  kind: 'prompt',
  label: '文本输入',
  shortLabel: '文本',
  description: '提供工作流初始创意、需求或提示词',
  accent: 'blue',
  inputs: [],
  outputs: [{ id: 'text', label: '文本', dataType: 'text' }],
  defaultConfig: () => ({ text: '' }),
  async execute(ctx: NodeExecuteContext): Promise<NodeRunOutput> {
    const text = readString(ctx.node.config.text).trim();
    if (!text) {
      throw new Error('文本输入节点内容不能为空');
    }
    return { text };
  },
});

workflowNodeRegistry.register({
  kind: 'llm',
  label: '大模型推理',
  shortLabel: '推理',
  description: '调用当前选定对话或推理模型处理文本',
  accent: 'indigo',
  inputs: [{ id: 'text', label: '上游文本', dataType: 'text' }],
  outputs: [{ id: 'text', label: '生成文本', dataType: 'text' }],
  defaultConfig: () => ({
    model: '',
    systemPrompt: '',
    promptTemplate: '{{input}}',
    temperature: 0.7,
    maxTokens: 1500,
  }),
  async execute(ctx: NodeExecuteContext): Promise<NodeRunOutput> {
    const cfg = ctx.node.config;
    const model = readString(cfg.model).trim() || ctx.defaults.chatModel.trim();
    if (!model) {
      throw new Error('请先选择对话模型（顶部全局或当前节点参数）');
    }

    const upstream = readString(ctx.inputs.text).trim();
    const rawTemplate = readString(cfg.promptTemplate).trim();
    let userContent = '';
    if (rawTemplate) {
      userContent = rawTemplate.includes('{{input}}')
        ? rawTemplate.replace(/\{\{input\}\}/g, upstream)
        : upstream
          ? `${rawTemplate}\n\n${upstream}`
          : rawTemplate;
    } else {
      userContent = upstream;
    }
    userContent = userContent.trim();
    if (!userContent) {
      throw new Error('大模型推理节点缺少输入文本');
    }

    const systemPrompt = readString(cfg.systemPrompt).trim();
    const messages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      { role: 'user', content: userContent },
    ];

    const response = await aiGateway.chat({
      model,
      messages,
      temperature: readNumber(cfg.temperature, 0.7),
      maxTokens: Math.round(readNumber(cfg.maxTokens, 1500)),
      stream: false,
      signal: ctx.signal,
    });

    const message = response?.choices?.[0]?.message;
    const rawContent = readString(message?.content);
    const explicitReasoning = readString(message?.reasoning_content);
    const parsed = extractThinkFromMessage(rawContent, explicitReasoning);
    return {
      text: parsed.content.trim(),
      reasoning: parsed.reasoning.trim() || undefined,
    };
  },
});

workflowNodeRegistry.register({
  kind: 'image',
  label: '图像生成',
  shortLabel: '图像',
  description: '根据提示词或参考图生成视觉产物',
  accent: 'sky',
  inputs: [
    { id: 'text', label: '提示词', dataType: 'text', required: true },
    { id: 'image', label: '参考图', dataType: 'image' },
  ],
  outputs: [
    { id: 'image', label: '生成图像', dataType: 'image' },
    { id: 'text', label: '提示词', dataType: 'text' },
  ],
  defaultConfig: () => ({
    model: '',
    promptOverride: '',
    negativePrompt: '',
    imageSize: '1024x1024',
    steps: 25,
    guidanceScale: 7.5,
  }),
  async execute(ctx: NodeExecuteContext): Promise<NodeRunOutput> {
    const cfg = ctx.node.config;
    const model = readString(cfg.model).trim() || ctx.defaults.imageModel.trim();
    if (!model) {
      throw new Error('请先配置云端 API Key 并选择可用图像模型');
    }

    const prompt = readString(ctx.inputs.text).trim() || readString(cfg.promptOverride).trim();
    if (!prompt) {
      throw new Error('缺少提示词输入');
    }

    const refImage = readString(ctx.inputs.image).trim();
    const negativePrompt = readString(cfg.negativePrompt).trim();
    const res = await aiGateway.generateImage<{
      images?: Array<{ url: string }>;
      seed?: number;
    }>({
      model,
      prompt,
      image_size: normalizeImageSizeForModel(model, readString(cfg.imageSize) || '1024x1024'),
      batch_size: 1,
      num_inference_steps: Math.min(50, Math.max(1, Math.round(readNumber(cfg.steps, 25)))),
      ...(negativePrompt ? { negative_prompt: negativePrompt } : {}),
      ...(refImage ? { image: refImage } : {}),
      ...(ctx.signal ? { signal: ctx.signal } : {}),
    });

    const imageUrl = res?.images?.[0]?.url || '';
    if (!imageUrl) {
      throw new Error('图像接口未返回有效图片地址');
    }
    return {
      imageUrl,
      seed: typeof res?.seed === 'number' ? res.seed : null,
      text: prompt,
    };
  },
});

workflowNodeRegistry.register({
  kind: 'tts',
  label: '语音合成',
  shortLabel: '语音',
  description: '将文本转为可播放的音频流',
  accent: 'emerald',
  inputs: [{ id: 'text', label: '朗读文本', dataType: 'text', required: true }],
  outputs: [{ id: 'audio', label: '音频', dataType: 'audio' }],
  defaultConfig: () => ({
    model: '',
    voice: 'alex',
    speed: 1.0,
    responseFormat: 'mp3',
  }),
  async execute(ctx: NodeExecuteContext): Promise<NodeRunOutput> {
    const cfg = ctx.node.config;
    const model = readString(cfg.model).trim() || ctx.defaults.ttsModel.trim();
    if (!model) {
      throw new Error('请先配置云端 API Key 并选择可用语音模型');
    }

    const inputText = readString(ctx.inputs.text).trim();
    if (!inputText) {
      throw new Error('语音合成节点缺少朗读文本输入');
    }

    const blob = await aiGateway.createSpeech(
      {
        model,
        input: inputText.slice(0, 4096),
        voice: readString(cfg.voice) || 'alex',
        speed: Math.min(2.0, Math.max(0.5, readNumber(cfg.speed, 1.0))),
        response_format: readString(cfg.responseFormat) || 'mp3',
      },
      undefined,
      ctx.signal,
    );

    const audioUrl = URL.createObjectURL(blob);
    return {
      audioUrl,
      mimeType: blob.type || 'audio/mpeg',
    };
  },
});
