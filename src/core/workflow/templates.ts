import type { WorkflowGraph } from './types';

export const WORKFLOW_TEMPLATES: WorkflowGraph[] = [
  {
    id: 'tpl_prompt_to_image',
    name: '创意扩写 → 视觉生成',
    description: '将简短中文灵感交由大模型扩写为结构化英文提示词，再驱动图像节点出图。',
    updatedAt: 0,
    nodes: [
      {
        id: 'n_prompt',
        kind: 'prompt',
        title: '创意输入',
        x: 60,
        y: 160,
        config: {
          text: '一座悬浮在云海中的玻璃建筑图书馆，柔和晨光穿透棱镜，极简建筑摄影',
        },
      },
      {
        id: 'n_llm',
        kind: 'llm',
        title: '提示词扩写',
        x: 390,
        y: 140,
        config: {
          model: '',
          systemPrompt:
            '你是专业图像提示词工程师。将用户中文创意改写为一段精炼的英文生图提示词，包含主体、材质、光影、镜头与氛围描述。只输出最终英文提示词，不要附加解释。',
          promptTemplate: '{{input}}',
          temperature: 0.7,
          maxTokens: 600,
        },
      },
      {
        id: 'n_image',
        kind: 'image',
        title: '视觉生成',
        x: 720,
        y: 130,
        config: {
          model: '',
          promptOverride: '',
          negativePrompt: 'low quality, blurry, watermark, text',
          imageSize: '1024x1024',
          steps: 25,
          guidanceScale: 7.5,
        },
      },
    ],
    edges: [
      {
        id: 'e_1',
        sourceNodeId: 'n_prompt',
        sourcePortId: 'text',
        targetNodeId: 'n_llm',
        targetPortId: 'text',
      },
      {
        id: 'e_2',
        sourceNodeId: 'n_llm',
        sourcePortId: 'text',
        targetNodeId: 'n_image',
        targetPortId: 'text',
      },
    ],
  },
  {
    id: 'tpl_multimodal_story',
    name: '脚本 → 并行配图与配音',
    description: '由大模型生成短篇画面旁白脚本，并同时分发至图像生成与语音合成节点。',
    updatedAt: 0,
    nodes: [
      {
        id: 'm_prompt',
        kind: 'prompt',
        title: '故事主题',
        x: 50,
        y: 210,
        config: {
          text: '深夜雨后的近未来海岸车站，一列银白色无人电车缓缓驶入月台',
        },
      },
      {
        id: 'm_llm',
        kind: 'llm',
        title: '脚本拆解',
        x: 370,
        y: 190,
        config: {
          model: '',
          systemPrompt: '根据主题写一段 60 字以内的富有画面感的中文旁白脚本，直接输出正文。',
          promptTemplate: '{{input}}',
          temperature: 0.8,
          maxTokens: 400,
        },
      },
      {
        id: 'm_image',
        kind: 'image',
        title: '配图生成',
        x: 700,
        y: 70,
        config: {
          model: '',
          promptOverride: '',
          negativePrompt: '',
          imageSize: '1024x1024',
          steps: 25,
          guidanceScale: 7.5,
        },
      },
      {
        id: 'm_tts',
        kind: 'tts',
        title: '旁白配音',
        x: 700,
        y: 340,
        config: {
          model: '',
          voice: 'bella',
          speed: 1.0,
          responseFormat: 'mp3',
        },
      },
    ],
    edges: [
      {
        id: 'me_1',
        sourceNodeId: 'm_prompt',
        sourcePortId: 'text',
        targetNodeId: 'm_llm',
        targetPortId: 'text',
      },
      {
        id: 'me_2',
        sourceNodeId: 'm_llm',
        sourcePortId: 'text',
        targetNodeId: 'm_image',
        targetPortId: 'text',
      },
      {
        id: 'me_3',
        sourceNodeId: 'm_llm',
        sourcePortId: 'text',
        targetNodeId: 'm_tts',
        targetPortId: 'text',
      },
    ],
  },
  {
    id: 'tpl_dual_reasoning',
    name: '初稿推演 → 审校精炼',
    description: '双阶段文本推理管道：先生成结构化方案，再经第二节点执行评审与压缩精炼。',
    updatedAt: 0,
    nodes: [
      {
        id: 'd_prompt',
        kind: 'prompt',
        title: '需求输入',
        x: 60,
        y: 160,
        config: {
          text: '为模块化多模态 AI 工作台设计一份简洁的三阶段开源版本演进说明',
        },
      },
      {
        id: 'd_llm_1',
        kind: 'llm',
        title: '初稿推演',
        x: 390,
        y: 145,
        config: {
          model: '',
          systemPrompt: '你是资深技术架构师，请用清晰的分点结构起草方案。',
          promptTemplate: '{{input}}',
          temperature: 0.7,
          maxTokens: 1200,
        },
      },
      {
        id: 'd_llm_2',
        kind: 'llm',
        title: '审校精炼',
        x: 720,
        y: 145,
        config: {
          model: '',
          systemPrompt: '请删去空洞措辞，增强工程严谨性与可执行性，输出精炼后的终稿。',
          promptTemplate: '{{input}}',
          temperature: 0.4,
          maxTokens: 1000,
        },
      },
    ],
    edges: [
      {
        id: 'de_1',
        sourceNodeId: 'd_prompt',
        sourcePortId: 'text',
        targetNodeId: 'd_llm_1',
        targetPortId: 'text',
      },
      {
        id: 'de_2',
        sourceNodeId: 'd_llm_1',
        sourcePortId: 'text',
        targetNodeId: 'd_llm_2',
        targetPortId: 'text',
      },
    ],
  },
];

export function cloneWorkflowTemplate(templateId: string): WorkflowGraph {
  const source = WORKFLOW_TEMPLATES.find((t) => t.id === templateId) || WORKFLOW_TEMPLATES[0];
  const now = Date.now();
  return {
    id: `wf_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: source.name,
    description: source.description,
    updatedAt: now,
    nodes: source.nodes.map((n) => ({
      ...n,
      config: { ...n.config },
    })),
    edges: source.edges.map((e) => ({ ...e })),
  };
}

export function serializeWorkflowJson(graph: WorkflowGraph): string {
  return JSON.stringify(graph, null, 2);
}

export function parseWorkflowJson(raw: string): WorkflowGraph {
  const parsed = JSON.parse(raw) as Partial<WorkflowGraph>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('无效的工作流 JSON 文件');
  }
  if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('工作流 JSON 必须包含 nodes 和 edges 数组');
  }
  const now = Date.now();
  return {
    id: typeof parsed.id === 'string' && parsed.id.trim()
      ? parsed.id.trim()
      : `wf_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : '导入的工作流',
    description: typeof parsed.description === 'string' ? parsed.description : undefined,
    nodes: parsed.nodes,
    edges: parsed.edges,
    updatedAt: now,
  };
}
