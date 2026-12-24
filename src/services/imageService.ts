import { aiGateway } from '@/core/ai/gateway'
import { normalizeImageSizeForModel } from '@/constants/imageGeneratorConfig'
import { persistGeneratedImageUrl } from '@/utils/imagePersistence'

export enum ImageSize {
  Square = '1024x1024',
  Portrait = '960x1280',
  Small = '1024x768',
  Medium = '720x1280',
  Wide = '1536x1024',
  Widescreen = '2048x1152'
}

export interface ImageGenerationParams {
  model: string;
  prompt: string;
  negative_prompt?: string;
  image_size: ImageSize | string;
  batch_size: number;
  num_inference_steps: number;
  guidance_scale?: number;
  seed?: number;
  image?: string;
  images?: Array<{ url: string }>;
}

export interface ImageGenerationResponse {
  images: Array<{ url: string }>;
  seed: number;
  timings?: { total_time: number };
}

export interface ImageGenerationRequest {
  model: string;
  prompt: string;
  image_size: string;
  batch_size: number;
  num_inference_steps: number;
  guidance_scale?: number;
  negative_prompt?: string;
  seed?: number;
  image?: string;
  images?: Array<{ url: string }>;
}

class ImageGenerationService {
  async generateImage(params: ImageGenerationParams): Promise<ImageGenerationResponse> {
    const normalizedSize = normalizeImageSizeForModel(params.model, params.image_size);
    const refImages = params.images?.length
      ? params.images
      : (params.image ? [{ url: params.image }] : undefined);
    const requestBody: ImageGenerationRequest = {
      model: params.model,
      prompt: params.prompt,
      image_size: normalizedSize,
      batch_size: params.batch_size,
      num_inference_steps: params.num_inference_steps,
      ...(params.negative_prompt ? { negative_prompt: params.negative_prompt } : {}),
      ...(typeof params.seed === 'number' && Number.isFinite(params.seed) ? { seed: params.seed } : {}),
      ...(refImages ? { images: refImages } : {})
    };

    let res: ImageGenerationResponse;
    try {
      res = await aiGateway.generateImage<ImageGenerationResponse>(requestBody);
    } catch (err) {
      const msg = String((err as Error)?.message || '').toLowerCase();
      if (refImages && (msg.includes('400') || msg.includes('422') || msg.includes('images'))) {
        const { images: _drop, ...fallbackBody } = requestBody;
        res = await aiGateway.generateImage<ImageGenerationResponse>(fallbackBody);
      } else {
        throw err;
      }
    }
    if (Array.isArray(res?.images) && res.images.length > 0) {
      const persisted = await Promise.all(
        res.images.map(async (img) => ({
          ...img,
          url: await persistGeneratedImageUrl(img.url),
        })),
      );
      return { ...res, images: persisted };
    }
    return res;
  }

  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
    });
  }
}

export const imageService = new ImageGenerationService();
