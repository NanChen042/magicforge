<template>
  <div
    ref="viewportRef"
    tabindex="0"
    :class="[
      'relative select-none overflow-hidden bg-[#fafafa] transition-colors outline-none touch-none',
      isFullscreen
        ? 'fixed inset-0 z-50 h-screen w-screen rounded-none'
        : 'h-[460px] sm:h-[640px] w-full rounded-xl border border-slate-200/90 shadow-[0_10px_32px_-18px_rgba(15,23,42,0.1)]',
      isSpacePressed || isPanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
      isFileDragging ? 'ring-2 ring-blue-500/70 bg-blue-50/30' : '',
    ]"
    @pointerdown="handleCanvasPointerDown"
    @wheel.prevent="handleWheel"
    @dragover.prevent="isFileDragging = true"
    @dragleave="handleFileDragLeave"
    @drop.prevent="handleFileDrop"
    @keydown="handleKeyDown"
    @keyup="handleKeyUp"
    @blur="isSpacePressed = false"
  >
    <!-- 缩放同步架构点阵网格 -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0"
      :style="{
        backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.36) 1px, transparent 1px)',
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `${panX}px ${panY}px`,
      }"
    />

    <!-- 拖拽参考图提示叠层 -->
    <div
      v-if="isFileDragging"
      class="pointer-events-none absolute inset-4 z-30 rounded-xl border-2 border-dashed border-blue-500 bg-blue-50/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div class="text-center space-y-1">
        <div class="text-sm font-semibold text-blue-700">松开即可放入无限画布</div>
        <div class="text-xs text-blue-600/80">图片将作为参考图节点停靠于当前坐标</div>
      </div>
    </div>

    <!-- 世界变换容器 -->
    <div
      class="absolute top-0 left-0 origin-top-left will-change-transform"
      :style="{
        transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
      }"
    >
      <!-- SVG 父子演化贝塞尔血统连线层 -->
      <svg
        class="overflow-visible pointer-events-none absolute top-0 left-0"
        width="1"
        height="1"
        aria-hidden="true"
      >
        <g v-for="edge in computedEdges" :key="edge.id">
          <path
            :d="edge.path"
            fill="none"
            :stroke="edge.isActive ? '#2563eb' : '#cbd5e1'"
            :stroke-width="edge.isActive ? 2.2 : 1.75"
            stroke-linecap="round"
            :stroke-dasharray="edge.pending ? '6 5' : undefined"
          />
          <circle
            :cx="edge.sx"
            :cy="edge.sy"
            r="3.5"
            fill="#ffffff"
            :stroke="edge.isActive ? '#2563eb' : '#94a3b8'"
            stroke-width="1.5"
          />
          <circle
            :cx="edge.tx"
            :cy="edge.ty"
            r="3.5"
            :fill="edge.isActive ? '#2563eb' : '#94a3b8'"
          />
        </g>
      </svg>

      <!-- 连线中点关系徽章 -->
      <div
        v-for="edge in computedEdges"
        :key="`label-${edge.id}`"
        class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md text-[10px] font-medium border shadow-2xs whitespace-nowrap"
        :class="edge.isActive
          ? 'bg-blue-50 border-blue-200 text-blue-600'
          : 'bg-white/95 border-slate-200/85 text-slate-500'"
        :style="{ left: `${edge.mx}px`, top: `${edge.my}px` }"
      >
        {{ edge.label }}
      </div>

      <!-- 自由画板节点 -->
      <div
        v-for="node in nodes"
        :key="node.id"
        class="group absolute rounded-lg bg-white border transition-shadow cursor-grab active:cursor-grabbing"
        :class="selectedId === node.id
          ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-[0_18px_38px_-14px_rgba(37,99,235,0.28)] z-20'
          : 'border-slate-200/90 shadow-[0_8px_22px_-12px_rgba(15,23,42,0.14)] hover:border-slate-300 z-10'"
        :style="{
          left: `${node.x}px`,
          top: `${node.y}px`,
          width: `${node.width}px`,
        }"
        @pointerdown.stop="handleNodePointerDown($event, node)"
      >
        <!-- 选中节点顶部悬浮操作栏 -->
        <div
          v-if="selectedId === node.id"
          class="absolute -top-11 left-0 flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white/95 backdrop-blur-md p-1 shadow-lg shadow-slate-900/10 whitespace-nowrap z-30"
          @pointerdown.stop
        >
          <button
            type="button"
            @click="$emit('deriveImg2Img', node)"
            class="px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-600 text-[11px] font-medium transition-colors cursor-pointer"
            title="以当前图片作为参考继续衍生"
          >
            以此图生图
          </button>

          <button
            type="button"
            :disabled="Boolean(removingBgNodeId)"
            @click="$emit('removeBgNode', node)"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-teal-50 text-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-[11px] font-medium transition-colors cursor-pointer"
            :title="removeBgProgress || '使用浏览器本地 RMBG-1.4 / MODNet 一键去背景（免 Key）'"
          >
            <span
              v-if="removingBgNodeId === node.id"
              class="w-3 h-3 border-[1.5px] border-teal-600 border-t-transparent rounded-full animate-spin shrink-0"
            />
            <span>{{ removingBgNodeId === node.id ? (removeBgProgress || '抠图中…') : '一键抠图' }}</span>
          </button>

          <button
            v-if="node.seed !== null"
            type="button"
            @click="$emit('deriveSeedVariant', node)"
            class="px-2.5 py-1 rounded-md hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
            title="复用当前 Seed 生成同源变体"
          >
            同 Seed 变体
          </button>

          <div class="w-px h-3.5 bg-slate-200 mx-0.5" />

          <button
            type="button"
            @click="$emit('previewNode', node)"
            class="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
            title="大图预览"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>

          <button
            type="button"
            @click="$emit('downloadNode', node)"
            class="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
            title="下载原图"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-4-4-4 4m0 0-4-4m4 4V4" />
            </svg>
          </button>

          <button
            type="button"
            @click="$emit('deleteNode', node.id)"
            class="w-7 h-7 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
            title="从画布移除"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- 节点头部元信息 -->
        <div class="px-2.5 py-2 border-b border-slate-100 flex items-center justify-between gap-2 text-[11px]">
          <span
            class="font-medium truncate"
            :class="node.kind === 'reference' ? 'text-emerald-700' : 'text-slate-700'"
          >
            {{ node.kind === 'reference' ? '参考底图' : formatShortModel(node.model) }}
          </span>
          <span class="font-mono tabular-nums text-slate-400 shrink-0">
            {{ node.seed !== null ? `#${node.seed}` : node.imageSize }}
          </span>
        </div>

        <!-- 节点画作主体 -->
        <div
          class="w-full overflow-hidden rounded-b-lg relative"
          :class="node.relation === 'bg-removed' ? 'canvas-checkerboard' : 'bg-slate-100'"
          :style="{ height: `${node.height}px` }"
        >
          <img
            :src="node.url"
            :alt="node.prompt || '画布图像'"
            class="w-full h-full object-cover pointer-events-none select-none"
            draggable="false"
          />
          <button
            type="button"
            @pointerdown.stop
            @click.stop="$emit('previewNode', node)"
            class="absolute bottom-2 right-2 w-7 h-7 rounded-md bg-black/50 hover:bg-black/75 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
            title="大图预览"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
        </div>
      </div>

      <!-- 实时生成中的幽灵渲染占位节点（流体潜空间显影光场） -->
      <div
        v-if="loading && pendingTarget"
        class="absolute rounded-lg bg-white border border-blue-400/75 shadow-[0_14px_34px_-12px_rgba(37,99,235,0.2)] overflow-hidden z-20"
        :style="{
          left: `${pendingTarget.x}px`,
          top: `${pendingTarget.y}px`,
          width: `${pendingTarget.width}px`,
        }"
      >
        <div class="px-2.5 py-2 border-b border-slate-100 flex items-center justify-between text-[11px]">
          <span class="font-medium text-blue-600">正在生成画作</span>
          <span class="font-mono tabular-nums text-blue-600 font-semibold">{{ progress }}%</span>
        </div>
        <div
          class="w-full overflow-hidden rounded-b-lg"
          :style="{ height: `${pendingTarget.height}px` }"
        >
          <DiffusionLoader
            :prompt="pendingPrompt"
            :resolution="pendingResolution"
            :progress="progress"
            :estimated-time="estimatedTime"
            compact
            :show-meta="false"
          />
        </div>
      </div>
    </div>

    <!-- 空画布引导叠层 -->
    <div
      v-if="nodes.length === 0 && !loading"
      class="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
    >
      <div class="pointer-events-auto flex flex-col items-center text-center max-w-sm space-y-4 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-xl px-7 py-6 shadow-sm">
        <AgentVisualizer variant="aura" state="idle" size="md" />
        <div class="space-y-1.5">
          <h3 class="text-sm font-semibold text-slate-900">无限创作画布已就绪</h3>
          <p class="text-xs text-slate-500 leading-relaxed">
            支持多轮成图同屏对比、选中任意画作一键衍生“图生图 / 同 Seed 变体”，以及直接拖入本地参考图。
          </p>
          <p class="text-[11px] text-slate-400 font-mono">
            滚轮缩放 · 拖拽背景平移 · 拖拽节点整理
          </p>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="triggerRefUpload"
            class="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
          >
            上传参考图
          </button>
          <button
            type="button"
            @click="$emit('switchToGallery')"
            class="px-3 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-xs font-medium text-blue-600 transition-colors cursor-pointer"
          >
            去灵感画廊挑模板
          </button>
        </div>
      </div>
    </div>

    <!-- 左下角操作工具栏 -->
    <div
      class="absolute bottom-3.5 left-3.5 z-30 flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white/92 backdrop-blur-md p-1 shadow-sm"
      @pointerdown.stop
    >
      <input
        ref="refInputRef"
        type="file"
        accept="image/*"
        class="hidden"
        @change="handleRefFileChange"
      />
      <button
        type="button"
        @click="triggerRefUpload"
        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
        title="上传本地参考图到画布"
      >
        <svg class="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <span>参考图</span>
      </button>

      <template v-if="nodes.length > 0">
        <div class="w-px h-3.5 bg-slate-200" />
        <button
          type="button"
          @click="handleAutoArrangeAndFit"
          class="px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
          title="自动整齐排列所有节点"
        >
          自动排版
        </button>
        <button
          type="button"
          @click="$emit('clearCanvas')"
          class="px-2.5 py-1 rounded-md hover:bg-rose-50 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
        >
          清空
        </button>
      </template>
    </div>

    <!-- 右下角缩放与视野控制 HUD -->
    <div
      class="absolute bottom-3.5 right-3.5 z-30 flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white/92 backdrop-blur-md p-1 shadow-sm"
      @pointerdown.stop
    >
      <button
        type="button"
        @click="stepZoom(-0.15)"
        class="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-600 text-sm font-medium flex items-center justify-center cursor-pointer"
        title="缩小"
      >
        −
      </button>
      <button
        type="button"
        @click="resetView"
        class="px-2 h-7 rounded-md hover:bg-slate-100 font-mono tabular-nums text-[11px] font-medium text-slate-700 cursor-pointer"
        title="重置缩放至 100%"
      >
        {{ Math.round(zoom * 100) }}%
      </button>
      <button
        type="button"
        @click="stepZoom(0.15)"
        class="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-600 text-sm font-medium flex items-center justify-center cursor-pointer"
        title="放大"
      >
        +
      </button>
      <div class="w-px h-3.5 bg-slate-200 mx-0.5" />
      <button
        type="button"
        @click="fitToContent"
        class="px-2 h-7 rounded-md hover:bg-slate-100 text-[11px] font-medium text-slate-600 cursor-pointer"
        title="适配全部作品到视野"
      >
        适配
      </button>
      <button
        type="button"
        @click="isFullscreen = !isFullscreen"
        class="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
        :title="isFullscreen ? '退出全屏' : '全屏画布'"
      >
        <svg v-if="!isFullscreen" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 3 21 3 21 9" />
          <polyline points="9 21 3 21 3 15" />
          <line x1="21" y1="3" x2="14" y2="10" />
          <line x1="3" y1="21" x2="10" y2="14" />
        </svg>
        <svg v-else class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="4 14 10 14 10 20" />
          <polyline points="20 10 14 10 14 4" />
          <line x1="14" y1="10" x2="21" y2="3" />
          <line x1="3" y1="21" x2="10" y2="14" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import AgentVisualizer from "@/components/ui/AgentVisualizer.vue";
