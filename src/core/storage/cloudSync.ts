import { supabase } from '@/services/supabaseClient';
import { DEFAULT_PROJECT_ID } from './db';
import type {
  AssetRecord,
  CanvasNodeRecord,
  CanvasRecord,
  MagicForgeWorkspaceBundle,
  ThreadMessageRecord,
  ThreadRecord,
  WorkflowRecord,
} from './types';

type MessageSanitizer = (messages: ThreadMessageRecord[]) => ThreadMessageRecord[];

let activeCloudUserId = '';
let isSyncInProgress = false;
const threadDebounceTimers = new Map<string, number>();
const canvasDebounceTimers = new Map<string, number>();

const CLOUD_SYNCED_EVENT = 'magicforge:cloud-synced';

export function setCloudSyncUser(userId: string): void {
  activeCloudUserId = (userId || '').trim();
  if (!activeCloudUserId) {
    threadDebounceTimers.forEach((timer) => window.clearTimeout(timer));
    threadDebounceTimers.clear();
    canvasDebounceTimers.forEach((timer) => window.clearTimeout(timer));
    canvasDebounceTimers.clear();
  }
}

export function getCloudSyncUser(): string {
  return activeCloudUserId;
}

function toIso(ts?: number): string {
  const safe = typeof ts === 'number' && Number.isFinite(ts) && ts > 0 ? ts : Date.now();
  return new Date(safe).toISOString();
}

