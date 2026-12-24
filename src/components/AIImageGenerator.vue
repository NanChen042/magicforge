<template>
  <div class="image-studio min-h-full w-full bg-transparent text-slate-900 font-sans pt-6 pb-28 sm:pt-8 md:pb-8 lg:py-10 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto space-y-5">

      <!-- 与顶部导航栏对齐的轻量工作台工具栏 -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <!-- 左侧画布 / 画廊切换 -->
        <div
          role="tablist"
          aria-label="灵感画板视图"
          class="inline-flex items-center p-0.5 rounded-lg bg-slate-100/90 border border-slate-200/75"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="viewMode === 'results'"
            @click="viewMode = 'results'"
            @mouseenter="hoveredTab = 'results'"
            @mouseleave="hoveredTab = null"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] transition-all cursor-pointer select-none outline-none"
            :class="viewMode === 'results'
              ? 'bg-white text-slate-900 font-semibold shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800 font-medium border border-transparent'"
          >
            <AnimateIcon
              name="brush"
              :active="viewMode === 'results' || hoveredTab === 'results'"
              class="w-3.5 h-3.5"
              :class="viewMode === 'results' ? 'text-blue-600' : 'text-slate-400'"
            />
            <span>无限画布</span>
            <span
              v-if="canvasNodes.length > 0"
              class="ml-0.5 px-1.5 py-0 rounded-md text-[10px] font-mono bg-blue-50 text-blue-600"
            >
              {{ canvasNodes.length }}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            :aria-selected="viewMode === 'gallery'"
            @click="viewMode = 'gallery'"
            @mouseenter="hoveredTab = 'gallery'"
            @mouseleave="hoveredTab = null"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] transition-all cursor-pointer select-none outline-none"
            :class="viewMode === 'gallery'
              ? 'bg-white text-slate-900 font-semibold shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800 font-medium border border-transparent'"
          >
            <AnimateIcon
              name="sparkles"
              :active="viewMode === 'gallery' || hoveredTab === 'gallery'"
              class="w-3.5 h-3.5"
              :class="viewMode === 'gallery' ? 'text-blue-600' : 'text-slate-400'"
            />
            <span>灵感画廊</span>
          </button>
        </div>

        <!-- 右侧当前渲染配置摘要 + 静默密钥入口 -->
        <div class="flex items-center gap-3 min-w-0">
          <div class="hidden sm:flex items-center gap-2 text-xs text-slate-500 truncate">
            <span class="font-medium text-slate-700">{{ shortModelName }}</span>
            <span class="text-slate-300">·</span>
            <span class="font-mono tabular-nums">{{ formData.image_size }}</span>
            <span class="text-slate-300">·</span>
            <span class="font-mono tabular-nums text-blue-600 font-medium">{{ formData.batch_size || 1 }} 张</span>
          </div>

          <button
            v-if="!apiStore.mediaApiKey"
            type="button"
            @click="apiStore.openSettingsModal('cloud')"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200/85 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-xs text-slate-500 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
            title="点击配置媒体厂商 API Key"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>配置 API 密钥</span>
          </button>
        </div>
      </div>

      <!-- LiveKit 风格悬浮 Prompt 控制栏 -->
      <ImageGeneratorForm
        :form-data="formData"
        :loading="loading"
        :image-models="imageModels"
        :model-load-error="modelLoadError"
        :has-api-key="Boolean(apiStore.mediaApiKey)"
        :derivation-context="derivationContext"
        @generate="handleGenerate"
        @randomize-seed="randomizeSeed"
        @clear-derivation="clearDerivation"
      />

      <!-- 主舞台：无限创作画布 vs 5 列纯视觉瀑布流画廊 -->
      <InfiniteImageCanvas
        v-if="viewMode === 'results'"
        :nodes="canvasNodes"
        :selected-id="selectedNodeId"
        :loading="loading"
        :progress="progress"
        :estimated-time="estimatedTime"
        :pending-target="pendingTarget"
        :pending-prompt="formData.prompt"
        :pending-resolution="formData.image_size"
        :removing-bg-node-id="removingBgNodeId"
        :remove-bg-progress="removeBgProgress"
        @select="handleSelectNode"
        @move-node="handleMoveNode"
        @delete-node="handleDeleteNode"
        @derive-img2-img="handleDeriveImg2Img"
        @derive-seed-variant="handleDeriveSeedVariant"
        @remove-bg-node="handleRemoveBgNode"
        @preview-node="handlePreviewNode"
        @download-node="handleDownloadNode"
        @upload-reference="handleUploadReference"
        @auto-arrange="handleAutoArrange"
        @clear-canvas="handleClearCanvas"
        @switch-to-gallery="viewMode = 'gallery'"
      />

      <ImageGeneratorResults
        v-else
        @apply-inspiration="handleApplyInspiration"
        @pin-to-canvas="handlePinInspirationToCanvas"
      />

    </div>

    <!-- 现代圆角灯箱高清预览弹窗 -->
    <el-dialog
      v-model="previewVisible"
      :append-to-body="true"
      align-center
      width="780px"
      class="custom-preview-dialog"
      :show-close="false"
    >
      <template #header>
        <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
            <div>
              <h3 class="text-sm font-semibold text-slate-900 tracking-tight">画作高清预览</h3>
              <p v-if="activePreviewSeed !== null" class="text-[11px] font-mono text-slate-400">
                Seed {{ activePreviewSeed }}
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="previewVisible = false"
            class="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="关闭窗口"
            aria-label="关闭预览"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </template>

      <div class="p-6 bg-slate-950 flex items-center justify-center min-h-[380px] max-h-[70vh] overflow-hidden">
        <img
          :src="previewImage"
          class="max-h-[62vh] w-auto max-w-full object-contain rounded-lg shadow-2xl"
          alt="预览图片"
        />
      </div>

      <template #footer>
        <div class="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
          <div class="text-xs text-slate-400 hidden sm:block">
            支持一键复用 Seed 进行多轮画面微调
          </div>

          <div class="flex items-center gap-2.5 ml-auto">
            <template v-if="activePreviewSeed !== null">
              <button
                type="button"
                @click="copySeedToClipboard(activePreviewSeed)"
                class="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <svg class="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>复制种子</span>
              </button>

              <button
                type="button"
                @click="useCurrentSeedAndClose(activePreviewSeed, formData)"
                class="px-4 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 transition-colors cursor-pointer"
              >
                使用此种子重绘
              </button>
            </template>

            <button
              type="button"
              :disabled="Boolean(removingBgNodeId)"
              @click="handleRemoveBgFromPreview"
              class="px-3.5 py-2 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 disabled:opacity-50 text-xs font-semibold text-teal-700 transition-colors cursor-pointer"
            >
              {{ removingBgNodeId === '__preview__' ? (removeBgProgress || '抠图中…') : '一键抠图' }}
            </button>

            <button
              type="button"
              @click="downloadCurrentPreview(activePreviewSeed)"
              class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-95 text-xs font-semibold text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/25"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-4-4-4 4m0 0-4-4m4 4V4" />
              </svg>
              <span>下载原图</span>
            </button>
          </div>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import ImageGeneratorForm from "./image-generator/ImageGeneratorForm.vue";
