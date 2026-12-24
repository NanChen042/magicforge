import type { ChatProvider } from '@/constants/modelConfig';
import {
  buildDocumentContextBlock,
  formatFileSize,
  type ParsedDocumentAttachment,
} from '@/utils/documentParser';
import { embedTextsLocal } from '@/services/hfLocalAi';

export interface DocumentChunk {
  docIndex: number;
  docName: string;
  pageHint: string;
  chunkIndex: number;
  text: string;
}

export interface RagContextResult {
  contextBlock: string;
  usedRag: boolean;
  mode: 'full' | 'semantic' | 'lexical';
  selectedChunks: number;
  totalChunks: number;
}

export function getRagCharThreshold(provider: ChatProvider): number {
  return provider === 'webllm' ? 1800 : 4500;
}

export function chunkDocuments(
  docs: ParsedDocumentAttachment[],
  chunkSize = 480,
  overlap = 80,
  maxChunks = 80,
): DocumentChunk[] {
  const allChunks: DocumentChunk[] = [];

  docs.forEach((doc, docIndex) => {
    const raw = doc.content || '';
    const paragraphs = raw.split(/\n{2,}/);
    let currentPage = '';
    let buffer = '';
    let localIdx = 0;

    const pushBuffer = (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      allChunks.push({
        docIndex,
        docName: doc.name,
        pageHint: currentPage,
        chunkIndex: localIdx++,
        text: cleaned,
      });
    };

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) continue;

      const pageMatch = /^\[第\s*\d+\s*页\]/.exec(trimmed);
      if (pageMatch) {
        currentPage = pageMatch[0];
      }

      if (trimmed.length > chunkSize * 1.35) {
        if (buffer) {
          pushBuffer(buffer);
          buffer = '';
        }
        const step = Math.max(120, chunkSize - overlap);
        for (let start = 0; start < trimmed.length; start += step) {
          pushBuffer(trimmed.slice(start, start + chunkSize));
          if (start + chunkSize >= trimmed.length) break;
        }
        continue;
      }

      if (buffer && buffer.length + trimmed.length + 2 > chunkSize) {
        pushBuffer(buffer);
        const tail = overlap > 0 ? buffer.slice(Math.max(0, buffer.length - overlap)) : '';
        buffer = tail ? `${tail}\n${trimmed}` : trimmed;
      } else {
        buffer = buffer ? `${buffer}\n\n${trimmed}` : trimmed;
      }
    }

    if (buffer) {
      pushBuffer(buffer);
    }
  });

  if (allChunks.length <= maxChunks) return allChunks;

  // Evenly sample if document is extremely large so embedding stays fast
  const sampled: DocumentChunk[] = [];
  const stride = (allChunks.length - 1) / (maxChunks - 1);
  for (let i = 0; i < maxChunks; i += 1) {
    sampled.push(allChunks[Math.round(i * stride)]);
  }
  return sampled;
}

function buildSearchTerms(query: string): string[] {
  const lower = (query || '').toLowerCase();
  const terms = new Set<string>();

  // Latin words / numbers
  const asciiWords = lower.match(/[a-z0-9_]{2,}/g) || [];
  for (const w of asciiWords) terms.add(w);

  // Chinese 2-grams and single meaningful characters
  const cjkRuns = lower.match(/[\u4e00-\u9fff]+/g) || [];
  for (const run of cjkRuns) {
    if (run.length === 1) {
      terms.add(run);
    } else {
      for (let i = 0; i < run.length - 1; i += 1) {
        terms.add(run.slice(i, i + 2));
      }
    }
  }

  return Array.from(terms);
}

