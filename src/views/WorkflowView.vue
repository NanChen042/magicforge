<template>
  <div class="flex flex-col h-full w-full min-h-0 bg-transparent text-slate-900">
    <!-- 顶部工具栏：桌面端单行，移动端优雅双行（主操作永不溢出屏幕） -->
    <div class="shrink-0 border-b border-slate-200/80 bg-white">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 px-3 sm:px-4 py-2 lg:h-14 lg:py-0">
        <!-- 行 1（移动端始终完整可见）：工作流名称 + 移动端配置按钮 + 运行主按钮 -->
        <div class="flex items-center justify-between gap-2 min-w-0">
          <input
            v-model="workflow.name"
            type="text"
            aria-label="工作流名称"
            class="min-w-0 flex-1 lg:w-52 lg:flex-none rounded-lg border border-transparent hover:border-slate-200 focus:border-blue-500 bg-transparent focus:bg-white px-2 py-1 text-sm font-semibold text-slate-900 outline-none transition-colors truncate"
          />

          <div class="flex items-center gap-1.5 shrink-0 lg:hidden">
            <button
              type="button"
              @click="mobileInspectorOpen = true"
              class="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              配置 / 日志
            </button>
            <button
              v-if="!isRunning"
              type="button"
              @click="runWorkflow()"
              class="min-h-[36px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              运行
            </button>
            <button
              v-else
              type="button"
              @click="stopWorkflow"
              class="min-h-[36px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              停止
            </button>
          </div>
        </div>

        <!-- 行 2（移动端可横滑不露滚动条，桌面端内联排布） -->
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:overflow-visible lg:flex-1 lg:justify-between">
          <div class="flex items-center gap-1.5 shrink-0">
            <select
              class="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
              value=""
              @change="handleTemplateOrSavedChange"
            >
              <option value="" disabled>模板 / 已存...</option>
              <optgroup label="内置工作流模板">
                <option v-for="tpl in WORKFLOW_TEMPLATES" :key="tpl.id" :value="`tpl:${tpl.id}`">
                  {{ tpl.name }}
                </option>
              </optgroup>
              <optgroup v-if="savedWorkflows.length > 0" label="本地已保存">
                <option v-for="item in savedWorkflows" :key="item.id" :value="`saved:${item.id}`">
                  {{ item.name }}
                </option>
              </optgroup>
            </select>

            <div class="hidden md:block w-px h-5 bg-slate-200 mx-0.5" />

            <button
              v-for="item in addableNodes"
              :key="item.kind"
              type="button"
              @click="addNode(item.kind)"
              class="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-blue-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              + {{ item.shortLabel }}
            </button>
          </div>

          <div class="flex items-center gap-1.5 shrink-0 pl-1">
            <button
              v-if="savedWorkflows.some((w) => w.id === workflow.id)"
              type="button"
              @click="deleteCurrentWorkflow"
              class="min-h-[34px] px-2.5 py-1 rounded-lg border border-rose-200/80 bg-white hover:bg-rose-50 text-xs font-medium text-rose-600 cursor-pointer whitespace-nowrap"
              title="删除当前已保存的工作流"
            >
              删除
            </button>

            <button
              v-if="!apiStore.apiKey && !apiStore.mediaApiKey"
              type="button"
              @click="apiStore.openSettingsModal('cloud')"
              class="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-700 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>配置密钥</span>
            </button>

            <button
              type="button"
              @click="autoLayout"
              class="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              自动排版
            </button>

            <button
              type="button"
              @click="exportJson"
              class="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              导出
            </button>

            <button
              type="button"
              @click="importInputRef?.click()"
              class="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              导入
            </button>
            <input ref="importInputRef" type="file" accept=".json,application/json" class="hidden" @change="handleImportJson" />

            <div
              v-if="workflowAgentStatus"
              class="hidden lg:inline-flex items-center gap-1.5 pl-1 pr-2.5 min-h-[30px] rounded-full border text-[11px] font-medium whitespace-nowrap"
              :class="workflowAgentStatus.state === 'error'
                ? 'bg-rose-50/85 border-rose-200/80 text-rose-700'
                : 'bg-blue-50/80 border-blue-100/90 text-blue-700'"
            >
              <ParticleAgent
                density="mini"
                :state="workflowAgentStatus.state"
                theme="light"
                bg-class="bg-transparent"
                :follow-cursor="false"
                class="w-6 h-6 shrink-0"
              />
              <span>{{ workflowAgentStatus.label }}</span>
            </div>

            <button
              v-if="!isRunning"
              type="button"
              @click="runWorkflow()"
              class="hidden lg:inline-flex items-center min-h-[34px] px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              运行工作流
            </button>
            <button
              v-else
              type="button"
              @click="stopWorkflow"
              class="hidden lg:inline-flex items-center min-h-[34px] px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              停止执行
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 主舞台：画布独占移动端全宽，桌面端并排显示右侧检查器 -->
    <div class="flex-1 flex min-h-0 overflow-hidden relative">
      <WorkflowCanvas
        :nodes="workflow.nodes"
        :edges="workflow.edges"
        :run-states="runStates"
        :selected-node-id="selectedNodeId"
        @select-node="selectedNodeId = $event"
        @open-inspector="mobileInspectorOpen = true"
        @move-node="handleMoveNode"
        @connect-edge="handleConnectEdge"
        @delete-edge="handleDeleteEdge"
      />
      <div class="hidden lg:flex w-80 shrink-0 min-h-0">
        <WorkflowInspector
          :node="selectedNode"
          :state="selectedNodeId ? (runStates[selectedNodeId] || null) : null"
          :defaults="runDefaults"
          :chat-models="chatModels"
          :image-models="imageModels"
          :tts-models="ttsModels"
          :logs="logs"
          :is-running="isRunning"
          @update-title="handleUpdateTitle"
          @update-config="handleUpdateConfig"
          @run-node="(id) => runWorkflow(id)"
          @delete-node="handleDeleteNode"
        />
      </div>
    </div>

    <!-- 移动端底部抽屉检查器 -->
    <Teleport to="body">
      <div v-if="mobileInspectorOpen" class="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
        <div class="absolute inset-0 bg-slate-900/35 backdrop-blur-xs" @click="mobileInspectorOpen = false" />
        <div class="relative bg-white rounded-t-2xl border-t border-slate-200 shadow-2xl max-h-[78dvh] flex flex-col overflow-hidden">
          <div class="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 shrink-0">
            <span class="w-9 h-1 rounded-full bg-slate-200 mx-auto absolute left-1/2 -translate-x-1/2 top-2" aria-hidden="true" />
            <span class="text-xs font-semibold text-slate-700 pt-1">节点配置与日志</span>
            <button
              type="button"
              aria-label="关闭检查器"
              @click="mobileInspectorOpen = false"
              class="w-9 h-9 -mr-2 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div class="flex-1 min-h-0 flex flex-col overflow-hidden">
            <WorkflowInspector
              mobile-sheet
              :node="selectedNode"
              :state="selectedNodeId ? (runStates[selectedNodeId] || null) : null"
              :defaults="runDefaults"
              :chat-models="chatModels"
              :image-models="imageModels"
              :tts-models="ttsModels"
              :logs="logs"
              :is-running="isRunning"
              @update-title="handleUpdateTitle"
              @update-config="handleUpdateConfig"
              @run-node="(id) => { mobileInspectorOpen = false; runWorkflow(id) }"
              @delete-node="(id) => { handleDeleteNode(id); mobileInspectorOpen = false }"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import WorkflowCanvas from '@/components/workflow/WorkflowCanvas.vue';
