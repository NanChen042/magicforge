import { useApiStore } from '@/stores/api';
import { getEdgeFunctionUrl, isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY } from '@/services/supabaseClient';
import { DEFAULT_FREE_IMAGE_MODEL, isTextToImageModel, pickPreferredImageModel } from '@/services/siliconFlowClient';
import { normalizeImageSizeForModel } from '@/constants/imageGeneratorConfig';
import { persistGeneratedImageUrl } from '@/utils/imagePersistence';
import { aiGateway, type OpenAiToolDefinition } from '@/core/ai/gateway';
import {
  buildDocumentFilename,
  type GeneratedDocumentArtifact,
  type GeneratedDocumentFormat,
} from '@/utils/documentGenerator';

export type ToolCallStatus = 'running' | 'complete' | 'error';

export interface ToolCallTrace {
  id: string;
  name: string;
  label?: string;
  target: string;
  status: ToolCallStatus;
  duration?: string;
  detail?: string;
}

export interface WebSourceItem {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  imageUrl?: string;
  publishedDate?: string;
}

export interface ToolExecutionContext {
  preferredImageModel?: string;
  defaultImageSize?: string;
  signal?: AbortSignal;
  onProgressDetail?: (detail: string) => void;
  onImageGenerating?: (prompt: string, imageSize: string) => void;
  onImageGenerated?: (artifact: {
    url: string;
    prompt: string;
    model?: string;
    seed: number | null;
    imageSize?: string;
  }) => void;
  onDocumentGenerated?: (doc: GeneratedDocumentArtifact) => void;
  onSourcesFound?: (sources: WebSourceItem[]) => void;
}

export interface ExtractedTextToolCalls {
  cleanText: string;
  calls: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
}

export interface RegisteredTool {
  name: string;
  label: string;
  definition: OpenAiToolDefinition;
  formatTarget: (args: Record<string, any>) => string;
  execute: (args: Record<string, any>, ctx: ToolExecutionContext) => Promise<{
    output: string;
    detail?: string;
  }>;
}

export function formatToolDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

class ChatToolRegistry {
  private tools = new Map<string, RegisteredTool>();

  register(tool: RegisteredTool): void {
    this.tools.set(tool.name, tool);
  }

  getTool(name: string): RegisteredTool | undefined {
    return this.tools.get(name);
  }

  listTools(): RegisteredTool[] {
    return Array.from(this.tools.values());
  }

  getOpenAiTools(enabledNames?: string[]): OpenAiToolDefinition[] {
    const list = enabledNames
      ? enabledNames.map((n) => this.tools.get(n)).filter((t): t is RegisteredTool => Boolean(t))
      : this.listTools();
    return list.map((t) => t.definition);
  }

  formatDuration(ms: number): string {
    return formatToolDuration(ms);
  }
}

