import { useApiStore } from '@/stores/api';
import { getEdgeFunctionUrl, isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY } from '@/services/supabaseClient';
import { DEFAULT_FREE_IMAGE_MODEL, isImageEditModel, isTextToImageModel, pickPreferredImageModel } from '@/services/siliconFlowClient';
import { normalizeImageSizeForModel } from '@/constants/imageGeneratorConfig';
import { persistGeneratedImageUrl } from '@/utils/imagePersistence';
import { aiGateway, extractThinkFromMessage, type OpenAiToolDefinition } from '@/core/ai/gateway';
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
  userMessage?: string;
  chatModel?: string;
  chatApiKey?: string;
  chatApiUrl?: string;
  previousGeneratedImage?: {
    url: string;
    prompt: string;
    imageSize?: string;
    seed?: number | null;
  };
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
 * Infers an appropriate aspect ratio / resolution string from user & alt-text hints.
 */
function inferImageSizeFromHints(userHint: string, altText: string): string {
  const combined = `${userHint} ${altText}`;
  if (/1\s*[:：]\s*2|长竖|超长/i.test(combined)) return '720x1440';
  if (/9\s*[:：]\s*16|手机壁纸|全面屏/i.test(combined)) return '720x1280';
  if (/长方形|竖版|竖图|竖屏|海报|3\s*[:：]\s*4|立绘/i.test(combined)) return '960x1280';
  if (/16\s*[:：]\s*9|宽屏|横版|横图|横屏/i.test(combined)) return '1536x1024';
  return '1024x1024';
}

function mergePromptWithPrevious(basePrompt: string, editHint: string): string {
  const base = (basePrompt || '').trim();
  const edit = (editHint || '').trim();
  if (!base) return edit;
  if (!edit) return base;
  if (base.includes(edit)) return base;
  const baseHead = base.slice(0, Math.min(8, base.length));
  if (edit.includes(baseHead) && edit.length >= base.length * 0.6) return edit;
  return `${base}，${edit}`;
}

async function rewriteImagePromptForEdit(
  previousPrompt: string,
  editRequest: string,
  ctx: ToolExecutionContext,
): Promise<string> {
  const prev = (previousPrompt || '').trim();
  const edit = (editRequest || '').trim();
  if (!prev) return edit;
  if (!edit) return prev;
  if (!ctx.chatModel || !ctx.chatApiKey?.trim()) {
    return mergePromptWithPrevious(prev, edit);
  }
  try {
    const res = await aiGateway.chat({
      model: ctx.chatModel,
      provider: 'cloud',
      apiKey: ctx.chatApiKey,
      baseUrl: ctx.chatApiUrl,
      stream: false,
      enableThinking: false,
      toolChoice: 'none',
      maxTokens: 160,
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            '你是文生图提示词重写助手。用户想在上一张图的基础上做修改，但底层绘图模型仅支持纯文生图。请把「原图描述」和「用户的修改要求」融合并重写为一段完整、自然、无冲突的中文画面描述：保留核心主体（如人物/动物/物品），彻底删除与新要求冲突的旧背景或旧动作（例如原图是站着/沙滩，新要求是纯天空飞行，就完全删掉站着和沙滩），直接描述最终画面。只输出重写后的画面描述本身，不要引号、解释或客套话。',
        },
        {
          role: 'user',
          content: `原图描述：${prev}\n修改要求：${edit}`,
        },
      ],
    });
    const raw = String(res?.choices?.[0]?.message?.content || '');
    const { content } = extractThinkFromMessage(raw);
    const cleaned = content
      .split(/\r?\n/)[0]
      .replace(/^(?:重写后的?(?:提示词|画面描述)?|提示词|画面描述)\s*[:：]\s*/i, '')
      .replace(/^["'“”‘’「」]+|["'“”‘’「」]+$/g, '')
      .trim();
    if (cleaned.length >= 4) return cleaned;
  } catch (err) {
    console.debug('重写文生图提示词失败，回退合并:', err);
  }
  return mergePromptWithPrevious(prev, edit);
}

