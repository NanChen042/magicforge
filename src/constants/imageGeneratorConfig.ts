import { ImageSize } from "../services/imageService";

export interface ImageSizeOption {
  value: string;
  label: string;
  desc: string;
  ratio: string;
  ratioLabel: string;
}

// 图片尺寸选项 (标准 6 种工业级宽高比)
export const imageSizeOptions = {
  Square: {
    value: ImageSize.Square,
    label: "1:1 方形",
    desc: "头像 / 社交卡片",
    ratio: "1:1",
    ratioLabel: "1:1"
  },
  Widescreen: {
    value: ImageSize.Widescreen,
    label: "16:9 宽屏",
    desc: "桌面壁纸 / 宽幅横图",
    ratio: "16:9",
    ratioLabel: "16:9"
  },
  Medium: {
    value: ImageSize.Medium,
    label: "9:16 竖屏",
    desc: "手机壁纸 / 海报",
    ratio: "9:16",
    ratioLabel: "9:16"
  },
  Portrait: {
    value: ImageSize.Portrait,
    label: "3:4 经典人像",
    desc: "人物写真 / 立绘",
    ratio: "3:4",
    ratioLabel: "3:4"
  },
  Wide: {
    value: ImageSize.Wide,
    label: "3:2 摄影画幅",
    desc: "胶片相机 / 纪实",
    ratio: "3:2",
    ratioLabel: "3:2"
  },
  Small: {
    value: ImageSize.Small,
    label: "4:3 标准横幅",
    desc: "概念插画 / 场景",
    ratio: "4:3",
    ratioLabel: "4:3"
  },
};

export const KOLORS_SIZE_OPTIONS: ImageSizeOption[] = [
  { value: "1024x1024", label: "1:1 方形", desc: "头像 / 社交卡片", ratio: "1:1", ratioLabel: "1:1" },
  { value: "960x1280", label: "3:4 经典人像", desc: "人物写真 / 立绘", ratio: "3:4", ratioLabel: "3:4" },
  { value: "768x1024", label: "3:4 轻量", desc: "快速竖版出图", ratio: "3:4", ratioLabel: "3:4S" },
  { value: "720x1280", label: "9:16 竖屏", desc: "手机壁纸 / 海报", ratio: "9:16", ratioLabel: "9:16" },
  { value: "720x1440", label: "1:2 长竖屏", desc: "全面屏海报 / 封面", ratio: "1:2", ratioLabel: "1:2" },
];

export const QWEN_IMAGE_SIZE_OPTIONS: ImageSizeOption[] = [
  { value: "1328x1328", label: "1:1 方形", desc: "头像 / 社交卡片", ratio: "1:1", ratioLabel: "1:1" },
  { value: "1664x928", label: "16:9 宽屏", desc: "桌面壁纸 / 宽幅横图", ratio: "16:9", ratioLabel: "16:9" },
  { value: "928x1664", label: "9:16 竖屏", desc: "手机壁纸 / 海报", ratio: "9:16", ratioLabel: "9:16" },
  { value: "1472x1140", label: "4:3 标准横幅", desc: "概念插画 / 场景", ratio: "4:3", ratioLabel: "4:3" },
  { value: "1140x1472", label: "3:4 经典人像", desc: "人物写真 / 立绘", ratio: "3:4", ratioLabel: "3:4" },
  { value: "1584x1056", label: "3:2 摄影画幅", desc: "胶片相机 / 纪实", ratio: "3:2", ratioLabel: "3:2" },
  { value: "1056x1584", label: "2:3 竖版画幅", desc: "书籍封面 / 海报", ratio: "2:3", ratioLabel: "2:3" },
];

export const DEFAULT_IMAGE_SIZE_OPTIONS: ImageSizeOption[] = Object.values(imageSizeOptions);

export function getImageSizeOptionsForModel(modelId?: string): ImageSizeOption[] {
  const id = (modelId || "").toLowerCase();
  if (id.includes("kolors")) return KOLORS_SIZE_OPTIONS;
  if (id.includes("qwen-image")) return QWEN_IMAGE_SIZE_OPTIONS;
  return DEFAULT_IMAGE_SIZE_OPTIONS;
}

function parseSizeRatio(size?: string): number | null {
  const match = /^(\d+)\s*x\s*(\d+)$/i.exec((size || "").trim());
  if (!match) return null;
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (w <= 0 || h <= 0) return null;
  return w / h;
}

