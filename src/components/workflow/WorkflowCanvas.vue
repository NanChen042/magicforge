<template>
  <div
    ref="viewportRef"
    tabindex="0"
    :class="[
      'relative flex-1 min-h-0 w-full select-none overflow-hidden bg-[#fafafa] outline-none touch-none',
      isPanning || isSpaceDown ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
    ]"
    @pointerdown="handleBackgroundDown"
    @wheel.prevent="handleWheel"
    @keydown="handleKeyDown"
    @keyup="handleKeyUp"
  >
    <!-- 缩放同步点阵网格 -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0"
      :style="{
        backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.34) 1px, transparent 1px)',
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `${panX}px ${panY}px`,
      }"
    />

    <!-- 世界变换容器 -->
    <div
      class="absolute top-0 left-0 origin-top-left will-change-transform"
      :style="{ transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})` }"
    >
      <!-- SVG 连线层 -->
      <svg class="overflow-visible absolute top-0 left-0 pointer-events-none" width="1" height="1">
        <g v-for="edge in renderedEdges" :key="edge.id" class="pointer-events-auto cursor-pointer" @click.stop="handleEdgeClick(edge.id)">
          <!-- 扩大点击命中热区 -->
          <path :d="edge.path" fill="none" stroke="transparent" stroke-width="14" />
          <path
            :d="edge.path"
            fill="none"
            :stroke="selectedEdgeId === edge.id ? '#ef4444' : edge.stroke"
            :stroke-width="selectedEdgeId === edge.id ? 2.6 : 2"
            stroke-linecap="round"
            class="transition-colors"
          />
          <circle :cx="edge.sx" :cy="edge.sy" r="3.5" fill="#ffffff" :stroke="edge.stroke" stroke-width="1.6" />
          <circle :cx="edge.tx" :cy="edge.ty" r="3.5" :fill="edge.stroke" />
        </g>

        <!-- 拖拽新建连线草稿 -->
        <path
          v-if="draftPath"
          :d="draftPath"
          fill="none"
          :stroke="draftStroke"
          stroke-width="2"
          stroke-dasharray="6 5"
          stroke-linecap="round"
        />
      </svg>

      <!-- 节点卡片 -->
      <div
        v-for="node in nodes"
        :key="node.id"
        class="group absolute w-[260px] rounded-xl bg-white border transition-shadow"
        :class="selectedNodeId === node.id
          ? 'border-blue-600 ring-2 ring-blue-600/15 shadow-[0_18px_36px_-14px_rgba(37,99,235,0.28)] z-20'
          : 'border-slate-200/90 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.16)] hover:border-slate-300 z-10'"
        :style="{ left: `${node.x}px`, top: `${node.y}px` }"
        @pointerdown.stop="handleNodeDown($event, node)"
      >
        <!-- 顶部色条与状态头 -->
        <div class="h-1 w-full rounded-t-[11px]" :class="accentBarClass(node.kind)" />
        <div class="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-100 cursor-grab active:cursor-grabbing">
          <div class="flex items-center gap-2 min-w-0">
            <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0" :class="accentBadgeClass(node.kind)">
              {{ getSchema(node.kind)?.shortLabel || node.kind }}
            </span>
            <span class="text-xs font-semibold text-slate-900 truncate">{{ node.title }}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0" :title="statusLabel(node.id)">
            <button
              v-if="selectedNodeId === node.id"
              type="button"
              @pointerdown.stop
              @click.stop="emit('open-inspector')"
              class="lg:hidden px-2 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-semibold cursor-pointer"
            >
              编辑
            </button>
            <span
              v-if="nodeState(node.id)?.status === 'running'"
              class="w-3.5 h-3.5 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"
            />
            <span v-else-if="nodeState(node.id)?.status === 'success'" class="w-2 h-2 rounded-full bg-emerald-500" />
            <span v-else-if="nodeState(node.id)?.status === 'error'" class="w-2 h-2 rounded-full bg-rose-500" />
            <span v-else-if="nodeState(node.id)?.status === 'skipped'" class="w-2 h-2 rounded-full bg-amber-400" />
            <span v-else class="w-2 h-2 rounded-full bg-slate-200" />
          </div>
        </div>

        <!-- 端口区域 -->
        <div class="relative px-3 py-2 space-y-1.5">
          <div
            v-for="idx in Math.max(getInputs(node.kind).length, getOutputs(node.kind).length)"
            :key="idx"
            class="relative flex items-center justify-between h-6 text-[11px]"
          >
            <!-- 输入端口 -->
            <div v-if="getInputs(node.kind)[idx - 1]" class="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                class="w-3.5 h-3.5 -ml-[19px] rounded-full bg-white border-2 transition-transform hover:scale-125 cursor-crosshair shrink-0"
                :class="portBorderClass(getInputs(node.kind)[idx - 1].dataType, canConnectTo(node.id, getInputs(node.kind)[idx - 1]))"
                :title="`输入：${getInputs(node.kind)[idx - 1].label} (${getInputs(node.kind)[idx - 1].dataType})`"
                @pointerdown.stop
                @pointerup.stop="handleInputPortUp(node.id, getInputs(node.kind)[idx - 1])"
              />
              <span class="text-slate-600 truncate">{{ getInputs(node.kind)[idx - 1].label }}</span>
            </div>
            <span v-else />

            <!-- 输出端口 -->
            <div v-if="getOutputs(node.kind)[idx - 1]" class="flex items-center gap-1.5 min-w-0 ml-auto">
              <span class="text-slate-600 truncate">{{ getOutputs(node.kind)[idx - 1].label }}</span>
              <button
                type="button"
                class="w-3.5 h-3.5 -mr-[19px] rounded-full bg-white border-2 transition-transform hover:scale-125 cursor-crosshair shrink-0"
                :class="portBorderClass(getOutputs(node.kind)[idx - 1].dataType, false)"
                :title="`拖拽连接：${getOutputs(node.kind)[idx - 1].label} (${getOutputs(node.kind)[idx - 1].dataType})`"
                @pointerdown.stop="handleOutputPortDown($event, node.id, getOutputs(node.kind)[idx - 1])"
              />
            </div>
          </div>
        </div>

        <!-- 节点内联预览 -->
        <div v-if="hasInlinePreview(node)" class="px-3 pb-3 pt-1 border-t border-slate-100/80 space-y-1.5">
          <p v-if="nodeState(node.id)?.status === 'error'" class="text-[11px] text-rose-600 bg-rose-50 border border-rose-100 rounded-md px-2 py-1.5 leading-snug line-clamp-3">
            {{ nodeState(node.id)?.error }}
          </p>
          <img
            v-else-if="nodeState(node.id)?.output?.imageUrl"
            :src="nodeState(node.id)?.output?.imageUrl"
            :alt="node.title"
            class="w-full h-36 object-cover rounded-lg border border-slate-200/80 bg-slate-50"
          />
          <audio
            v-else-if="nodeState(node.id)?.output?.audioUrl"
            :src="nodeState(node.id)?.output?.audioUrl"
            controls
            class="w-full h-8"
            @pointerdown.stop
          />
          <p v-else-if="inlineText(node)" class="text-[11px] text-slate-600 bg-slate-50 rounded-md px-2 py-1.5 leading-relaxed line-clamp-4 break-words">
            {{ inlineText(node) }}
          </p>
          <div v-if="nodeState(node.id)?.durationMs !== undefined" class="text-[10px] font-mono text-slate-400 text-right">
            {{ nodeState(node.id)?.durationMs }} ms
          </div>
        </div>
      </div>
    </div>

    <!-- 右下角画布缩放控件 -->
    <div class="absolute right-3 bottom-[88px] md:bottom-3 z-30 inline-flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white/95 backdrop-blur-md p-1 shadow-sm whitespace-nowrap">
      <button type="button" class="w-8 h-8 sm:w-7 sm:h-7 rounded-md hover:bg-slate-100 text-slate-600 text-sm cursor-pointer" @click="setZoom(zoom - 0.15)" title="缩小">-</button>
      <span class="min-w-[40px] text-center text-[11px] font-mono text-slate-600">{{ Math.round(zoom * 100) }}%</span>
      <button type="button" class="w-8 h-8 sm:w-7 sm:h-7 rounded-md hover:bg-slate-100 text-slate-600 text-sm cursor-pointer" @click="setZoom(zoom + 0.15)" title="放大">+</button>
      <div class="w-px h-4 bg-slate-200 mx-0.5" />
      <button type="button" class="px-2 h-8 sm:h-7 rounded-md hover:bg-slate-100 text-[11px] font-medium text-slate-600 cursor-pointer whitespace-nowrap" @click="resetView">复位</button>
    </div>

    <!-- 选中连线时显示删除提示 -->
    <div
      v-if="selectedEdgeId"
      class="absolute left-4 bottom-[88px] md:bottom-4 z-30 flex items-center gap-2 rounded-lg border border-rose-200 bg-white/95 px-3 py-1.5 shadow-sm text-xs text-slate-700"
    >
      <span>已选中连线</span>
      <button type="button" class="text-rose-600 font-semibold hover:underline cursor-pointer" @click="deleteSelectedEdge">删除</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { workflowNodeRegistry } from '@/core/workflow/registry';
