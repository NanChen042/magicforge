import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { copyToClipboard } from '@/utils/clipboard';

let mermaidModulePromise: Promise<typeof import('mermaid').default> | null = null;

/**
 * Lazy-load and initialize Mermaid only when diagrams are actually rendered.
 */
async function getMermaid() {
  if (!mermaidModulePromise) {
    mermaidModulePromise = import('mermaid').then((mod) => {
      const mermaid = mod.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: 'neutral',
        securityLevel: 'strict',
        fontFamily: 'Inter, system-ui, sans-serif',
        themeVariables: {
          primaryColor: '#eff6ff',
          primaryTextColor: '#1e3a8a',
          primaryBorderColor: '#93c5fd',
          lineColor: '#64748b',
          secondaryColor: '#f8fafc',
          tertiaryColor: '#ffffff'
        }
      });
      return mermaid;
    });
  }
  return mermaidModulePromise;
}

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  breaks: true
});

const LANGUAGE_HINTS = new Set([
  'bash', 'c', 'cpp', 'csharp', 'css', 'go', 'html', 'java', 'javascript',
  'json', 'kotlin', 'markdown', 'php', 'python', 'rust', 'sql', 'swift',
  'text', 'toml', 'tsx', 'typescript', 'xml', 'yaml', 'vue', 'mermaid',
  'layers', 'compare', 'showcase'
]);

const VISUAL_BLOCK_LANGS = new Set(['layers', 'compare', 'showcase']);

export type VisualBlockLang = 'layers' | 'compare' | 'showcase';

export interface VisualBlockItem {
  title?: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  image?: string;
  tone?: string;
  arrow?: string;
  points?: string[];
  isPartial?: boolean;
}

export type MessageSegment =
  | { type: 'markdown'; key: string; html: string }
  | {
      type: 'visual';
      key: string;
      lang: VisualBlockLang;
      title: string;
      items: VisualBlockItem[];
      isStreaming: boolean;
      hasPendingItem: boolean;
      rawFallback: string;
    };

function isSafeHttpUrl(url: unknown): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function decodePartialJsonString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    if (i + 1 >= raw.length) break;
    const next = raw[i + 1];
    if (next === '"') { out += '"'; i += 1; }
    else if (next === '\\') { out += '\\'; i += 1; }
    else if (next === '/') { out += '/'; i += 1; }
    else if (next === 'b') { out += '\b'; i += 1; }
    else if (next === 'f') { out += '\f'; i += 1; }
    else if (next === 'n') { out += '\n'; i += 1; }
    else if (next === 'r') { out += '\r'; i += 1; }
    else if (next === 't') { out += '\t'; i += 1; }
    else if (next === 'u') {
      const hex = raw.slice(i + 2, i + 6);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        out += String.fromCharCode(parseInt(hex, 16));
        i += 5;
      } else {
        break;
      }
    } else {
      out += next;
      i += 1;
    }
  }
  return out;
}

function extractPartialField(chunk: string, key: string): string {
  const re = new RegExp(`"${key}"\\s*:\\s*"`);
  const match = re.exec(chunk);
  if (!match) return '';
  let i = match.index + match[0].length;
  let escaped = false;
  let raw = '';
  while (i < chunk.length) {
    const ch = chunk[i];
    if (escaped) {
      raw += ch;
      escaped = false;
    } else if (ch === '\\') {
      raw += ch;
      escaped = true;
    } else if (ch === '"') {
      break;
    } else {
      raw += ch;
    }
    i += 1;
  }
  return decodePartialJsonString(raw).trimStart();
}

function extractPartialStringArray(chunk: string, key: string): string[] {
  const re = new RegExp(`"${key}"\\s*:\\s*\\[`);
  const match = re.exec(chunk);
  if (!match) return [];
  const results: string[] = [];
  let i = match.index + match[0].length;
  while (i < chunk.length) {
    const ch = chunk[i];
    if (ch === ']') break;
    if (ch === '"') {
      i += 1;
      let escaped = false;
      let raw = '';
      while (i < chunk.length) {
        const sc = chunk[i];
        if (escaped) {
          raw += sc;
          escaped = false;
        } else if (sc === '\\') {
          raw += sc;
          escaped = true;
        } else if (sc === '"') {
          break;
        } else {
          raw += sc;
        }
        i += 1;
      }
      const decoded = decodePartialJsonString(raw).trim();
      if (decoded) results.push(decoded);
    }
    i += 1;
  }
  return results;
}

function normalizeVisualItem(obj: any): VisualBlockItem {
  return {
    title: typeof obj?.title === 'string' ? obj.title : '',
    subtitle: typeof obj?.subtitle === 'string' ? obj.subtitle : undefined,
    description: typeof obj?.description === 'string' ? obj.description : undefined,
    badge: typeof obj?.badge === 'string' ? obj.badge : undefined,
    image: typeof obj?.image === 'string' ? obj.image : undefined,
    tone: typeof obj?.tone === 'string' ? obj.tone : undefined,
    arrow: typeof obj?.arrow === 'string' ? obj.arrow : undefined,
    points: Array.isArray(obj?.points) ? obj.points.map((pt: any) => String(pt)) : undefined,
  };
}

