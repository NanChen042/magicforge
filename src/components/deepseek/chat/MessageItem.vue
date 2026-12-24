<template>
  <div 
    :class="[
      'flex mb-6 transition-all duration-500 ease-out group w-full',
      message.role === 'user' ? 'justify-end' : 'justify-start'
    ]"
  >
    <div
      :class="[
        'flex w-full max-w-3xl mx-auto gap-3.5',
        message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
      ]"
    >
      <!-- 头像：使用项目真实 MagicForge Logo 标识 -->
      <div v-if="message.role !== 'user'" class="shrink-0 mt-0.5 relative">
        <div class="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center shadow-2xs border border-slate-200/80 bg-white p-1">
          <img src="@/assets/magicforge-mark.png" alt="MagicForge" class="w-full h-full object-contain" />
        </div>
      </div>

      <!-- 消息气泡容器 -->
      <div :class="wrapperClasses">
        
        <!-- 用户消息的图片（无底栏画框 + 原地全屏灯箱） -->
        <div v-if="message.role === 'user' && userImagesAsArtifacts.length > 0" class="mb-1">
          <ChatImageGallery
            :images="userImagesAsArtifacts"
            :show-actions="false"
            compact
          />
        </div>

        <!-- 用户消息的文档附件卡片（紧凑白底胶囊，垂直堆叠于正文上方） -->
        <div v-if="message.role === 'user' && message.documents && message.documents.length > 0" class="flex flex-wrap gap-1.5">
          <div
            v-for="doc in message.documents"
            :key="doc.id"
            class="inline-flex items-center gap-2 max-w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] text-left"
          >
            <span
              class="w-5 h-5 rounded-md flex items-center justify-center font-mono text-[8px] font-bold shrink-0 border"
              :class="docBadgeClass(doc.ext)"
            >
              {{ doc.ext.slice(0, 4) }}
            </span>
            <span class="text-xs font-medium text-slate-800 truncate max-w-[190px]">{{ doc.name }}</span>
            <span class="text-[10.5px] text-slate-400 font-mono shrink-0">
              <span v-if="doc.pageCount">{{ doc.pageCount }}页 · </span>{{ formatFileSize(doc.size) }}
            </span>
            <span v-if="doc.truncated" class="text-[10px] text-amber-600 font-medium shrink-0">已截断</span>
          </div>
        </div>
        
        <!-- 无边框极简时间线式深度思考过程（默认折叠，点击展开查看细节） -->
        <div v-if="hasReasoning" class="mb-2.5 w-full max-w-xl">
          <button
            type="button"
            @click="toggleReasoning"
            :aria-expanded="isReasoningExpanded"
            class="inline-flex items-center gap-2 py-1 text-left cursor-pointer select-none group/think"
          >
            <AgentProgress
              v-if="showThinking"
              label="正在深度思考"
              :elapsed-seconds="thinkingElapsed"
            />
            <template v-else>
              <svg
                class="w-[15px] h-[15px] shrink-0 text-slate-400 group-hover/think:text-slate-600 transition-colors"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" />
                <path d="M19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16z" />
              </svg>
              <span class="text-[13px] font-medium text-slate-600 group-hover/think:text-slate-900 transition-colors">
                已深度思考
              </span>
              <span class="text-[11.5px] font-mono text-slate-400">
                ({{ reasoningWordCount }} 字)
              </span>
              <span
                v-if="thinkingElapsed > 0"
                class="text-[11.5px] font-mono tabular-nums text-slate-400"
              >
                · {{ formattedThinkingElapsed }}
              </span>
            </template>

            <svg
              class="w-3.5 h-3.5 text-slate-400 group-hover/think:text-slate-600 transition-transform duration-200 shrink-0"
              :class="isReasoningExpanded ? 'rotate-90' : ''"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="m9 6 6 6-6 6" />
            </svg>
          </button>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-250"
            :style="{
              gridTemplateRows: isReasoningExpanded ? '1fr' : '0fr',
              opacity: isReasoningExpanded ? 1 : 0,
              transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
            }"
          >
            <div class="overflow-hidden">
              <div class="ml-[7px] pl-4 border-l border-slate-200/85 mt-1.5 mb-2">
                <p v-if="showThinking && !effectiveReasoning" class="text-[12.5px] text-slate-400 py-0.5">
                  正在梳理思路...
                </p>
                <div
                  v-else
                  ref="reasoningContainerRef"
                  class="reasoning-content text-[12.5px] text-slate-500 leading-relaxed max-h-[260px] overflow-y-auto custom-scrollbar"
                  v-html="formattedReasoning"
                  @scroll="handleReasoningScroll"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 1. 错误卡片 (友好错误提示与一键恢复) -->
        <ApiErrorBanner
          v-if="message.isError"
          :code="message.errorCode"
          :message="message.error"
          :show-settings="true"
          :show-retry="true"
          :show-switch-free="message.errorCode === '402'"
          @settings="$emit('open-settings')"
          @retry="$emit('regenerate')"
          @switch-free="$emit('switch-free-model')"
        />

        <!-- 可扩展工具调用过程卡片（Astryx ChatToolCalls 风格，位于内容分支之前，避免打断 v-if/v-else-if 链） -->
        <ChatToolCalls
          v-if="message.toolCalls && message.toolCalls.length > 0"
          :calls="message.toolCalls"
          :is-active="Boolean(isProcessing && isLast)"
        />

        <!-- 1.5 对话内直出画作卡片（极简点阵光晕显影 + 送入无限画布无缝跳转） -->
        <div
          v-if="message.isGeneratingImage"
          class="w-fit max-w-[320px] my-1.5"
        >
          <DiffusionLoader
            :prompt="message.pendingImagePrompt"
            :resolution="message.pendingImageSize"
          />
        </div>

        <ChatImageGallery
          v-else-if="resolvedGeneratedImages.length > 0"
          :images="resolvedGeneratedImages"
          show-actions
          @open-in-canvas="$emit('open-in-canvas', $event)"
        />

        <!-- 2. 正常内容区域（与出图/文档芯片解耦；可视化块走响应式组件平滑流式渲染，避免 v-html 整块重绘闪烁） -->
        <div
          v-if="!message.isError && hasDisplayContent"
          ref="contentContainerRef"
          class="message-content-stack"
          @click="handleContentClick"
        >
          <template v-for="(seg, segIdx) in contentSegments" :key="seg.key">
            <div
              v-if="seg.type === 'markdown'"
              class="message-content"
              :class="{
                'user-message-content': message.role === 'user',
                'streaming-message-content': isStreamingNow && segIdx === contentSegments.length - 1,
              }"
              v-html="seg.html"
            ></div>
            <ChatVisualBlock
              v-else
              :lang="seg.lang"
              :title="seg.title"
              :items="seg.items"
              :is-streaming="seg.isStreaming"
              :has-pending-item="seg.hasPendingItem"
              :raw-fallback="seg.rawFallback"
            />
          </template>
        </div>

        <!-- 生成文件标签（MimeType 轻量胶囊样式，置于回复正文下方，点击直接下载或导出 PDF） -->
        <div
          v-if="message.generatedDocuments && message.generatedDocuments.length > 0"
          class="mt-2.5 flex flex-wrap items-center gap-2"
        >
          <button
            v-for="doc in message.generatedDocuments"
            :key="doc.id"
            type="button"
            :disabled="downloadingDocId === doc.id"
            @click="handleDownloadDocument(doc)"
            :title="doc.format === 'pdf' ? `点击导出 PDF：${doc.filename}（${doc.charCount} 字）` : `点击下载：${doc.filename}（${doc.charCount} 字）`"
            class="group inline-flex items-center gap-2 h-9 px-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 text-[13px] font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors cursor-pointer max-w-full"
          >
            <!-- HTML / 代码 -->
            <svg
              v-if="doc.format === 'html'"
              class="w-4 h-4 text-slate-500 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <polyline points="8 7 3 12 8 17" />
              <polyline points="16 7 21 12 16 17" />
            </svg>
            <!-- CSV / 表格 -->
            <svg
              v-else-if="doc.format === 'csv'"
              class="w-4 h-4 text-slate-500 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M3 10h18M9 4v16" />
            </svg>
            <!-- PDF / DOCX / MD / TXT 通用文档图标 -->
            <svg
              v-else
              class="w-4 h-4 text-slate-500 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6" />
              <path d="M8 13h8M8 17h6" />
            </svg>

            <span class="truncate max-w-[240px]">{{ doc.filename }}</span>

            <span
              v-if="downloadingDocId === doc.id"
              class="w-3.5 h-3.5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin shrink-0"
            />
            <svg
              v-else
              class="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 4v11m0 0-4-4m4 4 4-4" />
              <path d="M5 19h14" />
            </svg>
          </button>
        </div>
        
        <!-- 3. 仅在既未思考也未执行工具、且尚无正文时显示 3×3 网格脉冲进度 -->
        <div
          v-else-if="!message.isError && !message.isGeneratingImage && resolvedGeneratedImages.length === 0 && !(message.generatedDocuments && message.generatedDocuments.length > 0) && !showThinking && !hasRunningToolCall && message.role === 'assistant' && isProcessing && isLast"
          class="py-1"
        >
          <AgentProgress :label="hasReasoning ? '正在整理回复' : '正在思考'" />
        </div>
        
        <!-- 4. 空响应兜底提示 (仅当既没有正文内容，也没有任何思考过程/工具调用/图像/文档时才显示) -->
        <div v-else-if="!message.isError && !message.isGeneratingImage && resolvedGeneratedImages.length === 0 && !(message.generatedDocuments && message.generatedDocuments.length > 0) && !(message.toolCalls && message.toolCalls.length > 0) && message.role === 'assistant' && !isProcessing && !hasDisplayContent && !effectiveReasoning" class="text-zinc-400 italic text-xs py-1 flex items-center gap-2">
          <span>[无响应文本]</span>
          <button 
            @click="$emit('regenerate')" 
            class="text-blue-600 not-italic hover:underline cursor-pointer font-medium"
          >
            重新生成
          </button>
        </div>

        <!-- 底部极简无边框操作栏（参考 StreamingText 风格） -->
        <div
          v-if="message.role !== 'user' && !message.isError && !message.isGeneratingImage"
          class="mt-2.5 flex flex-wrap items-center gap-1 transition-opacity duration-300 select-none"
          :class="isStreamingNow ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        >
          <div class="flex items-center gap-0.5">
            <!-- 复制按钮 -->
            <button
              v-if="message.content"
              @click="handleCopy"
              class="flex items-center justify-center w-7 h-7 rounded-[7px] transition-colors duration-100 hover:bg-slate-100 cursor-pointer"
              :class="copySuccess ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-700'"
              :title="copySuccess ? '已复制' : '复制回答'"
              :aria-label="copySuccess ? '已复制' : '复制回答'"
            >
              <svg v-if="!copySuccess" class="w-[15px] h-[15px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="12" height="12" rx="2.5" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <svg v-else class="w-[15px] h-[15px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </button>

            <!-- 重新生成按钮 (仅最后一条 AI 回答显示) -->
            <button
              v-if="isLast && !isProcessing"
              @click="$emit('regenerate')"
              class="flex items-center justify-center w-7 h-7 rounded-[7px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors duration-100 cursor-pointer"
              title="重新生成"
              aria-label="重新生成"
            >
              <svg class="w-[15px] h-[15px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
            </button>

            <!-- 一键 TTS 语音朗读按钮 -->
            <button
              v-if="message.content"
              type="button"
              @click="$emit('speak-message', index, message.content)"
              class="flex items-center justify-center h-7 min-w-7 px-1 rounded-[7px] transition-colors duration-100 hover:bg-slate-100 cursor-pointer"
              :class="speakingIndex === index ? 'text-blue-600 bg-blue-50/80' : 'text-slate-400 hover:text-slate-700'"
              :title="speakingIndex === index ? '停止朗读' : '语音朗读'"
              :aria-label="speakingIndex === index ? '停止朗读' : '语音朗读'"
            >
              <span
                v-if="ttsLoadingIndex === index"
                class="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
              />
              <AgentVisualizer
                v-else-if="speakingIndex === index"
                variant="bar"
                state="speaking"
                size="sm"
              />
              <svg v-else class="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            </button>

            <!-- 可折叠参考文档来源胶囊（与 StreamingText sources 交互一致） -->
            <button
              v-if="referencedDocuments && referencedDocuments.length > 0"
              type="button"
              :aria-expanded="sourcesOpen"
              @click="sourcesOpen = !sourcesOpen"
              class="ml-1 inline-flex items-center gap-1.5 h-7 rounded-[7px] px-2 text-left text-[12px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors duration-150 cursor-pointer"
            >
              <span class="flex -space-x-1">
                <span
                  v-for="doc in referencedDocuments.slice(0, 3)"
                  :key="doc.id"
                  class="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border text-[6.5px] font-mono font-bold ring-[1.5px] ring-white"
                  :class="docBadgeClass(doc.ext)"
                >
                  {{ doc.ext.slice(0, 2) }}
                </span>
              </span>
              <span>{{ referencedDocuments.length }} 个参考文档</span>
            </button>

            <!-- 悬浮卡片式联网搜索来源胶囊 -->
            <SourcePopover
              v-if="message.webSources && message.webSources.length > 0"
              :sources="message.webSources"
              class="ml-1"
            />
          </div>

          <!-- Token 统计（克制弱化） -->
          <div
            v-if="message.usage"
            class="ml-auto flex items-center gap-x-1.5 text-[11px] font-mono text-slate-400 select-none"
          >
            <span title="输入 Token">IN {{ message.usage.prompt_tokens }}</span>
            <span class="text-slate-300" aria-hidden="true">·</span>
            <span title="输出 Token">OUT {{ message.usage.completion_tokens }}</span>
            <span
              v-if="message.usage.cache_hit_tokens !== undefined && message.usage.cache_hit_tokens > 0"
              class="text-emerald-600/90"
              title="上下文缓存命中"
            >
              · 缓存 {{ Math.round((message.usage.cache_hit_tokens / (message.usage.prompt_tokens || 1)) * 100) }}%
            </span>
          </div>
        </div>

        <!-- 平滑展开的参考文档列表抽屉 -->
        <div
          v-if="message.role !== 'user' && referencedDocuments && referencedDocuments.length > 0"
          class="grid transition-[grid-template-rows,opacity] duration-300"
          :style="{
            gridTemplateRows: !isStreamingNow && sourcesOpen ? '1fr' : '0fr',
            opacity: !isStreamingNow && sourcesOpen ? 1 : 0,
            transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
          }"
        >
          <div class="overflow-hidden">
            <div class="mt-1.5 flex flex-col rounded-xl bg-slate-50/90 p-1.5 border border-slate-200/75 max-w-md">
              <div
                v-for="doc in referencedDocuments"
                :key="doc.id"
                class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-slate-700"
              >
                <span
                  class="w-5 h-5 rounded-md flex items-center justify-center font-mono text-[8px] font-bold shrink-0 border"
                  :class="docBadgeClass(doc.ext)"
                >
                  {{ doc.ext.slice(0, 4) }}
                </span>
                <span class="truncate font-medium">{{ doc.name }}</span>
                <span class="ml-auto font-mono text-[10.5px] text-slate-400 shrink-0">
                  <span v-if="doc.pageCount">{{ doc.pageCount }}页 · </span>{{ doc.charCount }} 字
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { formatMarkdown, formatMessageForCopy, parseMessageSegments, renderMermaidCharts, type MessageSegment } from '@/utils/markdown';
import { copyToClipboard } from '@/utils/clipboard';
import ApiErrorBanner from '../../common/ApiErrorBanner.vue';
import AgentProgress from '@/components/ui/AgentProgress.vue';
import AgentVisualizer from '@/components/ui/AgentVisualizer.vue';
import DiffusionLoader from '@/components/image-generator/DiffusionLoader.vue';
import ChatToolCalls from './ChatToolCalls.vue';
import ChatImageGallery from './ChatImageGallery.vue';
import ChatVisualBlock from './ChatVisualBlock.vue';
import SourcePopover from './SourcePopover.vue';
import { formatFileSize, type DocumentAttachmentMeta } from '@/utils/documentParser';
import {
  downloadGeneratedDocument,
  exportDocumentAsPdf,
  type GeneratedDocumentArtifact,
} from '@/utils/documentGenerator';
import type { ToolCallTrace, WebSourceItem } from '@/core/ai/tools';