import type {
  NodeRunState,
  PortDataType,
  WorkflowEdge,
  WorkflowNodeInstance,
  WorkflowNodeKind,
  WorkflowPortDef,
} from '@/core/workflow/types';

const props = defineProps<{
  nodes: WorkflowNodeInstance[];
  edges: WorkflowEdge[];
  runStates: Record<string, NodeRunState>;
  selectedNodeId: string | null;
}>();

const emit = defineEmits<{
  'select-node': [nodeId: string | null];
  'open-inspector': [];
  'move-node': [payload: { id: string; x: number; y: number }];
  'connect-edge': [payload: { sourceNodeId: string; sourcePortId: string; targetNodeId: string; targetPortId: string }];
  'delete-edge': [edgeId: string];
}>();

const NODE_WIDTH = 260;
const HEADER_HEIGHT = 44;
const PORT_TOP_PADDING = 8;
const PORT_ROW_HEIGHT = 30;

const viewportRef = ref<HTMLElement | null>(null);
const panX = ref(40);
const panY = ref(40);
const zoom = ref(1);
const isPanning = ref(false);
const isSpaceDown = ref(false);
const selectedEdgeId = ref<string | null>(null);

interface DragLinkState {
  sourceNodeId: string;
  sourcePortId: string;
  dataType: PortDataType;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}