function parseStreamingVisualBlock(
  lang: VisualBlockLang,
  rawCode: string,
  isStreaming: boolean,
): { title: string; items: VisualBlockItem[]; isStreaming: boolean; hasPendingItem: boolean } {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { title: '', items: [], isStreaming, hasPendingItem: isStreaming };
  }

  const listKey = lang === 'layers' ? 'layers' : lang === 'compare' ? 'columns' : 'items';

  // Tier 1: strict JSON.parse
  try {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed)
      ? parsed
      : (Array.isArray(parsed?.[listKey]) ? parsed[listKey] : []);
    if (list.length > 0) {
      return {
        title: typeof parsed?.title === 'string' ? parsed.title.trim() : '',
        items: list.map(normalizeVisualItem),
        isStreaming,
        hasPendingItem: false,
      };
    }
  } catch {
    // continue to Tier 2
  }

  // Tier 2: auto-repaired JSON.parse
  try {
    const repaired = repairJsonText(trimmed);
    const parsed = JSON.parse(repaired);
    const list = Array.isArray(parsed)
      ? parsed
      : (Array.isArray(parsed?.[listKey]) ? parsed[listKey] : []);
    if (list.length > 0) {
      return {
        title: typeof parsed?.title === 'string' ? parsed.title.trim() : '',
        items: list.map(normalizeVisualItem),
        isStreaming,
        hasPendingItem: false,
      };
    }
  } catch {
    // continue to Tier 3
  }

  // Tier 3: streaming / partial object scanner
  let title = '';
  if (lang === 'layers') {
    const titleVal = extractPartialField(trimmed, 'title').trim();
    if (titleVal && trimmed.indexOf(`"${listKey}"`) > trimmed.indexOf('"title"')) {
      title = titleVal;
    } else if (trimmed.indexOf(`"${listKey}"`) < 0 && titleVal) {
      title = titleVal;
    }
  }

  const keyIdx = trimmed.indexOf(`"${listKey}"`);
  let arrStart = -1;
  if (keyIdx >= 0) {
    arrStart = trimmed.indexOf('[', keyIdx);
  } else if (trimmed.startsWith('[')) {
    arrStart = 0;
  } else {
    arrStart = trimmed.indexOf('[');
  }
  if (arrStart < 0) {
    return { title, items: [], isStreaming, hasPendingItem: isStreaming };
  }

  const items: VisualBlockItem[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let objStart = -1;
  let lastCompletedObjEnd = -1;
  let sawClosingBracket = false;

  for (let i = arrStart + 1; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        const chunk = trimmed.slice(objStart, i + 1);
        try {
          const obj = JSON.parse(repairJsonText(chunk));
          if (obj && typeof obj === 'object') {
            items.push(normalizeVisualItem(obj));
          }
        } catch {
          // ignore malformed partial item
        }
        lastCompletedObjEnd = i;
        objStart = -1;
      } else if (depth < 0) {
        depth = 0;
      }
    } else if (ch === ']' && depth === 0) {
      sawClosingBracket = true;
      break;
    }
  }

  let hasPartial = false;
  if (isStreaming && !sawClosingBracket && depth > 0 && objStart >= 0) {
    const partialChunk = trimmed.slice(objStart);
    const partialItem: VisualBlockItem = {
      title: extractPartialField(partialChunk, 'title'),
      subtitle: extractPartialField(partialChunk, 'subtitle') || undefined,
      description: extractPartialField(partialChunk, 'description') || undefined,
      badge: extractPartialField(partialChunk, 'badge').trim() || undefined,
      tone: extractPartialField(partialChunk, 'tone').trim() || undefined,
      arrow: extractPartialField(partialChunk, 'arrow').trim() || undefined,
      image: extractPartialField(partialChunk, 'image').trim() || undefined,
      points: lang === 'compare' ? extractPartialStringArray(partialChunk, 'points') : undefined,
      isPartial: true,
    };
    const hasVisibleField = Boolean(
      (partialItem.title && partialItem.title.trim()) ||
      (partialItem.subtitle && partialItem.subtitle.trim()) ||
      (partialItem.description && partialItem.description.trim()) ||
      (partialItem.points && partialItem.points.length > 0),
    );
    if (hasVisibleField) {
      items.push(partialItem);
      hasPartial = true;
    }
  }

  const tailAfterLast = lastCompletedObjEnd >= 0 ? trimmed.slice(lastCompletedObjEnd + 1) : trimmed.slice(arrStart + 1);
  const hasPendingItem = isStreaming && !hasPartial && (
    items.length === 0 || (!sawClosingBracket && /[,{]/.test(tailAfterLast))
  );

  return { title, items, isStreaming, hasPendingItem };
}

const LAYER_TONES = new Set(['blue', 'indigo', 'emerald', 'amber', 'violet', 'slate']);
const DEFAULT_LAYER_CYCLE = ['blue', 'indigo', 'emerald', 'violet', 'amber', 'slate'];

/**
 * Repair common LLM JSON glitches (leading // comments, /* comments *\/, trailing commas,
 * unescaped raw newlines inside quoted strings) without breaking https:// URLs.
 */