export const chatToolRegistry = new ChatToolRegistry();

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseParameterValue(raw: string): unknown {
  const trimmed = raw.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function parseFunctionXmlBlock(
  block: string,
  calls: ExtractedTextToolCalls['calls'],
): boolean {
  let matchedAny = false;
  const fnRegex = /<function=([a-zA-Z0-9_.-]+)>([\s\S]*?)<\/function>/gi;
  let fnMatch: RegExpExecArray | null;
  while ((fnMatch = fnRegex.exec(block)) !== null) {
    const name = fnMatch[1];
    if (!chatToolRegistry.getTool(name)) continue;
    const body = fnMatch[2] || '';
    const args: Record<string, unknown> = {};
    const paramRegex = /<parameter=([a-zA-Z0-9_.-]+)>([\s\S]*?)<\/parameter>/gi;
    let paramMatch: RegExpExecArray | null;
    while ((paramMatch = paramRegex.exec(body)) !== null) {
      args[paramMatch[1]] = parseParameterValue(paramMatch[2] || '');
    }
    calls.push({
      id: `call_txt_${Date.now()}_${calls.length}`,
      type: 'function',
      function: {
        name,
        arguments: JSON.stringify(args),
      },
    });
    matchedAny = true;
  }
  return matchedAny;
}

/**
 * Fallback parser for models whose server endpoint emits raw native tool markup
 * (e.g. Seed-OSS `seed:tool_call <function=...>...</function></seed:tool_call>`
 * or Qwen/Hermes `<tool_call>{...}</tool_call>`) inside assistant text content.
 * Only parses tool names that are registered in `chatToolRegistry`.
 */
export function extractTextToolCalls(text: string): ExtractedTextToolCalls {
  if (!text) return { cleanText: text, calls: [] };
  const calls: ExtractedTextToolCalls['calls'] = [];
  const removals: Array<{ start: number; end: number }> = [];

  const markRemoval = (start: number, end: number) => {
    removals.push({ start, end });
  };

  const overlapsRemoval = (start: number, end: number) =>
    removals.some((r) => start < r.end && end > r.start);

  // Dialect A1: <seed:tool_call>...</seed:tool_call> or bare seed:tool_call ... </seed:tool_call>
  const seedWrapperRegex = /(?:^|\r?\n)\s*(?:<seed:tool_call>|seed:tool_call)\s*([\s\S]*?)<\/seed:tool_call>/gi;
  let m: RegExpExecArray | null;
  while ((m = seedWrapperRegex.exec(text)) !== null) {
    const body = m[1] || '';
    if (parseFunctionXmlBlock(body, calls)) {
      markRemoval(m.index, m.index + m[0].length);
    }
  }

  // Dialect A2: standalone <function=NAME>...</function>
  const standaloneFnRegex = /<function=([a-zA-Z0-9_.-]+)>([\s\S]*?)<\/function>/gi;
  while ((m = standaloneFnRegex.exec(text)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (overlapsRemoval(start, end)) continue;
    if (parseFunctionXmlBlock(m[0], calls)) {
      markRemoval(start, end);
    }
  }

  // Dialect B: <tool_call>{ "name": "...", "arguments": ... }</tool_call>
  const jsonWrapperRegex = /<tool_call>\s*([\s\S]*?)\s*<\/tool_call>/gi;
  while ((m = jsonWrapperRegex.exec(text)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (overlapsRemoval(start, end)) continue;
    const rawJson = (m[1] || '').trim();
    try {
      const parsed = JSON.parse(rawJson) as { name?: unknown; arguments?: unknown };
      const name = typeof parsed?.name === 'string' ? parsed.name.trim() : '';
      if (!name || !chatToolRegistry.getTool(name)) continue;
      let serializedArgs = '{}';
      if (typeof parsed.arguments === 'string') {
        serializedArgs = parsed.arguments.trim() || '{}';
      } else if (parsed.arguments && typeof parsed.arguments === 'object') {
        serializedArgs = JSON.stringify(parsed.arguments);
      }
      calls.push({
        id: `call_txt_${Date.now()}_${calls.length}`,
        type: 'function',
        function: {
          name,
          arguments: serializedArgs,
        },
      });
      markRemoval(start, end);
    } catch {
      // Ignore malformed JSON blocks
    }
  }

  if (calls.length === 0) {
    return { cleanText: text, calls: [] };
  }

  const sorted = [...removals].sort((a, b) => a.start - b.start);
  let cursor = 0;
  let clean = '';
  for (const r of sorted) {
    if (r.start > cursor) {
      clean += text.slice(cursor, r.start);
    }
    cursor = Math.max(cursor, r.end);
  }
  clean += text.slice(cursor);
  clean = clean.replace(/\n{3,}/g, '\n\n').trim();
  return { cleanText: clean, calls };
}

/**
 * Strips trailing raw tool-call markup during streaming so users do not see
 * flashing `seed:tool_call`, `<tool_call>`, or registered `<function=...>` XML.
 */
export function stripStreamingToolMarkup(text: string): string {
  if (!text) return text;
  const toolNames = chatToolRegistry.listTools().map((t) => escapeRegExp(t.name));
  const fnPart = toolNames.length > 0 ? `|<function=(?:${toolNames.join('|')})(?:>|\\b)` : '';
  const pattern = new RegExp(`(?:^|\\r?\\n)\\s*(?:<?seed:tool_call\\b|<tool_call\\b${fnPart})`, 'i');
  const match = pattern.exec(text);
  if (!match) return text;
  return text.slice(0, match.index).trimEnd();
}

const IMAGE_GENERATION_TIMEOUT_MS = 90_000;
const KOLORS_SUPPORTED_SIZES = ['1024x1024', '960x1280', '768x1024', '720x1440', '720x1280'] as const;
const KOLORS_SIZE_SET = new Set<string>(KOLORS_SUPPORTED_SIZES);
const ALLOWED_IMAGE_SIZES = new Set(['1024x1024', '960x1280', '768x1024', '1024x768', '720x1440', '720x1280', '1024x576', '576x1024']);

function resolveImageSizeForModel(modelId: string, requested?: string, fallback?: string): string {
  const raw = (requested || fallback || '1024x1024').trim();
  if (/kolors/i.test(modelId)) {
    if (KOLORS_SIZE_SET.has(raw)) return raw;
    const match = /^(\d+)x(\d+)$/i.exec(raw);
    if (match) {
      const w = Number(match[1]);
      const h = Number(match[2]);
      if (w > 0 && h > w) {
        const ratio = h / w;
        if (ratio >= 1.65) return '720x1440';
        if (ratio >= 1.45) return '720x1280';
        return '960x1280';
      }
    }
    return '1024x1024';
  }
  return ALLOWED_IMAGE_SIZES.has(raw) ? raw : '1024x1024';
}

function shortModelName(modelId: string): string {
  const parts = (modelId || '').split('/');
  return parts[parts.length - 1] || modelId;
}

// Built-in Tool 1: Image generation via dedicated media provider
chatToolRegistry.register({
  name: 'generate_image',
  label: '图像生成',
  definition: {
    type: 'function',
    function: {
      name: 'generate_image',
      description:
        'Generate an image/illustration/poster/avatar directly in the chat UI when the user asks to draw, paint, design, or create a picture. Always expand short requests into a vivid, detailed prompt.',
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: 'Detailed visual description of the image to generate.',
          },
          size: {
            type: 'string',
            enum: ['1024x1024', '960x1280', '768x1024', '720x1440', '720x1280'],
            description: 'Image aspect ratio / resolution. Defaults to 1024x1024.',
          },
          count: {
            type: 'integer',
            minimum: 1,
            maximum: 3,
            description: 'Number of image variations to generate (1 to 3). Use 3 when the user asks for multiple angles, variants, or a set of images. Defaults to 1.',
          },
        },
        required: ['prompt'],
      },
    },
  },
  formatTarget(args) {
    const rawPrompt = String(args?.prompt || '').trim();
    const snippet = rawPrompt.length > 36 ? `${rawPrompt.slice(0, 36)}…` : rawPrompt || '未指定画面描述';
    const size = ALLOWED_IMAGE_SIZES.has(args?.size) ? args.size : '';
    return size ? `${snippet} · ${size}` : snippet;
  },
  async execute(args, ctx) {
    const apiStore = useApiStore();
    const prompt = String(args?.prompt || '').trim();
    if (!prompt) {
      throw new Error('图像生成工具缺少 prompt 参数');
    }

    const mediaKey = apiStore.mediaApiKey.trim();
    if (!mediaKey) {
      throw new Error('尚未配置图像/语音媒体厂商 API Key，请点击右上角钥匙图标配置');
    }

    let modelId = (ctx.preferredImageModel || '').trim();
    if (!modelId || !isTextToImageModel(modelId)) {
      const models = await aiGateway.listCloudModels({
        apiUrl: apiStore.mediaApiUrl,
        apiKey: mediaKey,
        subType: 'text-to-image',
      });
      modelId = pickPreferredImageModel(models);
      if (!modelId && apiStore.mediaApiUrl.toLowerCase().includes('siliconflow')) {
        modelId = DEFAULT_FREE_IMAGE_MODEL;
      }
      if (!modelId) {
        throw new Error('当前媒体厂商 API Key 下未检测到可用的文生图模型');
      }
    }

    const size = normalizeImageSizeForModel(
      modelId,
      typeof args?.size === 'string' ? args.size : ctx.defaultImageSize,
    );

    const label = shortModelName(modelId);
    const batchSize = Math.max(1, Math.min(3, Math.round(Number(args?.count) || 1)));
    const steps = /schnell/i.test(modelId) ? 4 : /turbo/i.test(modelId) ? 8 : 20;

    ctx.onProgressDetail?.(`调用模型 ${label} · ${size}${batchSize > 1 ? ` · ${batchSize} 张` : ''}`);
    ctx.onImageGenerating?.(prompt, size);

    const localCtrl = new AbortController();
    let timedOut = false;
    const onExternalAbort = () => localCtrl.abort();
    if (ctx.signal?.aborted) {
      throw new Error('已停止图像生成');
    }
    ctx.signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timer = window.setTimeout(() => {
      timedOut = true;
      localCtrl.abort();
    }, IMAGE_GENERATION_TIMEOUT_MS);

    let res: { images?: Array<{ url: string }>; seed?: number | null };
    try {
      res = await aiGateway.generateImage<{
        images?: Array<{ url: string }>;
        seed?: number | null;
      }>({
        model: modelId,
        prompt,
        image_size: size,
        batch_size: batchSize,
        num_inference_steps: steps,
        signal: localCtrl.signal,
      });
    } catch (err) {
      if (timedOut) {
        throw new Error('图像生成超时（超过 90 秒），请重试或在「灵感画板」测试可用生图模型');
      }
      if (ctx.signal?.aborted) {
        throw new Error('已停止图像生成');
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
      ctx.signal?.removeEventListener('abort', onExternalAbort);
    }

    const rawUrls = (res?.images || [])
      .map((item) => item?.url || '')
      .filter((u) => Boolean(u));
    if (rawUrls.length === 0) {
      throw new Error('图像接口未返回有效图片 URL');
    }

    const validUrls = await Promise.all(rawUrls.map((u) => persistGeneratedImageUrl(u)));

    const seed = res?.seed ?? null;
    for (const url of validUrls) {
      ctx.onImageGenerated?.({
        url,
        prompt,
        model: modelId,
        seed,
        imageSize: size,
      });
    }

    return {
      output: JSON.stringify({
        success: true,
        model: modelId,
        size,
        count: validUrls.length,
        seed,
        note: `Rendered ${validUrls.length} generated image(s) in the chat UI. Reply briefly to the user.`,
      }),
      detail: `${label} · ${size}${validUrls.length > 1 ? ` · ${validUrls.length} 张` : ''}${seed !== null ? ` · #${seed}` : ''}`,
    };
  },
});

// Built-in Tool 2: Current local time & timezone (lightweight, zero external API)
chatToolRegistry.register({
  name: 'get_current_time',
  label: '获取时间',
  definition: {
    type: 'function',
    function: {
      name: 'get_current_time',
      description: 'Get the user current local date, time, weekday, and timezone. Use this when asked about today, now, current date, or time.',
      parameters: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            description: 'Optional IANA timezone string, e.g. Asia/Shanghai. Defaults to local browser timezone.',
          },
        },
      },
    },
  },
  formatTarget(args) {
    const tz = typeof args?.timezone === 'string' && args.timezone.trim()
      ? args.timezone.trim()
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
    return tz;
  },
  async execute(args) {
    const now = new Date();
    const tz = typeof args?.timezone === 'string' && args.timezone.trim()
      ? args.timezone.trim()
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    let formatted: string;
    try {
      formatted = new Intl.DateTimeFormat('zh-CN', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);
    } catch {
      formatted = now.toLocaleString('zh-CN');
    }

    return {
      output: JSON.stringify({
        iso: now.toISOString(),
        timezone: tz,
        localFormatted: formatted,
      }),
      detail: formatted,
    };
  },
});

