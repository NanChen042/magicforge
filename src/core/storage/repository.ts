import { magicForgeDb, DEFAULT_CANVAS_ID, DEFAULT_PROJECT_ID } from './db';
import {
  cloudClearThreads,
  cloudDeleteAsset,
  cloudDeleteThread,
  cloudDeleteWorkflow,
  cloudUpsertAsset,
  cloudUpsertWorkflow,
  queueCloudCanvasUpsert,
  queueCloudThreadUpsert,
} from './cloudSync';
import type {
  AssetKind,
  AssetRecord,
  CanvasNodeRecord,
  CanvasRecord,
  MagicForgeWorkspaceBundle,
  ProjectRecord,
  StorageAdapter,
  ThreadMessageRecord,
  ThreadRecord,
  WorkflowRecord,
} from './types';

const LEGACY_SESSIONS_KEY = 'magicforge_chat_sessions';
const ACTIVE_THREAD_KEY = 'magicforge_current_session_id';
const LEGACY_CANVAS_KEY = 'magicforge_canvas_nodes_v1';
const MIGRATED_FLAG_KEY = 'magicforge_idb_migrated_v1';

/**
 * 剥离仅在当前页面生命周期有效的 blob: URL，保留可持久化的消息文本、思考链与远端/data 图片引用
 */
export function sanitizeMessagesForPersistence(messages: ThreadMessageRecord[]): ThreadMessageRecord[] {
  return messages.map((m) => {
    const clean: ThreadMessageRecord = {
      role: m.role,
      content: m.content,
    };
    if (m.reasoning) clean.reasoning = m.reasoning;
    if (m.documents && m.documents.length > 0) {
      clean.documents = m.documents.map((doc) => ({ ...doc }));
    }
    if (m.documentContext) clean.documentContext = m.documentContext;
    if (m.toolCalls && m.toolCalls.length > 0) {
      const finalizedCalls = m.toolCalls
        .filter((call) => call.status !== 'running')
        .map((call) => ({ ...call }));
      if (finalizedCalls.length > 0) {
        clean.toolCalls = finalizedCalls;
      }
    }
    if (m.webSources && m.webSources.length > 0) {
      clean.webSources = m.webSources.map((src) => ({ ...src }));
    }
    if (m.generatedDocuments && m.generatedDocuments.length > 0) {
      clean.generatedDocuments = m.generatedDocuments.map((doc) => ({ ...doc }));
    }
    if (m.usage) clean.usage = { ...m.usage };
    if (m.images && m.images.length > 0) {
      const persistedUserImages = m.images.filter(
        (u) => typeof u === 'string' && u.length > 0 && !u.startsWith('blob:'),
      );
      if (persistedUserImages.length > 0) {
        clean.images = persistedUserImages;
      }
    }
    if (m.generatedImage && m.generatedImage.url && !m.generatedImage.url.startsWith('blob:')) {
      clean.generatedImage = { ...m.generatedImage };
    }
    if (m.generatedImages && m.generatedImages.length > 0) {
      const persistedImages = m.generatedImages
        .filter((img) => img && img.url && !img.url.startsWith('blob:'))
        .map((img) => ({ ...img }));
      if (persistedImages.length > 0) {
        clean.generatedImages = persistedImages;
      }
    }
    return clean;
  });
}

class DexieStorageAdapter implements StorageAdapter {
  private migrationPromise: Promise<void> | null = null;

  private async ensureMigrated(): Promise<void> {
    if (!this.migrationPromise) {
      this.migrationPromise = this.runMigration();
    }
    return this.migrationPromise;
  }

  private async runMigration(): Promise<void> {
    await this.ensureDefaultProjectRaw();

    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(MIGRATED_FLAG_KEY) === '1') return;