function repairJsonText(raw: string): string {
  // Strip block comments and line-leading // comments only
  let cleaned = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '')
    .trim();

  // Extract outermost JSON object or array
  const firstObj = cleaned.indexOf('{');
  const firstArr = cleaned.indexOf('[');
  const start = firstObj === -1 ? firstArr : firstArr === -1 ? firstObj : Math.min(firstObj, firstArr);
  if (start > 0) cleaned = cleaned.slice(start);

  const openChar = cleaned[0];
  const closeChar = openChar === '[' ? ']' : '}';
  const lastClose = cleaned.lastIndexOf(closeChar);
  if (lastClose > 0) cleaned = cleaned.slice(0, lastClose + 1);

  // Escape unescaped raw newlines/tabs inside double-quoted strings
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === '\\') {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (ch === '\n') {
        out += '\\n';
      } else if (ch === '\r') {
        // skip CR
      } else if (ch === '\t') {
        out += '\\t';
      } else {
        out += ch;
      }
    } else {
      out += ch;
      if (ch === '"') inString = true;
    }
  }

  // Remove trailing commas before } or ]
  return out.replace(/,\s*([}\]])/g, '$1');
}

/**
 * Progressively extract complete top-level `{ ... }` objects from an array section
 * so visual blocks stream live item-by-item before the closing fence arrives.
 */
function parseProgressiveVisualJson(
  language: string,
  rawCode: string,
): { title: string; list: any[] } | null {
  const trimmed = rawCode.trim();
  if (!trimmed) return null;

  const listKey = language === 'layers' ? 'layers' : language === 'compare' ? 'columns' : 'items';

  // Tier 1: strict JSON.parse
  try {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed)
      ? parsed
      : (Array.isArray(parsed?.[listKey]) ? parsed[listKey] : []);
    if (list.length > 0) {
      return {
        title: typeof parsed?.title === 'string' ? parsed.title.trim() : '',
        list,
      };
    }
  } catch {
    // continue to Tier 2
  }

  // Tier 2: auto-repaired JSON.parse
  try {
    const repaired = repairJsonText(trimmed);
    const parsed = JSON.parse(repaired);
    const list = Array.isArray(parsed)
      ? parsed
      : (Array.isArray(parsed?.[listKey]) ? parsed[listKey] : []);
    if (list.length > 0) {
      return {
        title: typeof parsed?.title === 'string' ? parsed.title.trim() : '',
        list,
      };
    }
  } catch {
    // continue to Tier 3
  }

  // Tier 3: streaming / partial object scanner
  let title = '';
  if (language === 'layers') {
    const titleMatch = trimmed.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if (titleMatch) {
      try {
        title = JSON.parse(`"${titleMatch[1]}"`).trim();
      } catch {
        title = titleMatch[1].trim();
      }
    }
  }

  const keyIdx = trimmed.indexOf(`"${listKey}"`);
  let arrStart = -1;
  if (keyIdx >= 0) {
    arrStart = trimmed.indexOf('[', keyIdx);
  } else if (trimmed.startsWith('[')) {
    arrStart = 0;
  } else {
    arrStart = trimmed.indexOf('[');
  }
  if (arrStart < 0) return null;

  const list: any[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let objStart = -1;

  for (let i = arrStart + 1; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        const chunk = trimmed.slice(objStart, i + 1);
        try {
          const obj = JSON.parse(repairJsonText(chunk));
          if (obj && typeof obj === 'object') {
            list.push(obj);
          }
        } catch {
          // ignore malformed partial item
        }
        objStart = -1;
      } else if (depth < 0) {
        depth = 0;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }

  if (list.length === 0) return null;
  return { title, list };
}

