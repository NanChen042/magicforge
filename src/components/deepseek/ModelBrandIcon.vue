<template>
  <img
    v-if="iconSrc"
    :src="iconSrc"
    alt=""
    :width="size"
    :height="size"
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="shrink-0 object-contain select-none pointer-events-none"
  />
  <!-- Offline WebGPU chip icon -->
  <svg
    v-else-if="provider === 'webllm'"
    :width="size"
    :height="size"
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="shrink-0 text-indigo-600"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <rect x="9" y="9" width="6" height="6" />
    <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
  </svg>
  <!-- Neutral fallback sparkle for custom/unknown models -->
  <svg
    v-else
    :width="size"
    :height="size"
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="shrink-0 text-slate-400"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ChatProvider } from '@/constants/modelConfig';

import deepseekColor from '@lobehub/icons-static-svg/icons/deepseek-color.svg';
import qwenColor from '@lobehub/icons-static-svg/icons/qwen-color.svg';
import bytedanceColor from '@lobehub/icons-static-svg/icons/bytedance-color.svg';
import doubaoColor from '@lobehub/icons-static-svg/icons/doubao-color.svg';
import zhipuColor from '@lobehub/icons-static-svg/icons/zhipu-color.svg';
import chatglmColor from '@lobehub/icons-static-svg/icons/chatglm-color.svg';
import claudeColor from '@lobehub/icons-static-svg/icons/claude-color.svg';
import openaiIcon from '@lobehub/icons-static-svg/icons/openai.svg';
import geminiColor from '@lobehub/icons-static-svg/icons/gemini-color.svg';
import googleColor from '@lobehub/icons-static-svg/icons/google-color.svg';
import kimiColor from '@lobehub/icons-static-svg/icons/kimi-color.svg';
import moonshotIcon from '@lobehub/icons-static-svg/icons/moonshot.svg';
import metaColor from '@lobehub/icons-static-svg/icons/meta-color.svg';
import mistralColor from '@lobehub/icons-static-svg/icons/mistral-color.svg';
import internlmColor from '@lobehub/icons-static-svg/icons/internlm-color.svg';
import hunyuanColor from '@lobehub/icons-static-svg/icons/hunyuan-color.svg';
import minimaxColor from '@lobehub/icons-static-svg/icons/minimax-color.svg';
import baichuanColor from '@lobehub/icons-static-svg/icons/baichuan-color.svg';
import stepfunColor from '@lobehub/icons-static-svg/icons/stepfun-color.svg';
import yiColor from '@lobehub/icons-static-svg/icons/yi-color.svg';
import sparkColor from '@lobehub/icons-static-svg/icons/spark-color.svg';
import ollamaIcon from '@lobehub/icons-static-svg/icons/ollama.svg';
import lmstudioIcon from '@lobehub/icons-static-svg/icons/lmstudio.svg';

const props = withDefaults(defineProps<{
  modelId?: string;
  provider?: ChatProvider;
  size?: number;
}>(), {
  modelId: '',
  provider: 'cloud',
  size: 16,
});

const iconSrc = computed<string>(() => {
  const id = (props.modelId || '').toLowerCase();

  // Prefer matching the model's real brand logo even when running locally via Ollama / LM Studio
  if (id.includes('deepseek')) return deepseekColor;
  if (id.includes('qwen') || id.includes('qwq')) return qwenColor;
  if (id.includes('doubao')) return doubaoColor;
  if (id.includes('seed') || id.includes('bytedance')) return bytedanceColor;
  if (id.includes('chatglm')) return chatglmColor;
  if (id.includes('glm') || id.includes('zhipu') || id.includes('thudm')) return zhipuColor;
  if (id.includes('claude') || id.includes('anthropic')) return claudeColor;
  if (/(gpt|openai|\bo1\b|\bo3\b|\bo4\b|(^|\/)o[134](-|$))/.test(id)) return openaiIcon;
  if (id.includes('gemini')) return geminiColor;
  if (id.includes('gemma') || id.includes('google')) return googleColor;
  if (id.includes('kimi')) return kimiColor;
  if (id.includes('moonshot')) return moonshotIcon;
  if (id.includes('llama') || id.includes('meta')) return metaColor;
  if (id.includes('mistral') || id.includes('mixtral') || id.includes('pixtral')) return mistralColor;
  if (id.includes('internlm') || id.includes('internvl') || id.includes('opengvlab')) return internlmColor;
  if (id.includes('hunyuan') || id.includes('tencent')) return hunyuanColor;
  if (id.includes('minimax')) return minimaxColor;
  if (id.includes('baichuan')) return baichuanColor;
  if (id.includes('stepfun') || id.includes('step-')) return stepfunColor;
  if (id.includes('01-ai') || /(^|\/)yi-/.test(id)) return yiColor;
  if (id.includes('spark') || id.includes('iflytek')) return sparkColor;

  if (props.provider === 'ollama') return ollamaIcon;
  if (props.provider === 'lmstudio') return lmstudioIcon;
  return '';
});
</script>