import WorkflowInspector from '@/components/workflow/WorkflowInspector.vue';
import ParticleAgent from '@/components/ui/ParticleAgent.vue';
import type { ParticleAgentState } from '@/utils/particleAgentEngine';
import { aiGateway } from '@/core/ai/gateway';
import { DEFAULT_PROJECT_ID } from '@/core/storage/db';
import { workspaceStorage } from '@/core/storage/repository';
import type { WorkflowRecord } from '@/core/storage/types';
import { isChatOrLLMModel } from '@/constants/modelConfig';
import { isTextToImageModel, isTtsModel, pickPreferredImageModel } from '@/services/siliconFlowClient';
import { useApiStore } from '@/stores/api';
import { workflowNodeRegistry } from '@/core/workflow/registry';
import { runWorkflowGraph, topologicalSort, type WorkflowLogEntry } from '@/core/workflow/runner';
import {
  WORKFLOW_TEMPLATES,
  cloneWorkflowTemplate,
  parseWorkflowJson,
  serializeWorkflowJson,
} from '@/core/workflow/templates';
import type {
  NodeRunOutput,
  NodeRunState,
  WorkflowGraph,
  WorkflowNodeKind,
  WorkflowRunDefaults,
} from '@/core/workflow/types';

const apiStore = useApiStore();
const addableNodes = workflowNodeRegistry.list();
const importInputRef = ref<HTMLInputElement | null>(null);

