export interface DocumentAttachmentMeta {
  id: string;
  name: string;
  ext: string;
  size: number;
  charCount: number;
  pageCount?: number;
  truncated: boolean;
}

export interface ParsedDocumentAttachment extends DocumentAttachmentMeta {
  content: string;
}

const SUPPORTED_EXT_LIST = [
  'pdf',
  'docx',
  'md',
  'markdown',
  'txt',
  'csv',
  'tsv',
  'json',
  'yaml',
  'yml',
  'xml',
  'html',
  'css',
  'js',
  'jsx',
  'ts',
  'tsx',
  'vue',
  'py',
  'go',
  'rs',
  'java',
  'c',
  'cpp',
  'h',
  'sql',
  'sh',
  'log',
  'toml',
  'ini',
] as const;

const SUPPORTED_EXT_SET = new Set<string>(SUPPORTED_EXT_LIST);

export const DOCUMENT_ACCEPT_EXTENSIONS = SUPPORTED_EXT_LIST.map((ext) => `.${ext}`).join(',');

const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

function getFileExtension(filename: string): string {
  const dotIdx = filename.lastIndexOf('.');
  if (dotIdx < 0 || dotIdx === filename.length - 1) return '';
  return filename.slice(dotIdx + 1).toLowerCase();
}

export function isSupportedDocumentFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  if (ext === 'doc') return true; // Handled explicitly with user-friendly guidance
  if (SUPPORTED_EXT_SET.has(ext)) return true;
  if (file.type === 'application/pdf') return true;
  if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return true;
  if (file.type.startsWith('text/')) return true;
  return false;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractPdfText(file: File): Promise<{ text: string; pageCount: number }> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });

  try {
    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    const pages: string[] = [];
    for (let i = 1; i <= pageCount; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const parts: string[] = [];
      for (const item of textContent.items) {
        if ('str' in item && typeof item.str === 'string') {
          parts.push(item.str);
          if ('hasEOL' in item && item.hasEOL) {
            parts.push('\n');
          } else {
            parts.push(' ');
          }
        }
      }
      const pageText = parts.join('').replace(/[ \t]+\n/g, '\n').trim();
      if (pageText) {
        pages.push(`[第 ${i} 页]\n${pageText}`);
      }
    }

    const combined = normalizeExtractedText(pages.join('\n\n'));
    if (!combined) {
      throw new Error(`「${file.name}」未提取到可选中文本，可能是纯扫描图片 PDF（可截图后使用视觉模型识图）`);
    }
    return { text: combined, pageCount };
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocxText(file: File): Promise<string> {
  const mammothModule = await import('mammoth');
  const mammothApi = (mammothModule as any).default || mammothModule;
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammothApi.extractRawText({ arrayBuffer });
  const text = normalizeExtractedText(String(result?.value || ''));
  if (!text) {
    throw new Error(`「${file.name}」未提取到正文内容`);
  }
  return text;
}

export async function parseDocumentFile(file: File, maxChars = 120000): Promise<ParsedDocumentAttachment> {
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new Error(`「${file.name}」超过 20MB 大小限制`);
  }

  const ext = getFileExtension(file.name) || 'txt';
  if (ext === 'doc') {
    throw new Error('暂不支持旧版 .doc 格式，请另存为 .docx 或 PDF 后上传');
  }

  if (!isSupportedDocumentFile(file)) {
    throw new Error(`暂不支持解析「${file.name}」，支持 PDF、Word (.docx)、Markdown、TXT、CSV、JSON 与常见代码文件`);
  }

  let rawText = '';
  let pageCount: number | undefined;

  if (ext === 'pdf' || file.type === 'application/pdf') {
    const parsed = await extractPdfText(file);
    rawText = parsed.text;
    pageCount = parsed.pageCount;
  } else if (
    ext === 'docx' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    rawText = await extractDocxText(file);
  } else {
    rawText = normalizeExtractedText(await file.text());
    if (!rawText) {
      throw new Error(`「${file.name}」内容为空`);
    }
  }

  const charCount = rawText.length;
  const truncated = charCount > maxChars;
  const content = truncated
    ? `${rawText.slice(0, maxChars)}\n\n[注：原文共 ${charCount} 字，已自动截断保留前 ${maxChars} 字]`
    : rawText;

  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    ext: ext.toUpperCase(),
    size: file.size,
    charCount,
    pageCount,
    truncated,
    content,
  };
}

export function buildDocumentContextBlock(docs: ParsedDocumentAttachment[]): string {
  if (!docs || docs.length === 0) return '';
  const blocks = docs.map((doc, idx) => {
    const metaParts = [`类型: ${doc.ext}`, `大小: ${formatFileSize(doc.size)}`, `字数: ${doc.charCount}`];
    if (doc.pageCount) metaParts.push(`页数: ${doc.pageCount}`);
    if (doc.truncated) metaParts.push('状态: 已按上下文上限截断');
    return `--- 文档 ${idx + 1}: ${doc.name} (${metaParts.join(' | ')}) ---\n${doc.content}`;
  });
  return `<attached_documents>\n以下是用户上传的本地文档内容（已在浏览器本地解析），请结合这些内容回答用户的问题：\n\n${blocks.join('\n\n')}\n</attached_documents>`;
}