const dragLink = ref<DragLinkState | null>(null);

const getSchema = (kind: WorkflowNodeKind) => workflowNodeRegistry.get(kind);
const getInputs = (kind: WorkflowNodeKind) => getSchema(kind)?.inputs || [];
const getOutputs = (kind: WorkflowNodeKind) => getSchema(kind)?.outputs || [];
const nodeState = (id: string) => props.runStates[id];

const statusLabel = (id: string) => {
  const s = nodeState(id)?.status;
  if (s === 'running') return '运行中';
  if (s === 'success') return '已完成';
  if (s === 'error') return '执行失败';
  if (s === 'skipped') return '已跳过';
  return '待运行';
};

const accentBarClass = (kind: WorkflowNodeKind) => {
  const accent = getSchema(kind)?.accent;
  if (accent === 'indigo') return 'bg-indigo-500';
  if (accent === 'sky') return 'bg-sky-500';
  if (accent === 'emerald') return 'bg-emerald-500';
  return 'bg-blue-600';
};

const accentBadgeClass = (kind: WorkflowNodeKind) => {
  const accent = getSchema(kind)?.accent;
  if (accent === 'indigo') return 'bg-indigo-50 text-indigo-700';
  if (accent === 'sky') return 'bg-sky-50 text-sky-700';
  if (accent === 'emerald') return 'bg-emerald-50 text-emerald-700';
  return 'bg-blue-50 text-blue-700';
};