function renderVisualBlock(language: string, code: string, isClosedFence: boolean): string {
  const parsed = parseProgressiveVisualJson(language, code);

  if (!parsed || parsed.list.length === 0) {
    if (!isClosedFence) {
      return '<div class="mf-visual-loading"><span class="mf-visual-dot" aria-hidden="true"></span><span>正在绘制可视化图块…</span></div>\n';
    }
    const fallbackText = code.trim();
    if (!fallbackText) return '';
    return `<pre class="mf-visual-fallback"><code>${escapeHtml(fallbackText)}</code></pre>\n`;
  }

  if (language === 'layers') {
    const rawLayers = parsed.list;
    const visibleLayers = rawLayers.slice(0, 8);
    const cardTitle = parsed.title
      ? `<div class="mf-layers-title">${escapeHtml(parsed.title)}</div>`
      : '';
    const bands = visibleLayers
      .map((layer: any, idx: number) => {
        const tone = typeof layer?.tone === 'string' && LAYER_TONES.has(layer.tone)
          ? layer.tone
          : DEFAULT_LAYER_CYCLE[idx % DEFAULT_LAYER_CYCLE.length];
        const title = escapeHtml(String(layer?.title || ''));
        const subtitle = layer?.subtitle
          ? `<div class="mf-layer-subtitle">${escapeHtml(String(layer.subtitle))}</div>`
          : '';
        const connector = idx < visibleLayers.length - 1
          ? `<div class="mf-layer-connector" aria-hidden="true">${layer?.arrow === 'both' ? '↕' : '↓'}</div>`
          : '';
        return `<div class="mf-layer-band mf-tone-${tone}">
            <div class="mf-layer-title">${title}</div>
            ${subtitle}
          </div>${connector}`;
      })
      .join('');
    return `<div class="mf-layers-card">${cardTitle}${bands}</div>\n`;
  }

  if (language === 'compare') {
    const shown = parsed.list.slice(0, 3);
    const colsClass = shown.length === 3 ? 'mf-compare-3' : shown.length === 2 ? 'mf-compare-2' : 'mf-compare-1';
    const cardsHtml = shown
      .map((col: any) => {
        const imgHtml = isSafeHttpUrl(col?.image)
          ? `<div class="mf-compare-media"><img src="${escapeHtml(col.image.trim())}" alt="${escapeHtml(String(col?.title || ''))}" loading="lazy" onerror="this.parentElement.style.display='none'" /></div>`
          : '';
        const badgeHtml = col?.badge
          ? `<span class="mf-compare-badge">${escapeHtml(String(col.badge))}</span>`
          : '';
        const points = Array.isArray(col?.points) ? col.points : [];
        const pointsHtml = points.length > 0
          ? `<ul class="mf-compare-points">${points.map((pt: any) => `<li>${escapeHtml(String(pt))}</li>`).join('')}</ul>`
          : '';
        return `<div class="mf-compare-card">
            ${imgHtml}
            <div class="mf-compare-body">
              <div class="mf-compare-head">
                <span class="mf-compare-title">${escapeHtml(String(col?.title || ''))}</span>
                ${badgeHtml}
              </div>
              ${pointsHtml}
            </div>
          </div>`;
      })
      .join('');
    return `<div class="mf-compare-grid ${colsClass}">${cardsHtml}</div>\n`;
  }

  // showcase
  const items = parsed.list.slice(0, 8);
  const hasAnyImage = items.some((item: any) => isSafeHttpUrl(item?.image));

  if (hasAnyImage) {
    const rowsHtml = items
      .map((item: any) => {
        const thumbHtml = isSafeHttpUrl(item?.image)
          ? `<div class="mf-showcase-thumb">
              <img src="${escapeHtml(item.image.trim())}" alt="${escapeHtml(String(item?.title || ''))}" loading="lazy" onerror="this.parentElement.style.display='none'" />
            </div>`
          : '';
        return `<div class="mf-showcase-item">
            ${thumbHtml}
            <div class="mf-showcase-content">
              <div class="mf-showcase-title">${escapeHtml(String(item?.title || ''))}</div>
              <p class="mf-showcase-desc">${escapeHtml(String(item?.description || ''))}</p>
            </div>
          </div>`;
      })
      .join('');
    return `<div class="mf-showcase-list">${rowsHtml}</div>\n`;
  }

  // Clean unified editorial list when no real images are returned (balanced for any item count)
  const rowsHtml = items
    .map((item: any, idx: number) => {
      const badgeText = escapeHtml(String(item?.badge || String(idx + 1).padStart(2, '0')));
      return `<div class="mf-showcase-item">
          <span class="mf-showcase-index-badge">${badgeText}</span>
          <div class="mf-showcase-content">
            <div class="mf-showcase-title">${escapeHtml(String(item?.title || ''))}</div>
            <p class="mf-showcase-desc">${escapeHtml(String(item?.description || ''))}</p>
          </div>
        </div>`;
    })
    .join('');
  return `<div class="mf-showcase-list">${rowsHtml}</div>\n`;
}

function escapeHtml(value: string): string {
  return md.utils.escapeHtml(value);
}

/**
 * Render Math Formula with KaTeX
 */
function renderMath(content: string, displayMode: boolean): string {
  try {
    return katex.renderToString(content.trim(), {
      displayMode,
      throwOnError: false,
      output: 'htmlAndMathml'
    });
  } catch (e) {
    return escapeHtml(content);
  }
}

/**
 * Pre-process LaTeX Math before Markdown-it parses paragraphs and escapes characters.
 * Code blocks and inline code spans are preserved first so `$` inside code is never parsed as math.
 */
