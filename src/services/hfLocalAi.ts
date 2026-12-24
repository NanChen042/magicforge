export interface HfProgressInfo {
  status: string;
  progress?: number;
  file?: string;
  message: string;
}

const HF_MIRROR_STORAGE_KEY = 'magicforge_hf_mirror';

export function getHfMirrorHost(): string {
  try {
    return localStorage.getItem(HF_MIRROR_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setHfMirrorHost(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(HF_MIRROR_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(HF_MIRROR_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

interface PendingJob {
  resolve: (data: any) => void;
  reject: (err: Error) => void;
  onProgress?: (p: HfProgressInfo) => void;
}

let workerInstance: Worker | null = null;
let jobSeq = 1;
const pendingJobs = new Map<number, PendingJob>();

function getWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL('../workers/hfLocalAi.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerInstance.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || typeof msg.id !== 'number') return;
      const job = pendingJobs.get(msg.id);
      if (!job) return;

      if (msg.kind === 'progress') {
        job.onProgress?.({
          status: msg.status || 'progress',
          progress: typeof msg.progress === 'number' ? msg.progress : undefined,
          file: msg.file,
          message: msg.message || '正在处理…',
        });
        return;
      }

      pendingJobs.delete(msg.id);
      if (msg.kind === 'result') {
        job.resolve(msg.data);
      } else {
        job.reject(new Error(msg.error || '本地 AI 推理失败'));
      }
    };
    workerInstance.onerror = (event) => {
      const err = new Error(event.message || '本地 AI Worker 加载异常');
      for (const [, job] of pendingJobs) {
        job.reject(err);
      }
      pendingJobs.clear();
      workerInstance?.terminate();
      workerInstance = null;
    };
  }
  return workerInstance;
}

function callWorker<T>(
  type: 'embed' | 'remove-bg' | 'transcribe',
  payload: any,
  onProgress?: (p: HfProgressInfo) => void,
  transfer?: Transferable[],
): Promise<T> {
  const worker = getWorker();
  const id = jobSeq++;
  const mirrorHost = getHfMirrorHost();

  return new Promise<T>((resolve, reject) => {
    pendingJobs.set(id, { resolve, reject, onProgress });
    if (transfer && transfer.length > 0) {
      worker.postMessage({ id, type, mirrorHost, payload }, transfer);
    } else {
      worker.postMessage({ id, type, mirrorHost, payload });
    }
  });
}

export async function embedTextsLocal(
  texts: string[],
  onProgress?: (p: HfProgressInfo) => void,
): Promise<number[][]> {
  if (!texts.length) return [];
  const res = await callWorker<{ vectors: number[][] }>('embed', { texts }, onProgress);
  return res.vectors || [];
}

async function fetchImageBlob(imageUrl: string): Promise<Blob> {
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error(`无法读取图片数据 (HTTP ${res.status})`);
  }
  return await res.blob();
}

function loadHtmlImage(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片解码失败，可能受跨域策略限制'));
    img.src = src;
  });
}

export async function removeImageBackgroundLocal(
  imageUrl: string,
  onProgress?: (p: HfProgressInfo) => void,
): Promise<string> {
  if (!imageUrl) {
    throw new Error('缺少图片地址');
  }

  onProgress?.({ status: 'loading', message: '准备图片数据…' });
  let sourceBlob: Blob;
  let objectUrl = '';

  try {
    sourceBlob = await fetchImageBlob(imageUrl);
    objectUrl = URL.createObjectURL(sourceBlob);
  } catch {
    throw new Error('无法读取该图片进行本地抠图（跨域限制或链接失效），请先下载后拖入画布重试');
  }

  try {
    const workerRes = await callWorker<{
      maskData: Uint8Array;
      width: number;
      height: number;
      modelId?: string;
    }>('remove-bg', { blob: sourceBlob }, onProgress);

    onProgress?.({ status: 'compositing', message: '正在合成透明 PNG…' });

    const img = await loadHtmlImage(objectUrl, imageUrl.startsWith('data:') ? undefined : 'anonymous');
    const canvas = document.createElement('canvas');
    canvas.width = workerRes.width || img.naturalWidth;
    canvas.height = workerRes.height || img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('当前浏览器不支持 Canvas 2D 渲染');
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imgData.data;
    const mask = workerRes.maskData;
    const pixelCount = Math.min(mask.length, Math.floor(pixels.length / 4));
    for (let i = 0; i < pixelCount; i += 1) {
      pixels[i * 4 + 3] = mask[i];
    }
    ctx.putImageData(imgData, 0, 0);

    return canvas.toDataURL('image/png');
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function transcribeAudioLocal(
  audioBlob: Blob,
  options?: {
    language?: string;
    onProgress?: (p: HfProgressInfo) => void;
  },
): Promise<{ text: string }> {
  const onProgress = options?.onProgress;
  onProgress?.({ status: 'decoding', message: '正在解码音频采样…' });

  const arrayBuffer = await audioBlob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('当前浏览器不支持 Web Audio 解码');
  }

  let audioCtx: AudioContext | null = null;
  let mono: Float32Array;
  try {
    audioCtx = new AudioCtx({ sampleRate: 16000 });
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const len = decoded.length;
    const channels = decoded.numberOfChannels;
    if (channels <= 1) {
      mono = new Float32Array(decoded.getChannelData(0));
    } else {
      mono = new Float32Array(len);
      for (let c = 0; c < channels; c += 1) {
        const chData = decoded.getChannelData(c);
        for (let i = 0; i < len; i += 1) {
          mono[i] += chData[i] / channels;
        }
      }
    }
  } finally {
    if (audioCtx) {
      await audioCtx.close().catch(() => {});
    }
  }

  const res = await callWorker<{ text: string }>(
    'transcribe',
    { audio: mono, language: options?.language || 'chinese' },
    onProgress,
    [mono.buffer],
  );
  return { text: (res.text || '').trim() };
}