import ImageGeneratorResults, { type InspirationPreset } from "./image-generator/ImageGeneratorResults.vue";
import InfiniteImageCanvas, { type CanvasNode, type PendingTarget } from "./image-generator/InfiniteImageCanvas.vue";
import AnimateIcon from "./ui/AnimateIcon.vue";
import { useImageGenerator } from "../composables/useImageGenerator";
import { useImageActions } from "../composables/useImageActions";
import { useApiStore } from "@/stores/api";
import { imageService } from "@/services/imageService";
import { workspaceStorage } from "@/core/storage/repository";
import { removeImageBackgroundLocal } from "@/services/hfLocalAi";

const apiStore = useApiStore();

const {
  formData,
  loading,
  lastSeed,
  progress,
  estimatedTime,
  imageModels,
  modelLoadError,
  generateImage,
  randomizeSeed,
  cleanup,
} = useImageGenerator();

const {
  previewVisible,
  previewImage,
  showPreview,
  downloadImage,
  downloadCurrentPreview,
  copySeedToClipboard,
  useCurrentSeedAndClose,
} = useImageActions();

const route = useRoute();
const viewMode = ref<"gallery" | "results">(route.query.tab === "canvas" ? "results" : "gallery");
const hoveredTab = ref<"gallery" | "results" | null>(null);

// 从 IndexedDB 恢复画布节点（首次自动迁移旧版 sessionStorage）
const canvasNodes = ref<CanvasNode[]>([]);
const canvasHydrated = ref(false);
const selectedNodeId = ref<string | null>(null);

