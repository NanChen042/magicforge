import type { WorkflowGraph } from '@/core/workflow/types';
import type { DocumentAttachmentMeta } from '@/utils/documentParser';
import type { GeneratedDocumentArtifact } from '@/utils/documentGenerator';
import type { ToolCallTrace, WebSourceItem } from '@/core/ai/tools';

export interface ProjectRecord {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ThreadMessageRecord {
  role: string;
  content: string;
  images?: string[];
  documents?: DocumentAttachmentMeta[];
  documentContext?: string;
  toolCalls?: ToolCallTrace[];
  webSources?: WebSourceItem[];
  generatedDocuments?: GeneratedDocumentArtifact[];
  reasoning?: string;
  generatedImage?: {
    url: string;
    prompt: string;
    model?: string;
    seed: number | null;
    imageSize?: string;
  };
  generatedImages?: Array<{
    url: string;
    prompt: string;
    model?: string;
    seed: number | null;
    imageSize?: string;
  }>;
  isGeneratingImage?: boolean;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_hit_tokens?: number;
  };
}

export interface ThreadRecord {
  id: string;
  projectId: string;
  title: string;
  modelName?: string;
  messages: ThreadMessageRecord[];
  pinned?: boolean;
  titleSource?: 'placeholder' | 'ai' | 'user';
  createdAt: number;
  updatedAt: number;
}

export interface CanvasNodeRecord {
  id: string;
  kind: 'generated' | 'reference';
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  prompt?: string;
  negativePrompt?: string;
  model?: string;
  seed?: number | null;
  steps?: number;
  guidanceScale?: number;
  imageSize?: string;
  parentId?: string;
  relation?: 'img2img' | 'seed-variant' | 'bg-removed';
  createdAt: number;
}

export interface CanvasRecord {
  id: string;
  projectId: string;
  name: string;
  nodes: CanvasNodeRecord[];
  updatedAt: number;
}

export type AssetKind = 'image' | 'audio' | 'text' | 'document';

export interface AssetRecord {
  id: string;
  projectId: string;
  kind: AssetKind;
  name: string;
  url?: string;
  mimeType?: string;
  prompt?: string;
  model?: string;
  seed?: number | null;
  metadata?: Record<string, unknown>;
  createdAt: number;
}

export interface WorkflowRecord extends WorkflowGraph {
  projectId: string;
}

export interface MagicForgeWorkspaceBundle {
  version: 1;
  exportedAt: number;
  projects: ProjectRecord[];
  threads: ThreadRecord[];
  canvases: CanvasRecord[];
  assets: AssetRecord[];
  workflows?: WorkflowRecord[];
}

export interface StorageAdapter {
  ensureDefaultProject(): Promise<ProjectRecord>;
  listThreads(projectId?: string): Promise<ThreadRecord[]>;
  saveThread(thread: ThreadRecord): Promise<void>;
  deleteThread(id: string): Promise<void>;
  clearThreads(projectId?: string): Promise<void>;
  getActiveThreadId(): string;
  setActiveThreadId(id: string): void;
  loadCanvasNodes(canvasId?: string): Promise<CanvasNodeRecord[]>;
  saveCanvasNodes(nodes: CanvasNodeRecord[], canvasId?: string): Promise<void>;
  appendCanvasNode(node: CanvasNodeRecord, canvasId?: string): Promise<CanvasNodeRecord[]>;
  saveAsset(asset: AssetRecord): Promise<void>;
  listAssets(kind?: AssetKind, projectId?: string): Promise<AssetRecord[]>;
  deleteAsset(id: string): Promise<void>;
  listWorkflows(projectId?: string): Promise<WorkflowRecord[]>;
  saveWorkflow(workflow: WorkflowRecord): Promise<void>;
  deleteWorkflow(id: string): Promise<void>;
  exportWorkspaceJson(): Promise<MagicForgeWorkspaceBundle>;
  importWorkspaceJson(bundle: MagicForgeWorkspaceBundle): Promise<void>;
}