const VALID_DOC_FORMATS = new Set<GeneratedDocumentFormat>(['docx', 'md', 'txt', 'csv', 'html']);

// Built-in Tool 3: Pure-frontend downloadable document generator (.docx / .md / .txt / .csv / .html + PDF print)
chatToolRegistry.register({
  name: 'create_document',
  label: '生成文档',
  definition: {
    type: 'function',
    function: {
      name: 'create_document',
      description:
        'Create a real downloadable document file (.docx Word, .md Markdown, .txt, .csv, or .html; users can also export it to PDF with one click) directly in the chat UI. Call this tool whenever the user asks to create, export, convert, or save an essay, report, plan, table, or article as a document/file/Word/PDF. Put the complete, well-structured Markdown content inside `content`.',
      parameters: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Clean document title (also used as the filename).',
          },
          format: {
            type: 'string',
            enum: ['docx', 'md', 'txt', 'csv', 'html'],
            description: 'Output file format. Defaults to docx (best for Word/PDF).',
          },
          content: {
            type: 'string',
            description: 'Complete structured content (Markdown headings, paragraphs, lists, and tables are supported and converted to real Word formatting).',
          },
        },
        required: ['title', 'content'],
      },
    },
  },
  formatTarget(args) {
    const title = String(args?.title || '未命名文档').trim();
    const rawFmt = String(args?.format || 'docx').toLowerCase().trim();
    const fmt = rawFmt === 'pdf' || rawFmt === 'doc' ? 'docx' : (VALID_DOC_FORMATS.has(rawFmt as GeneratedDocumentFormat) ? rawFmt : 'docx');
    const shortTitle = title.length > 28 ? `${title.slice(0, 28)}…` : title;
    return `${shortTitle}.${fmt}`;
  },
  async execute(args, ctx) {
    const title = String(args?.title || 'magicforge-document').trim() || 'magicforge-document';
    const content = String(args?.content || '').trim();
    if (!content) {
      throw new Error('生成文档工具缺少 content 内容');
    }

    const rawFmt = String(args?.format || 'docx').toLowerCase().trim();
    const format: GeneratedDocumentFormat =
      rawFmt === 'pdf' || rawFmt === 'doc'
        ? 'docx'
        : VALID_DOC_FORMATS.has(rawFmt as GeneratedDocumentFormat)
          ? (rawFmt as GeneratedDocumentFormat)
          : 'docx';

    const filename = buildDocumentFilename(title, format);
    const charCount = content.replace(/\s+/g, '').length;
    const artifact: GeneratedDocumentArtifact = {
      id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      filename,
      format,
      content,
      charCount,
      createdAt: Date.now(),
    };

    ctx.onDocumentGenerated?.(artifact);

    return {
      output: JSON.stringify({
        success: true,
        filename,
        format,
        charCount,
        note: 'A downloadable document card (with direct download and Export PDF buttons) has been rendered in the chat UI. Reply briefly to the user.',
      }),
      detail: `${filename} · ${charCount} 字`,
    };
  },
});

