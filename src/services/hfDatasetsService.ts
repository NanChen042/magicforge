export interface HfPromptRow {
  rowIdx: number;
  act: string;
  prompt: string;
}

export interface HfPromptsResult {
  rows: HfPromptRow[];
  total: number;
  dataset: string;
  license: string;
  fromCache?: boolean;
  localFiltered?: boolean;
}

const DATASET_NAME = 'fka/prompts.chat';
const DATASET_LICENSE = 'CC0';
const VIEWER_BASE = 'https://datasets-server.huggingface.co';
const RAW_CSV_URL = `https://huggingface.co/datasets/${DATASET_NAME}/resolve/main/prompts.csv`;
const CACHE_PREFIX = 'magicforge_hf_prompts_v2_';

let resolvedSplit: { config: string; split: string } = { config: 'default', split: 'train' };
let rawCsvRowsCache: HfPromptRow[] | null = null;
const memoryCache = new Map<string, HfPromptsResult>();

function readSessionCache(key: string): HfPromptsResult | null {
  if (memoryCache.has(key)) return memoryCache.get(key)!;
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HfPromptsResult;
    if (Array.isArray(parsed?.rows)) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeSessionCache(key: string, data: HfPromptsResult): void {
  memoryCache.set(key, data);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

async function discoverSplit(): Promise<{ config: string; split: string } | null> {
  try {
    const res = await fetch(`${VIEWER_BASE}/splits?dataset=${encodeURIComponent(DATASET_NAME)}`);
    if (res.ok) {
      const data = await res.json();
      const first = Array.isArray(data?.splits) ? data.splits[0] : null;
      if (first?.config && first?.split) {
        resolvedSplit = { config: first.config, split: first.split };
        return resolvedSplit;
      }
    }
  } catch {
    // Fall through
  }
  return null;
}

function normalizeRows(rawRows: any[]): HfPromptRow[] {
  const result: HfPromptRow[] = [];
  for (const entry of rawRows || []) {
    const row = entry?.row;
    const act = String(row?.act || row?.title || '未命名角色').trim();
    const prompt = String(row?.prompt || row?.content || '').trim();
    if (!prompt) continue;
    result.push({
      rowIdx: typeof entry?.row_idx === 'number' ? entry.row_idx : result.length,
      act,
      prompt,
    });
  }
  return result;
}

/**
 * Minimal RFC-4180 CSV parser handling quoted fields, escaped quotes (""), and multiline values.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (csvText[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

async function fetchPromptsFromRawCsv(options: {
  offset: number;
  length: number;
  query: string;
  forceRefresh?: boolean;
}): Promise<HfPromptsResult> {
  if (!rawCsvRowsCache || options.forceRefresh) {
    const res = await fetch(RAW_CSV_URL);
    if (!res.ok) {
      throw new Error(`无法连接 Hugging Face 数据集文件 (HTTP ${res.status})`);
    }
    const text = await res.text();
    const matrix = parseCsvRows(text);
    if (matrix.length < 2) {
      throw new Error('数据集文件为空或格式异常');
    }
    const header = matrix[0].map((h) => h.trim().toLowerCase());
    const actIdx = header.indexOf('act') >= 0 ? header.indexOf('act') : 0;
    const promptIdx = header.indexOf('prompt') >= 0 ? header.indexOf('prompt') : 1;

    const parsed: HfPromptRow[] = [];
    for (let i = 1; i < matrix.length; i += 1) {
      const cols = matrix[i];
      const act = (cols[actIdx] || '').trim();
      const prompt = (cols[promptIdx] || '').trim();
      if (!prompt) continue;
      parsed.push({ rowIdx: parsed.length, act: act || '未命名角色', prompt });
    }
    rawCsvRowsCache = parsed;
  }

  const lower = options.query.toLowerCase();
  const filtered = lower
    ? rawCsvRowsCache.filter(
        (r) => r.act.toLowerCase().includes(lower) || r.prompt.toLowerCase().includes(lower),
      )
    : rawCsvRowsCache;
  const sliced = filtered.slice(options.offset, options.offset + options.length);

  return {
    rows: sliced,
    total: filtered.length,
    dataset: DATASET_NAME,
    license: DATASET_LICENSE,
    localFiltered: Boolean(lower),
  };
}

export async function fetchHfPrompts(options: {
  offset?: number;
  length?: number;
  query?: string;
  forceRefresh?: boolean;
} = {}): Promise<HfPromptsResult> {
  const offset = Math.max(0, options.offset ?? 0);
  const length = Math.max(1, Math.min(50, options.length ?? 24));
  const query = (options.query || '').trim();
  const cacheKey = `${query ? `q_${query.toLowerCase()}` : 'all'}_${offset}_${length}`;

  if (!options.forceRefresh) {
    const cached = readSessionCache(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  const requestEndpoint = async (endpoint: 'rows' | 'search', cfg: string, sp: string) => {
    const params = new URLSearchParams({
      dataset: DATASET_NAME,
      config: cfg,
      split: sp,
      offset: String(offset),
      length: String(length),
    });
    if (endpoint === 'search' && query) {
      params.set('query', query);
    }
    return fetch(`${VIEWER_BASE}/${endpoint}?${params.toString()}`);
  };

  try {
    let { config, split } = resolvedSplit;
    let res = await requestEndpoint(query ? 'search' : 'rows', config, split);

    // Only call /splits lazily when the default config/split returned 404/422
    if (res.status === 404 || res.status === 422) {
      const discovered = await discoverSplit();
      if (discovered) {
        config = discovered.config;
        split = discovered.split;
        res = await requestEndpoint(query ? 'search' : 'rows', config, split);
      }
    }

    // If /search isn't enabled for this split, fall through to full raw prompts.csv fallback
    if (res.ok) {
      const data = await res.json();
      const rows = normalizeRows(data?.rows || []);
      const total = typeof data?.num_rows_total === 'number' ? data.num_rows_total : rows.length;
      const result: HfPromptsResult = {
        rows,
        total,
        dataset: DATASET_NAME,
        license: DATASET_LICENSE,
      };
      writeSessionCache(cacheKey, result);
      return result;
    }
  } catch {
    // Fall back to raw prompts.csv below
  }

  // Fallback: fetch raw prompts.csv directly from Hugging Face dataset repo
  const csvResult = await fetchPromptsFromRawCsv({
    offset,
    length,
    query,
    forceRefresh: options.forceRefresh,
  });
  writeSessionCache(cacheKey, csvResult);
  return csvResult;
}