const hydrateCanvasNodes = async (selectLatest = false) => {
  try {
    const saved = await workspaceStorage.loadCanvasNodes();
    canvasNodes.value = saved as CanvasNode[];
    if (selectLatest && canvasNodes.value.length > 0) {
      selectedNodeId.value = canvasNodes.value[canvasNodes.value.length - 1].id;
    }
  } catch (err) {
    console.error("加载画布节点失败:", err);
  } finally {
    canvasHydrated.value = true;
  }
};

const handleCanvasCloudSynced = () => {
  void hydrateCanvasNodes(false);
};

onMounted(() => {
  window.addEventListener("magicforge:cloud-synced", handleCanvasCloudSynced);
  if (typeof route.query.prompt === "string" && route.query.prompt.trim()) {
    formData.prompt = route.query.prompt.trim();
  }
  void hydrateCanvasNodes(route.query.tab === "canvas");
});

watch(
  () => route.query.prompt,
  (prompt) => {
    if (typeof prompt === "string" && prompt.trim()) {
      formData.prompt = prompt.trim();
    }
  },
);

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === "canvas") {
      viewMode.value = "results";
      void hydrateCanvasNodes(true);
    }
  },
);
const previewSeedOverride = ref<number | null>(null);
const pendingTarget = ref<PendingTarget | null>(null);
const removingBgNodeId = ref<string | null>(null);
const removeBgProgress = ref("");

const derivationContext = ref<{
  nodeId: string;
  mode: "img2img" | "seed-variant";
  thumbnail: string;
  label: string;
} | null>(null);

const activePreviewSeed = computed(() => previewSeedOverride.value ?? lastSeed.value);

let canvasSaveTimer: number | null = null;
let canvasDirty = false;

const flushCanvasSave = () => {
  if (canvasSaveTimer !== null) {
    window.clearTimeout(canvasSaveTimer);
    canvasSaveTimer = null;
  }
  if (!canvasHydrated.value || !canvasDirty) return;
  canvasDirty = false;
  void workspaceStorage.saveCanvasNodes(canvasNodes.value).catch((err) => {
    console.warn("保存画布节点到 IndexedDB 失败:", err);
  });
};

watch(
  canvasNodes,
  () => {
    if (!canvasHydrated.value) return;
    canvasDirty = true;
    if (canvasSaveTimer !== null) {
      window.clearTimeout(canvasSaveTimer);
    }
    canvasSaveTimer = window.setTimeout(flushCanvasSave, 400);
  },
  { deep: true },
);

const shortModelName = computed(() => {
  const id = formData.model || "";
  if (!id) return "图像模型";
  const parts = id.split("/");
  return parts.length > 1 ? parts[parts.length - 1] : id;
});

const getNodeBoxSize = (sizeStr: string, baseWidth = 264) => {
  if (sizeStr.includes("x")) {
    const [w, h] = sizeStr.split("x").map(Number);
    if (w > 0 && h > 0) {
      return { width: baseWidth, height: Math.round((baseWidth * h) / w) };
    }
  }
  if (sizeStr.includes(":")) {
    const [w, h] = sizeStr.split(":").map(Number);
    if (w > 0 && h > 0) {
      return { width: baseWidth, height: Math.round((baseWidth * h) / w) };
    }
  }
  return { width: baseWidth, height: baseWidth };
};