const initialGraph = cloneWorkflowTemplate(WORKFLOW_TEMPLATES[0].id);
const workflow = reactive<WorkflowGraph>({
  id: initialGraph.id,
  name: initialGraph.name,
  description: initialGraph.description,
  nodes: initialGraph.nodes,
  edges: initialGraph.edges,
  updatedAt: initialGraph.updatedAt,
});

const savedWorkflows = ref<WorkflowRecord[]>([]);
const selectedNodeId = ref<string | null>(workflow.nodes[0]?.id || null);
const mobileInspectorOpen = ref(false);
const runStates = ref<Record<string, NodeRunState>>({});
const logs = ref<WorkflowLogEntry[]>([]);
const isRunning = ref(false);
const isHydrated = ref(false);

const chatModels = ref<string[]>([]);
const imageModels = ref<string[]>([]);
const ttsModels = ref<string[]>([]);

let abortController: AbortController | null = null;
let saveTimer: number | null = null;
const trackedAudioUrls = new Set<string>();

const selectedNode = computed(() => workflow.nodes.find((n) => n.id === selectedNodeId.value) || null);

const workflowAgentStatus = computed<{ state: ParticleAgentState; label: string } | null>(() => {
  if (isRunning.value) {
    const runningNode = workflow.nodes.find((n) => runStates.value[n.id]?.status === 'running');
    if (runningNode?.kind === 'tts') return { state: 'voice', label: '语音节点运行中' };
    if (runningNode?.kind === 'image') return { state: 'research', label: '生图节点运行中' };
    if (runningNode?.kind === 'llm') return { state: 'thinking', label: '推理节点运行中' };
    return { state: 'streaming', label: '工作流执行中' };
  }
  const hasError = Object.values(runStates.value).some((s) => s.status === 'error');
  if (hasError) return { state: 'error', label: '节点执行异常' };
  return null;
});

const runDefaults = computed<WorkflowRunDefaults>(() => ({
  chatModel: apiStore.modelName || '',
  imageModel: imageModels.value[0] || '',
  ttsModel: ttsModels.value[0] || '',
}));

const revokeAudioUrls = () => {
  trackedAudioUrls.forEach((url) => URL.revokeObjectURL(url));
  trackedAudioUrls.clear();
};

const loadCloudModels = async () => {
  if (apiStore.apiKey.trim()) {
    try {
      const models = await aiGateway.listCloudModels({ apiUrl: apiStore.apiUrl, apiKey: apiStore.apiKey });
      chatModels.value = models.filter((m) => isChatOrLLMModel(m.id)).map((m) => m.id).sort();
    } catch (err) {
      chatModels.value = [];
      console.warn('工作流加载对话模型列表失败:', err);
    }
  } else {
    chatModels.value = [];
  }

  if (apiStore.mediaApiKey.trim()) {
    try {
      const mediaModels = await aiGateway.listCloudModels({ apiUrl: apiStore.mediaApiUrl, apiKey: apiStore.mediaApiKey });
      const t2i = mediaModels.filter((m) => isTextToImageModel(m.id));
      const preferred = pickPreferredImageModel(t2i);
      const sortedImg = t2i.map((m) => m.id).sort();
      imageModels.value = preferred ? [preferred, ...sortedImg.filter((id) => id !== preferred)] : sortedImg;
      ttsModels.value = mediaModels.filter((m) => isTtsModel(m.id)).map((m) => m.id).sort();
    } catch (err) {
      imageModels.value = [];
      ttsModels.value = [];
      console.warn('工作流加载媒体模型列表失败:', err);
    }
  } else {
    imageModels.value = [];
    ttsModels.value = [];
  }
};