function preprocessMath(text: string): { processedText: string; mathPlaceholders: Map<string, string> } {
  const mathPlaceholders = new Map<string, string>();
  const codePlaceholders = new Map<string, string>();
  let placeholderId = 0;
  let codeId = 0;

  let processedText = text.replace(/(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]+`)/g, (match) => {
    const id = `\uE000MFCODE${codeId++}\uE001`;
    codePlaceholders.set(id, match);
    return id;
  });

  // 1. Block Math: $$ ... $$ or \[ ... \]
  processedText = processedText.replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
    const id = `\uE000MFMATHB${placeholderId++}\uE001`;
    const rendered = `<div class="katex-block-wrapper my-3 text-center overflow-x-auto py-2">${renderMath(math, true)}</div>`;
    mathPlaceholders.set(id, rendered);
    return id;
  });

  processedText = processedText.replace(/\\\[([\s\S]+?)\\\]/g, (_, math) => {
    const id = `\uE000MFMATHB${placeholderId++}\uE001`;
    const rendered = `<div class="katex-block-wrapper my-3 text-center overflow-x-auto py-2">${renderMath(math, true)}</div>`;
    mathPlaceholders.set(id, rendered);
    return id;
  });

  // 2. Inline Math: $ ... $ (skip currency / plain prose like "$5 to $10") or \( ... \)
  processedText = processedText.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$/g, (full, math: string) => {
    if (/^\s|\s$/.test(math)) return full;
    const hasMathSignal = /[\\^_=+\-*/<>{}()[\]|]/.test(math);
    if (/^\d/.test(math) && !hasMathSignal) return full;
    if (!hasMathSignal && /\s/.test(math)) return full;
    const id = `\uE000MFMATHI${placeholderId++}\uE001`;
    const rendered = `<span class="katex-inline-wrapper">${renderMath(math, false)}</span>`;
    mathPlaceholders.set(id, rendered);
    return id;
  });

  processedText = processedText.replace(/\\\(([\s\S]+?)\\\)/g, (_, math) => {
    const id = `\uE000MFMATHI${placeholderId++}\uE001`;
    const rendered = `<span class="katex-inline-wrapper">${renderMath(math, false)}</span>`;
    mathPlaceholders.set(id, rendered);
    return id;
  });

  codePlaceholders.forEach((originalCode, id) => {
    processedText = processedText.replace(id, () => originalCode);
  });

  return { processedText, mathPlaceholders };
}

function normalizeFence(token: { info: string; content: string }) {
  let language = token.info.trim().split(/\s+/)[0]?.toLowerCase() || '';
  let code = token.content;

  // Some model responses use ```text followed by the actual language on line 1.
  if (!language || ['text', 'txt', 'plain', 'plaintext'].includes(language)) {
    const match = code.match(/^\s*([a-z][a-z0-9+#-]*)\s*\r?\n/i);
    const hintedLanguage = match?.[1]?.toLowerCase();
    if (hintedLanguage && LANGUAGE_HINTS.has(hintedLanguage) && (hljs.getLanguage(hintedLanguage) || hintedLanguage === 'mermaid')) {
      language = hintedLanguage;
      code = code.slice(match![0].length);
    }
  }

  if (language !== 'mermaid' && !VISUAL_BLOCK_LANGS.has(language) && (!language || !hljs.getLanguage(language))) {
    language = 'text';
  }

  code = code.replace(/^\r?\n/, '').replace(/\r?\n$/, '');

  return { language, code };
}

function highlightCode(code: string, language: string): string {
  if (language === 'text') return escapeHtml(code);

  try {
    return hljs.highlight(code, { language, ignoreIllegals: true }).value;
  } catch {
    return escapeHtml(code);
  }
}

let codeBlockId = 0;
let mermaidBlockId = 0;

// Keep a trailing table from being rendered while its last row is still arriving over SSE.
// Completed tables followed by normal prose paragraphs are preserved untouched.
function stabilizeStreamingMarkdown(text: string): string {
  const lines = text.split(/\r?\n/);
  const separatorRegex = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

  let lastTableStart = -1;
  let lastSeparatorIndex = -1;
  let lastTableEnd = -1;

  for (let i = 0; i < lines.length - 1; i += 1) {
    if (/^\s*\|.*\|\s*$/.test(lines[i]) && separatorRegex.test(lines[i + 1])) {
      lastTableStart = i;
      lastSeparatorIndex = i + 1;
      let end = i + 2;
      while (end < lines.length && lines[end].trim() && lines[end].includes('|')) {
        end += 1;
      }
      lastTableEnd = end;
      i = end - 1;
    }
  }

  if (lastTableStart < 0 || lastSeparatorIndex < 0) return text;

  const hasContentAfterTable = lines.slice(lastTableEnd).some((line) => line.trim().length > 0);
  if (hasContentAfterTable) return text;

  const expectedCols = lines[lastSeparatorIndex]
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|').length;

  let stableEnd = lastSeparatorIndex + 1;
  for (let index = lastSeparatorIndex + 1; index < lastTableEnd; index += 1) {
    const line = lines[index].trim();
    const rowCols = line.replace(/^\||\|$/g, '').split('|').length;
    if (/\|\s*$/.test(line) && rowCols >= expectedCols) {
      stableEnd = index + 1;
    } else {
      break;
    }
  }

  if (stableEnd <= lastSeparatorIndex + 1) {
    return lines.slice(0, lastTableStart).join('\n').trimEnd();
  }

  if (stableEnd < lastTableEnd) {
    return lines.slice(0, stableEnd).join('\n');
  }

  return text;
}

md.renderer.rules.table_open = () => '<div class="markdown-table-wrap"><table class="markdown-table">';
md.renderer.rules.table_close = () => '</table></div>\n';

// Custom fence renderer for code blocks and mermaid
md.renderer.rules.fence = (tokens, index, _options, env) => {
  const token = tokens[index];
  const { language, code } = normalizeFence(token);

  // Special handling for Mermaid diagrams
  if (language === 'mermaid') {
    const mId = `mermaid-chart-${Date.now()}-${mermaidBlockId++}`;
    return `<div class="mermaid-diagram-wrapper my-4">
      <div class="mermaid-diagram-container bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs overflow-x-auto">
        <div class="mermaid-chart flex justify-center" id="${mId}" data-mermaid="${escapeHtml(code)}">${escapeHtml(code)}</div>
      </div>
    </div>\n`;
  }

  // Special handling for structured visual explanation blocks (layers / compare / showcase)
  if (VISUAL_BLOCK_LANGS.has(language)) {
    const isClosedFence = !env?.streaming || index < tokens.length - 1;
    return renderVisualBlock(language, code, isClosedFence);
  }

  const codeId = `code-block-${Date.now()}-${codeBlockId++}`;
  const highlighted = highlightCode(code, language);

  return `<div class="code-block-wrapper">
    <div class="code-block-header">
      <span class="code-lang-label">${escapeHtml(language)}</span>
      <button type="button" class="code-copy-btn" data-code-id="${codeId}" aria-label="复制代码">
        <svg class="copy-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        <svg class="check-icon hidden" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span class="copy-text">复制代码</span>
      </button>
    </div>
    <pre class="code-block language-${escapeHtml(language)}"><code id="${codeId}">${highlighted}</code></pre>
  </div>\n`;
};

const defaultLinkOpen = md.renderer.rules.link_open || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const targetIndex = tokens[idx].attrIndex('target');
  if (targetIndex < 0) tokens[idx].attrPush(['target', '_blank']);
  else tokens[idx].attrs![targetIndex][1] = '_blank';

  const relIndex = tokens[idx].attrIndex('rel');
  if (relIndex < 0) tokens[idx].attrPush(['rel', 'noopener noreferrer']);

  return defaultLinkOpen(tokens, idx, options, env, self);
};

const defaultImageRenderer = md.renderer.rules.image || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const src = (token.attrGet('src') || '').trim();
  if (!src) return '';

  // Block truncated/hallucinated inline base64 URIs emitted by small models
  if (/^data:image\//i.test(src)) {
    if (src.length < 160 || /\.\.\.|…|\s|假设/.test(src)) {
      return '';
    }
  } else if (!/^(https?:\/\/|blob:)/i.test(src)) {
    return '';
  }

  token.attrSet('loading', 'lazy');
  token.attrSet('onerror', "this.style.display='none'");
  return defaultImageRenderer(tokens, idx, options, env, self);
};

function convertSceneJsonToScript(parsed: Record<string, any>): string {
  let scriptMarkdown = '';
  if (parsed.description) {
    scriptMarkdown += `> **🎬 场景实况**\n> \n> ${parsed.description}\n\n`;
  }
  if (parsed.dialog) {
    scriptMarkdown += `💬 **心声独白**\n> 「${parsed.dialog}」\n\n`;
  }
  if (parsed.specialEvent) {
    const eventType = typeof parsed.specialEvent === 'object' ? parsed.specialEvent.type || '突发异动' : '突发异动';
    const eventDesc = typeof parsed.specialEvent === 'object' ? (parsed.specialEvent.description || JSON.stringify(parsed.specialEvent)) : parsed.specialEvent;
    scriptMarkdown += `⚡ **突发异动【${eventType}】**：${eventDesc}\n\n`;
  }
  if (Array.isArray(parsed.options) && parsed.options.length > 0) {
    scriptMarkdown += `### 🧭 抉择分支\n`;
    parsed.options.forEach((opt: any, idx: number) => {
      const text = typeof opt === 'object' ? opt.text : opt;
      const hint = typeof opt === 'object' && opt.hint ? ` *(${opt.hint})*` : '';
      scriptMarkdown += `${idx + 1}. **${text}**${hint}\n`;
    });
  }
  return scriptMarkdown.trim();
}

/**
 * 自动识别并拆解大模型意外输出的 JSON 包装外壳 (如 {"response": "..."}, {"content": "..."}, 或剧本场景 JSON)
 */
export function unwrapJsonEnvelope(text: string): string {
  if (!text) return '';
  let candidate = text.trim();

  // 1. 如果是以 ```json ... ``` 或 ``` ... ``` 包裹的代码块
  const jsonBlockMatch = candidate.match(/^```(?:json)?\s*\n?([\s\S]+?)\n?```$/i);
  if (jsonBlockMatch) {
    candidate = jsonBlockMatch[1].trim();
  }

  // 2. 检测是否为 JSON 对象
  if (candidate.startsWith('{') && candidate.endsWith('}')) {
    try {
      const parsed = JSON.parse(candidate);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        // A. 检查是否为剧本场景对象 (必须同时具备 description, dialog 字符串与 options 数组)
        if (typeof parsed.description === 'string' && typeof parsed.dialog === 'string' && Array.isArray(parsed.options)) {
          const scriptText = convertSceneJsonToScript(parsed);
          if (scriptText) return scriptText;
        }

        // B. 检查单一字段包装 (如 { "response": "..." })
        const keys = Object.keys(parsed);
        if (keys.length === 1 && typeof parsed[keys[0]] === 'string') {
          const key = keys[0].toLowerCase();
          if (['response', 'content', 'answer', 'text', 'message', 'result', 'reply', 'output'].includes(key)) {
            return unwrapJsonEnvelope(parsed[keys[0]]);
          }
        }
      }
    } catch {
      // 非标准 JSON 或流式不完整，保持原文
    }
  }

  return text;
}

export function formatMarkdown(text: string, options?: { streaming?: boolean }): string {
  if (!text) return '';
  const source = options?.streaming ? stabilizeStreamingMarkdown(text) : text;
  const unwrapped = unwrapJsonEnvelope(source);
  const { processedText, mathPlaceholders } = preprocessMath(unwrapped);
  let html = md.render(processedText, { streaming: Boolean(options?.streaming) });

  // Restore KaTeX placeholders safely without interpreting `$` replacement patterns
  mathPlaceholders.forEach((renderedMath, placeholder) => {
    html = html.replace(placeholder, () => renderedMath);
  });

  return html;
}

const STREAMING_CARET_HTML = '<span class="streaming-caret" aria-hidden="true"></span>';

function appendStreamingCaretToHtml(html: string): string {
  const trimmed = html.trimEnd();
  if (!trimmed) return '';

  // Code block trailing fence: place caret inline at the end of the last code line
  const codeBlockEndRe = /(\n?)(<\/code>\s*<\/pre>\s*<\/div>)$/i;
  if (codeBlockEndRe.test(trimmed)) {
    return trimmed.replace(codeBlockEndRe, `${STREAMING_CARET_HTML}$1$2`);
  }

  // General case: find the innermost closing block-level text container tag at the end
  // (keeps caret after inline closing tags like </a>, </code>, </strong>, and inside nested lists)
  const tailMatch = /((?:\s*<\/[a-z0-9]+>\s*)+)$/i.exec(trimmed);
  if (tailMatch) {
    const tailStart = tailMatch.index;
    const tail = tailMatch[1];
    const blockCloseRe = /<\/(p|li|h[1-6]|td|th|dt|dd|figcaption|blockquote)\s*>/i;
    const blockMatch = blockCloseRe.exec(tail);
    if (blockMatch) {
      const insertPos = tailStart + blockMatch.index;
      return `${trimmed.slice(0, insertPos)}${STREAMING_CARET_HTML}${trimmed.slice(insertPos)}`;
    }
  }

  return trimmed;
}

/**
 * Split message text into alternating markdown HTML segments and reactive visual block segments
 * (`layers` / `compare` / `showcase`) so visual blocks stream live without v-html remount flicker.
 */
export function parseMessageSegments(text: string, options?: { streaming?: boolean }): MessageSegment[] {
  if (!text) return [];
  const source = options?.streaming ? stabilizeStreamingMarkdown(text) : text;
  const unwrapped = unwrapJsonEnvelope(source);
  const lines = unwrapped.split(/\r?\n/);

  const segments: MessageSegment[] = [];
  let mdBuffer: string[] = [];
  let mdIdx = 0;
  let visIdx = 0;

  const flushMarkdown = (isTrailing: boolean) => {
    const chunk = mdBuffer.join('\n');
    mdBuffer = [];
    if (!chunk.trim()) return;
    const isTrailingStreaming = Boolean(options?.streaming && isTrailing);
    const rawHtml = formatMarkdown(chunk, { streaming: isTrailingStreaming });
    segments.push({
      type: 'markdown',
      key: `md-${mdIdx++}`,
      html: isTrailingStreaming ? appendStreamingCaretToHtml(rawHtml) : rawHtml,
    });
  };

  let inOtherFence = false;
  let otherFenceChar = '';
  let otherFenceLen = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (inOtherFence) {
      mdBuffer.push(line);
      const closeRe = new RegExp(`^[ \\t]{0,3}${otherFenceChar === '`' ? '`' : '~'}{${otherFenceLen},}[ \\t]*$`);
      if (closeRe.test(line)) {
        inOtherFence = false;
        otherFenceChar = '';
        otherFenceLen = 0;
      }
      continue;
    }

    const openMatch = line.match(/^([ \t]{0,3})(`{3,}|~{3,})([^\r\n]*)$/);
    if (openMatch) {
      const marker = openMatch[2];
      const fenceChar = marker[0];
      const fenceLen = marker.length;
      const lang = (openMatch[3] || '').trim().split(/\s+/)[0]?.toLowerCase() || '';

      if (VISUAL_BLOCK_LANGS.has(lang)) {
        flushMarkdown(false);
        const innerLines: string[] = [];
        let isClosed = false;
        const closeRe = new RegExp(`^[ \\t]{0,3}${fenceChar === '`' ? '`' : '~'}{${fenceLen},}[ \\t]*$`);

        for (let j = i + 1; j < lines.length; j += 1) {
          if (closeRe.test(lines[j])) {
            isClosed = true;
            i = j;
            break;
          }
          innerLines.push(lines[j]);
          if (j === lines.length - 1) {
            i = j;
          }
        }

        const innerCode = innerLines.join('\n');
        const visLang = lang as VisualBlockLang;
        const parsed = parseStreamingVisualBlock(visLang, innerCode, Boolean(options?.streaming && !isClosed));
        segments.push({
          type: 'visual',
          key: `vis-${visIdx++}`,
          lang: visLang,
          ...parsed,
          rawFallback: innerCode.trim(),
        });
        continue;
      }

      inOtherFence = true;
      otherFenceChar = fenceChar;
      otherFenceLen = fenceLen;
      mdBuffer.push(line);
      continue;
    }

    mdBuffer.push(line);
  }

  flushMarkdown(true);
  return segments;
}

/**
 * Convert internal visual JSON fences (`showcase`, `layers`, `compare`) into clean,
 * readable Markdown for clipboard copy, Markdown/text export, and TTS speech.
 * Regular code fences (e.g. ```python, ```json) are preserved untouched.
 */
export function formatMessageForCopy(text: string): string {
  if (!text) return '';
  const unwrapped = unwrapJsonEnvelope(text);
  const lines = unwrapped.split(/\r?\n/);
  const out: string[] = [];

  let inOtherFence = false;
  let otherFenceChar = '';
  let otherFenceLen = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (inOtherFence) {
      out.push(line);
      const closeRe = new RegExp(`^[ \\t]{0,3}${otherFenceChar === '`' ? '`' : '~'}{${otherFenceLen},}[ \\t]*$`);
      if (closeRe.test(line)) {
        inOtherFence = false;
        otherFenceChar = '';
        otherFenceLen = 0;
      }
      continue;
    }

    const openMatch = line.match(/^([ \t]{0,3})(`{3,}|~{3,})([^\r\n]*)$/);
    if (openMatch) {
      const marker = openMatch[2];
      const fenceChar = marker[0];
      const fenceLen = marker.length;
      const lang = (openMatch[3] || '').trim().split(/\s+/)[0]?.toLowerCase() || '';

      if (VISUAL_BLOCK_LANGS.has(lang)) {
        const innerLines: string[] = [];
        const closeRe = new RegExp(`^[ \\t]{0,3}${fenceChar === '`' ? '`' : '~'}{${fenceLen},}[ \\t]*$`);
        let endIdx = lines.length - 1;
        for (let j = i + 1; j < lines.length; j += 1) {
          if (closeRe.test(lines[j])) {
            endIdx = j;
            break;
          }
          innerLines.push(lines[j]);
        }
        const rawBlockLines = lines.slice(i, endIdx + 1).join('\n');
        i = endIdx;

        const innerCode = innerLines.join('\n');
        const visLang = lang as VisualBlockLang;
        const parsed = parseStreamingVisualBlock(visLang, innerCode, false);

        if (parsed.items.length === 0) {
          out.push(innerCode.trim() || rawBlockLines);
          continue;
        }

        if (visLang === 'showcase') {
          const formatted = parsed.items
            .map((item, idx) => {
              const title = (item.title || '').trim();
              const desc = (item.description || '').trim();
              return `${idx + 1}. **${title}**${desc ? `：${desc}` : ''}`;
            })
            .join('\n');
          out.push(formatted);
        } else if (visLang === 'layers') {
          const header = parsed.title ? `### ${parsed.title}\n\n` : '';
          const body = parsed.items
            .map((item, idx) => {
              const title = (item.title || '').trim();
              const subtitle = (item.subtitle || '').trim();
              return `${idx + 1}. **${title}**${subtitle ? ` — ${subtitle}` : ''}`;
            })
            .join('\n');
          out.push(`${header}${body}`);
        } else {
          const formatted = parsed.items
            .map((col) => {
              const title = (col.title || '').trim();
              const badge = (col.badge || '').trim();
              const heading = `#### ${title}${badge ? `（${badge}）` : ''}`;
              const points = (col.points || []).map((p) => `- ${p}`).join('\n');
              return points ? `${heading}\n${points}` : heading;
            })
            .join('\n\n');
          out.push(formatted);
        }
        continue;
      }

      inOtherFence = true;
      otherFenceChar = fenceChar;
      otherFenceLen = fenceLen;
      out.push(line);
      continue;
    }

    out.push(line);
  }

  return out.join('\n').trim();
}

