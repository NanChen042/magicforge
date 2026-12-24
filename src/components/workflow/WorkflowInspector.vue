<template>
  <aside
    class="flex flex-col min-h-0"
    :class="mobileSheet ? 'w-full bg-white' : 'w-80 shrink-0 border-l border-slate-200/80 bg-white/85 backdrop-blur-xl'"
  >
    <!-- 顶部标签切换 -->
    <div class="grid grid-cols-2 gap-1 p-2 border-b border-slate-100 bg-slate-50/70">
      <button
        type="button"
        @click="activeTab = 'config'"
        class="py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer"
        :class="activeTab === 'config' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
      >
        节点配置
      </button>
      <button
        type="button"
        @click="activeTab = 'logs'"
        class="py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
        :class="activeTab === 'logs' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
      >
        <span>执行日志</span>
        <span v-if="logs.length > 0" class="px-1.5 rounded bg-slate-200/70 text-[10px] font-mono text-slate-600">
          {{ logs.length }}
        </span>
      </button>
    </div>

    <!-- 节点配置面板 -->
    <div v-if="activeTab === 'config'" class="flex-1 overflow-y-auto p-4 space-y-4">
      <div v-if="!node" class="py-12 text-center text-xs text-slate-400 space-y-1.5">
        <p class="font-medium text-slate-500">未选中节点</p>
        <p>点击画布中的节点以编辑参数，或拖拽右侧圆点连接上下游。</p>
      </div>

      <template v-else>
        <!-- 基础标题与操作 -->
        <div class="space-y-1.5">
          <label class="text-[11px] font-semibold text-slate-500">节点名称</label>
          <input
            :value="node.title"
            type="text"
            @input="emit('update-title', ($event.target as HTMLInputElement).value)"
            class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        <!-- Prompt 节点配置 -->
        <div v-if="node.kind === 'prompt'" class="space-y-1.5">
          <label class="text-[11px] font-semibold text-slate-500">输入文本</label>
          <textarea
            :value="strVal('text')"
            rows="6"
            placeholder="输入初始灵感、问题或提示词..."
            @input="updateCfg('text', ($event.target as HTMLTextAreaElement).value)"
            class="w-full rounded-lg border border-slate-200 p-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 resize-y"
          />
        </div>

        <!-- LLM 节点配置 -->
        <template v-else-if="node.kind === 'llm'">
          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">模型选择</label>
            <select
              :value="strVal('model')"
              @change="updateCfg('model', ($event.target as HTMLSelectElement).value)"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">跟随全局当前（{{ defaults.chatModel || '未选择' }}）</option>
              <option v-for="m in chatModels" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">系统提示词（System）</label>
            <textarea
              :value="strVal('systemPrompt')"
              rows="3"
              placeholder="可选：设定角色与输出格式约束"
              @input="updateCfg('systemPrompt', ($event.target as HTMLTextAreaElement).value)"
              class="w-full rounded-lg border border-slate-200 p-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-blue-500 resize-y"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">提示词模板（支持 <code class="font-mono text-blue-600" v-pre>{{input}}</code>）</label>
            <textarea
              :value="strVal('promptTemplate')"
              rows="3"
              placeholder="{{input}}"
              @input="updateCfg('promptTemplate', ($event.target as HTMLTextAreaElement).value)"
              class="w-full rounded-lg border border-slate-200 p-2 text-xs font-mono leading-relaxed text-slate-800 outline-none focus:border-blue-500 resize-y"
            />
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-[11px]">
              <span class="font-semibold text-slate-500">采样温度</span>
              <span class="font-mono text-slate-700">{{ numVal('temperature', 0.7).toFixed(1) }}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              :value="numVal('temperature', 0.7)"
              @input="updateCfg('temperature', Number(($event.target as HTMLInputElement).value))"
              class="w-full accent-blue-600"
            />
          </div>
        </template>

        <!-- Image 节点配置 -->
        <template v-else-if="node.kind === 'image'">
          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">图像模型</label>
            <select
              :value="strVal('model')"
              @change="updateCfg('model', ($event.target as HTMLSelectElement).value)"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">跟随默认（{{ defaults.imageModel || '无可用图像模型' }}）</option>
              <option v-for="m in imageModels" :key="m" :value="m">{{ m }}</option>
            </select>
            <p v-if="!imageModels.length" class="text-[10px] text-amber-600">请先配置云端 API Key 以加载可用图像模型</p>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">分辨率比例</label>
            <select
              :value="strVal('imageSize') || '1024x1024'"
              @change="updateCfg('imageSize', ($event.target as HTMLSelectElement).value)"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="1024x1024">1024 × 1024 (1:1)</option>
              <option value="1536x1024">1536 × 1024 (3:2)</option>
              <option value="1024x768">1024 × 768 (4:3)</option>
              <option value="960x1280">960 × 1280 (3:4)</option>
              <option value="720x1280">720 × 1280 (9:16)</option>
              <option value="2048x1152">2048 × 1152 (16:9)</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">反向提示词</label>
            <textarea
              :value="strVal('negativePrompt')"
              rows="2"
              placeholder="可选：low quality, blurry..."
              @input="updateCfg('negativePrompt', ($event.target as HTMLTextAreaElement).value)"
              class="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 outline-none focus:border-blue-500 resize-y"
            />
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div class="space-y-1">
              <label class="text-[11px] font-semibold text-slate-500">步数</label>
              <input
                type="number"
                min="1"
                max="50"
                :value="numVal('steps', 25)"
                @input="updateCfg('steps', Number(($event.target as HTMLInputElement).value))"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] font-semibold text-slate-500">CFG</label>
              <input
                type="number"
                min="1"
                max="20"
                step="0.5"
                :value="numVal('guidanceScale', 7.5)"
                @input="updateCfg('guidanceScale', Number(($event.target as HTMLInputElement).value))"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800"
              />
            </div>
          </div>
        </template>

        <!-- TTS 节点配置 -->
        <template v-else-if="node.kind === 'tts'">
          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">语音模型</label>
            <select
              :value="strVal('model')"
              @change="updateCfg('model', ($event.target as HTMLSelectElement).value)"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">跟随默认（{{ defaults.ttsModel || '无可用语音模型' }}）</option>
              <option v-for="m in ttsModels" :key="m" :value="m">{{ m }}</option>
            </select>
            <p v-if="!ttsModels.length" class="text-[10px] text-amber-600">请先配置云端 API Key 以加载可用语音模型</p>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-semibold text-slate-500">音色</label>
            <select
              :value="strVal('voice') || 'alex'"
              @change="updateCfg('voice', ($event.target as HTMLSelectElement).value)"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option v-for="v in voices" :key="v.id" :value="v.id">{{ v.label }}</option>
            </select>
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-[11px]">
              <span class="font-semibold text-slate-500">语速</span>
              <span class="font-mono text-slate-700">{{ numVal('speed', 1.0).toFixed(1) }}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              :value="numVal('speed', 1.0)"
              @input="updateCfg('speed', Number(($event.target as HTMLInputElement).value))"
              class="w-full accent-blue-600"
            />
          </div>
        </template>

        <!-- 运行与删除操作 -->
        <div class="pt-2 border-t border-slate-100 flex items-center gap-2">
          <button
            type="button"
            :disabled="isRunning"
            @click="emit('run-node', node.id)"
            class="flex-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            仅运行到此节点
          </button>
          <button
            type="button"
            :disabled="isRunning"
            @click="emit('delete-node', node.id)"
            class="rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 px-3 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            删除
          </button>
        </div>

        <!-- 完整输出预览 -->
        <div v-if="state?.output || state?.error" class="pt-3 border-t border-slate-100 space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-slate-500">输出结果</span>
            <button
              v-if="state.output?.text"
              type="button"
              @click="copyText(state.output.text)"
              class="text-blue-600 hover:underline font-medium cursor-pointer"
            >
              复制文本
            </button>
          </div>
          <p v-if="state.error" class="text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-2.5 leading-relaxed break-words">
            {{ state.error }}
          </p>
          <a v-if="state.output?.imageUrl" :href="state.output.imageUrl" target="_blank" rel="noopener noreferrer" class="block">
            <img :src="state.output.imageUrl" :alt="node.title" class="w-full rounded-lg border border-slate-200/80" />
          </a>
          <audio v-if="state.output?.audioUrl" :src="state.output.audioUrl" controls class="w-full h-9" />
          <pre v-if="state.output?.text" class="text-[11px] leading-relaxed text-slate-700 bg-slate-50 border border-slate-200/70 rounded-lg p-2.5 whitespace-pre-wrap break-words font-sans max-h-60 overflow-y-auto">{{ state.output.text }}</pre>
        </div>
      </template>
    </div>

    <!-- 执行日志面板 -->
    <div v-else class="flex-1 overflow-y-auto p-3 space-y-1.5 font-mono text-[11px]">
      <div v-if="logs.length === 0" class="py-12 text-center text-xs text-slate-400 font-sans">
        暂无执行记录，点击「运行工作流」开始执行。
      </div>
      <div
        v-for="(entry, i) in logs"
        :key="i"
        class="rounded-md px-2.5 py-1.5 leading-relaxed break-words"
        :class="entry.level === 'error'
          ? 'bg-rose-50 text-rose-700'
          : entry.level === 'success'
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-slate-50 text-slate-600'"
      >
        <span class="text-[10px] opacity-60 mr-1.5">{{ formatTime(entry.timestamp) }}</span>
        <span>{{ entry.message }}</span>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { WorkflowLogEntry } from '@/core/workflow/runner';