const EDGE_SEARCH_TIMEOUT_MS = 14_000;
const TAVILY_TIMEOUT_MS = 12_000;
const WIKIPEDIA_TIMEOUT_MS = 8_000;

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

async function fetchWikipediaSources(
  lang: 'zh' | 'en',
  query: string,
  limit: number,
  signal: AbortSignal,
): Promise<WebSourceItem[]> {
  const endpoint =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit}` +
    `&prop=extracts|pageimages|info&exintro=1&explaintext=1&exchars=360` +
    `&piprop=thumbnail&pithumbsize=640&inprop=url&format=json&origin=*`;

  const res = await fetch(endpoint, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          fullurl?: string;
          extract?: string;
          index?: number;
          thumbnail?: { source?: string };
        }
      >;
    };
  };
  const pages = Object.values(data?.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99),
  );
  return pages
    .filter((p) => Boolean(p?.title && p?.fullurl))
    .map((p) => ({
      title: String(p.title),
      url: String(p.fullurl),
      domain: `${lang}.wikipedia.org`,
      snippet: String(p.extract || '').trim().slice(0, 320),
      ...(p.thumbnail?.source ? { imageUrl: p.thumbnail.source } : {}),
    }));
}

// Built-in Tool 4: Web & knowledge search (Tavily when API key provided, else free Wikipedia CORS fallback)
chatToolRegistry.register({
  name: 'web_search',
  label: '联网搜索',
  definition: {
    type: 'function',
    function: {
      name: 'web_search',
      description:
        'Search the web and knowledge base for up-to-date facts, technical explanations, reference links, and real images. Use when the user asks factual, recent, scientific, comparison, or research questions.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Concise search query keywords.',
          },
          maxResults: {
            type: 'integer',
            minimum: 1,
            maximum: 6,
            description: 'Maximum number of results to return (1-6). Defaults to 5.',
          },
        },
        required: ['query'],
      },
    },
  },
  formatTarget(args) {
    const q = String(args?.query || '').trim();
    return q.length > 42 ? `${q.slice(0, 42)}…` : q || '检索关键词';
  },
  async execute(args, ctx) {
    const apiStore = useApiStore();
    const query = String(args?.query || '').trim();
    if (!query) {
      throw new Error('联网搜索工具缺少 query 参数');
    }
    const maxResults = Math.max(1, Math.min(6, Math.round(Number(args?.maxResults) || 5)));

    const runWithTimeout = async <T>(timeoutMs: number, fn: (signal: AbortSignal) => Promise<T>): Promise<T> => {
      const localCtrl = new AbortController();
      const onExternalAbort = () => localCtrl.abort();
      ctx.signal?.addEventListener('abort', onExternalAbort, { once: true });
      const timer = window.setTimeout(() => localCtrl.abort(), timeoutMs);
      try {
        return await fn(localCtrl.signal);
      } finally {
        window.clearTimeout(timer);
        ctx.signal?.removeEventListener('abort', onExternalAbort);
      }
    };

    const tavilyKey = (apiStore.tavilyApiKey || '').trim();
    let sources: WebSourceItem[] = [];
    let extraImages: string[] = [];
    let tavilyErrReason = '';
    let edgeProvider = '';
    let edgeWarning = '';

    // 0. 优先通过 Supabase Edge Function 轻量代理检索（绕开浏览器 CORS / 网络限制，自带 Tavily + DDG + Wikipedia + Commons 图片聚合）
    if (isSupabaseConfigured) {
      try {
        ctx.onProgressDetail?.(`边缘代理检索：${query}`);
        await runWithTimeout(EDGE_SEARCH_TIMEOUT_MS, async (signal) => {
          const res = await fetch(getEdgeFunctionUrl('web-search'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({
              query,
              maxResults,
              ...(tavilyKey ? { tavilyApiKey: tavilyKey } : {}),
            }),
            signal,
          });
          if (!res.ok) return;
          const data = (await res.json()) as {
            provider?: string;
            sources?: WebSourceItem[];
            images?: string[];
            warning?: string;
          };
          if (data.warning) edgeWarning = data.warning;
          if (Array.isArray(data.sources) && data.sources.length > 0) {
            sources = data.sources;
            extraImages = Array.isArray(data.images) ? data.images : [];
            edgeProvider = data.provider || 'edge';
          }
        });
      } catch (err: any) {
        if (ctx.signal?.aborted) {
          throw new Error('已停止搜索');
        }
        // Edge Function unreachable; fall through to direct browser fallback below
      }
    }

    // 1. Edge 不可达时降级：若配置了 Tavily API Key，尝试浏览器直连 Tavily
    if (sources.length === 0 && tavilyKey) {
      try {
        ctx.onProgressDetail?.(`Tavily 全网检索：${query}`);
        await runWithTimeout(TAVILY_TIMEOUT_MS, async (signal) => {
          const res = await fetch('https://api.tavily.com/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              api_key: tavilyKey,
              query,
              search_depth: 'basic',
              max_results: maxResults,
              include_images: true,
            }),
            signal,
          });
          if (res.status === 401 || res.status === 403 || res.status === 432) {
            tavilyErrReason = 'Tavily Key 无效或额度不足';
            return;
          }
          if (!res.ok) {
            tavilyErrReason = `Tavily 搜索失败 (${res.status})`;
            return;
          }
          const data = (await res.json()) as {
            results?: Array<{ title?: string; url?: string; content?: string; published_date?: string }>;
            images?: Array<string | { url?: string }>;
          };
          const rawImgs = (data.images || [])
            .map((item) => (typeof item === 'string' ? item : item?.url || ''))
            .filter((u) => /^https?:\/\//i.test(u));
          extraImages = rawImgs;

          sources = (data.results || [])
            .filter((r) => Boolean(r?.url && r?.title))
            .slice(0, maxResults)
            .map((r, idx) => ({
              title: String(r.title),
              url: String(r.url),
              domain: extractDomain(String(r.url)),
              snippet: String(r.content || '').trim().slice(0, 360),
              ...(rawImgs[idx] ? { imageUrl: rawImgs[idx] } : {}),
              ...(r.published_date ? { publishedDate: String(r.published_date) } : {}),
            }));
        });
      } catch (err: any) {
        if (ctx.signal?.aborted) {
          throw new Error('已停止搜索');
        }
        if (err?.name === 'AbortError') {
          tavilyErrReason = 'Tavily 请求超时';
        } else {
          tavilyErrReason = 'Tavily 无法直连';
        }
      }
    }

    // 2. 未配置 Tavily，或 Tavily 失败/空结果时，自动降级尝试免费 Wikipedia CORS 检索
    let wikiErrReason = '';
    if (sources.length === 0) {
      try {
        ctx.onProgressDetail?.(
          tavilyErrReason
            ? `${tavilyErrReason}，尝试内置百科检索…`
            : `内置知识检索：${query}`,
        );
        await runWithTimeout(WIKIPEDIA_TIMEOUT_MS, async (signal) => {
          const zhHits = await fetchWikipediaSources('zh', query, Math.min(4, maxResults), signal);
          sources = [...zhHits];
          if (sources.length < 2 && sources.length < maxResults) {
            const enHits = await fetchWikipediaSources('en', query, Math.min(4, maxResults - sources.length), signal);
            for (const hit of enHits) {
              if (!sources.some((s) => s.url === hit.url)) {
                sources.push(hit);
              }
            }
          }
          extraImages = sources
            .map((s) => s.imageUrl || '')
            .filter((u) => /^https?:\/\//i.test(u));
        });
      } catch (err: any) {
        if (ctx.signal?.aborted) {
          throw new Error('已停止搜索');
        }
        wikiErrReason = err?.name === 'AbortError' ? '内置百科请求超时' : '网络受限';
      }
    }

    if (sources.length === 0) {
      const detail = tavilyErrReason
        ? `${tavilyErrReason}，${wikiErrReason || '内置百科未命中'}`
        : wikiErrReason
          ? `${wikiErrReason}，已切换模型内置知识`
          : '未检索到外部条目，改用模型内置知识';
      return {
        output: JSON.stringify({
          available: false,
          results: [],
          images: [],
          note: 'Live web search returned no results. Answer accurately using your own knowledge and still use structured visual blocks (layers/compare/showcase) without fabricating image URLs.',
        }),
        detail,
      };
    }

    ctx.onSourcesFound?.(sources);
    const sourceDetail = edgeProvider
      ? (edgeWarning ? `边缘代理 · ${sources.length} 条来源` : `找到 ${sources.length} 条来源`)
      : tavilyErrReason
        ? `百科兜底 · ${sources.length} 条来源`
        : `找到 ${sources.length} 条来源`;
    return {
      output: JSON.stringify({
        available: true,
        results: sources,
        images: extraImages,
        note: 'Cite relevant sources inline as Markdown links [title](url). When building compare/showcase visual blocks, ONLY use real image URLs from this response.',
      }),
      detail: sourceDetail,
    };
  },
});