import DiffusionLoader from "./DiffusionLoader.vue";

export interface CanvasNode {
  id: string;
  kind: "generated" | "reference";
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  prompt: string;
  negativePrompt?: string;
  model?: string;
  seed: number | null;
  imageSize: string;
  parentId?: string;
  relation?: "img2img" | "seed-variant" | "bg-removed";
  createdAt: number;
}

export interface PendingTarget {
  x: number;
  y: number;
  width: number;
  height: number;
  parentId?: string;
  relation?: "img2img" | "seed-variant" | "bg-removed";
}

const props = defineProps<{
  nodes: CanvasNode[];
  selectedId: string | null;
  loading: boolean;
  progress: number;
  estimatedTime: number;
  pendingTarget?: PendingTarget | null;
  pendingPrompt?: string;
  pendingResolution?: string;
  removingBgNodeId?: string | null;
  removeBgProgress?: string;
}>();

const emit = defineEmits<{
  select: [id: string | null];
  moveNode: [id: string, x: number, y: number];
  deleteNode: [id: string];
  deriveImg2Img: [node: CanvasNode];
  deriveSeedVariant: [node: CanvasNode];
  removeBgNode: [node: CanvasNode];
  previewNode: [node: CanvasNode];
  downloadNode: [node: CanvasNode];
  uploadReference: [file: File, worldX: number, worldY: number];
  autoArrange: [];
  clearCanvas: [];
  switchToGallery: [];
}>();