/**
 * Trigger Mermaid rendering on all unrendered .mermaid-chart elements
 */
export async function renderMermaidCharts(container?: HTMLElement): Promise<void> {
  if (typeof window === 'undefined') return;
  const root = container || document;
  const elements = Array.from(root.querySelectorAll<HTMLElement>('.mermaid-chart:not([data-processed="true"])'));
  if (elements.length === 0) return;

  for (const el of elements) {
    el.setAttribute('data-processed', 'true');
  }

  let mermaid;
  try {
    mermaid = await getMermaid();
  } catch (err) {
    console.warn('Failed to load mermaid module:', err);
    return;
  }

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const code = el.getAttribute('data-mermaid') || el.textContent || '';
    const id = `mermaid-svg-${Date.now()}-${i}`;
    try {
      const { svg } = await mermaid.render(id, code);
      el.innerHTML = svg;
    } catch (err) {
      console.warn('Mermaid rendering failed:', err);
      el.innerHTML = `<pre class="text-xs text-rose-500 font-mono p-2 bg-rose-50 rounded">${escapeHtml(code)}</pre>`;
    }
  }
}

async function copyCodeButton(button: HTMLButtonElement): Promise<void> {
  const codeId = button.dataset.codeId;
  const codeElement = codeId ? document.getElementById(codeId) : null;
  if (!codeElement) return;

  const text = codeElement.textContent || '';
  const ok = await copyToClipboard(text);
  if (!ok) return;

  const copyIcon = button.querySelector('.copy-icon');
  const checkIcon = button.querySelector('.check-icon');
  const copyText = button.querySelector('.copy-text');
  copyIcon?.classList.add('hidden');
  checkIcon?.classList.remove('hidden');
  if (copyText) copyText.textContent = '已复制';

  window.setTimeout(() => {
    copyIcon?.classList.remove('hidden');
    checkIcon?.classList.add('hidden');
    if (copyText) copyText.textContent = '复制代码';
  }, 1800);
}

if (typeof window !== 'undefined') {
  // Event delegation keeps buttons inside v-html functional without inline JS.
  if (!(window as Window & { __magicforgeCodeCopyBound?: boolean }).__magicforgeCodeCopyBound) {
    document.addEventListener('click', (event) => {
      const target = event.target as Element | null;
      const button = target?.closest<HTMLButtonElement>('.code-copy-btn');
      if (button) void copyCodeButton(button);
    });
    (window as Window & { __magicforgeCodeCopyBound?: boolean }).__magicforgeCodeCopyBound = true;
  }
}
