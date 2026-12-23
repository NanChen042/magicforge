import { ref, reactive, onMounted, watch } from "vue";
import { ElMessage } from "element-plus";
import { imageService, ImageSize, type ImageGenerationResponse } from "../services/imageService";
import { errorMessageMap, normalizeImageSizeForModel } from "../constants/imageGeneratorConfig";
import { useApiStore } from "@/stores/api";
import { DEFAULT_FREE_IMAGE_MODEL, isImageModel, pickPreferredImageModel, type SiliconFlowModel } from "@/services/siliconFlowClient";
import { aiGateway } from "@/core/ai/gateway";

export interface FormData {
  model: string;
  prompt: string;
  negative_prompt: string;
  image_size: ImageSize | string;
  batch_size: number;
  num_inference_steps: number;
  guidance_scale: number;
  seed: number | undefined;
  image: string | undefined;
}

export function useImageGenerator() {
  const apiStore = useApiStore();
  const imageModels = ref<SiliconFlowModel[]>([]);
  const modelLoadError = ref('');

  // 表单数据
  const formData = reactive<FormData>({
    model: '',
    prompt: "",
    negative_prompt: "",
    image_size: ImageSize.Square,
    batch_size: 1,
    num_inference_steps: 20,
    guidance_scale: 7.5,
    seed: undefined,
    image: undefined,
  });

  const loadImageModels = async () => {
    if (!apiStore.mediaApiKey.trim()) {
      imageModels.value = [];
      modelLoadError.value = '请先配置图像/语音媒体厂商 API Key';
      return;
    }

    try {
      const models = await aiGateway.listCloudModels({
        apiUrl: apiStore.mediaApiUrl,
        apiKey: apiStore.mediaApiKey,
        subType: 'text-to-image',
      });
      imageModels.value = models.filter((model) => isImageModel(model.id));
      let preferred = pickPreferredImageModel(imageModels.value);
      if (!preferred && apiStore.mediaApiUrl.toLowerCase().includes('siliconflow')) {
        preferred = DEFAULT_FREE_IMAGE_MODEL;
        imageModels.value = [
          { id: DEFAULT_FREE_IMAGE_MODEL, name: 'Kolors (免费)' },
          ...imageModels.value,
        ];
      }
      if (!imageModels.value.some((model) => model.id === formData.model)) {
        formData.model = preferred;
      }
      modelLoadError.value = imageModels.value.length ? '' : '当前 API Key 没有可用的图像模型';
    } catch (error) {
      imageModels.value = [];
      modelLoadError.value = error instanceof Error ? error.message : '无法获取图像模型列表';
    }
  };

  watch(() => [apiStore.mediaApiKey, apiStore.mediaApiUrl], () => { void loadImageModels(); });
  watch(() => formData.model, (newModel) => {
    if (newModel) {
      formData.image_size = normalizeImageSizeForModel(newModel, formData.image_size);
    }
  });
  onMounted(() => { void loadImageModels(); });

  // 生成状态
  const loading = ref(false);
  const generatedImages = ref<{ url: string }[]>([]);
  const lastSeed = ref<number | null>(null);
  const generationTime = ref<number | null>(null);
  const progress = ref(0);
  const estimatedTime = ref(15);
  let progressTimer: number | null = null;

  // 启动进度定时器
  const startProgressTimer = () => {
    progress.value = 0;
    estimatedTime.value = 15;
    const startTime = Date.now();
    const duration = 15000;

    progressTimer = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed < duration) {
        progress.value = Math.min(95, Math.round((elapsed / duration) * 95));
        const remainingProgress = 100 - progress.value;
        estimatedTime.value = Math.max(1, Math.round(remainingProgress / 5));
      }
    }, 800);
  };

  // 停止进度定时器
  const stopProgressTimer = () => {
    if (progressTimer !== null) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  };

  // 生成图片
  const generateImage = async (): Promise<{
    images: { url: string }[];
    seed: number | null;
    duration: number | null;
  } | null> => {
    if (!formData.prompt) {
      ElMessage.warning("请输入提示词");
      return null;
    }

    if (formData.num_inference_steps > 50) {
      formData.num_inference_steps = 50;
      ElMessage.warning("推理步骤已自动调整为最大值50");
    }

    loading.value = true;
    generationTime.value = null;
    startProgressTimer();

    try {
      if (!formData.model) {
        throw new Error(modelLoadError.value || '当前 API Key 没有可用的图像模型');
      }
      const startTime = Date.now();
      const result = await imageService.generateImage({
        model: formData.model,
        prompt: formData.prompt,
        negative_prompt: formData.negative_prompt || undefined,
        image_size: formData.image_size,
        batch_size: formData.batch_size,
        num_inference_steps: formData.num_inference_steps,
        guidance_scale: formData.guidance_scale,
        seed: formData.seed,
        image: formData.image,
      });

      const endTime = Date.now();
      const duration = parseFloat(((endTime - startTime) / 1000).toFixed(1));
      generationTime.value = duration;

      generatedImages.value = result.images;
      lastSeed.value = result.seed;
      progress.value = 100;

      ElMessage.success("图片生成成功");
      return {
        images: result.images,
        seed: result.seed ?? null,
        duration,
      };
    } catch (error: any) {
      progress.value = 0;

      let errorMessage = error.message || "未知错误";
      let errorCode = "";

      try {
        if (typeof errorMessage === 'string' && errorMessage.includes('{')) {
          const errorObj = JSON.parse(errorMessage.substring(errorMessage.indexOf('{')));
          errorCode = errorObj.code?.toString() || "";
          errorMessage = errorObj.message || errorMessage;
        }
      } catch (e) {
        console.error("Error parsing error message:", e);
      }

      if (errorCode && errorMessageMap[errorCode]) {
        ElMessage.error(errorMessageMap[errorCode]);
      } else {
        const knownError = Object.keys(errorMessageMap).find(key =>
          errorMessage.toLowerCase().includes(key.toLowerCase())
        );

        if (knownError) {
          ElMessage.error(errorMessageMap[knownError]);
        } else {
          ElMessage.error(`图片生成失败: ${errorMessage}`);
        }
      }

      console.error("图片生成失败:", error);
      return null;
    } finally {
      stopProgressTimer();
      setTimeout(() => {
        loading.value = false;
      }, 500);
    }
  };

  // 随机化种子
  const randomizeSeed = () => {
    formData.seed = Math.floor(Math.random() * 1000000000);
  };

  // 使用相同参数和种子重新生成
  const regenerateWithSeed = async (seed: number | null): Promise<void> => {
    if (seed === null) return;
    formData.seed = seed;
    await generateImage();
  };

  // 清理函数
  const cleanup = () => {
    stopProgressTimer();
  };

  return {
    formData,
    loading,
    generatedImages,
    lastSeed,
    generationTime,
    progress,
    estimatedTime,
    imageModels,
    modelLoadError,
    generateImage,
    randomizeSeed,
    regenerateWithSeed,
    cleanup,
  };
}