export function scoreChunksLexically(query: string, chunks: DocumentChunk[]): number[] {
  const terms = buildSearchTerms(query);
  if (terms.length === 0) {
    // Fallback to leading + distributed chunks if query has no extractable terms
    return chunks.map((_, idx) => (idx < 3 ? 2 - idx * 0.2 : 1 / (idx + 1)));
  }
  return chunks.map((chunk, idx) => {
    const hay = chunk.text.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (hay.includes(term)) {
        score += term.length >= 2 ? 2.0 : 0.6;
      }
    }
    // Slight tie-breaker favoring early summary sections
    return score + (idx < 2 ? 0.15 : 0);
  });
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function formatRagContext(
  docs: ParsedDocumentAttachment[],
  selected: DocumentChunk[],
  totalChunks: number,
  mode: 'semantic' | 'lexical',
): string {
  const metaHeader = docs
    .map((doc, idx) => {
      const parts = [`类型: ${doc.ext}`, `大小: ${formatFileSize(doc.size)}`, `全文约 ${doc.charCount} 字`];
      if (doc.pageCount) parts.push(`页数: ${doc.pageCount}`);
      return `文档 ${idx + 1}: ${doc.name} (${parts.join(' | ')})`;
    })
    .join('\n');

  const excerpts = selected
    .map((chunk, idx) => {
      const loc = chunk.pageHint ? ` ${chunk.pageHint}` : '';
      return `--- 相关片段 ${idx + 1} · ${chunk.docName}${loc} ---\n${chunk.text}`;
    })
    .join('\n\n');

  const modeLabel = mode === 'semantic' ? '语义向量（bge-small-zh）' : '关键词';
  return `<attached_documents>\n已通过本地${modeLabel}检索从全文 ${totalChunks} 段中精选最相关的 ${selected.length} 段（浏览器本地完成，原文未整篇上传）。\n${metaHeader}\n\n${excerpts}\n</attached_documents>`;
}

export async function buildRagDocumentContext(
  docs: ParsedDocumentAttachment[],
  query: string,
  options: {
    provider: ChatProvider;
    onProgress?: (detail: string) => void;
  },
): Promise<RagContextResult> {
  if (!docs || docs.length === 0) {
    return { contextBlock: '', usedRag: false, mode: 'full', selectedChunks: 0, totalChunks: 0 };
  }

  const totalChars = docs.reduce((sum, d) => sum + (d.content?.length || 0), 0);
  const threshold = getRagCharThreshold(options.provider);
  if (totalChars <= threshold) {
    return {
      contextBlock: buildDocumentContextBlock(docs),
      usedRag: false,
      mode: 'full',
      selectedChunks: 0,
      totalChunks: 0,
    };
  }

  const chunks = chunkDocuments(docs);
  const topK = options.provider === 'webllm' ? 4 : 8;
  if (chunks.length <= topK) {
    return {
      contextBlock: buildDocumentContextBlock(docs),
      usedRag: false,
      mode: 'full',
      selectedChunks: chunks.length,
      totalChunks: chunks.length,
    };
  }

  const cleanQuery = (query || '').trim() || '总结文档的核心内容、关键结论与要点';
  let scores: number[];
  let mode: 'semantic' | 'lexical' = 'semantic';

  try {
    options.onProgress?.(`正在使用本地向量模型检索 ${chunks.length} 段文档…`);
    const vectors = await embedTextsLocal(
      [cleanQuery, ...chunks.map((c) => c.text)],
      (p) => options.onProgress?.(p.message),
    );
    if (vectors.length === chunks.length + 1) {
      const qVec = vectors[0];
      scores = chunks.map((_, idx) => cosineSimilarity(qVec, vectors[idx + 1]));
    } else {
      throw new Error('向量返回维度异常');
    }
  } catch (err) {
    console.warn('本地向量模型不可用，自动降级为关键词检索:', err);
    options.onProgress?.('向量模型不可用，已自动切换关键词检索…');
    mode = 'lexical';
    scores = scoreChunksLexically(cleanQuery, chunks);
  }

  const indexed = chunks.map((chunk, idx) => ({ chunk, score: scores[idx] ?? 0 }));
  indexed.sort((a, b) => b.score - a.score);
  const picked = indexed.slice(0, topK).map((x) => x.chunk);
  picked.sort((a, b) => a.docIndex - b.docIndex || a.chunkIndex - b.chunkIndex);

  return {
    contextBlock: formatRagContext(docs, picked, chunks.length, mode),
    usedRag: true,
    mode,
    selectedChunks: picked.length,
    totalChunks: chunks.length,
  };
}
