import { ElMessage } from 'element-plus';
import { formatMarkdown } from '@/utils/markdown';

export type GeneratedDocumentFormat = 'pdf' | 'docx' | 'md' | 'txt' | 'csv' | 'html';

export interface GeneratedDocumentArtifact {
  id: string;
  title: string;
  filename: string;
  format: GeneratedDocumentFormat;
  content: string;
  charCount: number;
  createdAt: number;
}

export function buildDocumentFilename(title: string, format: GeneratedDocumentFormat): string {
  const sanitized = (title || 'magicforge-document')
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .slice(0, 64)
    .trim();
  const base = sanitized || 'magicforge-document';
  const ext = `.${format}`;
  return base.toLowerCase().endsWith(ext) ? base : `${base}${ext}`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPrintableHtml(doc: GeneratedDocumentArtifact, autoPrint: boolean): string {
  const bodyHtml = formatMarkdown(doc.content);
  const safeTitle = escapeHtml(doc.title || doc.filename);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    @page { size: A4; margin: 20mm 18mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 24px;
      color: #1e293b;
      background: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif;
      font-size: 14px;
      line-height: 1.85;
    }
    article {
      max-width: 780px;
      margin: 0 auto;
      padding: 40px 44px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }
    h1 { font-size: 24px; line-height: 1.35; margin: 0 0 18px; color: #0f172a; }
    h2 { font-size: 18px; line-height: 1.4; margin: 24px 0 10px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    h3 { font-size: 15px; line-height: 1.45; margin: 18px 0 8px; color: #1e293b; }
    p { margin: 0 0 12px; }
    ul, ol { margin: 0 0 14px 22px; padding: 0; }
    li { margin-bottom: 4px; }
    blockquote { margin: 12px 0; padding: 8px 14px; border-left: 3px solid #cbd5e1; color: #475569; background: #f8fafc; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; color: #0f172a; }
    pre { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; overflow-x: auto; font-size: 12.5px; line-height: 1.6; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.92em; background: #f1f5f9; padding: 1px 4px; border-radius: 4px; }
    pre code { background: transparent; padding: 0; }
    .code-block-header { display: none; }
    @media print {
      body { background: #ffffff; padding: 0; }
      article { max-width: none; margin: 0; padding: 0; border: 0; border-radius: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <article>
    ${doc.content.trim().startsWith('# ') ? '' : `<h1>${safeTitle}</h1>`}
    ${bodyHtml}
  </article>
  ${autoPrint ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},120);});</script>' : ''}
</body>
</html>`;
}

function parseInlineRuns(
  text: string,
  TextRunCtor: typeof import('docx').TextRun,
  baseSize = 22,
) {
  const runs: InstanceType<typeof import('docx').TextRun>[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push(new TextRunCtor({ text: text.slice(lastIndex, match.index), size: baseSize }));
    }
    const seg = match[0];
    if (seg.startsWith('**') && seg.endsWith('**')) {
      runs.push(new TextRunCtor({ text: seg.slice(2, -2), bold: true, size: baseSize }));
    } else if (seg.startsWith('*') && seg.endsWith('*')) {
      runs.push(new TextRunCtor({ text: seg.slice(1, -1), italics: true, size: baseSize }));
    } else if (seg.startsWith('`') && seg.endsWith('`')) {
      runs.push(new TextRunCtor({ text: seg.slice(1, -1), font: 'Consolas', size: baseSize - 2 }));
    }
    lastIndex = match.index + seg.length;
  }

  if (lastIndex < text.length) {
    runs.push(new TextRunCtor({ text: text.slice(lastIndex), size: baseSize }));
  }

  if (runs.length === 0) {
    runs.push(new TextRunCtor({ text: '', size: baseSize }));
  }
  return runs;
}

function isTableSeparatorLine(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

async function buildDocxBlob(doc: GeneratedDocumentArtifact): Promise<Blob> {
  const docx = await import('docx');
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
    ShadingType,
  } = docx;

  const children: Array<InstanceType<typeof Paragraph> | InstanceType<typeof Table>> = [];
  const lines = doc.content.replace(/\r\n/g, '\n').split('\n');
  const firstNonEmpty = lines.find((l) => l.trim().length > 0) || '';
  if (!firstNonEmpty.trim().startsWith('# ')) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 80, after: 200 },
        children: [new TextRun({ text: doc.title || doc.filename, bold: true, size: 36 })],
      }),
    );
  }

  const borderDef = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (/^```/.test(trimmed)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) {
      children.push(
        new Paragraph({
          spacing: { after: 60, line: 280 },
          shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
          children: [new TextRun({ text: rawLine, font: 'Consolas', size: 19, color: '1E293B' })],
        }),
      );
      continue;
    }

    if (!trimmed) {
      continue;
    }

    // Markdown table block
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headerCells = splitTableRow(trimmed);
      const dataRows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().includes('|')) {
        dataRows.push(splitTableRow(lines[j]));
        j += 1;
      }

      const tableRows = [
        new TableRow({
          tableHeader: true,
          children: headerCells.map(
            (cellText) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
                borders: { top: borderDef, bottom: borderDef, left: borderDef, right: borderDef },
                children: [
                  new Paragraph({
                    spacing: { before: 60, after: 60 },
                    children: [new TextRun({ text: cellText, bold: true, size: 20, color: '0F172A' })],
                  }),
                ],
              }),
          ),
        }),
        ...dataRows.map(
          (rowCells) =>
            new TableRow({
              children: headerCells.map(
                (_, colIdx) =>
                  new TableCell({
                    borders: { top: borderDef, bottom: borderDef, left: borderDef, right: borderDef },
                    children: [
                      new Paragraph({
                        spacing: { before: 50, after: 50 },
                        children: parseInlineRuns(rowCells[colIdx] || '', TextRun, 20),
                      }),
                    ],
                  }),
              ),
            }),
        ),
      ];

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows,
        }),
      );
      children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      i = j - 1;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      children.push(
        new Paragraph({
          heading:
            level === 1
              ? HeadingLevel.HEADING_1
              : level === 2
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_3,
          spacing: { before: level === 1 ? 160 : 140, after: 120 },
          children: [
            new TextRun({
              text,
              bold: true,
              size: level === 1 ? 34 : level === 2 ? 28 : 24,
              color: '0F172A',
            }),
          ],
        }),
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      children.push(new Paragraph({ spacing: { before: 80, after: 120 }, children: [] }));
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      children.push(
        new Paragraph({
          indent: { left: 420 },
          spacing: { after: 100, line: 340 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'CBD5E1', space: 8 } },
          children: parseInlineRuns(trimmed.slice(2), TextRun, 21),
        }),
      );
      continue;
    }

    // Unordered list item
    const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      children.push(
        new Paragraph({
          indent: { left: 360, hanging: 180 },
          spacing: { after: 80, line: 340 },
          children: [
            new TextRun({ text: '•  ', size: 22 }),
            ...parseInlineRuns(bulletMatch[1], TextRun, 22),
          ],
        }),
      );
      continue;
    }

    // Ordered list item
    const orderedMatch = /^(\d+\.\s+)(.+)$/.exec(trimmed);
    if (orderedMatch) {
      children.push(
        new Paragraph({
          indent: { left: 360, hanging: 240 },
          spacing: { after: 80, line: 340 },
          children: [
            new TextRun({ text: orderedMatch[1], bold: true, size: 22 }),
            ...parseInlineRuns(orderedMatch[2], TextRun, 22),
          ],
        }),
      );
      continue;
    }

    // Regular paragraph
    children.push(
      new Paragraph({
        spacing: { after: 140, line: 360 },
        children: parseInlineRuns(trimmed, TextRun, 22),
      }),
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(wordDoc);
}

export async function downloadGeneratedDocument(doc: GeneratedDocumentArtifact): Promise<void> {
  if (doc.format === 'pdf') {
    exportDocumentAsPdf(doc);
    return;
  }

  if (doc.format === 'docx') {
    const blob = await buildDocxBlob(doc);
    triggerBlobDownload(blob, doc.filename);
    return;
  }

  if (doc.format === 'csv') {
    const blob = new Blob([`\uFEFF${doc.content}`], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, doc.filename);
    return;
  }

  if (doc.format === 'html') {
    const html = buildPrintableHtml(doc, false);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, doc.filename);
    return;
  }

  if (doc.format === 'md') {
    const blob = new Blob([doc.content], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, doc.filename);
    return;
  }

  const blob = new Blob([doc.content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, doc.filename);
}

export function exportDocumentAsPdf(doc: GeneratedDocumentArtifact): void {
  const win = window.open('', '_blank', 'width=920,height=720');
  if (!win) {
    ElMessage.warning('浏览器拦截了打印窗口，请允许弹窗后重试');
    return;
  }
  const html = buildPrintableHtml(doc, true);
  win.document.open();
  win.document.write(html);
  win.document.close();
}