const applyGraph = (next: WorkflowGraph) => {
  revokeAudioUrls();
  workflow.id = next.id;
  workflow.name = next.name;
  workflow.description = next.description;
  workflow.nodes = next.nodes.map((n) => ({ ...n, config: { ...n.config } }));
  workflow.edges = next.edges.map((e) => ({ ...e }));
  workflow.updatedAt = next.updatedAt;
  selectedNodeId.value = workflow.nodes[0]?.id || null;
  runStates.value = {};
  logs.value = [];
};

const persistNow = async () => {
  workflow.updatedAt = Date.now();
  const record: WorkflowRecord = {
    id: workflow.id,
    projectId: DEFAULT_PROJECT_ID,
    name: workflow.name,
    description: workflow.description,
    nodes: workflow.nodes.map((n) => ({ ...n, config: { ...n.config } })),
    edges: workflow.edges.map((e) => ({ ...e })),
    updatedAt: workflow.updatedAt,
  };
  try {
    await workspaceStorage.saveWorkflow(record);
    const idx = savedWorkflows.value.findIndex((w) => w.id === record.id);
    if (idx >= 0) savedWorkflows.value[idx] = record;
    else savedWorkflows.value.unshift(record);
  } catch (err) {
    console.warn('保存工作流到 IndexedDB 失败:', err);
  }
};

watch(
  () => ({ name: workflow.name, nodes: workflow.nodes, edges: workflow.edges }),
  () => {
    if (!isHydrated.value) return;
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => { void persistNow(); }, 400);
  },
  { deep: true },
);

watch(() => [apiStore.apiKey, apiStore.apiUrl], () => { void loadCloudModels(); });

const addNode = (kind: WorkflowNodeKind) => {
  const count = workflow.nodes.length;
  const node = workflowNodeRegistry.createNode(kind, 80 + (count % 4) * 90, 90 + (count % 3) * 110);
  workflow.nodes.push(node);
  selectedNodeId.value = node.id;
};

const handleMoveNode = ({ id, x, y }: { id: string; x: number; y: number }) => {
  const target = workflow.nodes.find((n) => n.id === id);
  if (target) {
    target.x = x;
    target.y = y;
  }
};

const handleConnectEdge = (payload: { sourceNodeId: string; sourcePortId: string; targetNodeId: string; targetPortId: string }) => {
  const exists = workflow.edges.some(
    (e) =>
      e.sourceNodeId === payload.sourceNodeId &&
      e.sourcePortId === payload.sourcePortId &&
      e.targetNodeId === payload.targetNodeId &&
      e.targetPortId === payload.targetPortId,
  );
  if (exists) return;
  workflow.edges.push({
    id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...payload,
  });
};

const handleDeleteEdge = (edgeId: string) => {
  workflow.edges = workflow.edges.filter((e) => e.id !== edgeId);
};

const handleUpdateTitle = (title: string) => {
  if (selectedNode.value) selectedNode.value.title = title;
};

const handleUpdateConfig = ({ key, value }: { key: string; value: unknown }) => {
  if (selectedNode.value) selectedNode.value.config[key] = value;
};

const handleDeleteNode = (nodeId: string) => {
  workflow.nodes = workflow.nodes.filter((n) => n.id !== nodeId);
  workflow.edges = workflow.edges.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId);
  if (selectedNodeId.value === nodeId) {
    selectedNodeId.value = workflow.nodes[0]?.id || null;
  }
};

const autoLayout = () => {
  let ordered = workflow.nodes;
  try {
    ordered = topologicalSort(workflow.nodes, workflow.edges);
  } catch (err) {
    ElMessage.warning(err instanceof Error ? err.message : '无法自动排版');
    return;
  }
  const depth = new Map<string, number>();
  for (const node of ordered) {
    const incoming = workflow.edges.filter((e) => e.targetNodeId === node.id);
    const maxParent = incoming.reduce((acc, e) => Math.max(acc, depth.get(e.sourceNodeId) ?? -1), -1);
    depth.set(node.id, maxParent + 1);
  }
  const colRows = new Map<number, number>();
  for (const node of ordered) {
    const col = depth.get(node.id) ?? 0;
    const row = colRows.get(col) ?? 0;
    node.x = 60 + col * 330;
    node.y = 80 + row * 240;
    colRows.set(col, row + 1);
  }
};