const portColorHex = (dt: PortDataType) => (dt === 'image' ? '#4f46e5' : dt === 'audio' ? '#0284c7' : '#2563eb');

const portBorderClass = (dt: PortDataType, highlight: boolean) => {
  const base = dt === 'image' ? 'border-indigo-500' : dt === 'audio' ? 'border-sky-500' : 'border-blue-600';
  return highlight ? `${base} scale-125 ring-2 ring-blue-300` : base;
};

const inlineText = (node: WorkflowNodeInstance) => {
  const out = nodeState(node.id)?.output?.text;
  if (out) return out;
  if (node.kind === 'prompt' && typeof node.config.text === 'string') return node.config.text;
  return '';
};

const hasInlinePreview = (node: WorkflowNodeInstance) => {
  const st = nodeState(node.id);
  return Boolean(st?.status === 'error' || st?.output?.imageUrl || st?.output?.audioUrl || inlineText(node));
};

const getPortAnchor = (node: WorkflowNodeInstance, side: 'in' | 'out', portId: string) => {
  const list = side === 'in' ? getInputs(node.kind) : getOutputs(node.kind);
  const idx = Math.max(0, list.findIndex((p) => p.id === portId));
  return {
    x: side === 'in' ? node.x : node.x + NODE_WIDTH,
    y: node.y + HEADER_HEIGHT + PORT_TOP_PADDING + idx * PORT_ROW_HEIGHT + 12,
  };
};