interface GeneratedImageArtifact {
  url: string;
  prompt: string;
  model?: string;
  seed: number | null;
  imageSize?: string;
}

interface Message {
  role: string;
  content: string;
  reasoning?: string;
  images?: string[];
  documents?: DocumentAttachmentMeta[];
  toolCalls?: ToolCallTrace[];
  webSources?: WebSourceItem[];
  generatedDocuments?: GeneratedDocumentArtifact[];
  generatedImage?: GeneratedImageArtifact;
  generatedImages?: GeneratedImageArtifact[];
  isGeneratingImage?: boolean;
  pendingImagePrompt?: string;
  pendingImageSize?: string;
  isError?: boolean;
  errorCode?: string;
  error?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_hit_tokens?: number;
  };
}

const props = defineProps<{
  message: Message;
  index: number;
  isLast: boolean;
  isThinking?: boolean;
  isProcessing?: boolean;
  reasoning?: string;
  isReasoningModel?: boolean;
  speakingIndex?: number | null;
  ttsLoadingIndex?: number | null;
  referencedDocuments?: DocumentAttachmentMeta[];
}>();

const sourcesOpen = ref(false);
const isStreamingNow = computed(() =>
  Boolean(props.isProcessing && props.isLast && props.message.role === 'assistant'),
);

