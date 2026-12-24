type WorkerTaskType = 'embed' | 'remove-bg' | 'transcribe';

interface WorkerRequest {
  id: number;
  type: WorkerTaskType;
  mirrorHost?: string;
  payload: any;
}

interface ProgressPayload {
  id: number;
  kind: 'progress';
  status: string;
  file?: string;
  progress?: number;
  message: string;
}

let transformersMod: any = null;
let configuredMirror = '';

let embedderPromise: Promise<any> | null = null;
let bgRemoverPromise: Promise<{ model: any; processor: any; modelId: string }> | null = null;
let transcriberPromise: Promise<any> | null = null;

function hasWebGpu(): boolean {
  return typeof self !== 'undefined' && typeof (self as any).navigator !== 'undefined' && 'gpu' in (self as any).navigator;
}

async function getTransformers(mirrorHost?: string) {
  if (!transformersMod) {
    transformersMod = await import('@huggingface/transformers');
  }
  const { env } = transformersMod;
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  const trimmedMirror = (mirrorHost || '').trim();
  const desiredHost = trimmedMirror
    ? (trimmedMirror.endsWith('/') ? trimmedMirror : `${trimmedMirror}/`)
    : 'https://huggingface.co/';
  if (desiredHost !== configuredMirror) {
    env.remoteHost = desiredHost;
    configuredMirror = desiredHost;
  }
  return transformersMod;
}

function makeProgressCallback(id: number, label: string) {
  let lastEmitAt = 0;
  return (info: any) => {
    const now = Date.now();
    const status = String(info?.status || '');
    const pct = typeof info?.progress === 'number'
      ? Math.max(0, Math.min(100, Math.round(info.progress)))
      : undefined;
    if (status === 'progress' && pct !== undefined && pct < 100 && now - lastEmitAt < 120) {
      return;
    }
    lastEmitAt = now;
    const file = typeof info?.file === 'string' ? info.file : undefined;
    let message = `${label}…`;
    if (status === 'initiate' || status === 'download') {
      message = `正在下载 ${label}${file ? ` (${file.split('/').pop()})` : ''}…`;
    } else if (status === 'progress') {
      message = `正在加载 ${label}${pct !== undefined ? ` ${pct}%` : '…'}`;
    } else if (status === 'done') {
      message = `${label}文件已缓存`;
    } else if (status === 'ready') {
      message = `${label}已就绪`;
    }
    const msg: ProgressPayload = {
      id,
      kind: 'progress',
      status,
      file,
      progress: pct,
      message,
    };
    (self as any).postMessage(msg);
  };
}

async function getEmbedder(id: number, mirrorHost?: string) {
  if (!embedderPromise) {
    embedderPromise = (async () => {
      const { pipeline } = await getTransformers(mirrorHost);
      const progress_callback = makeProgressCallback(id, '本地向量模型 (bge-small-zh)');
      if (hasWebGpu()) {
        try {
          return await pipeline('feature-extraction', 'Xenova/bge-small-zh-v1.5', {
            dtype: 'q8',
            device: 'webgpu',
            progress_callback,
          });
        } catch {
          // Fall back to WASM when WebGPU backend fails
        }
      }
      return await pipeline('feature-extraction', 'Xenova/bge-small-zh-v1.5', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback,
      });
    })().catch((err) => {
      embedderPromise = null;
      throw err;
    });
  }
  return embedderPromise;
}

async function getBgRemover(id: number, mirrorHost?: string) {
  if (!bgRemoverPromise) {
    bgRemoverPromise = (async () => {
      const { AutoModel, AutoProcessor } = await getTransformers(mirrorHost);
      const progress_callback = makeProgressCallback(id, '本地抠图模型');
      const devices: Array<'webgpu' | 'wasm'> = hasWebGpu() ? ['webgpu', 'wasm'] : ['wasm'];

      // Try RMBG-1.4 first (sharpest edges for products & portraits)
      for (const device of devices) {
        try {
          const model = await AutoModel.from_pretrained('briaai/RMBG-1.4', {
            config: { model_type: 'custom' } as any,
            device,
            progress_callback,
          });
          const processor = await AutoProcessor.from_pretrained('briaai/RMBG-1.4', {
            config: {
              do_normalize: true,
              do_pad: false,
              do_rescale: true,
              do_resize: true,
              image_mean: [0.5, 0.5, 0.5],
              feature_extractor_type: 'ImageFeatureExtractor',
              image_std: [1, 1, 1],
              resample: 2,
              rescale_factor: 0.00392156862745098,
              size: { width: 1024, height: 1024 },
            } as any,
          });
          return { model, processor, modelId: 'briaai/RMBG-1.4' };
        } catch {
          // Try next device or fallback model
        }
      }

      // Fallback: Xenova/modnet (Apache-2.0, lightweight)
      for (const device of devices) {
        try {
          const model = await AutoModel.from_pretrained('Xenova/modnet', {
            dtype: 'q8',
            device,
            progress_callback,
          });
          const processor = await AutoProcessor.from_pretrained('Xenova/modnet');
          return { model, processor, modelId: 'Xenova/modnet' };
        } catch {
          // Try next device
        }
      }

      throw new Error('未能加载本地抠图模型，请检查网络连接（Hugging Face）后重试');
    })().catch((err) => {
      bgRemoverPromise = null;
      throw err;
    });
  }
  return bgRemoverPromise;
}

