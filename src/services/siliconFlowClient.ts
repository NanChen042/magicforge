export type SiliconFlowModelSubType =
  | 'chat'
  | 'text-to-image'
  | 'image-to-image'
  | 'speech-to-text'
  | 'text-to-video';

export interface SiliconFlowUserInfo {
  id?: string;
  name?: string;
  email?: string;
  balance: string;
  chargeBalance: string;
  totalBalance: string;
  status?: string;
}

export interface SiliconFlowModel {
  id: string;
  name?: string;
  object?: string;
  owned_by?: string;
}

export function isImageModel(modelId: string) {
  return /(image|kolors|flux|stable-diffusion|wanx|z-image|playground)/i.test(modelId);
}

export const DEFAULT_FREE_IMAGE_MODEL = 'Kwai-Kolors/Kolors';

export function isTextToImageModel(modelId: string) {
  return isImageModel(modelId) && !/(-edit\b|edit-|inpaint|controlnet|upscale|i2v|t2v|video)/i.test(modelId);
}

export function pickPreferredImageModel(models: SiliconFlowModel[]): string {
  const t2i = models.filter((m) => isTextToImageModel(m.id));
  if (t2i.length === 0) {
    return models.find((m) => isImageModel(m.id))?.id || '';
  }
  const rank = (id: string) => {
    const lower = id.toLowerCase();
    if (lower === 'kwai-kolors/kolors') return 0;
    const isPro = /^pro\//i.test(id);
    if (!isPro && /kolors/i.test(id)) return 1;
    if (!isPro && /flux\.1-schnell/i.test(id)) return 2;
    if (!isPro && /(schnell|turbo)/i.test(id)) return 3;
    if (!isPro) return 4;
    if (isPro && /(kolors|schnell|turbo)/i.test(id)) return 5;
    return 6;
  };
  const sorted = [...t2i].sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));
  return sorted[0]?.id || '';
}

export function isAudioModel(modelId: string) {
  return /(audio|cosyvoice|moss-ttsd|speech|sensevoice|telespeech|whisper)/i.test(modelId);
}

export interface SiliconFlowConnection {
  apiUrl: string;
  apiKey: string;
}

export interface SpeechRequest {
  model: string;
  input: string;
  voice: string;
  response_format?: 'mp3' | 'wav' | 'pcm' | 'opus' | string;
  sample_rate?: number;
  speed?: number;
  gain?: number;
}

function normalizeBaseUrl(url: string) {
  const cleanUrl = url.trim().replace(/\/$/, '');
  if (!cleanUrl) return 'https://api.siliconflow.cn/v1';

  // Older screens allowed a full endpoint; resource paths must be built from the API root.
  return cleanUrl.replace(/\/(chat\/completions|images\/generations|audio\/(speech|transcriptions)|models)$/i, '');
}

async function readError(response: Response) {
  const text = await response.text();
  if (!text) return `API 请求失败: ${response.status} ${response.statusText}`;

  try {
    const data = JSON.parse(text) as any;
    if (data.error?.message) return data.error.message;
    if (data.message) return data.message;
    if (data.detail) return typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    return `API 错误 (${response.status}): ${JSON.stringify(data)}`;
  } catch {
    return `API 错误 (${response.status}): ${text}`;
  }
}

/**
 * 确保根据 SiliconFlow 规则组装正确的 voice 标识
 * 例如 FunAudioLLM/CosyVoice2-0.5B:alex 或 fnlp/MOSS-TTSD-v0.5:alex
 */
export function formatSiliconFlowVoice(model: string, voice: string): string {
  const targetVoice = voice || 'alex';
  // 如果已经包含冒号前缀，则保持
  if (targetVoice.includes(':')) return targetVoice;

  return `${model}:${targetVoice}`;
}

export class SiliconFlowClient {
  constructor(private readonly connection: SiliconFlowConnection) {}

  private async request(path: string, init: RequestInit = {}) {
    if (!this.connection.apiKey.trim()) {
      throw new Error('请先在配置或聊天设置中填入有效的 SiliconFlow API Key');
    }

    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.connection.apiKey.trim()}`);

    const targetUrl = `${normalizeBaseUrl(this.connection.apiUrl)}${path}`;
    const response = await fetch(targetUrl, {
      ...init,
      headers
    });

    if (!response.ok) throw new Error(await readError(response));
    return response;
  }

  async listModels(subType?: SiliconFlowModelSubType): Promise<SiliconFlowModel[]> {
    const isSiliconFlow = normalizeBaseUrl(this.connection.apiUrl).toLowerCase().includes('siliconflow');
    if (subType && isSiliconFlow) {
      try {
        const filtered = await this.request(`/models?sub_type=${encodeURIComponent(subType)}`);
        const payload = await filtered.json() as { data?: SiliconFlowModel[] };
        if (Array.isArray(payload.data) && payload.data.length > 0) {
          return payload.data;
        }
      } catch {
        // fallback to plain /models
      }
    }
    const response = await this.request('/models');
    const payload = await response.json() as { data?: SiliconFlowModel[] };
    return Array.isArray(payload.data) ? payload.data : [];
  }

  async getUserInfo(): Promise<SiliconFlowUserInfo> {
    const response = await this.request('/user/info');
    const payload = await response.json() as { data?: Record<string, any> } & Record<string, any>;
    const d = payload?.data ?? payload ?? {};
    const fmt = (val: unknown) => {
      const n = Number(val);
      return Number.isFinite(n) ? n.toFixed(2) : String(val ?? '0.00');
    };
    return {
      id: d.id ? String(d.id) : undefined,
      name: d.name ? String(d.name) : undefined,
      email: d.email ? String(d.email) : undefined,
      balance: fmt(d.balance),
      chargeBalance: fmt(d.chargeBalance),
      totalBalance: fmt(d.totalBalance),
      status: d.status ? String(d.status) : undefined,
    };
  }

  async generateImage<T>(body: unknown, signal?: AbortSignal): Promise<T> {
    const response = await this.request('/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      ...(signal ? { signal } : {}),
    });
    return response.json() as Promise<T>;
  }

  async createSpeech(body: SpeechRequest): Promise<Blob> {
    const format = (body.response_format || 'mp3').toLowerCase();
    let sampleRate = body.sample_rate;
    if (format === 'opus') {
      sampleRate = 48000;
    } else if (format === 'mp3') {
      sampleRate = sampleRate === 44100 ? 44100 : 32000;
    } else {
      const allowedWav = [8000, 16000, 24000, 32000, 44100];
      sampleRate = typeof sampleRate === 'number' && allowedWav.includes(sampleRate) ? sampleRate : 44100;
    }

    const payload: SpeechRequest = {
      model: body.model,
      input: body.input,
      voice: formatSiliconFlowVoice(body.model, body.voice),
      response_format: format,
      speed: typeof body.speed === 'number' ? body.speed : 1,
      sample_rate: sampleRate,
      ...(typeof body.gain === 'number' ? { gain: Math.max(-10, Math.min(10, body.gain)) } : {}),
    };

    const response = await this.request('/audio/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return response.blob();
  }

  async transcribeAudio(file: File, model: string): Promise<{ text: string }> {
    const body = new FormData();
    body.append('file', file);
    body.append('model', model);
    const response = await this.request('/audio/transcriptions', { method: 'POST', body });
    return response.json() as Promise<{ text: string }>;
  }
}