const createNodeId = () => `node_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// 计算下一个画布空白停靠坐标（派生节点靠父图右侧，新任务按 3 列网格或右侧空位排列）
const computeNextPlacement = (width: number, height: number): PendingTarget => {
  const activeDerive = derivationContext.value;
  if (activeDerive) {
    const parent = canvasNodes.value.find((n) => n.id === activeDerive.nodeId);
    if (parent) {
      const siblingCount = canvasNodes.value.filter((n) => n.parentId === parent.id).length;
      return {
        x: parent.x + parent.width + 110,
        y: parent.y + siblingCount * (height + 56),
        width,
        height,
        parentId: parent.id,
        relation: activeDerive.mode,
      };
    }
  }

  const roots = canvasNodes.value.filter((n) => !n.parentId);
  if (roots.length === 0) {
    return { x: 48, y: 48, width, height };
  }
  const maxRight = Math.max(...canvasNodes.value.map((n) => n.x + n.width));
  if (roots.length < 3) {
    return { x: maxRight + 64, y: 48, width, height };
  }
  const maxBottom = Math.max(...canvasNodes.value.map((n) => n.y + n.height + 40));
  return { x: 48, y: maxBottom + 56, width, height };
};

const handleGenerate = async () => {
  viewMode.value = "results";
  const box = getNodeBoxSize(formData.image_size);
  const placement = computeNextPlacement(box.width, box.height);
  pendingTarget.value = placement;

  const activeDerive = derivationContext.value ? { ...derivationContext.value } : null;
  const result = await generateImage();
  pendingTarget.value = null;

  if (!result || !result.images.length) return;

  const createdIds: string[] = [];
  result.images.forEach((img, idx) => {
    const id = createNodeId();
    createdIds.push(id);
    canvasNodes.value.push({
      id,
      kind: "generated",
      url: img.url,
      x: placement.x,
      y: placement.y + idx * (box.height + 56),
      width: box.width,
      height: box.height,
      prompt: formData.prompt,
      negativePrompt: formData.negative_prompt || undefined,
      model: formData.model,
      seed: result.seed,
      imageSize: formData.image_size,
      parentId: placement.parentId,
      relation: activeDerive?.mode,
      createdAt: Date.now(),
    });
  });

  if (createdIds.length > 0) {
    selectedNodeId.value = createdIds[0];
  }
  if (activeDerive) {
    clearDerivation();
  }
};

const clearDerivation = () => {
  derivationContext.value = null;
  formData.image = undefined;
};

const handleSelectNode = (id: string | null) => {
  selectedNodeId.value = id;
};

const handleMoveNode = (id: string, x: number, y: number) => {
  const target = canvasNodes.value.find((n) => n.id === id);
  if (target) {
    target.x = x;
    target.y = y;
  }
};

const handleDeleteNode = (id: string) => {
  canvasNodes.value = canvasNodes.value.filter((n) => n.id !== id);
  if (selectedNodeId.value === id) {
    selectedNodeId.value = null;
  }
  if (derivationContext.value?.nodeId === id) {
    clearDerivation();
  }
};

const handleDeriveImg2Img = (node: CanvasNode) => {
  if (node.prompt) formData.prompt = node.prompt;
  formData.image = node.url;
  derivationContext.value = {
    nodeId: node.id,
    mode: "img2img",
    thumbnail: node.url,
    label: node.prompt ? node.prompt.slice(0, 42) : "基于参考底图衍生",
  };
  ElMessage.info("已关联此图，修改提示词后点击「生成图像」即可派生新分支");
};

const handleDeriveSeedVariant = (node: CanvasNode) => {
  if (node.prompt) formData.prompt = node.prompt;
  if (node.seed !== null) formData.seed = node.seed;
  formData.image = undefined;
  derivationContext.value = {
    nodeId: node.id,
    mode: "seed-variant",
    thumbnail: node.url,
    label: `Seed #${node.seed ?? "Random"}`,
  };
  ElMessage.info("已锁定当前 Seed，调整描述词即可生成同源变体");
};

const handlePreviewNode = (node: CanvasNode) => {
  previewSeedOverride.value = node.seed;
  showPreview(node.url, node.seed);
};

const handleDownloadNode = (node: CanvasNode) => {
  downloadImage(node.url, node.seed, 0);
};

const handleRemoveBgNode = async (node: CanvasNode) => {
  if (removingBgNodeId.value) return;
  removingBgNodeId.value = node.id;
  removeBgProgress.value = "准备模型…";
  try {
    const cutoutUrl = await removeImageBackgroundLocal(node.url, (p) => {
      removeBgProgress.value = p.message;
    });
    const siblingCount = canvasNodes.value.filter((n) => n.parentId === node.id).length;
    const id = createNodeId();
    canvasNodes.value.push({
      id,
      kind: "generated",
      url: cutoutUrl,
      x: node.x + node.width + 110,
      y: node.y + siblingCount * (node.height + 56),
      width: node.width,
      height: node.height,
      prompt: node.prompt,
      model: "RMBG-1.4 (本地)",
      seed: null,
      imageSize: "透明 PNG",
      parentId: node.id,
      relation: "bg-removed",
      createdAt: Date.now(),
    });
    selectedNodeId.value = id;
    ElMessage.success("本地抠图完成，已生成透明 PNG 节点");
  } catch (err: any) {
    ElMessage.error(err?.message || "本地抠图失败，请检查网络或重试");
  } finally {
    removingBgNodeId.value = null;
    removeBgProgress.value = "";
  }
};