const docBadgeClass = (ext: string) => {
  const e = (ext || '').toUpperCase();
  if (e === 'PDF') return 'bg-rose-50 text-rose-600 border-rose-200/70';
  if (e === 'DOCX' || e === 'DOC') return 'bg-blue-50 text-blue-600 border-blue-200/70';
  if (e === 'CSV' || e === 'TSV') return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
  if (e === 'JSON' || e === 'YAML' || e === 'YML') return 'bg-amber-50 text-amber-700 border-amber-200/70';
  return 'bg-slate-100 text-slate-600 border-slate-200/80';
};

defineEmits<{
  'regenerate': [];
  'open-settings': [];
  'switch-free-model': [];
  'speak-message': [index: number, content: string];
  'open-in-canvas': [payload: GeneratedImageArtifact];
}>();

const resolvedGeneratedImages = computed<GeneratedImageArtifact[]>(() => {
  if (props.message.generatedImages && props.message.generatedImages.length > 0) {
    return props.message.generatedImages;
  }
  if (props.message.generatedImage && props.message.generatedImage.url) {
    return [props.message.generatedImage];
  }
  return [];
});

const userImagesAsArtifacts = computed<GeneratedImageArtifact[]>(() =>
  (props.message.images || []).map((url, idx) => ({
    url,
    prompt: `附件图片 ${idx + 1}`,
    seed: null,
  })),
);