/**
 * Rescues hallucinated image responses emitted by smaller models like Qwen2.5 7B
 * instead of invoking `generate_image`:
 *   1. Truncated inline `data:image/...` or placeholder Markdown images
 *   2. Parroted `[系统记录：...提示词「...」...]` lines
 *   3. Verbal false-claims ("已为您生成新图片") when a previous image exists
 */
export function extractHallucinatedImageCall(
  text: string,
  userHint = '',
  previousImage?: { url: string; prompt: string; imageSize?: string; seed?: number | null },
): { calls: ExtractedTextToolCalls['calls']; cleanText: string } {
  if (!text) return { calls: [], cleanText: text };

  const imgRegex = /!\[([^\]]*)\]\(\s*([^)\r\n]+)(?:\)|$)/gi;
  let matchedAlt = '';
  let foundFakeImg = false;
  let match: RegExpExecArray | null;

  while ((match = imgRegex.exec(text)) !== null) {
    const alt = (match[1] || '').trim();
    const rawSrc = (match[2] || '').trim();
    const isBase64 = /^data:image\//i.test(rawSrc);
    const isValidRemote = /^https?:\/\//i.test(rawSrc);
    const isPlaceholder = /(example\.com|placeholder|localhost|your[_-]?image|image[_-]?url|path\/to)/i.test(rawSrc);

    if (isBase64 || !isValidRemote || isPlaceholder) {
      foundFakeImg = true;
      if (alt.length > matchedAlt.length) {
        matchedAlt = alt;
      }
    }
  }

  // Case 2: Parroted `[系统记录：...提示词「...」...]`
  const parrotMatch = text.match(/\[系统记录[：:][^\r\n]*?提示词[「"']([^」"']+)[」"'](?:[^\r\n]*?尺寸\s*(\d+\s*x\s*\d+))?[^\r\n]*\]/i);
  const parrotPrompt = parrotMatch?.[1]?.trim() || '';
  const parrotSize = parrotMatch?.[2]?.replace(/\s+/g, '') || '';

  // Case 3: Verbal false claim of generating a new image when iterating on a previous image
  const claimsGenerated =
    Boolean(previousImage?.prompt) &&
    /(?:(?:已经?为|已为|为你|帮你|我为你|我已|已重新)(?:你|您)?(?:重新)?(?:生成|绘制|画|更新|创作|重绘)|(?:已|已经)(?:重新)?(?:生成|绘制|画出|更新|重绘)(?:了|出|为))[^，。！？\r\n]{0,14}(?:图片|图像|插图|插画|画作|画面|照片|图案|配图|新图|壁纸|海报|草图|图)/.test(text);

  if (!foundFakeImg && !parrotPrompt && !claimsGenerated) {
    return { calls: [], cleanText: text };
  }

  const trimmedHint = userHint.trim();
  let prompt = '';
  let basedOnPrevious = false;

  if (parrotPrompt) {
    prompt = parrotPrompt;
    basedOnPrevious = Boolean(previousImage?.url);
  } else if (foundFakeImg) {
    prompt = matchedAlt.length >= 4 ? matchedAlt : (trimmedHint || matchedAlt);
    if (previousImage?.prompt) {
      basedOnPrevious = true;
      const isBareEditAlt = matchedAlt.length < 6 || /^(需要|改成|做成|换成|调整)/.test(matchedAlt);
      if (isBareEditAlt) {
        prompt = mergePromptWithPrevious(previousImage.prompt, trimmedHint || matchedAlt);
      }
    }
  } else if (previousImage?.prompt) {
    basedOnPrevious = true;
    prompt = mergePromptWithPrevious(previousImage.prompt, trimmedHint);
  }

  if (!prompt) {
    return { calls: [], cleanText: text };
  }

  const size = parrotSize || inferImageSizeFromHints(trimmedHint, parrotPrompt || matchedAlt);
  const cleanText = sanitizeAssistantToolOutput(text, { hasGeneratedImages: true }).replace(/[:：]\s*$/, '。');

  return {
    calls: [
      {
        id: `call_rescue_${Date.now()}`,
        type: 'function',
        function: {
          name: 'generate_image',
          arguments: JSON.stringify({
            prompt,
            size,
            ...(basedOnPrevious ? { based_on_previous: true, edit_request: trimmedHint } : {}),
          }),
        },
      },
    ],
    cleanText,
  };
}