const viewportRef = ref<HTMLElement | null>(null);
const refInputRef = ref<HTMLInputElement | null>(null);

const panX = ref(64);
const panY = ref(64);
const zoom = ref(1);
const isPanning = ref(false);
const isSpacePressed = ref(false);
const isFileDragging = ref(false);
const isFullscreen = ref(false);

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

const formatShortModel = (model?: string) => {
  if (!model) return "AI 生成";
  const parts = model.split("/");
  return parts[parts.length - 1];
};

// 计算所有父子演化连线与进行中的虚线
const computedEdges = computed(() => {
  const nodeMap = new Map(props.nodes.map((n) => [n.id, n]));
  const edges: Array<{
    id: string;
    path: string;
    sx: number;
    sy: number;
    tx: number;
    ty: number;
    mx: number;
    my: number;
    label: string;
    isActive: boolean;
    pending: boolean;
  }> = [];

  for (const child of props.nodes) {
    if (!child.parentId) continue;
    const parent = nodeMap.get(child.parentId);
    if (!parent) continue;

    const sx = parent.x + parent.width;
    const sy = parent.y + parent.height / 2 + 16;
    const tx = child.x;
    const ty = child.y + child.height / 2 + 16;
    const dx = Math.max(48, Math.abs(tx - sx) * 0.45);
    const mx = (sx + tx) / 2;
    const my = (sy + ty) / 2;

    edges.push({
      id: `${parent.id}->${child.id}`,
      path: `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`,
      sx,
      sy,
      tx,
      ty,
      mx,
      my,
      label: child.relation === "seed-variant" ? "Seed 变体" : child.relation === "bg-removed" ? "本地抠图" : "图生图",
      isActive: props.selectedId === child.id || props.selectedId === parent.id,
      pending: false,
    });
  }

  if (props.loading && props.pendingTarget?.parentId) {
    const parent = nodeMap.get(props.pendingTarget.parentId);
    if (parent) {
      const sx = parent.x + parent.width;
      const sy = parent.y + parent.height / 2 + 16;
      const tx = props.pendingTarget.x;
      const ty = props.pendingTarget.y + props.pendingTarget.height / 2 + 16;
      const dx = Math.max(48, Math.abs(tx - sx) * 0.45);
      edges.push({
        id: `pending->${parent.id}`,
        path: `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`,
        sx,
        sy,
        tx,
        ty,
        mx: (sx + tx) / 2,
        my: (sy + ty) / 2,
        label: props.pendingTarget.relation === "seed-variant" ? "Seed 变体" : "图生图",
        isActive: true,
        pending: true,
      });
    }
  }

  return edges;
});