const handleTemplateOrSavedChange = (e: Event) => {
  const select = e.target as HTMLSelectElement;
  const val = select.value;
  select.value = '';
  if (val.startsWith('tpl:')) {
    applyGraph(cloneWorkflowTemplate(val.slice(4)));
    ElMessage.success('已载入工作流模板');
  } else if (val.startsWith('saved:')) {
    const found = savedWorkflows.value.find((w) => w.id === val.slice(6));
    if (found) applyGraph(found);
  }
};

const exportJson = () => {
  const blob = new Blob([serializeWorkflowJson(workflow)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${workflow.name || 'magicforge-workflow'}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

const handleImportJson = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const graph = parseWorkflowJson(await file.text());
    applyGraph(graph);
    await persistNow();
    ElMessage.success('工作流已导入并保存');
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '导入失败');
  }
};

const runWorkflow = async (targetNodeId?: string) => {
  if (isRunning.value) return;
  isRunning.value = true;
  abortController = new AbortController();

  const existingOutputs: Record<string, NodeRunOutput> = {};
  if (targetNodeId) {
    for (const [id, st] of Object.entries(runStates.value)) {
      if (st.output) existingOutputs[id] = st.output;
    }
  } else {
    runStates.value = {};
    logs.value = [];
  }

  try {
    const { ok } = await runWorkflowGraph(workflow, {
      defaults: runDefaults.value,
      targetNodeId,
      existingOutputs,
      signal: abortController.signal,
      onNodeState: (nodeId, state) => {
        const prevAudio = runStates.value[nodeId]?.output?.audioUrl;
        const nextAudio = state.output?.audioUrl;
        if (prevAudio && prevAudio !== nextAudio) {
          URL.revokeObjectURL(prevAudio);
          trackedAudioUrls.delete(prevAudio);
        }
        if (nextAudio) trackedAudioUrls.add(nextAudio);
        runStates.value[nodeId] = state;

        if (state.status === 'success' && state.output?.imageUrl) {
          const node = workflow.nodes.find((n) => n.id === nodeId);
          void workspaceStorage.saveAsset({
            id: `asset_wf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            projectId: DEFAULT_PROJECT_ID,
            kind: 'image',
            name: `${workflow.name} · ${node?.title || '图像'}`,
            url: state.output.imageUrl,
            prompt: state.output.text,
            seed: state.output.seed,
            createdAt: Date.now(),
          }).catch(() => undefined);
        }
      },
      onLog: (entry) => {
        logs.value.push(entry);
      },
    });
    if (ok) ElMessage.success('工作流执行完成');
    else ElMessage.warning('工作流执行结束，部分节点失败或已跳过');
  } finally {
    isRunning.value = false;
    abortController = null;
  }
};

const stopWorkflow = () => {
  abortController?.abort();
};

const deleteCurrentWorkflow = async () => {
  const id = workflow.id;
  if (!id) return;
  try {
    await workspaceStorage.deleteWorkflow(id);
    savedWorkflows.value = savedWorkflows.value.filter((w) => w.id !== id);
    if (savedWorkflows.value.length > 0) {
      applyGraph(savedWorkflows.value[0]);
    } else {
      applyGraph(cloneWorkflowTemplate(WORKFLOW_TEMPLATES[0].id));
    }
    ElMessage.success('已删除工作流');
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '删除工作流失败');
  }
};

const handleWorkflowCloudSynced = async () => {
  try {
    savedWorkflows.value = await workspaceStorage.listWorkflows(DEFAULT_PROJECT_ID);
  } catch {
    // ignore
  }
};

onMounted(async () => {
  window.addEventListener('magicforge:cloud-synced', handleWorkflowCloudSynced);
  void loadCloudModels();
  try {
    const rows = await workspaceStorage.listWorkflows(DEFAULT_PROJECT_ID);
    savedWorkflows.value = rows;
    if (rows.length > 0) {
      applyGraph(rows[0]);
    }
  } catch (err) {
    console.warn('加载本地工作流失败:', err);
  } finally {
    isHydrated.value = true;
  }
});

onUnmounted(() => {
  window.removeEventListener('magicforge:cloud-synced', handleWorkflowCloudSynced);
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  abortController?.abort();
  revokeAudioUrls();
});
</script>