const bezier = (sx: number, sy: number, tx: number, ty: number) => {
  const dx = Math.max(56, Math.abs(tx - sx) * 0.45);
  return `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
};

const renderedEdges = computed(() => {
  const map = new Map<string, WorkflowNodeInstance>();
  for (const n of props.nodes) map.set(n.id, n);

  return props.edges
    .map((e) => {
      const src = map.get(e.sourceNodeId);
      const tgt = map.get(e.targetNodeId);
      if (!src || !tgt) return null;
      const srcPort = getOutputs(src.kind).find((p) => p.id === e.sourcePortId);
      const a = getPortAnchor(src, 'out', e.sourcePortId);
      const b = getPortAnchor(tgt, 'in', e.targetPortId);
      return {
        id: e.id,
        sx: a.x,
        sy: a.y,
        tx: b.x,
        ty: b.y,
        path: bezier(a.x, a.y, b.x, b.y),
        stroke: portColorHex(srcPort?.dataType || 'text'),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
});

const draftPath = computed(() => {
  if (!dragLink.value) return '';
  return bezier(dragLink.value.startX, dragLink.value.startY, dragLink.value.currX, dragLink.value.currY);
});
const draftStroke = computed(() => portColorHex(dragLink.value?.dataType || 'text'));

const canConnectTo = (targetNodeId: string, port: WorkflowPortDef) => {
  if (!dragLink.value) return false;
  return dragLink.value.sourceNodeId !== targetNodeId && dragLink.value.dataType === port.dataType;
};

const setZoom = (next: number) => {
  zoom.value = Math.min(1.75, Math.max(0.45, Number(next.toFixed(2))));
};

const resetView = () => {
  if (typeof window !== 'undefined' && window.innerWidth < 640) {
    panX.value = 12;
    panY.value = 28;
    zoom.value = 0.62;
  } else {
    panX.value = 40;
    panY.value = 40;
    zoom.value = 1;
  }
};

onMounted(() => {
  resetView();
});

const handleWheel = (e: WheelEvent) => {
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!rect) return;
  const oldZoom = zoom.value;
  const nextZoom = Math.min(1.75, Math.max(0.45, oldZoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  panX.value = mx - ((mx - panX.value) / oldZoom) * nextZoom;
  panY.value = my - ((my - panY.value) / oldZoom) * nextZoom;
  zoom.value = nextZoom;
};

let cleanupMove: (() => void) | null = null;
const clearDrag = () => {
  cleanupMove?.();
  cleanupMove = null;
  isPanning.value = false;
  dragLink.value = null;
};

const handleBackgroundDown = (e: PointerEvent) => {
  if (e.button !== 0 && e.button !== 1) return;
  selectedEdgeId.value = null;
  emit('select-node', null);
  clearDrag();
  isPanning.value = true;
  const sx = e.clientX;
  const sy = e.clientY;
  const ox = panX.value;
  const oy = panY.value;

  const onMove = (ev: PointerEvent) => {
    panX.value = ox + (ev.clientX - sx);
    panY.value = oy + (ev.clientY - sy);
  };
  const onUp = () => clearDrag();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp, { once: true });
  cleanupMove = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
};

const handleNodeDown = (e: PointerEvent, node: WorkflowNodeInstance) => {
  if (e.button !== 0 || isSpaceDown.value) {
    handleBackgroundDown(e);
    return;
  }
  selectedEdgeId.value = null;
  emit('select-node', node.id);
  clearDrag();
  const sx = e.clientX;
  const sy = e.clientY;
  const ox = node.x;
  const oy = node.y;

  const onMove = (ev: PointerEvent) => {
    emit('move-node', {
      id: node.id,
      x: Math.round(ox + (ev.clientX - sx) / zoom.value),
      y: Math.round(oy + (ev.clientY - sy) / zoom.value),
    });
  };
  const onUp = () => clearDrag();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp, { once: true });
  cleanupMove = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
};

const handleOutputPortDown = (e: PointerEvent, sourceNodeId: string, port: WorkflowPortDef) => {
  const node = props.nodes.find((n) => n.id === sourceNodeId);
  if (!node) return;
  clearDrag();
  const start = getPortAnchor(node, 'out', port.id);
  dragLink.value = {
    sourceNodeId,
    sourcePortId: port.id,
    dataType: port.dataType,
    startX: start.x,
    startY: start.y,
    currX: start.x,
    currY: start.y,
  };

  const onMove = (ev: PointerEvent) => {
    const rect = viewportRef.value?.getBoundingClientRect();
    if (!rect || !dragLink.value) return;
    dragLink.value.currX = (ev.clientX - rect.left - panX.value) / zoom.value;
    dragLink.value.currY = (ev.clientY - rect.top - panY.value) / zoom.value;
  };
  const onUp = () => clearDrag();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp, { once: true });
  cleanupMove = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
};

const handleInputPortUp = (targetNodeId: string, port: WorkflowPortDef) => {
  if (!dragLink.value) return;
  if (canConnectTo(targetNodeId, port)) {
    emit('connect-edge', {
      sourceNodeId: dragLink.value.sourceNodeId,
      sourcePortId: dragLink.value.sourcePortId,
      targetNodeId,
      targetPortId: port.id,
    });
  }
  clearDrag();
};

const handleEdgeClick = (edgeId: string) => {
  selectedEdgeId.value = selectedEdgeId.value === edgeId ? null : edgeId;
};

const deleteSelectedEdge = () => {
  if (!selectedEdgeId.value) return;
  emit('delete-edge', selectedEdgeId.value);
  selectedEdgeId.value = null;
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.code === 'Space') isSpaceDown.value = true;
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEdgeId.value) {
    deleteSelectedEdge();
  }
};

const handleKeyUp = (e: KeyboardEvent) => {
  if (e.code === 'Space') isSpaceDown.value = false;
};

onUnmounted(() => clearDrag());
</script>