export function normalizeImageSizeForModel(modelId: string, requested?: string): string {
  const options = getImageSizeOptionsForModel(modelId);
  const raw = (requested || "").trim();
  if (options.some((opt) => opt.value === raw)) {
    return raw;
  }
  const targetRatio = parseSizeRatio(raw);
  if (targetRatio === null) {
    return options[0]?.value || ImageSize.Square;
  }
  let best = options[0];
  let bestDiff = Infinity;
  for (const opt of options) {
    const r = parseSizeRatio(opt.value);
    if (r === null) continue;
    const diff = Math.abs(Math.log(targetRatio / r));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = opt;
    }
  }
  return best?.value || ImageSize.Square;
}

// 提示词模板
export const promptTemplates = [
  {
    label: "风景摄影",
    prompt:
      "一个美丽的自然风景，阳光透过云层，远处有连绵的山脉，前景是一片野花盛开的草地",
    negative_prompt: "模糊，过度曝光，人工痕迹",
    parameters: {
      guidance_scale: 8.5,
      num_inference_steps: 30,
    },
  },
  {
    label: "人物肖像",
    prompt: "一张专业的人物肖像照片，自然光线，浅景深，柔和的背景虚化",
    negative_prompt: "变形，扭曲，不自然的姿势",
    parameters: {
      guidance_scale: 7.0,
      num_inference_steps: 25,
    },
  },
  {
    label: "抽象艺术",
    prompt: "现代抽象艺术作品，充满活力的色彩，流动的形状，富有表现力的笔触",
    negative_prompt: "具象物体，照片级真实感",
    parameters: {
      guidance_scale: 5.5,
      num_inference_steps: 40,
    },
  },
  {
    label: "城市夜景",
    prompt: "繁华都市的夜景，霓虹灯闪烁，高楼大厦，街道上的车流形成光线轨迹",
    negative_prompt: "模糊，过度曝光，不自然的光源",
    parameters: {
      guidance_scale: 7.0,
      num_inference_steps: 30,
    },
  },
  {
    label: "美食摄影",
    prompt: "精致美食特写，完美的摆盘，柔和的自然光线，清晰的质感和细节",
    negative_prompt: "模糊，不自然的颜色，低质量",
    parameters: {
      guidance_scale: 7.5,
      num_inference_steps: 35,
    },
  },
  {
    label: "科幻场景",
    prompt: "未来主义科幻场景，先进的技术，飞行器，全息投影，科技感的建筑",
    negative_prompt: "老旧，乡村，自然，原始",
    parameters: {
      guidance_scale: 8.0,
      num_inference_steps: 40,
    },
  },
  {
    label: "水下世界",
    prompt: "梦幻的水下场景，五彩缤纷的珊瑚礁，热带鱼群，柔和的水下光线穿透水面",
    negative_prompt: "模糊，污染，黑暗",
    parameters: {
      guidance_scale: 7.5,
      num_inference_steps: 30,
    },
  },
  {
    label: "卡通风格",
    prompt: "卡通风格的插图，明亮饱和的色彩，简洁的线条，可爱的角色设计",
    negative_prompt: "现实主义，照片级真实感，恐怖，暗黑",
    parameters: {
      guidance_scale: 6.0,
      num_inference_steps: 25,
    },
  },
];

// 参数预设
export const parameterPresets = [
  { label: "快速生成", value: { num_inference_steps: 20, guidance_scale: 7.0 } },
  { label: "标准质量", value: { num_inference_steps: 30, guidance_scale: 7.5 } },
  { label: "高质量", value: { num_inference_steps: 50, guidance_scale: 8.0 } },
];

// 预设图标映射
export const presetIconMap: Record<string, string> = {
  '快速生成': '⚡',
  '标准质量': '⚖️',
  '高质量': '💎'
};

// 错误消息映射
export const errorMessageMap: Record<string, string> = {
  "network error": "网络连接错误，请检查您的网络连接",
  "timeout": "请求超时，服务器可能繁忙，请稍后再试",
  "server error": "服务器错误，请联系管理员",
  "invalid_api_key": "API 密钥无效或未授权，请检查您的 API 设置",
  "invalid_prompt": "提示词格式错误，请修改后重试",
  "content_policy_violation": "提示词内容不符合使用政策，请修改后重试",
  "balance is insufficient": "您的 API 账户余额不足，请前往服务商平台 (如 SiliconFlow 硅基流动) 充值或更换有效的 API Key",
  "insufficient_balance": "您的 API 账户余额不足，请前往服务商平台充值或更换有效的 API Key",
  "quota_exceeded": "API 额度已耗尽，请检查账户余额或升级配额",
  "20015": "推理步骤必须小于或等于50",
};