// 视图平移 / 节点拖拽状态
let dragMode: "none" | "pan" | "node" = "none";
let activeNodeId = "";
let startClientX = 0;
let startClientY = 0;
let originX = 0;
let originY = 0;

const onWindowPointerMove = (e: PointerEvent) => {
  if (dragMode === "pan") {
    panX.value = originX + (e.clientX - startClientX);
    panY.value = originY + (e.clientY - startClientY);
  } else if (dragMode === "node" && activeNodeId) {
    const dx = (e.clientX - startClientX) / zoom.value;
    const dy = (e.clientY - startClientY) / zoom.value;
    emit("moveNode", activeNodeId, Math.round(originX + dx), Math.round(originY + dy));
  }
};

const onWindowPointerUp = () => {
  dragMode = "none";
  isPanning.value = false;
  activeNodeId = "";
  window.removeEventListener("pointermove", onWindowPointerMove);
  window.removeEventListener("pointerup", onWindowPointerUp);
};

const handleCanvasPointerDown = (e: PointerEvent) => {
  if (e.button === 0 || e.button === 1) {
    if (e.button === 0 && !isSpacePressed.value) {
      emit("select", null);
    }
    dragMode = "pan";
    isPanning.value = true;
    startClientX = e.clientX;
    startClientY = e.clientY;
    originX = panX.value;
    originY = panY.value;
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
  }
};