const copySuccess = ref(false);
const downloadingDocId = ref('');

const handleDownloadDocument = async (doc: GeneratedDocumentArtifact) => {
  downloadingDocId.value = doc.id;
  try {
    await downloadGeneratedDocument(doc);
  } catch (err) {
    console.error('生成文档下载失败:', err);
  } finally {
    downloadingDocId.value = '';
  }
};

const handleContentClick = (event: MouseEvent) => {
  const anchor = (event.target as HTMLElement | null)?.closest('a') as HTMLAnchorElement | null;
  if (!anchor) return;
  const docs = props.message.generatedDocuments;
  if (!docs || docs.length === 0) return;

  const href = (anchor.getAttribute('href') || '').trim();
  const isFakeOrPlaceholder =
    !href ||
    href === '#' ||
    href.startsWith('#') ||
    !/^https?:\/\//i.test(href) ||
    /(example\.com|localhost|placeholder|download|export)/i.test(href);
  if (!isFakeOrPlaceholder) return;

  event.preventDefault();
  const doc = docs[docs.length - 1];
  const anchorText = (anchor.textContent || '').trim();
  const trailingText = (anchor.nextSibling?.textContent || '').slice(0, 12);
  if (/pdf/i.test(anchorText) || /导出\s*为?\s*pdf/i.test(trailingText)) {
    exportDocumentAsPdf(doc);
  } else {
    void handleDownloadDocument(doc);
  }
};
const isReasoningExpanded = ref(false);
const reasoningContainerRef = ref<HTMLElement | null>(null);
const contentContainerRef = ref<HTMLElement | null>(null);
const shouldAutoScrollReasoning = ref(true);