    try {
      // 1. 迁移旧版 localStorage 会话历史至 IndexedDB threads 表
      const threadCount = await magicForgeDb.threads.count();
      if (threadCount === 0) {
        const rawSessions = localStorage.getItem(LEGACY_SESSIONS_KEY);
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const migratedThreads: ThreadRecord[] = parsed.map((s: any) => ({
              id: String(s.id || `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
              projectId: DEFAULT_PROJECT_ID,
              title: String(s.title || '新对话'),
              modelName: s.modelName ? String(s.modelName) : undefined,
              messages: Array.isArray(s.messages) ? sanitizeMessagesForPersistence(s.messages) : [],
              createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
              updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : Date.now(),
            }));
            await magicForgeDb.threads.bulkPut(migratedThreads);
          }
        }
      }

      // 2. 迁移旧版 sessionStorage 无限画布节点至 IndexedDB canvases 表
      const existingCanvas = await magicForgeDb.canvases.get(DEFAULT_CANVAS_ID);
      if (!existingCanvas || existingCanvas.nodes.length === 0) {
        const rawCanvas = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(LEGACY_CANVAS_KEY) : null;
        if (rawCanvas) {
          const parsedNodes = JSON.parse(rawCanvas);
          if (Array.isArray(parsedNodes) && parsedNodes.length > 0) {
            await magicForgeDb.canvases.put({
              id: DEFAULT_CANVAS_ID,
              projectId: DEFAULT_PROJECT_ID,
              name: '默认画布',
              nodes: parsedNodes as CanvasNodeRecord[],
              updatedAt: Date.now(),
            });
          }
        }
      }

      localStorage.setItem(MIGRATED_FLAG_KEY, '1');
    } catch (err) {
      console.warn('IndexedDB 历史数据迁移跳过:', err);
    }
  }

  private async ensureDefaultProjectRaw(): Promise<ProjectRecord> {
    const existing = await magicForgeDb.projects.get(DEFAULT_PROJECT_ID);
    if (existing) return existing;
    const now = Date.now();
    const record: ProjectRecord = {
      id: DEFAULT_PROJECT_ID,
      name: '默认工作区',
      description: 'MagicForge 默认本地持久化项目空间',
      createdAt: now,
      updatedAt: now,
    };
    await magicForgeDb.projects.put(record);
    return record;
  }

  async ensureDefaultProject(): Promise<ProjectRecord> {
    await this.ensureMigrated();
    return this.ensureDefaultProjectRaw();
  }

  async listThreads(projectId = DEFAULT_PROJECT_ID): Promise<ThreadRecord[]> {
    await this.ensureMigrated();
    const list = await magicForgeDb.threads.where('projectId').equals(projectId).toArray();
    return list
      .map((t) => ({
        ...t,
        messages: sanitizeMessagesForPersistence(Array.isArray(t.messages) ? t.messages : []),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async saveThread(thread: ThreadRecord): Promise<void> {
    await this.ensureMigrated();
    const record: ThreadRecord = {
      ...thread,
      projectId: thread.projectId || DEFAULT_PROJECT_ID,
      messages: sanitizeMessagesForPersistence(thread.messages),
    };
    await magicForgeDb.threads.put(record);
    queueCloudThreadUpsert(record, sanitizeMessagesForPersistence);
  }

  async deleteThread(id: string): Promise<void> {
    await this.ensureMigrated();
    await magicForgeDb.threads.delete(id);
    cloudDeleteThread(id);
  }

  async clearThreads(projectId = DEFAULT_PROJECT_ID): Promise<void> {
    await this.ensureMigrated();
    await magicForgeDb.threads.where('projectId').equals(projectId).delete();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LEGACY_SESSIONS_KEY);
      localStorage.removeItem(ACTIVE_THREAD_KEY);
    }
    cloudClearThreads(projectId);
  }

  getActiveThreadId(): string {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem(ACTIVE_THREAD_KEY) || '') : '';
  }

  setActiveThreadId(id: string): void {
    if (typeof localStorage === 'undefined') return;
    if (id) {
      localStorage.setItem(ACTIVE_THREAD_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_THREAD_KEY);
    }
  }

  async loadCanvasNodes(canvasId = DEFAULT_CANVAS_ID): Promise<CanvasNodeRecord[]> {
    await this.ensureMigrated();
    const canvas = await magicForgeDb.canvases.get(canvasId);
    return canvas?.nodes ? [...canvas.nodes] : [];
  }

  async saveCanvasNodes(nodes: CanvasNodeRecord[], canvasId = DEFAULT_CANVAS_ID): Promise<void> {
    await this.ensureMigrated();
    const safeNodes = nodes.filter(
      (n) => n && typeof n.id === 'string' && (!n.url || !n.url.startsWith('blob:')),
    );
    const record: CanvasRecord = {
      id: canvasId,
      projectId: DEFAULT_PROJECT_ID,
      name: canvasId === DEFAULT_CANVAS_ID ? '默认画布' : canvasId,
      nodes: JSON.parse(JSON.stringify(safeNodes)) as CanvasNodeRecord[],
      updatedAt: Date.now(),
    };
    await magicForgeDb.canvases.put(record);
    queueCloudCanvasUpsert(record);
  }

  async appendCanvasNode(node: CanvasNodeRecord, canvasId = DEFAULT_CANVAS_ID): Promise<CanvasNodeRecord[]> {
    await this.ensureMigrated();
    const current = await this.loadCanvasNodes(canvasId);
    const maxRight = current.length > 0 ? Math.max(...current.map((n) => n.x + n.width)) : -16;
    const placed: CanvasNodeRecord = {
      ...node,
      x: node.x ?? (current.length > 0 ? maxRight + 64 : 48),
      y: node.y ?? 48,
    };
    const next = [...current, placed];
    await this.saveCanvasNodes(next, canvasId);
    return next;
  }

  async saveAsset(asset: AssetRecord): Promise<void> {
    await this.ensureMigrated();
    if (asset.url && asset.url.startsWith('blob:')) return;
    const record: AssetRecord = {
      ...asset,
      projectId: asset.projectId || DEFAULT_PROJECT_ID,
    };
    await magicForgeDb.assets.put(record);
    cloudUpsertAsset(record);
  }

  async listAssets(kind?: AssetKind, projectId = DEFAULT_PROJECT_ID): Promise<AssetRecord[]> {
    await this.ensureMigrated();
    const all = await magicForgeDb.assets.where('projectId').equals(projectId).toArray();
    const filtered = kind ? all.filter((a) => a.kind === kind) : all;
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  }

  async deleteAsset(id: string): Promise<void> {
    await this.ensureMigrated();
    await magicForgeDb.assets.delete(id);
    cloudDeleteAsset(id);
  }

  async listWorkflows(projectId = DEFAULT_PROJECT_ID): Promise<WorkflowRecord[]> {
    await this.ensureMigrated();
    const rows = await magicForgeDb.workflows.where('projectId').equals(projectId).toArray();
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async saveWorkflow(workflow: WorkflowRecord): Promise<void> {
    await this.ensureMigrated();
    const record: WorkflowRecord = {
      ...workflow,
      projectId: workflow.projectId || DEFAULT_PROJECT_ID,
      updatedAt: workflow.updatedAt || Date.now(),
    };
    await magicForgeDb.workflows.put(record);
    cloudUpsertWorkflow(record);
  }

  async deleteWorkflow(id: string): Promise<void> {
    await this.ensureMigrated();
    await magicForgeDb.workflows.delete(id);
    cloudDeleteWorkflow(id);
  }

  async exportWorkspaceJson(): Promise<MagicForgeWorkspaceBundle> {
    await this.ensureMigrated();
    const [projects, threads, canvases, assets, workflows] = await Promise.all([
      magicForgeDb.projects.toArray(),
      magicForgeDb.threads.toArray(),
      magicForgeDb.canvases.toArray(),
      magicForgeDb.assets.toArray(),
      magicForgeDb.workflows.toArray(),
    ]);
    return {
      version: 1,
      exportedAt: Date.now(),
      projects,
      threads,
      canvases,
      assets,
      workflows,
    };
  }

  async importWorkspaceJson(bundle: MagicForgeWorkspaceBundle): Promise<void> {
    await this.ensureMigrated();
    await magicForgeDb.transaction(
      'rw',
      [magicForgeDb.projects, magicForgeDb.threads, magicForgeDb.canvases, magicForgeDb.assets, magicForgeDb.workflows],
      async () => {
        if (bundle.projects?.length) await magicForgeDb.projects.bulkPut(bundle.projects);
        if (bundle.threads?.length) await magicForgeDb.threads.bulkPut(bundle.threads);
        if (bundle.canvases?.length) await magicForgeDb.canvases.bulkPut(bundle.canvases);
        if (bundle.assets?.length) await magicForgeDb.assets.bulkPut(bundle.assets);
        if (Array.isArray(bundle.workflows) && bundle.workflows.length) {
          await magicForgeDb.workflows.bulkPut(bundle.workflows);
        }
      },
    );
  }
}

let activeAdapter: StorageAdapter = new DexieStorageAdapter();

export function setStorageAdapter(adapter: StorageAdapter): void {
  activeAdapter = adapter;
}

/**
 * 统一工作区存储入口（默认基于 IndexedDB / Dexie；后续可无缝替换为桌面本地 FS 或云端同步适配器）
 */
export const workspaceStorage: StorageAdapter = {
  ensureDefaultProject: () => activeAdapter.ensureDefaultProject(),
  listThreads: (projectId) => activeAdapter.listThreads(projectId),
  saveThread: (thread) => activeAdapter.saveThread(thread),
  deleteThread: (id) => activeAdapter.deleteThread(id),
  clearThreads: (projectId) => activeAdapter.clearThreads(projectId),
  getActiveThreadId: () => activeAdapter.getActiveThreadId(),
  setActiveThreadId: (id) => activeAdapter.setActiveThreadId(id),
  loadCanvasNodes: (canvasId) => activeAdapter.loadCanvasNodes(canvasId),
  saveCanvasNodes: (nodes, canvasId) => activeAdapter.saveCanvasNodes(nodes, canvasId),
  appendCanvasNode: (node, canvasId) => activeAdapter.appendCanvasNode(node, canvasId),
  saveAsset: (asset) => activeAdapter.saveAsset(asset),
  listAssets: (kind, projectId) => activeAdapter.listAssets(kind, projectId),
  deleteAsset: (id) => activeAdapter.deleteAsset(id),
  listWorkflows: (projectId) => activeAdapter.listWorkflows(projectId),
  saveWorkflow: (workflow) => activeAdapter.saveWorkflow(workflow),
  deleteWorkflow: (id) => activeAdapter.deleteWorkflow(id),
  exportWorkspaceJson: () => activeAdapter.exportWorkspaceJson(),
  importWorkspaceJson: (bundle) => activeAdapter.importWorkspaceJson(bundle),
};