const handleNodePointerDown = (e: PointerEvent, node: CanvasNode) => {
  if (isSpacePressed.value || e.button === 1) {
    handleCanvasPointerDown(e);
    return;
  }
  emit("select", node.id);
  dragMode = "node";
  activeNodeId = node.id;
  startClientX = e.clientX;
  startClientY = e.clientY;
  originX = node.x;
  originY = node.y;
  window.addEventListener("pointermove", onWindowPointerMove);
  window.addEventListener("pointerup", onWindowPointerUp);
};

const handleWheel = (e: WheelEvent) => {
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!rect) return;
  const cursorX = e.clientX - rect.left;
  const cursorY = e.clientY - rect.top;

  const worldX = (cursorX - panX.value) / zoom.value;
  const worldY = (cursorY - panY.value) / zoom.value;

  const factor = e.deltaY > 0 ? 0.91 : 1.1;
  const nextZoom = clamp(Number((zoom.value * factor).toFixed(3)), 0.3, 2.0);
  zoom.value = nextZoom;
  panX.value = cursorX - worldX * nextZoom;
  panY.value = cursorY - worldY * nextZoom;
};

const stepZoom = (delta: number) => {
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!rect) return;
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const worldX = (cx - panX.value) / zoom.value;
  const worldY = (cy - panY.value) / zoom.value;
  const nextZoom = clamp(Number((zoom.value + delta).toFixed(2)), 0.3, 2.0);
  zoom.value = nextZoom;
  panX.value = cx - worldX * nextZoom;
  panY.value = cy - worldY * nextZoom;
};

const resetView = () => {
  zoom.value = 1;
  panX.value = 64;
  panY.value = 64;
};