function fromIso(raw?: string | null, fallback = Date.now()): number {
  if (!raw) return fallback;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function serializeThreadRow(thread: ThreadRecord, userId: string, sanitize: MessageSanitizer) {
  return {
    id: thread.id,
    user_id: userId,
    project_id: thread.projectId || DEFAULT_PROJECT_ID,
    title: thread.title || '新对话',
    model_name: thread.modelName || null,
    messages: sanitize(Array.isArray(thread.messages) ? thread.messages : []),
    created_at: toIso(thread.createdAt),
    updated_at: toIso(thread.updatedAt),
  };
}

function serializeCanvasRow(canvas: CanvasRecord, userId: string) {
  const safeNodes = (canvas.nodes || []).filter(
    (n) => n && typeof n.id === 'string' && !(typeof n.url === 'string' && n.url.startsWith('blob:')),
  );
  return {
    id: canvas.id,
    user_id: userId,
    project_id: canvas.projectId || DEFAULT_PROJECT_ID,
    name: canvas.name || '默认画布',
    nodes: JSON.parse(JSON.stringify(safeNodes)) as CanvasNodeRecord[],
    updated_at: toIso(canvas.updatedAt),
  };
}

function serializeAssetRow(asset: AssetRecord, userId: string) {
  return {
    id: asset.id,
    user_id: userId,
    project_id: asset.projectId || DEFAULT_PROJECT_ID,
    kind: asset.kind,
    name: asset.name,
    url: asset.url || null,
    mime_type: asset.mimeType || null,
    prompt: asset.prompt || null,
    model: asset.model || null,
    seed: typeof asset.seed === 'number' ? asset.seed : null,
    metadata: asset.metadata || {},
    created_at: toIso(asset.createdAt),
  };
}

function serializeWorkflowRow(workflow: WorkflowRecord, userId: string) {
  return {
    id: workflow.id,
    user_id: userId,
    project_id: workflow.projectId || DEFAULT_PROJECT_ID,
    name: workflow.name || '未命名工作流',
    graph: JSON.parse(JSON.stringify(workflow)),
    updated_at: toIso(workflow.updatedAt),
  };
}

/**
 * 双向同步本地 IndexedDB 与 Supabase 云端（绝不同步 API Key）
 */
export async function syncWorkspaceWithCloud(
  userId: string,
  deps: {
    exportLocal: () => Promise<MagicForgeWorkspaceBundle>;
    importLocal: (bundle: MagicForgeWorkspaceBundle) => Promise<void>;
    sanitizeMessages: MessageSanitizer;
  },
): Promise<{ syncedAt: number; uploaded: number; downloaded: number }> {
  if (!userId || isSyncInProgress) {
    return { syncedAt: Date.now(), uploaded: 0, downloaded: 0 };
  }

  isSyncInProgress = true;
  try {
    const [localBundle, threadsRes, canvasesRes, assetsRes, workflowsRes] = await Promise.all([
      deps.exportLocal(),
      supabase.from('user_threads').select('*').eq('user_id', userId),
      supabase.from('user_canvases').select('*').eq('user_id', userId),
      supabase.from('user_assets').select('*').eq('user_id', userId),
      supabase.from('user_workflows').select('*').eq('user_id', userId),
    ]);

    if (threadsRes.error) throw threadsRes.error;
    if (canvasesRes.error) throw canvasesRes.error;
    if (assetsRes.error) throw assetsRes.error;
    if (workflowsRes.error) throw workflowsRes.error;

    const remoteThreads = (threadsRes.data || []) as any[];
    const remoteCanvases = (canvasesRes.data || []) as any[];
    const remoteAssets = (assetsRes.data || []) as any[];
    const remoteWorkflows = (workflowsRes.data || []) as any[];

    let uploaded = 0;
    let downloaded = 0;

    // 1. Merge Threads (keep newer updatedAt)
    const threadToDownload: ThreadRecord[] = [];
    const threadToUpload: ReturnType<typeof serializeThreadRow>[] = [];
    const localThreadMap = new Map(localBundle.threads.map((t) => [t.id, t]));
    const remoteThreadMap = new Map(remoteThreads.map((r) => [String(r.id), r]));

    for (const r of remoteThreads) {
      const id = String(r.id);
      const rUpdated = fromIso(r.updated_at, 0);
      const local = localThreadMap.get(id);
      if (!local || rUpdated > local.updatedAt) {
        threadToDownload.push({
          id,
          projectId: String(r.project_id || DEFAULT_PROJECT_ID),
          title: String(r.title || '新对话'),
          modelName: r.model_name ? String(r.model_name) : undefined,
          messages: deps.sanitizeMessages(Array.isArray(r.messages) ? r.messages : []),
          pinned: local?.pinned,
          titleSource: local?.titleSource,
          createdAt: fromIso(r.created_at, rUpdated || Date.now()),
          updatedAt: rUpdated || Date.now(),
        });
      }
    }
    for (const local of localBundle.threads) {
      // Skip empty placeholder "新对话" with no messages so new devices don't spam cloud rows
      const hasMessages = Array.isArray(local.messages) && local.messages.length > 0;
      const remote = remoteThreadMap.get(local.id);
      const rUpdated = remote ? fromIso(remote.updated_at, 0) : -1;
      if ((!remote && hasMessages) || (remote && local.updatedAt > rUpdated)) {
        threadToUpload.push(serializeThreadRow(local, userId, deps.sanitizeMessages));
      }
    }

    // 2. Merge Canvases (keep newer updatedAt)
    const canvasToDownload: CanvasRecord[] = [];
    const canvasToUpload: ReturnType<typeof serializeCanvasRow>[] = [];
    const localCanvasMap = new Map(localBundle.canvases.map((c) => [c.id, c]));
    const remoteCanvasMap = new Map(remoteCanvases.map((r) => [String(r.id), r]));

    for (const r of remoteCanvases) {
      const id = String(r.id);
      const rUpdated = fromIso(r.updated_at, 0);
      const local = localCanvasMap.get(id);
      if (!local || rUpdated > local.updatedAt) {
        canvasToDownload.push({
          id,
          projectId: String(r.project_id || DEFAULT_PROJECT_ID),
          name: String(r.name || '默认画布'),
          nodes: Array.isArray(r.nodes) ? r.nodes : [],
          updatedAt: rUpdated || Date.now(),
        });
      }
    }
    for (const local of localBundle.canvases) {
      const hasNodes = Array.isArray(local.nodes) && local.nodes.length > 0;
      const remote = remoteCanvasMap.get(local.id);
      const rUpdated = remote ? fromIso(remote.updated_at, 0) : -1;
      if ((!remote && hasNodes) || (remote && local.updatedAt > rUpdated)) {
        canvasToUpload.push(serializeCanvasRow(local, userId));
      }
    }

    // 3. Merge Assets (union by id)
    const assetToDownload: AssetRecord[] = [];
    const assetToUpload: ReturnType<typeof serializeAssetRow>[] = [];
    const localAssetIds = new Set(localBundle.assets.map((a) => a.id));
    const remoteAssetIds = new Set(remoteAssets.map((r) => String(r.id)));

    for (const r of remoteAssets) {
      const id = String(r.id);
      if (!localAssetIds.has(id)) {
        assetToDownload.push({
          id,
          projectId: String(r.project_id || DEFAULT_PROJECT_ID),
          kind: r.kind,
          name: String(r.name || ''),
          url: r.url ? String(r.url) : undefined,
          mimeType: r.mime_type ? String(r.mime_type) : undefined,
          prompt: r.prompt ? String(r.prompt) : undefined,
          model: r.model ? String(r.model) : undefined,
          seed: typeof r.seed === 'number' ? r.seed : null,
          metadata: r.metadata && typeof r.metadata === 'object' ? r.metadata : undefined,
          createdAt: fromIso(r.created_at, Date.now()),
        });
      }
    }
    for (const local of localBundle.assets) {
      if (local.url && local.url.startsWith('blob:')) continue;
      if (!remoteAssetIds.has(local.id)) {
        assetToUpload.push(serializeAssetRow(local, userId));
      }
    }

    // 4. Merge Workflows (keep newer updatedAt)
    const localWorkflows = localBundle.workflows || [];
    const workflowToDownload: WorkflowRecord[] = [];
    const workflowToUpload: ReturnType<typeof serializeWorkflowRow>[] = [];
    const localWorkflowMap = new Map(localWorkflows.map((w) => [w.id, w]));
    const remoteWorkflowMap = new Map(remoteWorkflows.map((r) => [String(r.id), r]));

    for (const r of remoteWorkflows) {
      const id = String(r.id);
      const rUpdated = fromIso(r.updated_at, 0);
      const local = localWorkflowMap.get(id);
      if ((!local || rUpdated > local.updatedAt) && r.graph && typeof r.graph === 'object') {
        workflowToDownload.push({
          ...(r.graph as WorkflowRecord),
          id,
          projectId: String(r.project_id || DEFAULT_PROJECT_ID),
          name: String(r.name || '未命名工作流'),
          updatedAt: rUpdated || Date.now(),
        });
      }
    }
    for (const local of localWorkflows) {
      const remote = remoteWorkflowMap.get(local.id);
      const rUpdated = remote ? fromIso(remote.updated_at, 0) : -1;
      if (!remote || local.updatedAt > rUpdated) {
        workflowToUpload.push(serializeWorkflowRow(local, userId));
      }
    }

    // Apply downloads locally
    downloaded =
      threadToDownload.length +
      canvasToDownload.length +
      assetToDownload.length +
      workflowToDownload.length;

    if (downloaded > 0) {
      await deps.importLocal({
        version: 1,
        exportedAt: Date.now(),
        projects: [],
        threads: threadToDownload,
        canvases: canvasToDownload,
        assets: assetToDownload,
        workflows: workflowToDownload,
      });
    }

    // Apply uploads to Supabase
    const uploadTasks: Promise<any>[] = [];
    if (threadToUpload.length > 0) {
      uploadTasks.push(Promise.resolve(supabase.from('user_threads').upsert(threadToUpload, { onConflict: 'user_id,id' })));
      uploaded += threadToUpload.length;
    }
    if (canvasToUpload.length > 0) {
      uploadTasks.push(Promise.resolve(supabase.from('user_canvases').upsert(canvasToUpload, { onConflict: 'user_id,id' })));
      uploaded += canvasToUpload.length;
    }
    if (assetToUpload.length > 0) {
      uploadTasks.push(Promise.resolve(supabase.from('user_assets').upsert(assetToUpload, { onConflict: 'user_id,id' })));
      uploaded += assetToUpload.length;
    }
    if (workflowToUpload.length > 0) {
      uploadTasks.push(Promise.resolve(supabase.from('user_workflows').upsert(workflowToUpload, { onConflict: 'user_id,id' })));
      uploaded += workflowToUpload.length;
    }
    if (uploadTasks.length > 0) {
      const results = await Promise.all(uploadTasks);
      for (const r of results) {
        if (r?.error) throw r.error;
      }
    }

    const syncedAt = Date.now();
    if (typeof window !== 'undefined' && downloaded > 0) {
      window.dispatchEvent(new CustomEvent(CLOUD_SYNCED_EVENT, { detail: { syncedAt, downloaded } }));
    }
    return { syncedAt, uploaded, downloaded };
  } finally {
    isSyncInProgress = false;
  }
}

export function queueCloudThreadUpsert(thread: ThreadRecord, sanitize: MessageSanitizer): void {
  const userId = activeCloudUserId;
  if (!userId || !thread?.id) return;
  if (!Array.isArray(thread.messages) || thread.messages.length === 0) return;

  const prev = threadDebounceTimers.get(thread.id);
  if (prev !== undefined) window.clearTimeout(prev);

  const timer = window.setTimeout(() => {
    threadDebounceTimers.delete(thread.id);
    if (activeCloudUserId !== userId) return;
    void supabase
      .from('user_threads')
      .upsert(serializeThreadRow(thread, userId, sanitize), { onConflict: 'user_id,id' })
      .then(({ error }) => {
        if (error) console.warn('云端同步会话失败:', error.message);
      });
  }, 1200);
  threadDebounceTimers.set(thread.id, timer);
}

export function cloudDeleteThread(id: string): void {
  const userId = activeCloudUserId;
  if (!userId || !id) return;
  const pending = threadDebounceTimers.get(id);
  if (pending !== undefined) {
    window.clearTimeout(pending);
    threadDebounceTimers.delete(id);
  }
  void supabase
    .from('user_threads')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
    .then(({ error }) => {
      if (error) console.warn('云端删除会话失败:', error.message);
    });
}

export function cloudClearThreads(projectId = DEFAULT_PROJECT_ID): void {
  const userId = activeCloudUserId;
  if (!userId) return;
  threadDebounceTimers.forEach((timer) => window.clearTimeout(timer));
  threadDebounceTimers.clear();
  void supabase
    .from('user_threads')
    .delete()
    .eq('user_id', userId)
    .eq('project_id', projectId)
    .then(({ error }) => {
      if (error) console.warn('云端清空会话失败:', error.message);
    });
}

export function queueCloudCanvasUpsert(canvas: CanvasRecord): void {
  const userId = activeCloudUserId;
  if (!userId || !canvas?.id) return;
  const prev = canvasDebounceTimers.get(canvas.id);
  if (prev !== undefined) window.clearTimeout(prev);

  const timer = window.setTimeout(() => {
    canvasDebounceTimers.delete(canvas.id);
    if (activeCloudUserId !== userId) return;
    void supabase
      .from('user_canvases')
      .upsert(serializeCanvasRow(canvas, userId), { onConflict: 'user_id,id' })
      .then(({ error }) => {
        if (error) console.warn('云端同步画布失败:', error.message);
      });
  }, 1000);
  canvasDebounceTimers.set(canvas.id, timer);
}

export function cloudUpsertAsset(asset: AssetRecord): void {
  const userId = activeCloudUserId;
  if (!userId || !asset?.id) return;
  if (asset.url && asset.url.startsWith('blob:')) return;
  void supabase
    .from('user_assets')
    .upsert(serializeAssetRow(asset, userId), { onConflict: 'user_id,id' })
    .then(({ error }) => {
      if (error) console.warn('云端同步资产失败:', error.message);
    });
}

export function cloudDeleteAsset(id: string): void {
  const userId = activeCloudUserId;
  if (!userId || !id) return;
  void supabase
    .from('user_assets')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
    .then(({ error }) => {
      if (error) console.warn('云端删除资产失败:', error.message);
    });
}

export function cloudUpsertWorkflow(workflow: WorkflowRecord): void {
  const userId = activeCloudUserId;
  if (!userId || !workflow?.id) return;
  void supabase
    .from('user_workflows')
    .upsert(serializeWorkflowRow(workflow, userId), { onConflict: 'user_id,id' })
    .then(({ error }) => {
      if (error) console.warn('云端同步工作流失败:', error.message);
    });
}

export function cloudDeleteWorkflow(id: string): void {
  const userId = activeCloudUserId;
  if (!userId || !id) return;
  void supabase
    .from('user_workflows')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
    .then(({ error }) => {
      if (error) console.warn('云端删除工作流失败:', error.message);
    });
}