const handleRemoveBgFromPreview = async () => {
  if (!previewImage.value || removingBgNodeId.value) return;
  const matchedNode = canvasNodes.value.find((n) => n.url === previewImage.value);
  if (matchedNode) {
    previewVisible.value = false;
    await handleRemoveBgNode(matchedNode);
    return;
  }
  removingBgNodeId.value = "__preview__";
  removeBgProgress.value = "准备模型…";
  try {
    const cutoutUrl = await removeImageBackgroundLocal(previewImage.value, (p) => {
      removeBgProgress.value = p.message;
    });
    previewImage.value = cutoutUrl;
    ElMessage.success("本地抠图完成，点击「下载原图」即可保存透明 PNG");
  } catch (err: any) {
    ElMessage.error(err?.message || "本地抠图失败");
  } finally {
    removingBgNodeId.value = null;
    removeBgProgress.value = "";
  }
};

const handleUploadReference = async (file: File, worldX: number, worldY: number) => {
  try {
    const base64 = await imageService.fileToBase64(file);
    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = 250;
        const h = img.naturalWidth > 0 ? Math.round((w * img.naturalHeight) / img.naturalWidth) : 250;
        resolve({ width: w, height: Math.min(420, Math.max(140, h)) });
      };
      img.onerror = () => resolve({ width: 250, height: 250 });
      img.src = base64;
    });

    const id = createNodeId();
    canvasNodes.value.push({
      id,
      kind: "reference",
      url: base64,
      x: worldX,
      y: worldY,
      width: dims.width,
      height: dims.height,
      prompt: "",
      seed: null,
      imageSize: file.name,
      createdAt: Date.now(),
    });
    selectedNodeId.value = id;
    ElMessage.success("参考图已放入无限画布，点击「以此图生图」即可创作");
  } catch {
    ElMessage.error("读取本地图片失败");
  }
};

const handlePinInspirationToCanvas = (card: InspirationPreset) => {
  const box = getNodeBoxSize(card.ratio, 260);
  const placement = computeNextPlacement(box.width, box.height);
  const id = createNodeId();
  canvasNodes.value.push({
    id,
    kind: "reference",
    url: card.image,
    x: placement.x,
    y: placement.y,
    width: box.width,
    height: box.height,
    prompt: card.prompt,
    negativePrompt: card.negative,
    seed: null,
    imageSize: card.ratio,
    createdAt: Date.now(),
  });
  formData.prompt = card.prompt;
  formData.negative_prompt = card.negative || "";
  formData.guidance_scale = card.cfg;
  formData.num_inference_steps = card.steps;
  selectedNodeId.value = id;
  viewMode.value = "results";
  ElMessage.success(`已将「${card.title}」加入无限画布`);
};

const handleAutoArrange = () => {
  const roots = canvasNodes.value.filter(
    (n) => !n.parentId || !canvasNodes.value.some((p) => p.id === n.parentId),
  );
  const colWidth = 340;
  let cursorX = 48;
  let cursorY = 48;
  let rowMaxH = 0;

  const arrangeBranch = (parent: CanvasNode, depth: number, startY: number): number => {
    const children = canvasNodes.value.filter((n) => n.parentId === parent.id);
    if (!children.length) return parent.height + 56;
    let cy = startY;
    for (const child of children) {
      child.x = parent.x + colWidth;
      child.y = cy;
      cy += arrangeBranch(child, depth + 1, cy);
    }
    return Math.max(parent.height + 56, cy - startY);
  };

  roots.forEach((root, idx) => {
    if (idx > 0 && idx % 3 === 0) {
      cursorX = 48;
      cursorY += rowMaxH + 40;
      rowMaxH = 0;
    }
    root.x = cursorX;
    root.y = cursorY;
    const branchH = arrangeBranch(root, 0, cursorY);
    rowMaxH = Math.max(rowMaxH, branchH);
    const hasDescendants = canvasNodes.value.some((n) => n.parentId === root.id);
    cursorX += hasDescendants ? colWidth * 2 : colWidth;
  });
};

const handleClearCanvas = () => {
  canvasNodes.value = [];
  selectedNodeId.value = null;
  clearDerivation();
  canvasDirty = true;
  flushCanvasSave();
};

const handleApplyInspiration = (
  prompt: string,
  negative?: string,
  cfg?: number,
  steps?: number,
) => {
  formData.prompt = prompt;
  formData.negative_prompt = negative || "";
  if (cfg) formData.guidance_scale = cfg;
  if (steps) formData.num_inference_steps = steps;
  ElMessage.success("已载入灵感提示词与采样参数");
};

onUnmounted(() => {
  window.removeEventListener("magicforge:cloud-synced", handleCanvasCloudSynced);
  flushCanvasSave();
  cleanup();
});
</script>