async function getTranscriber(id: number, mirrorHost?: string) {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const { pipeline } = await getTransformers(mirrorHost);
      const progress_callback = makeProgressCallback(id, '本地语音识别模型 (Whisper)');
      if (hasWebGpu()) {
        try {
          return await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
            dtype: 'q8',
            device: 'webgpu',
            progress_callback,
          });
        } catch {
          // Fall back to WASM
        }
      }
      return await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback,
      });
    })().catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }
  return transcriberPromise;
}

async function handleEmbed(req: WorkerRequest) {
  const texts: string[] = Array.isArray(req.payload?.texts) ? req.payload.texts : [];
  if (texts.length === 0) return { vectors: [] };
  const extractor = await getEmbedder(req.id, req.mirrorHost);
  (self as any).postMessage({
    id: req.id,
    kind: 'progress',
    status: 'running',
    message: `正在计算 ${texts.length} 段文本向量…`,
  } satisfies ProgressPayload);

  const output = await extractor(texts, { pooling: 'cls', normalize: true });
  const vectors: number[][] = output.tolist();
  return { vectors };
}

async function handleRemoveBg(req: WorkerRequest) {
  const blob: Blob = req.payload?.blob;
  if (!(blob instanceof Blob)) {
    throw new Error('无效的图像数据');
  }
  const { RawImage } = await getTransformers(req.mirrorHost);
  const { model, processor, modelId } = await getBgRemover(req.id, req.mirrorHost);

  (self as any).postMessage({
    id: req.id,
    kind: 'progress',
    status: 'running',
    message: `正在抠图推理（${modelId === 'briaai/RMBG-1.4' ? 'RMBG-1.4' : 'MODNet'}）…`,
  } satisfies ProgressPayload);

  const image = await RawImage.fromBlob(blob);
  const { pixel_values } = await processor(image);
  const result = await model({ input: pixel_values });
  const outTensor =
    result?.output ?? result?.logits ?? result?.matte ?? Object.values(result || {})[0];
  if (!outTensor) {
    throw new Error('抠图模型未返回有效遮罩张量');
  }
  const maskRaw = await RawImage.fromTensor(outTensor[0].mul(255).to('uint8')).resize(
    image.width,
    image.height,
  );
  const srcData: Uint8Array | Uint8ClampedArray = maskRaw.data;
  const channels = maskRaw.channels || 1;
  const totalPixels = image.width * image.height;
  const maskData = new Uint8Array(totalPixels);
  for (let i = 0; i < totalPixels; i += 1) {
    maskData[i] = srcData[i * channels] ?? 255;
  }

  return {
    data: { maskData, width: image.width, height: image.height, modelId },
    transfer: [maskData.buffer] as Transferable[],
  };
}

async function handleTranscribe(req: WorkerRequest) {
  const audio: Float32Array = req.payload?.audio;
  if (!(audio instanceof Float32Array) || audio.length === 0) {
    throw new Error('无效的音频采样数据');
  }
  const transcriber = await getTranscriber(req.id, req.mirrorHost);

  (self as any).postMessage({
    id: req.id,
    kind: 'progress',
    status: 'running',
    message: '正在离线转写语音…',
  } satisfies ProgressPayload);

  const rawLang = typeof req.payload?.language === 'string' ? req.payload.language.trim() : '';
  const options: Record<string, any> = {
    task: 'transcribe',
    chunk_length_s: 30,
    stride_length_s: 5,
  };
  if (rawLang && rawLang !== 'auto') {
    options.language = rawLang;
  }
  const out = await transcriber(audio, options);
  const text = typeof out?.text === 'string' ? out.text : Array.isArray(out) ? out.map((x: any) => x?.text || '').join(' ') : '';
  return { text: text.trim() };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  if (!req || typeof req.id !== 'number') return;

  try {
    if (req.type === 'embed') {
      const data = await handleEmbed(req);
      (self as any).postMessage({ id: req.id, kind: 'result', data });
    } else if (req.type === 'remove-bg') {
      const { data, transfer } = await handleRemoveBg(req);
      (self as any).postMessage({ id: req.id, kind: 'result', data }, transfer);
    } else if (req.type === 'transcribe') {
      const data = await handleTranscribe(req);
      (self as any).postMessage({ id: req.id, kind: 'result', data });
    } else {
      throw new Error(`未知本地 AI 任务类型: ${req.type}`);
    }
  } catch (err) {
    (self as any).postMessage({
      id: req.id,
      kind: 'error',
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