const GENERIC_DOC_TITLES = new Set([
  '示例pdf文档',
  '示例word文档',
  '示例文档',
  '点击下载',
  '下载链接',
  '文档下载',
  '文档',
  '文件',
  'pdf文档',
  'word文档',
  'ai 生成文档',
  'magicforge-document',
]);

function inferDocumentFormat(
  userHint: string,
  linkLabel = '',
  mime = '',
): GeneratedDocumentFormat {
  const combined = `${userHint} ${linkLabel}`;
  if (/\bpdf\b/i.test(combined) || /\bpdf\b/i.test(mime)) return 'pdf';
  if (/\bcsv\b|表格数据/i.test(combined) || /\bcsv\b/i.test(mime)) return 'csv';
  if (/markdown|\.md\b/i.test(combined) || /markdown/i.test(mime)) return 'md';
  if (/\bhtml\b|网页文档/i.test(combined) || /\bhtml\b/i.test(mime)) return 'html';
  if (/\btxt\b|纯文本/i.test(combined) || /^plain$/i.test(mime)) return 'txt';
  return 'docx';
}

function extractHeadingTitle(markdown: string): string {
  const match = markdown.match(/^#{1,2}\s+([^\r\n#]+)$/m);
  return match ? match[1].trim().replace(/[*_`]/g, '').slice(0, 40) : '';
}

function isGenericDocumentTitle(title: string): boolean {
  const normalized = title.trim().toLowerCase().replace(/\s+/g, '');
  if (!normalized) return true;
  if (GENERIC_DOC_TITLES.has(title.trim().toLowerCase())) return true;
  return /^(?:示例)?(?:pdf|word|docx?|md|txt|csv|html)?(?:文档|文件|下载链接)?$/.test(normalized);
}

function deriveTitleFromUserHint(userHint: string): string {
  const cleaned = userHint
    .replace(/^(?:请|麻烦|帮我|给我|你能|可以|试着|现在|直接)+\s*/g, '')
    .replace(/(?:生成|创建|导出|制作|做成|保存|转为|转换为|输出|下载|写)\s*(?:一个|一份|这个|该|成|为)?/g, ' ')
    .replace(/(?:pdf|word|docx?|markdown|\.md|csv|html|txt|文档|文件|格式|版|的)/gi, ' ')
    .replace(/[。！!？?，,、:：;；"'“”‘’()（）\[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 2) return '';
  return cleaned.length > 24 ? cleaned.slice(0, 24).trim() : cleaned;
}

function stripDocumentBoilerplate(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]\(\s*data:(?:application|text)\/[^)\r\n]*(?:\)[^\r\n]*)?/gi, '')
    .replace(/\[[^\]]*\]\(\s*(?:sandbox|file):\/\/?[^)\r\n]*(?:\)[^\r\n]*)?/gi, '')
    .replace(/\[[^\]]*\]\(\s*https?:\/\/(?:example\.com|localhost|placeholder)[^)\r\n]*\.(?:pdf|docx?|md|txt|csv|html?)(?:\)[^\r\n]*)?/gi, '')
    .replace(/^[ \t]*(?:现在)?(?:我将|我来|正在|开始)(?:为您|为你|帮你)?(?:创建|生成|制作|导出)[^\r\n]{0,36}(?:请稍等|稍候)[^\r\n]*$/gm, '')
    .replace(/^[ \t]*(?:您的|你的|该)?[^\r\n]{0,16}(?:pdf|word|docx?|文档|文件)[^\r\n]{0,16}(?:已生成|生成成功|已创建|已准备好)[^\r\n]*$/gim, '')
    .replace(/^[ \t]*(?:您可以|你可以)?(?:点击|通过)(?:下方|以下|上面)链接(?:即可)?下载[^\r\n]*$/gm, '')
    .replace(/^[ \t]*请注意[，,]\s*这是?一个\s*(?:Word|PDF|docx?|Markdown|HTML|TXT|CSV)[^\r\n]*$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Rescues hallucinated document generation responses emitted by smaller models
 * (e.g. Qwen2.5 7B printing `[示例PDF文档](data:application/vnd...;base64,...)`)
 * instead of invoking `create_document`.
 */
export function extractHallucinatedDocumentCall(
  text: string,
  userHint = '',
  previousAssistantText = '',
): { calls: ExtractedTextToolCalls['calls']; cleanText: string } {
  if (!text) return { calls: [], cleanText: text };

  // Case 1: Fabricated inline data: document/file link
  const dataLinkMatch = text.match(/\[([^\]]+)\]\(\s*data:(?:application|text)\/([^;,\s)]+)[^)\r\n]*(?:\)|$)/i);
  // Case 2: Fabricated sandbox:/file:/placeholder remote file link
  const fakeRemoteMatch = text.match(
    /\[([^\]]+)\]\(\s*(?:(?:sandbox|file):\/\/?[^)\r\n]+|https?:\/\/(?:example\.com|localhost|placeholder)[^)\r\n]*\.(?:pdf|docx?|md|txt|csv|html?))(?:\)|$)/i,
  );
  // Case 3: Verbal false claim when the user explicitly asked for a document/file
  const userWantsDoc = /(?:生成|创建|导出|制作|做成|保存|转为|下载|给我一个|写一份).{0,16}(?:pdf|word|docx?|markdown|\.md|csv|html|txt|文档|文件)/i.test(userHint);
  const claimsDocCreated =
    userWantsDoc &&
    /(?:(?:您的|你的|该)?(?:pdf|word|docx?|markdown|csv|html|txt)?(?:文档|文件).{0,12}(?:已生成|生成成功|已创建|已准备好)|(?:点击|通过)(?:下方|以下|上面)链接(?:即可)?下载|(?:已为|已经为|为你|帮你)(?:你|您)?(?:生成|创建|导出)(?:了)?[^，。！？\r\n]{0,12}(?:pdf|word|docx?|文档|文件))/i.test(text);

  if (!dataLinkMatch && !fakeRemoteMatch && !claimsDocCreated) {
    return { calls: [], cleanText: text };
  }

  const linkLabel = (dataLinkMatch?.[1] || fakeRemoteMatch?.[1] || '').trim();
  const mime = (dataLinkMatch?.[2] || '').trim();
  const format = inferDocumentFormat(userHint, linkLabel, mime);

  const currentBody = stripDocumentBoilerplate(text);
  const hasStructure = /(?:^#{1,3}\s+|^[-*+]\s+|^\d+\.\s+|\|.+\|)/m.test(currentBody);
  const cleanPrevBody = previousAssistantText
    ? stripDocumentBoilerplate(sanitizeAssistantToolOutput(previousAssistantText, { hasGeneratedDocuments: true }))
    : '';

  let content = '';
  let synthesize = false;
  if (currentBody.length >= 120 || (currentBody.length >= 80 && hasStructure)) {
    content = currentBody;
  } else if (cleanPrevBody.length >= 60) {
    content = cleanPrevBody;
  } else {
    synthesize = true;
  }

  const headingTitle = content ? extractHeadingTitle(content) : '';
  let title = headingTitle;
  if (!title && linkLabel && !isGenericDocumentTitle(linkLabel)) {
    title = linkLabel;
  }
  if (!title) {
    title = deriveTitleFromUserHint(userHint);
  }
  if (!title) {
    title = linkLabel || 'AI 生成文档';
  }

  const cleanText = sanitizeAssistantToolOutput(text, { hasGeneratedDocuments: true });

  return {
    calls: [
      {
        id: `call_rescue_doc_${Date.now()}`,
        type: 'function',
        function: {
          name: 'create_document',
          arguments: JSON.stringify({
            title,
            format,
            content,
            ...(synthesize ? { _synthesize: true } : {}),
          }),
        },
      },
    ],
    cleanText,
  };
}

/**
 * Sanitizes assistant text by stripping leaked tool-call XML/closing braces
 * (e.g. vLLM/SiliconFlow Qwen leaking `}\n</tool_call>` into `delta.content`)
 * and hallucinated fake/truncated base64 or non-HTTP Markdown images/links.
 */
export function sanitizeAssistantToolOutput(
  text: string,
  options?: { hasGeneratedImages?: boolean; hasGeneratedDocuments?: boolean; streaming?: boolean },
): string {
  if (!text) return '';
  let cleaned = text;

  // 1. Remove complete raw tool XML blocks if any slipped through
  cleaned = cleaned.replace(/<tool_call>[\s\S]*?<\/tool_call>/gi, '');
  cleaned = cleaned.replace(/<seed:tool_call>[\s\S]*?<\/seed:tool_call>/gi, '');

  // 2. Remove stray closing tool fragments (including orphaned `}` / `]` right before the tag)
  cleaned = cleaned.replace(
    /(?:^|\r?\n)\s*[}\]]*\s*\r?\n?\s*<\/(?:tool_call|seed:tool_call|function)>\s*/gi,
    '\n',
  );
  cleaned = cleaned.replace(/[}\]]*\s*<\/(?:tool_call|seed:tool_call|function)>/gi, '');

  // 2.5 Strip any leaked/parroted `[系统记录：...]` lines
  cleaned = cleaned.replace(/^[ \t]*\[系统记录[：:][^\r\n]*\][ \t]*$/gm, '');

  // 3. Strip hallucinated / truncated inline base64 Markdown image syntax
  let strippedFakeImg = false;
  cleaned = cleaned.replace(
    /!\[[^\]]*\]\(\s*data:image\/[^)\r\n]*(?:\)[^\r\n]*)?/gi,
    () => {
      strippedFakeImg = true;
      return '';
    },
  );

  // 3.5 Strip fabricated inline data: document/file links and sandbox:/file: links
  cleaned = cleaned.replace(/\[[^\]]*\]\(\s*data:(?:application|text)\/[^)\r\n]*(?:\)[^\r\n]*)?/gi, '');
  cleaned = cleaned.replace(/\[[^\]]*\]\(\s*(?:sandbox|file):\/\/?[^)\r\n]*(?:\)[^\r\n]*)?/gi, '');

  // Also strip fake/non-HTTP Markdown images when this turn already rendered real images
  if (options?.hasGeneratedImages) {
    cleaned = cleaned.replace(/!\[[^\]]*\]\(([^)]*)\)/g, (match, rawUrl: string) => {
      const url = String(rawUrl || '').trim();
      const isValidRemote = /^https?:\/\//i.test(url) && !/(example\.com|placeholder|localhost)/i.test(url);
      if (!isValidRemote) {
        strippedFakeImg = true;
        return '';
      }
      return match;
    });
  }

  // Strip placeholder remote document links & hallucinated download sentences when this turn already rendered real document chips
  if (options?.hasGeneratedDocuments) {
    // Strip lines containing fake/non-HTTP download links paired with download/export phrasing
    cleaned = cleaned.replace(
      /^[ \t]*[^\r\n]*\[[^\]]+\]\(\s*(?:#[^)\r\n]*|(?:https?:\/\/(?:example\.com|localhost|placeholder)[^)\r\n]*)|(?!(?:https?:\/\/|mailto:))[^)\r\n]+)\)[^\r\n]*(?:下载|导出|PDF|Word|文档|文件)[^\r\n]*$/gim,
      '',
    );
    cleaned = cleaned.replace(
      /\[[^\]]*\]\(\s*https?:\/\/(?:example\.com|localhost|placeholder)[^)\r\n]*\.(?:pdf|docx?|md|txt|csv|html?)(?:\)[^\r\n]*)?/gi,
      '',
    );
    cleaned = cleaned.replace(
      /\[([^\]]+)\]\(\s*(?:#[^)\r\n]*|(?!(?:https?:\/\/|mailto:))[^)\r\n]+)\)/gi,
      (match, label: string) => {
        if (/(?:这里|此处|下载|导出|链接|文档|pdf|word)/i.test(String(label || ''))) {
          return '';
        }
        return match;
      },
    );
    cleaned = cleaned.replace(/^[ \t]*(?:点击|通过)\s*(?:下载|导出)[^\r\n]*$/gm, '');
    cleaned = cleaned.replace(/^[ \t]*请稍等[，,。]?\s*(?:我)?正在为您?(?:创建|生成)[^\r\n]*$/gm, '');
  }

  if (strippedFakeImg) {
    cleaned = cleaned.replace(/^[ \t]*请在浏览器中查看图片以获取最佳效果[。.]?[ \t]*$/gm, '');
  }

  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  return options?.streaming ? cleaned.trimStart() : cleaned.trim();
}

/**
 * Strips trailing raw tool-call markup and stray closing fragments during streaming
 * so users do not see flashing `seed:tool_call`, `<tool_call>`, `}\n</tool_call>`,
 * or registered `<function=...>` XML.
 */
export function stripStreamingToolMarkup(text: string): string {
  if (!text) return text;
  let result = text;
  const toolNames = chatToolRegistry.listTools().map((t) => escapeRegExp(t.name));
  const fnPart = toolNames.length > 0 ? `|<function=(?:${toolNames.join('|')})(?:>|\\b)` : '';
  const pattern = new RegExp(`(?:^|\\r?\\n)\\s*(?:<?seed:tool_call\\b|<tool_call\\b${fnPart})`, 'i');
  const match = pattern.exec(result);
  if (match) {
    result = result.slice(0, match.index).trimEnd();
  }
  result = result.replace(
    /(?:^|\r?\n)\s*[}\]]*\s*\r?\n?\s*<\/(?:tool_call|seed:tool_call|function)>\s*/gi,
    '\n',
  );
  result = result.replace(/[}\]]*\s*<\/(?:tool_call|seed:tool_call|function)>/gi, '');
  return result;
}

const IMAGE_GENERATION_TIMEOUT_MS = 90_000;
const ALLOWED_IMAGE_SIZES = new Set(['1024x1024', '960x1280', '768x1024', '1024x768', '720x1440', '720x1280', '1536x1024', '1024x576', '576x1024']);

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
            description: 'Image aspect ratio / resolution. Use 1024x1024 for square, 960x1280 (3:4) or 720x1280 (9:16) or 720x1440 (1:2) for portrait/vertical/rectangle requests. Defaults to 1024x1024.',
          },
          count: {
            type: 'integer',
            minimum: 1,
            maximum: 3,
            description: 'Number of image variations to generate (1 to 3). Use 3 when the user asks for multiple angles, variants, or a set of images. Defaults to 1.',
          },
          based_on_previous: {
            type: 'boolean',
            description: 'Set true when the user wants to adjust, resize, restyle, or iterate on the most recently generated image in this conversation.',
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

    const prev = ctx.previousGeneratedImage;
    const isShortModPrompt =
      prompt.length <= 24 &&
      /(长方形|竖版|竖图|横版|宽屏|改成|做成|换成|调整|再画|同款|这张|上张|背景|风格|比例|尺寸)/.test(prompt);
    const wantsPrevious = Boolean(args?.based_on_previous) || (Boolean(prev) && isShortModPrompt);
    const supportsInPlaceEdit = isImageEditModel(modelId);
    const isPureT2iFollowUp = wantsPrevious && Boolean(prev?.prompt) && !supportsInPlaceEdit;
    const label = shortModelName(modelId);
    const batchSize = Math.max(1, Math.min(3, Math.round(Number(args?.count) || 1)));
    const steps = /schnell/i.test(modelId) ? 4 : /turbo/i.test(modelId) ? 8 : 20;

    let effectivePrompt = prompt;
    if (isPureT2iFollowUp && prev?.prompt) {
      const hasMetaEditVerb = /(换成|改成|做成|调整为|替换为|背景换|去掉|删掉|改为|修改为|让它|让他|给她|加上)/.test(prompt);
      const needsRewrite =
        prompt.length < 10 ||
        hasMetaEditVerb ||
        prompt === prev.prompt;
      if (needsRewrite) {
        const editReq = String(args?.edit_request || ctx.userMessage || prompt).trim();
        ctx.onProgressDetail?.(`正在按修改要求重写画面描述…`);
        effectivePrompt = await rewriteImagePromptForEdit(prev.prompt, editReq, ctx);
      }
    }

    const refUrl = supportsInPlaceEdit && wantsPrevious && prev?.url && /^(data:image\/|https?:\/\/)/i.test(prev.url.trim())
      ? prev.url.trim()
      : '';

    const progressSuffix = refUrl
      ? ' · 原图编辑'
      : isPureT2iFollowUp
        ? ' · 按新描述重绘'
        : '';
    ctx.onProgressDetail?.(
      `调用模型 ${label} · ${size}${progressSuffix}${batchSize > 1 ? ` · ${batchSize} 张` : ''}`,
    );
    ctx.onImageGenerating?.(effectivePrompt, size);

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
      const basePayload = {
        model: modelId,
        prompt: effectivePrompt,
        image_size: size,
        batch_size: batchSize,
        num_inference_steps: steps,
        signal: localCtrl.signal,
      };
      if (refUrl) {
        try {
          res = await aiGateway.generateImage<{
            images?: Array<{ url: string }>;
            seed?: number | null;
          }>({
            ...basePayload,
            images: [{ url: refUrl }],
          });
        } catch (refErr) {
          const refMsg = String((refErr as Error)?.message || '').toLowerCase();
          if (refMsg.includes('400') || refMsg.includes('422') || refMsg.includes('images') || refMsg.includes('image')) {
            res = await aiGateway.generateImage<{
              images?: Array<{ url: string }>;
              seed?: number | null;
            }>(basePayload);
          } else {
            throw refErr;
          }
        }
      } else {
        res = await aiGateway.generateImage<{
          images?: Array<{ url: string }>;
          seed?: number | null;
        }>(basePayload);
      }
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
        prompt: effectivePrompt,
        model: modelId,
        seed,
        imageSize: size,
      });
    }

    return {
      output: JSON.stringify({
        success: true,
        model: modelId,
        prompt: effectivePrompt,
        size,
        count: validUrls.length,
        seed,
        in_place_edit_supported: supportsInPlaceEdit,
        regenerated_from_prompt: isPureT2iFollowUp,
        based_on_previous: Boolean(refUrl),
        note: isPureT2iFollowUp
          ? 'The generated image is ALREADY displayed above in the chat UI. Briefly inform the user that the current image model is text-to-image only and does not support direct in-place editing of the previous image, so a new image was generated from the updated description. Reply in 1-2 short natural sentences ONLY. NEVER output Markdown image syntax, base64, or tool_call tags.'
          : 'The generated image is ALREADY displayed above in the chat UI. Reply in 1-2 short natural sentences ONLY. NEVER output Markdown image syntax (![...](...)), base64 data URIs, fake image URLs, or tool_call tags.',
      }),
      detail: `${label} · ${size}${refUrl ? ' · 原图编辑' : isPureT2iFollowUp ? ' · 重绘（不支持原图直改）' : ''}${validUrls.length > 1 ? ` · ${validUrls.length} 张` : ''}${seed !== null ? ` · #${seed}` : ''}`,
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

const VALID_DOC_FORMATS = new Set<GeneratedDocumentFormat>(['pdf', 'docx', 'md', 'txt', 'csv', 'html']);

// Built-in Tool 3: Pure-frontend downloadable document generator (.pdf / .docx / .md / .txt / .csv / .html)
chatToolRegistry.register({
  name: 'create_document',
  label: '生成文档',
  definition: {
    type: 'function',
    function: {
      name: 'create_document',
      description:
        'Create a real downloadable document file (.pdf, .docx Word, .md Markdown, .txt, .csv, or .html) rendered as a compact clickable file chip below your reply. Call this tool whenever the user asks to create, export, convert, or save an essay, report, plan, table, or article as a document/file/Word/PDF. Put the complete structured Markdown body directly inside `content` — do NOT repeat the document body or paste a ```markdown code block in chat text, and do NOT write filler like "请稍等".',
      parameters: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Clean document title (also used as the filename).',
          },
          format: {
            type: 'string',
            enum: ['pdf', 'docx', 'md', 'txt', 'csv', 'html'],
            description: 'Output file format. Defaults to docx; use pdf when the user specifically asks for a PDF.',
          },
          content: {
            type: 'string',
            description: 'Complete structured content (Markdown headings, paragraphs, lists, and tables are supported and converted to real Word/PDF formatting).',
          },
        },
        required: ['title', 'content'],
      },
    },
  },
  formatTarget(args) {
    const title = String(args?.title || '未命名文档').trim();
    const rawFmt = String(args?.format || 'docx').toLowerCase().trim();
    const fmt = rawFmt === 'doc' ? 'docx' : (VALID_DOC_FORMATS.has(rawFmt as GeneratedDocumentFormat) ? rawFmt : 'docx');
    const shortTitle = title.length > 28 ? `${title.slice(0, 28)}…` : title;
    return `${shortTitle}.${fmt}`;
  },
  async execute(args, ctx) {
    let title = String(args?.title || 'magicforge-document').trim() || 'magicforge-document';
    let content = String(args?.content || '').trim();
    const shouldSynthesize = !content || args?._synthesize === true;

    const rawFmt = String(args?.format || 'docx').toLowerCase().trim();
    const format: GeneratedDocumentFormat =
      rawFmt === 'doc'
        ? 'docx'
        : VALID_DOC_FORMATS.has(rawFmt as GeneratedDocumentFormat)
          ? (rawFmt as GeneratedDocumentFormat)
          : 'docx';

    if (shouldSynthesize && ctx.userMessage && ctx.chatModel && ctx.chatApiKey?.trim()) {
      ctx.onProgressDetail?.('正在整理文档正文…');
      const res = await aiGateway.chat({
        model: ctx.chatModel,
        provider: 'cloud',
        apiKey: ctx.chatApiKey,
        baseUrl: ctx.chatApiUrl,
        stream: false,
        enableThinking: false,
        toolChoice: 'none',
        maxTokens: 1800,
        temperature: 0.4,
        signal: ctx.signal,
        messages: [
          {
            role: 'system',
            content:
              '你是专业文档撰稿助手。请根据用户需求和文档标题/格式，直接输出完整、结构清晰的 Markdown 文档正文（包含一级标题、章节小标题、段落、要点或表格）。不要输出任何下载链接、base64、data: URI，也不要输出“文档已生成”“请点击下载”等客套话。',
          },
          {
            role: 'user',
            content: `文档标题：${title}\n目标格式：${format}\n用户需求：${ctx.userMessage}`,
          },
        ],
      });
      const raw = String(res?.choices?.[0]?.message?.content || '');
      const { content: extracted } = extractThinkFromMessage(raw);
      content = stripDocumentBoilerplate(
        sanitizeAssistantToolOutput(extracted, { hasGeneratedDocuments: true }),
      );
      if (isGenericDocumentTitle(title)) {
        const headingTitle = extractHeadingTitle(content);
        if (headingTitle) title = headingTitle;
      }
    }

    if (!content) {
      throw new Error('生成文档工具缺少 content 内容');
    }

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
        note: 'File chip is ALREADY rendered below your reply. Reply in 1 short sentence (e.g. summarize the document topic) ONLY. NEVER write markdown links like [这里](#), NEVER say "点击这里下载", and NEVER repeat document content.',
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
