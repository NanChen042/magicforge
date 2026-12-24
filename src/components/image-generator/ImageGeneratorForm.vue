<template>
  <!-- LiveKit AgentControlBar 风格悬浮创作控制台（建筑感克制圆角） -->
  <div class="rounded-xl border border-slate-200/90 bg-white shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)] overflow-hidden transition-shadow focus-within:border-blue-400/80 focus-within:shadow-[0_10px_28px_-12px_rgba(37,99,235,0.12)]">

    <!-- 1. 通透无框提示词输入区 + 灵感短标签 -->
    <div class="p-3.5 sm:p-5 pb-3 space-y-2.5 sm:space-y-3">
      <!-- 衍生参考上下文条（选中画布画作后触发图生图/Seed变体时显现） -->
      <div
        v-if="derivationContext"
        class="flex items-center justify-between gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/55 px-2.5 py-1.5 text-xs"
      >
        <div class="flex items-center gap-2 min-w-0">
          <img
            :src="derivationContext.thumbnail"
            alt="衍生参考"
            class="w-7 h-7 rounded-md object-cover border border-blue-200/70 shrink-0"
          />
          <span class="px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-semibold shrink-0">
            {{ derivationContext.mode === 'img2img' ? '图生图衍生' : '同 Seed 变体' }}
          </span>
          <span class="text-slate-600 truncate">{{ derivationContext.label }}</span>
        </div>

        <button
          type="button"
          @click="$emit('clearDerivation')"
          class="px-2 py-0.5 rounded-md text-[11px] text-slate-400 hover:text-slate-700 hover:bg-white/80 transition-colors cursor-pointer shrink-0"
        >
          ✕ 取消关联
        </button>
      </div>

      <div class="relative">
        <textarea
          v-model="formData.prompt"
          rows="2"
          placeholder="描述您想生成的画面细节，例如：东方赛博朋克霓虹雨夜、建筑级极简光影..."
          class="w-full resize-none bg-transparent text-sm sm:text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-300 outline-none custom-scrollbar pr-8"
          @keydown.ctrl.enter.prevent="$emit('generate')"
          @keydown.meta.enter.prevent="$emit('generate')"
        />

        <button
          v-if="formData.prompt"
          type="button"
          @click="formData.prompt = ''"
          class="absolute top-0.5 right-0 w-6 h-6 rounded-md text-slate-300 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-xs transition-colors cursor-pointer"
          title="清空提示词"
          aria-label="清空提示词"
        >
          ✕
        </button>
      </div>

      <!-- 快捷风格标签 + 灵感词库触发 -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="tag in quickStyleTags"
            :key="tag.label"
            type="button"
            @click="appendTag(tag.suffix)"
            class="px-2.5 py-0.5 rounded-md bg-slate-100/85 hover:bg-blue-50 text-slate-600 hover:text-blue-600 border border-transparent hover:border-blue-200/70 text-[11px] font-medium transition-colors cursor-pointer select-none"
          >
            + {{ tag.label }}
          </button>
        </div>

        <el-dropdown trigger="click" @command="applyTemplate">
          <button
            type="button"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50/75 hover:bg-blue-100/80 text-blue-600 border border-blue-200/60 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
          >
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>灵感词库</span>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="t in promptTemplates" :key="t.label" :command="t">
                {{ t.label }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <p
        v-if="hasApiKey && modelLoadError"
        class="text-[11px] leading-relaxed text-amber-700 bg-amber-50/70 px-3 py-1.5 rounded-md border border-amber-200/70"
      >
        {{ modelLoadError }}
      </p>
    </div>

    <!-- 2. 触感悬浮参数控制条（模型 · 画幅 · 张数 · 高级抽屉 · 生成 CTA） -->
    <div class="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-2 min-w-0">

        <!-- 紧凑模型下拉选择器（使用单一原生指示器，避免多浏览器双箭头） -->
        <div class="w-full sm:w-auto">
          <select
            v-model="formData.model"
            :disabled="!imageModels.length"
            aria-label="选择生图模型"
            class="w-full sm:w-auto h-9 sm:h-8 px-3 rounded-md border border-slate-200/90 bg-white hover:border-slate-300 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 transition-colors cursor-pointer sm:max-w-[190px] truncate disabled:opacity-50"
          >
            <option v-if="!imageModels.length" value="">加载模型中...</option>
            <option v-for="model in imageModels" :key="model.id" :value="model.id">
              {{ formatModelLabel(model.id) }}
            </option>
          </select>
        </div>

        <!-- 紧凑画幅比例切换（移动端 3x2 对称网格，桌面端单行紧凑胶囊） -->
        <div
          role="group"
          aria-label="画幅比例"
          class="grid grid-cols-3 w-full sm:w-auto sm:inline-flex sm:flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-slate-200/50 border border-slate-200/60"
        >
          <button
            v-for="value in activeSizeOptions"
            :key="value.value"
            type="button"
            @click="formData.image_size = value.value"
            :title="`${value.label} · ${value.desc}`"
            class="inline-flex items-center justify-center gap-1.5 min-h-[34px] sm:min-h-0 px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-all cursor-pointer select-none"
            :class="formData.image_size === value.value
              ? 'bg-white text-blue-600 font-semibold shadow-2xs border border-blue-200/80'
              : 'text-slate-500 hover:text-slate-800 border border-transparent'"
          >
            <span
              class="inline-block border transition-colors shrink-0"
              :class="formData.image_size === value.value ? 'border-blue-500 bg-blue-500/20' : 'border-slate-400 bg-transparent'"
              :style="getMiniRatioStyle(value.ratio)"
            />
            <span>{{ value.ratioLabel }}</span>
          </button>
        </div>

        <!-- 单次生成张数 (1 ~ 4) -->
        <div
          role="group"
          aria-label="生成张数"
          class="inline-flex items-center p-0.5 rounded-lg bg-slate-200/50 border border-slate-200/60"
        >
          <button
            v-for="num in [1, 2, 3, 4]"
            :key="num"
            type="button"
            @click="formData.batch_size = num"
            class="px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-all cursor-pointer select-none"
            :class="(formData.batch_size || 1) === num
              ? 'bg-white text-slate-900 font-semibold shadow-2xs'
              : 'text-slate-500 hover:text-slate-800'"
            :title="`单次并行生成 ${num} 张`"
          >
            {{ num }}张
          </button>
        </div>

        <!-- 高级微调开关按钮 -->
        <button
          type="button"
          @click="showAdvanced = !showAdvanced"
          @mouseenter="advancedHovered = true"
          @mouseleave="advancedHovered = false"
          :aria-expanded="showAdvanced"
          class="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer select-none"
          :class="showAdvanced
            ? 'bg-blue-50 border-blue-200 text-blue-600'
            : 'bg-white border-slate-200/90 text-slate-600 hover:text-slate-900 hover:border-slate-300'"
        >
          <AnimateIcon
            name="sliders"
            :active="showAdvanced || advancedHovered"
            class="w-3.5 h-3.5"
          />
          <span>高级参数</span>
          <span
            v-if="hasCustomAdvanced"
            class="w-1.5 h-1.5 rounded-full bg-blue-600"
            aria-hidden="true"
          />
        </button>

      </div>

      <!-- 右侧主生成 CTA（对齐顶部“立即体验”圆角语言） -->
      <button
        type="button"
        @click="$emit('generate')"
        :disabled="loading || !formData.prompt.trim()"
        title="Ctrl + Enter 生成图像"
        class="w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm sm:text-[13px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_-6px_rgba(37,99,235,0.45)] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none sm:ml-auto"
      >
        <span
          v-if="loading"
          class="w-3.5 h-3.5 border-2 border-white/80 border-t-transparent rounded-full animate-spin"
        />
        <svg
          v-else
          class="w-3.5 h-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        <span>{{ loading ? '正在渲染...' : '生成图像' }}</span>
      </button>
    </div>

    <!-- 3. 可折叠高级参数抽屉（反向提示词 / CFG / Steps / Seed） -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="showAdvanced"
        class="border-t border-slate-200/75 bg-slate-50/40 px-4 sm:px-5 py-4 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6"
      >
        <!-- 反向提示词 -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-slate-700 block">排除元素（反向提示词）</label>
          <textarea
            v-model="formData.negative_prompt"
            rows="2"
            placeholder="不希望在画面中出现的元素，如：模糊、低分辨率、畸变、多余手指..."
            class="w-full resize-none rounded-lg border border-slate-200/85 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 placeholder:text-slate-300 outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <!-- CFG / Steps / Seed 精密微调 -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-slate-700">契合度 CFG</span>
              <span class="font-mono tabular-nums text-blue-600 font-semibold">{{ formData.guidance_scale }}</span>
            </div>
            <input
              type="range"
              v-model.number="formData.guidance_scale"
              min="1"
              max="20"
              step="0.5"
              class="studio-slider w-full cursor-pointer"
              :style="{ '--slider-pct': `${((formData.guidance_scale - 1) / 19) * 100}%` }"
            />
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-slate-700">采样步数</span>
              <span class="font-mono tabular-nums text-blue-600 font-semibold">{{ formData.num_inference_steps }}</span>
            </div>
            <input
              type="range"
              v-model.number="formData.num_inference_steps"
              min="10"
              max="50"
              step="1"
              class="studio-slider w-full cursor-pointer"
              :style="{ '--slider-pct': `${((formData.num_inference_steps - 10) / 40) * 100}%` }"
            />
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-slate-700">随机种子 Seed</span>
              <button
                type="button"
                @click="$emit('randomizeSeed')"
                class="text-[11px] text-blue-600 hover:underline cursor-pointer"
              >
                随机
              </button>
            </div>
            <input
              type="number"
              :value="formData.seed ?? ''"
              @input="formData.seed = ($event.target as HTMLInputElement).value === '' ? undefined : Number(($event.target as HTMLInputElement).value)"
              placeholder="留空即随机"
              class="w-full h-8 rounded-lg border border-slate-200/85 bg-white px-2.5 text-xs font-mono text-slate-800 placeholder:text-slate-300 outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { getImageSizeOptionsForModel, promptTemplates } from "@/constants/imageGeneratorConfig";
import type { FormData } from "@/composables/useImageGenerator";
import type { SiliconFlowModel } from "@/services/siliconFlowClient";
import AnimateIcon from "@/components/ui/AnimateIcon.vue";

const props = withDefaults(defineProps<{
  formData: FormData;
  loading: boolean;
  imageModels: SiliconFlowModel[];
  modelLoadError?: string;
  hasApiKey?: boolean;
  derivationContext?: {
    nodeId: string;
    mode: 'img2img' | 'seed-variant';
    thumbnail: string;
    label: string;
  } | null;
}>(), {
  hasApiKey: true,
  derivationContext: null,
});

defineEmits<{
  generate: [];
  randomizeSeed: [];
  clearDerivation: [];
}>();

const showAdvanced = ref(false);
const advancedHovered = ref(false);

const activeSizeOptions = computed(() => getImageSizeOptionsForModel(props.formData.model));

const hasCustomAdvanced = computed(() => {
  return Boolean(props.formData.negative_prompt?.trim() || props.formData.seed !== undefined);
});

const formatModelLabel = (id: string) => {
  const parts = id.split("/");
  return parts.length > 1 ? parts[parts.length - 1] : id;
};

const quickStyleTags = [
  { label: '赛博朋克', suffix: 'cyberpunk style, neon glow, highly detailed, 8k resolution' },
  { label: '新海诚风', suffix: 'Makoto Shinkai anime style, cinematic lighting, beautiful sky' },
  { label: '写意水墨', suffix: 'traditional Chinese ink wash painting, artistic, poetic atmosphere' },
  { label: '胶片摄影', suffix: 'cinematic film photography, 35mm lens, natural depth of field' },
  { label: '3D盲盒', suffix: 'cute 3D isometric blindbox figurine, octane render, soft clay texture' },
];

const appendTag = (suffix: string) => {
  if (!props.formData.prompt) {
    props.formData.prompt = suffix;
  } else if (!props.formData.prompt.includes(suffix)) {
    props.formData.prompt += `, ${suffix}`;
  }
};

const applyTemplate = (template: typeof promptTemplates[0]) => {
  props.formData.prompt = template.prompt;
  props.formData.negative_prompt = template.negative_prompt || "";
  if (template.parameters) {
    if (template.parameters.guidance_scale) {
      props.formData.guidance_scale = template.parameters.guidance_scale;
    }
    if (template.parameters.num_inference_steps) {
      props.formData.num_inference_steps = template.parameters.num_inference_steps;
    }
  }
};

const getMiniRatioStyle = (ratio: string) => {
  const [w, h] = ratio.split(":").map(Number);
  const max = 10;
  if (w >= h) {
    return {
      width: `${max}px`,
      height: `${Math.max(5, Math.round((max * h) / w))}px`,
      borderRadius: '1.5px',
    };
  }
  return {
    height: `${max}px`,
    width: `${Math.max(5, Math.round((max * w) / h))}px`,
    borderRadius: '1.5px',
  };
};
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.studio-slider {
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    #2563eb 0%,
    #2563eb var(--slider-pct, 35%),
    #e2e8f0 var(--slider-pct, 35%),
    #e2e8f0 100%
  );
  outline: none;
}

.studio-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #2563eb;
  border: 2px solid #ffffff;
  box-shadow: 0 1px 4px rgba(37, 99, 235, 0.35);
  cursor: pointer;
}
</style>