// 获取生效的推理内容（优先取 props.reasoning，兜底取 message.reasoning）
const effectiveReasoning = computed(() => {
  if (props.reasoning && props.reasoning.trim().length > 0) {
    return props.reasoning;
  }
  return props.message.reasoning || '';
});

const hasRunningToolCall = computed(() =>
  Boolean(props.message.toolCalls?.some((c) => c.status === 'running')),
);

// 思考中状态
const showThinking = computed(() =>
  props.isThinking && props.message.role === 'assistant' && props.isLast
);

// 是否包含思考内容（只要 effectiveReasoning 不为空，或者支持思考且正在思考）
const hasReasoning = computed(() => 
  effectiveReasoning.value.trim().length > 0 || (props.isReasoningModel && showThinking.value)
);

const thinkingElapsed = ref(0);
let thinkingTimer: number | null = null;

const stopThinkingTimer = () => {
  if (thinkingTimer !== null) {
    window.clearInterval(thinkingTimer);
    thinkingTimer = null;
  }
};

const formattedThinkingElapsed = computed(() => {
  const safe = Math.max(0, thinkingElapsed.value);
  const minutes = Math.floor(safe / 60);
  const seconds = (safe % 60).toFixed(1);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
});

watch(showThinking, (active) => {
  if (active) {
    thinkingElapsed.value = 0;
    const startedAt = performance.now();
    stopThinkingTimer();
    thinkingTimer = window.setInterval(() => {
      thinkingElapsed.value = (performance.now() - startedAt) / 1000;
    }, 100);
  } else {
    stopThinkingTimer();
  }
}, { immediate: true });

