export type PortDataType = 'text' | 'image' | 'audio';

export type WorkflowNodeKind = 'prompt' | 'llm' | 'image' | 'tts';

export interface WorkflowPortDef {
  id: string;
  label: string;
  dataType: PortDataType;
  required?: boolean;
}

export interface WorkflowNodeInstance {
  id: string;
  kind: WorkflowNodeKind;
  title: string;
  x: number;
  y: number;
  config: Record<string, unknown>;
}

export interface WorkflowEdge {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
}

export interface WorkflowGraph {
  id: string;
  name: string;
  description?: string;
  nodes: WorkflowNodeInstance[];
  edges: WorkflowEdge[];
  updatedAt: number;
}

export type NodeRunStatus = 'idle' | 'running' | 'success' | 'error' | 'skipped';

export interface NodeRunOutput {
  text?: string;
  reasoning?: string;
  imageUrl?: string;
  seed?: number | null;
  audioUrl?: string;
  mimeType?: string;
}

export interface NodeRunState {
  status: NodeRunStatus;
  output?: NodeRunOutput;
  error?: string;
  durationMs?: number;
}

export interface WorkflowRunDefaults {
  chatModel: string;
  imageModel: string;
  ttsModel: string;
}

export interface NodeExecuteContext {
  node: WorkflowNodeInstance;
  inputs: Record<string, unknown>;
  defaults: WorkflowRunDefaults;
  signal?: AbortSignal;
}

export interface WorkflowNodeSchema {
  kind: WorkflowNodeKind;
  label: string;
  shortLabel: string;
  description: string;
  accent: 'blue' | 'indigo' | 'sky' | 'emerald';
  inputs: WorkflowPortDef[];
  outputs: WorkflowPortDef[];
  defaultConfig: () => Record<string, unknown>;
  execute: (ctx: NodeExecuteContext) => Promise<NodeRunOutput>;
}