import type { NodeRunState, WorkflowNodeInstance, WorkflowRunDefaults } from '@/core/workflow/types';

const props = defineProps<{
  node: WorkflowNodeInstance | null;
  state: NodeRunState | null;
  defaults: WorkflowRunDefaults;
  chatModels: string[];
  imageModels: string[];
  ttsModels: string[];
  logs: WorkflowLogEntry[];
  isRunning: boolean;
  mobileSheet?: boolean;
}>();

const emit = defineEmits<{
  'update-title': [title: string];
  'update-config': [payload: { key: string; value: unknown }];
  'run-node': [nodeId: string];
  'delete-node': [nodeId: string];
}>();

const activeTab = ref<'config' | 'logs'>('config');

const voices = [
  { id: 'alex', label: '沉稳青年 (Alex)' },
  { id: 'bella', label: '温柔女声 (Bella)' },
  { id: 'benjamin', label: '磁性大叔 (Benjamin)' },
  { id: 'claire', label: '干练知性 (Claire)' },
  { id: 'david', label: '活力阳光 (David)' },
  { id: 'diana', label: '高冷优雅 (Diana)' },
];

const strVal = (key: string) => {
  const val = props.node?.config[key];
  return typeof val === 'string' ? val : '';
};

const numVal = (key: string, fallback: number) => {
  const val = props.node?.config[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
};

const updateCfg = (key: string, value: unknown) => {
  emit('update-config', { key, value });
};

const formatTime = (ts: number) => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

import { copyToClipboard } from '@/utils/clipboard';

const copyText = async (text: string) => {
  const ok = await copyToClipboard(text);
  if (ok) ElMessage.success('已复制到剪贴板');
  else ElMessage.warning('复制失败，请手动选中复制');
};
</script>