onUnmounted(() => {
  stopThinkingTimer();
  if (copyResetTimer !== null) {
    window.clearTimeout(copyResetTimer);
    copyResetTimer = null;
  }
});

watch(effectiveReasoning, () => {
  if (shouldAutoScrollReasoning.value && reasoningContainerRef.value) {
    nextTick(() => {
      if (reasoningContainerRef.value) {
        reasoningContainerRef.value.scrollTop = reasoningContainerRef.value.scrollHeight;
      }
    });
  }
});

const handleReasoningScroll = (event: Event) => {
  const container = event.target as HTMLElement;
  const scrollOffset = container.scrollHeight - container.scrollTop - container.clientHeight;
  shouldAutoScrollReasoning.value = scrollOffset < 20;
};

const toggleReasoning = () => {
  isReasoningExpanded.value = !isReasoningExpanded.value;
  if (isReasoningExpanded.value) {
    shouldAutoScrollReasoning.value = true;
  }
};

const reasoningWordCount = computed(() => {
  return effectiveReasoning.value.trim().length;
});

const formattedReasoning = computed(() => {
  if (!effectiveReasoning.value) return '';
  return formatMarkdown(effectiveReasoning.value);
});

const contentSegments = computed<MessageSegment[]>(() => {
  if (!props.message.content) return [];
  if (props.message.role === 'user') {
    return [{
      type: 'markdown',
      key: 'user-md',
      html: formatMarkdown(props.message.content, { streaming: false }),
    }];
  }
  return parseMessageSegments(props.message.content, {
    streaming: isStreamingNow.value,
  });
});

const hasDisplayContent = computed(() => contentSegments.value.length > 0);

const renderCharts = () => {
  if (props.isProcessing && props.isLast) return;
  nextTick(() => {
    if (contentContainerRef.value) {
      renderMermaidCharts(contentContainerRef.value);
    }
  });
};

watch([() => props.message.content, () => props.isProcessing], () => {
  renderCharts();
});

onMounted(() => {
  renderCharts();
});

const wrapperClasses = computed(() => {
  const isUser = props.message.role === 'user';
  return [
    'relative text-sm transition-all duration-200',
    isUser
      ? 'inline-flex flex-col gap-2 w-fit max-w-[84%] sm:max-w-[38rem] rounded-2xl rounded-tr-sm bg-[#f3f4f6] border border-slate-200/70 px-4 py-2.5 text-slate-900 font-normal leading-relaxed'
      : 'py-0.5 text-slate-800 leading-relaxed font-sans w-full min-w-0'
  ];
});

let copyResetTimer: number | null = null;

const handleCopy = async () => {
  try {
    const ok = await copyToClipboard(formatMessageForCopy(props.message.content));
    if (ok) {
      copySuccess.value = true;
      if (copyResetTimer !== null) window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(() => {
        copySuccess.value = false;
        copyResetTimer = null;
      }, 2000);
    }
  } catch (err) {
    console.error('复制失败:', err);
  }
};
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 2px;
}

:deep(.message-content) {
  font-size: 0.9375rem;
  line-height: 1.8;
  color: #1e293b;
  overflow-wrap: anywhere;
}

:deep(.message-content.user-message-content),
:deep(.message-content.user-message-content *) {
  color: #0f172a !important;
}

:deep(.message-content p) {
  margin-bottom: 0.75rem;
}