const fitToContent = () => {
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!rect) return;
  const boxes = [
    ...props.nodes.map((n) => ({ x: n.x, y: n.y, w: n.width, h: n.height + 34 })),
    ...(props.loading && props.pendingTarget
      ? [{ x: props.pendingTarget.x, y: props.pendingTarget.y, w: props.pendingTarget.width, h: props.pendingTarget.height + 34 }]
      : []),
  ];
  if (!boxes.length) {
    resetView();
    return;
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.w));
  const maxY = Math.max(...boxes.map((b) => b.y + b.h));

  const contentW = Math.max(100, maxX - minX);
  const contentH = Math.max(100, maxY - minY);
  const pad = 72;

  const fitZoom = clamp(
    Math.min((rect.width - pad * 2) / contentW, (rect.height - pad * 2) / contentH, 1.05),
    0.3,
    1.5,
  );
  zoom.value = Number(fitZoom.toFixed(2));
  panX.value = (rect.width - contentW * zoom.value) / 2 - minX * zoom.value;
  panY.value = (rect.height - contentH * zoom.value) / 2 - minY * zoom.value;
};

const handleAutoArrangeAndFit = () => {
  emit("autoArrange");
  setTimeout(fitToContent, 30);
};

// 新节点加入或开始渲染时，若超出现有视口则平滑定位过去
watch(
  () => [props.nodes.length, props.loading],
  ([newLen, isLoad], [oldLen]) => {
    if ((isLoad && props.pendingTarget) || (typeof newLen === "number" && typeof oldLen === "number" && newLen > oldLen)) {
      const target = isLoad && props.pendingTarget ? props.pendingTarget : props.nodes[props.nodes.length - 1];
      const rect = viewportRef.value?.getBoundingClientRect();
      if (!target || !rect) return;
      const sx = target.x * zoom.value + panX.value;
      const sy = target.y * zoom.value + panY.value;
      const sw = target.width * zoom.value;
      const sh = (target.height + 34) * zoom.value;
      if (sx < 24 || sy < 24 || sx + sw > rect.width - 24 || sy + sh > rect.height - 24) {
        fitToContent();
      }
    }
  },
);

const triggerRefUpload = () => {
  refInputRef.value?.click();
};

const handleRefFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    const rect = viewportRef.value?.getBoundingClientRect();
    const wx = rect ? Math.round((rect.width / 2 - panX.value) / zoom.value - 130) : 120;
    const wy = rect ? Math.round((rect.height / 2 - panY.value) / zoom.value - 130) : 120;
    emit("uploadReference", file, wx, wy);
    input.value = "";
  }
};

const handleFileDrop = (e: DragEvent) => {
  isFileDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!file || !file.type.startsWith("image/") || !rect) return;
  const wx = Math.round((e.clientX - rect.left - panX.value) / zoom.value - 130);
  const wy = Math.round((e.clientY - rect.top - panY.value) / zoom.value - 130);
  emit("uploadReference", file, wx, wy);
};

const handleFileDragLeave = (e: DragEvent) => {
  const current = e.currentTarget as HTMLElement | null;
  const related = e.relatedTarget as Node | null;
  if (current && related && current.contains(related)) return;
  isFileDragging.value = false;
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.code === "Space") {
    e.preventDefault();
    isSpacePressed.value = true;
  } else if (e.key === "Escape" && isFullscreen.value) {
    isFullscreen.value = false;
  }
};

const handleKeyUp = (e: KeyboardEvent) => {
  if (e.code === "Space") {
    isSpacePressed.value = false;
  }
};

defineExpose({ fitToContent, resetView });

onUnmounted(() => {
  window.removeEventListener("pointermove", onWindowPointerMove);
  window.removeEventListener("pointerup", onWindowPointerUp);
});
</script>

<style scoped>
.canvas-checkerboard {
  background-color: #f8fafc;
  background-image:
    linear-gradient(45deg, #e2e8f0 25%, transparent 25%),
    linear-gradient(-45deg, #e2e8f0 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e2e8f0 75%),
    linear-gradient(-45deg, transparent 75%, #e2e8f0 75%);
  background-size: 16px 16px;
  background-position: 0 0, 0 8px, 8px -8px, -8px 0;
}
</style>