:deep(.message-content p:last-child) {
  margin-bottom: 0;
}

:deep(.message-content h1),
:deep(.message-content h2),
:deep(.message-content h3),
:deep(.message-content h4) {
  font-weight: 700;
  color: #0f172a;
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
}

:deep(.message-content h1) { font-size: 1.25rem; }
:deep(.message-content h2) { font-size: 1.125rem; }
:deep(.message-content h3) { font-size: 1rem; }

:deep(.message-content h1:first-child),
:deep(.message-content h2:first-child),
:deep(.message-content h3:first-child) {
  margin-top: 0;
}

:deep(.message-content ul),
:deep(.message-content ol) {
  margin-left: 1.25rem;
  margin-bottom: 0.75rem;
}

:deep(.message-content ul) {
  list-style-type: disc;
}

:deep(.message-content ol) {
  list-style-type: decimal;
}

:deep(.message-content li) {
  margin-bottom: 0.25rem;
}

:deep(.message-content .markdown-table-wrap) {
  width: 100%;
  overflow-x: auto;
  margin: 1.25rem 0 1.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
}

:deep(.message-content .markdown-table) {
  width: 100%;
  min-width: 34rem;
  border-collapse: collapse;
  font-size: 0.875rem;
  line-height: 1.6;
  text-align: left;
  border: 0;
}

:deep(.message-content .markdown-table th) {
  padding: 0.65rem 0.75rem;
  background: #f8fafc;
  color: #334155;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  white-space: nowrap;
  border-bottom: 1px solid #e2e8f0;
  border-right: 1px solid #e2e8f0;
}

:deep(.message-content .markdown-table td) {
  padding: 0.65rem 0.75rem;
  color: #475569;
  vertical-align: top;
  border-bottom: 1px solid #e2e8f0;
  border-right: 1px solid #e2e8f0;
}

:deep(.message-content .markdown-table th:last-child),
:deep(.message-content .markdown-table td:last-child) {
  border-right: 0;
}

:deep(.message-content .markdown-table tbody tr:last-child td) {
  border-bottom: 0;
}

:deep(.message-content .markdown-table tbody tr:nth-child(even)) {
  background: #fbfcfe;
}

:deep(.message-content .markdown-table tbody tr) {
  transition: background-color 150ms ease;
}

:deep(.message-content .markdown-table tbody tr:hover) {
  background: #f8fafc;
}

:deep(.message-content .markdown-table td:first-child) {
  color: #1e293b;
  font-weight: 600;
}

:deep(.message-content .markdown-table p) {
  margin: 0;
}

:deep(.message-content hr) {
  height: 1px;
  margin: 1.5rem 0;
  border: 0;
  background: #e5e7eb;
}

:deep(.message-content code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.8125rem;
  background-color: #f1f5f9;
  color: #0f172a;
  padding: 0.15rem 0.35rem;
  border-radius: 0.25rem;
  border: 1px solid #e2e8f0;
}

:deep(.message-content pre) {
  margin-top: 0.75rem;
  margin-bottom: 0.75rem;
  border-radius: 0.5rem;
  overflow-x: auto;
}

:deep(.message-content pre code) {
  background-color: transparent;
  color: #1e293b;
  padding: 0;
  border: none;
  font-size: 0.8125rem;
}

:deep(.streaming-caret) {
  display: inline-block;
  width: 2px;
  height: 1em;
  margin-left: 3px;
  vertical-align: -0.14em;
  border-radius: 9999px;
  background-color: #1e293b;
  animation: stream-blink 900ms ease-in-out infinite;
}

@keyframes stream-blink {
  0%, 45% { opacity: 1; }
  55%, 100% { opacity: 0.15; }
}

.streaming-message-content {
  animation: stream-resolve 220ms ease-out both;
}

@keyframes stream-resolve {
  from { opacity: 0.72; }
  to { opacity: 1; }
}

:deep(.message-content a) {
  color: #2563eb;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(37, 99, 235, 0.35);
  transition: color 150ms ease, text-decoration-color 150ms ease;
}

:deep(.message-content a:hover) {
  color: #1d4ed8;
  text-decoration-color: #1d4ed8;
}

:deep(.message-content blockquote) {
  border-left: 3px solid #cbd5e1;
  padding-left: 0.75rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  color: #64748b;
  font-style: italic;
}
</style>
