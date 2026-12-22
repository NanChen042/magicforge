<template>
  <div class="min-h-[calc(100vh-4rem)] bg-transparent font-sans select-none text-slate-800 flex flex-col">
    
    <!-- 移动端顶部目录触发栏 (仅小屏展示) -->
    <div class="lg:hidden sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 py-2.5 flex items-center justify-between">
      <button 
        @click="mobileSidebarOpen = true" 
        class="flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
      >
        <svg class="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h7" />
        </svg>
        <span>目录 ({{ currentDoc.title }})</span>
      </button>

      <span class="text-xs text-slate-400 font-mono">帮助中心 · 用户指南</span>
    </div>

    <!-- 主布局：现代化无缝三栏式排版 (左侧目录 + 中间正文 + 右侧大纲) -->
    <div class="max-w-7xl mx-auto w-full flex flex-1">

      <!-- =========================================================================
           1. 左侧目录树 (Sidebar)
           ========================================================================= -->
      <aside class="hidden lg:block w-64 xl:w-72 shrink-0 sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto custom-scrollbar border-r border-slate-200/75 bg-white/65 backdrop-blur-md p-4 space-y-6">
        
        <!-- 搜索过滤框 -->
        <div class="relative">
          <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="搜索使用指南与常见问题..." 
            class="w-full pl-9 pr-7 py-1.5 rounded-lg bg-white border border-slate-200/90 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all shadow-2xs"
          />
          <button 
            v-if="searchQuery" 
            @click="searchQuery = ''" 
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- 目录分组列表 (纯净专业排版，不使用任何 Emoji) -->
        <div v-for="section in filteredNavSections" :key="section.title" class="space-y-1.5">
          <div class="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-400 px-2.5 flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span>{{ section.title }}</span>
          </div>

          <div class="space-y-0.5">
            <button
              v-for="item in section.items"
              :key="item.id"
              @click="selectDoc(item.id)"
              class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between cursor-pointer select-none"
              :class="currentDocId === item.id 
                ? 'bg-blue-50 text-blue-600 font-semibold' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'"
            >
              <span class="truncate">{{ item.title }}</span>
              <span v-if="item.badge" class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-bold shrink-0 ml-1">
                {{ item.badge }}
              </span>
            </button>
          </div>
        </div>

      </aside>

      <!-- 移动端侧边栏抽屉 -->
      <Teleport to="body">
        <div v-if="mobileSidebarOpen" class="fixed inset-0 z-50 lg:hidden" @click.self="mobileSidebarOpen = false">
          <div class="absolute inset-0 bg-black/40 backdrop-blur-xs"></div>
          <div class="absolute left-0 top-0 bottom-0 w-72 bg-white p-5 shadow-2xl overflow-y-auto space-y-5">
            <div class="flex items-center justify-between pb-3 border-b border-slate-100">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                <span class="text-sm font-bold text-slate-900">使用指南目录</span>
              </div>
              <button @click="mobileSidebarOpen = false" class="w-10 h-10 -mr-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-sm cursor-pointer">✕</button>
            </div>
            
            <div class="relative">
              <input 
                v-model="searchQuery" 
                type="text" 
                placeholder="搜索指南..." 
                class="w-full px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div v-for="section in filteredNavSections" :key="section.title" class="space-y-1.5">
              <div class="text-[11px] font-bold font-mono uppercase text-slate-400 px-2 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                <span>{{ section.title }}</span>
              </div>
              <div class="space-y-0.5">
                <button
                  v-for="item in section.items"
                  :key="item.id"
                  @click="selectDoc(item.id); mobileSidebarOpen = false"
                  class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all"
                  :class="currentDocId === item.id ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-600 hover:bg-slate-100'"
                >
                  {{ item.title }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Teleport>

      <!-- =========================================================================
           2. 中间文档正文阅读区
           ========================================================================= -->
      <div class="flex-1 min-w-0 w-full overflow-x-hidden px-4 sm:px-10 lg:px-12 pt-6 pb-24 md:pb-12 space-y-8 min-h-[calc(100vh-4rem)]">
        
        <!-- 面包屑导航 -->
        <div class="flex items-center gap-2 text-xs text-slate-400 font-mono">
          <router-link to="/" class="hover:text-blue-600 transition-colors">HOME</router-link>
          <span>/</span>
          <span class="text-slate-500">HELP</span>
          <span>/</span>
          <span>{{ currentDoc.sectionTitle }}</span>
          <span>/</span>
          <span class="text-blue-600 font-semibold">{{ currentDoc.title }}</span>
        </div>

        <!-- 页面主标题与描述 -->
        <div class="border-b border-slate-100 pb-5 space-y-2">
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {{ currentDoc.title }}
          </h1>
          <p class="text-sm text-slate-500 leading-relaxed font-normal">
            {{ currentDoc.description }}
          </p>
        </div>

        <!-- 文档正文内容动态渲染 -->
        <div class="space-y-7 text-slate-700 leading-relaxed text-sm select-text">
          
          <div v-for="(block, idx) in currentDoc.blocks" :key="idx" class="space-y-3.5">
            
            <!-- H2 标题 -->
            <h2 v-if="block.type === 'h2'" :id="block.id" class="text-lg sm:text-xl font-bold text-slate-900 pt-5 border-t border-slate-100 flex items-center gap-2 scroll-mt-20">
              <span class="w-1 h-4 rounded-full bg-blue-600"></span>
              <span>{{ block.content }}</span>
            </h2>

            <!-- H3 标题 -->
            <h3 v-else-if="block.type === 'h3'" :id="block.id" class="text-base font-bold text-slate-800 pt-2 scroll-mt-20">
              {{ block.content }}
            </h3>

            <!-- 普通文本段落 -->
            <p v-else-if="block.type === 'p'" class="text-slate-600 leading-relaxed text-sm">
              {{ block.content }}
            </p>

            <!-- 步骤说明列表 (带有数字编号) -->
            <div v-else-if="block.type === 'steps'" class="space-y-3">
              <div v-for="(step, sIdx) in block.items" :key="sIdx" class="flex items-start gap-3.5 p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 shadow-2xs">
                <div class="w-6 h-6 rounded-full bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-blue-600/20">
                  {{ sIdx + 1 }}
                </div>
                <div class="space-y-1">
                  <p class="font-bold text-slate-900 text-sm">{{ step.title }}</p>
                  <p class="text-slate-600 text-xs leading-relaxed">{{ step.desc }}</p>
                </div>
              </div>
            </div>

            <!-- Tip/Alert 提示卡片 -->
            <div v-else-if="block.type === 'tip'" class="p-4 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs text-blue-950 flex gap-3.5 items-start">
              <div class="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 text-xs font-bold font-mono shadow-xs">i</div>
              <div class="space-y-0.5">
                <p class="font-bold text-blue-900">{{ block.title || '操作技巧' }}</p>
                <p class="text-blue-800/90 leading-relaxed">{{ block.content }}</p>
              </div>
            </div>

            <!-- 代码/示例块 (带高亮与一键复制) -->
            <div v-else-if="block.type === 'code'" class="rounded-xl overflow-hidden border border-slate-800 bg-[#090d16] font-mono text-xs shadow-md">
              <div class="px-4 py-2 bg-[#0d1322] border-b border-slate-800 flex items-center justify-between text-slate-400 select-none">
                <span class="text-[11px] text-blue-400 font-bold uppercase">{{ block.lang }}</span>
                <button 
                  @click="copyCode(block.code, idx)" 
                  class="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <span v-if="copiedIndex === idx" class="text-emerald-400 font-bold">已复制 ✓</span>
                  <span v-else>复制代码</span>
                </button>
              </div>
              <div class="p-4 overflow-x-auto custom-scrollbar text-slate-300 leading-5">
                <pre class="m-0"><code v-html="highlightCode(block.code, block.lang)"></code></pre>
              </div>
            </div>

            <!-- 参数对照/说明表 -->
            <div v-else-if="block.type === 'table'" class="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
              <table class="w-full min-w-[540px] text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th v-for="th in block.headers" :key="th" class="p-3.5 font-sans">{{ th }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="(row, rIdx) in block.rows" :key="rIdx" class="hover:bg-slate-50/60 transition-colors">
                    <td class="p-3.5 font-sans text-blue-600 font-bold whitespace-nowrap">{{ row[0] }}</td>
                    <td class="p-3.5 text-slate-700 font-medium whitespace-nowrap">{{ row[1] }}</td>
                    <td class="p-3.5 text-slate-500 text-xs">{{ row[2] }}</td>
                    <td class="p-3.5 text-slate-600 text-xs">{{ row[3] }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>

        </div>

        <!-- 底部上一页 / 下一页快捷导航卡片 -->
        <div class="pt-8 border-t border-slate-100 flex items-center justify-between gap-4">
          <button 
            v-if="prevDoc" 
            @click="selectDoc(prevDoc.id)" 
            class="flex flex-col items-start p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all text-left group cursor-pointer max-w-[48%]"
          >
            <span class="text-[10px] text-slate-400 font-mono">← 上一篇</span>
            <span class="text-xs font-bold text-slate-800 group-hover:text-blue-600 truncate w-full">{{ prevDoc.title }}</span>
          </button>
          <div v-else></div>

          <button 
            v-if="nextDoc" 
            @click="selectDoc(nextDoc.id)" 
            class="flex flex-col items-end p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all text-right group cursor-pointer max-w-[48%]"
          >
            <span class="text-[10px] text-slate-400 font-mono">下一篇 →</span>
            <span class="text-xs font-bold text-slate-800 group-hover:text-blue-600 truncate w-full">{{ nextDoc.title }}</span>
          </button>
        </div>

      </div>

      <!-- =========================================================================
           3. 右侧当前页面大纲 (TOC · On This Page)
           ========================================================================= -->
      <aside class="hidden xl:block w-56 shrink-0 sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto pl-6 py-6 border-l border-slate-100 space-y-3">
        <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
          本页大纲
        </div>
        <nav class="space-y-1 text-xs">
          <button
            v-for="heading in currentHeadings"
            :key="heading.id"
            @click="scrollToHeading(heading.id)"
            class="w-full text-left py-1.5 px-2 rounded-md transition-all duration-200 truncate cursor-pointer select-none flex items-center gap-1.5"
            :class="[
              activeHeadingId === heading.id 
                ? 'bg-blue-50 text-blue-600 font-semibold border-l-2 border-blue-600 pl-2 shadow-2xs' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border-l-2 border-transparent',
              heading.type === 'h3' ? 'pl-4 text-[11px]' : ''
            ]"
          >
            <span class="truncate">{{ heading.content }}</span>
          </button>
        </nav>
      </aside>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import hljs from 'highlight.js/lib/core'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import bash from 'highlight.js/lib/languages/bash'
import json from 'highlight.js/lib/languages/json'

hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('python', python)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('json', json)

const searchQuery = ref('')
const mobileSidebarOpen = ref(false)
const copiedIndex = ref<number | null>(null)
const currentDocId = ref('overview')

// 文档分类大纲导航
const docSections = [
  {
    title: '新手入门指南',
    items: [
      { id: 'overview', title: '平台功能总览', badge: '指南' },
      { id: 'api-key-setup', title: '多引擎接入与密钥配置' },
      { id: 'quickstart-guide', title: '3 分钟上手多模态创作' }
    ]
  },
  {
    title: '核心工作区手册',
    items: [
      { id: 'chat-guide', title: '智能对话与深度推理', badge: '核心' },
      { id: 'image-guide', title: '灵感画板与无限画布' },
      { id: 'workflow-guide', title: '多模态节点工作流', badge: '新增' },
      { id: 'voice-guide', title: '智能语音合成与转写' },
      { id: 'prompt-guide', title: '提示词工程库' }
    ]
  },
  {
    title: '扩展实验模块',
    items: [
      { id: 'scenario-guide', title: '第13号列车' },
      { id: 'game-guide', title: '永恒之刃' }
    ]
  },
  {
    title: '帮助与排错',
    items: [
      { id: 'faq', title: '常见问题与排错 (FAQ)' },
      { id: 'feedback', title: '联系与开源社区' }
    ]
  }
]

// 同步至最新架构的帮助中心正文
const docContents: Record<string, any> = {
  overview: {
    title: '平台功能总览',
    sectionTitle: '新手入门指南',
    description: 'MagicForge 是模块化、可扩展、本地优先的多模态 AI 工作台与工作流平台，通过统一模型网关连接云端算力、本机服务与浏览器端 WebGPU。',
    blocks: [
      { type: 'h2', id: 'what-is', content: '关于 MagicForge' },
      { type: 'p', content: 'MagicForge 采用五层解耦架构：底层以纯 TypeScript 实现统一 AI Gateway、Dexie IndexedDB 本地存储与 DAG 节点工作流内核，上层按工作区组织对话、画布、工作流与语音能力，并支持将独立开发的交互模块平滑挂载进平台。' },
      { type: 'h2', id: 'matrix', content: '核心工作区矩阵' },
      { type: 'table', headers: ['工作区', '路由', '核心能力', '数据持久化'], rows: [
        ['智能对话', '/api-demo', '三轨模型切换、流式思维链、图文多模态、内联画图与语音录入/朗读', 'IndexedDB threads'],
        ['灵感画板', '/ai-image', '文生图、图生图派生、Seed 同源变体、点阵无限画布与模板画廊', 'IndexedDB canvases / assets'],
        ['节点工作流', '/workflow', '强类型 DAG 连线编排（文本 / 推理 / 图像 / 语音）、拓扑排版与 JSON 导入导出', 'IndexedDB workflows'],
        ['智能语音', '/ai-audio', 'TTS 拟真语音合成、多音色调节与 ASR 音频转写', '实时接口直连'],
        ['提示词工程库', '/prompt-library', '分类 Prompt 检索与一键注入智能对话', '本地预设与状态']
      ]},
      { type: 'h2', id: 'arch-design', content: '架构亮点' },
      { type: 'steps', items: [
        { title: '三轨统一模型路由', desc: '通过顶部的模型选择器自由切换 OpenAI 兼容云端 API、本机 Ollama / LM Studio 与浏览器端 WebGPU（WebLLM）。' },
        { title: '无静默默认保底', desc: '模型列表全部从真实接口或本机探测动态获取，不内置硬编码默认模型或假图兜底，确保结果与报错真实透明。' },
        { title: '本地优先存储（IndexedDB）', desc: '会话、画布节点、资产与工作流图谱默认保存在浏览器 Dexie.js（IndexedDB）中，自动迁移旧版 localStorage/sessionStorage 数据。' }
      ]}
    ]
  },
  'api-key-setup': {
    title: '多引擎接入与密钥配置',
    sectionTitle: '新手入门指南',
    description: '支持云端 OpenAI 兼容接口、本机 Ollama / LM Studio 服务以及免密钥的浏览器端 WebGPU 离线推理。',
    blocks: [
      { type: 'h2', id: 'cloud-api', content: '轨道一：云端 OpenAI 兼容接口' },
      { type: 'p', content: '点击顶部导航栏右侧的钥匙图标打开「模型与服务配置」弹窗，可选择 SiliconFlow、DeepSeek 官方、OpenRouter 或自定义 OpenAI 兼容网关，填入 API Key 后即可自动拉取该账号下真实可用的对话、图像与语音模型。' },
      { type: 'tip', title: '隐私与安全说明', content: '您在界面输入的 API Key 仅驻留当前会话内存，不会写入 localStorage 持久化明文；浏览器直连目标接口，不经过任何第三方中转服务器。本地研发如需自动预填，可在 .env 中配置 VITE_DEEPSEEK_API_KEY。' },
      { type: 'h2', id: 'local-service', content: '轨道二：本机 Ollama / LM Studio' },
      { type: 'p', content: '在配置弹窗切换至「本地服务」标签，系统会自动探测本机 http://localhost:11434（Ollama）与 http://localhost:1234（LM Studio），并支持直接在界面中拉取或删除 Ollama 模型。' },
      { type: 'code', lang: 'bash', code: `# Windows PowerShell 允许浏览器跨域直连 Ollama（设置后重启 Ollama）
[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")

# macOS 允许浏览器跨域直连 Ollama
launchctl setenv OLLAMA_ORIGINS "*"` },
      { type: 'h2', id: 'webgpu', content: '轨道三：浏览器端 WebGPU 离线推理' },
      { type: 'p', content: '在支持 WebGPU 的桌面版 Chrome / Edge 中，打开智能对话的模型选择器并切换至「浏览器离线」轨道，首次下载模型权重缓存至浏览器后即可断网推理，无需任何 API Key。' }
    ]
  },
  'quickstart-guide': {
    title: '3 分钟上手多模态创作',
    sectionTitle: '新手入门指南',
    description: '使用顶部扁平导航直达各个工作区，或在节点工作流中一次串联文本、图像与语音。',
    blocks: [
      { type: 'h2', id: 'demo-walkthrough', content: '推荐体验路径' },
      { type: 'steps', items: [
        { title: '第一步：接入模型引擎', desc: '点击顶栏钥匙图标配置云端 API Key，或连接本机 Ollama / 加载浏览器 WebGPU 离线模型。' },
        { title: '第二步：在智能对话中完成推理构思', desc: '通过顶部导航进入「智能对话」，显式选择可用模型即可开启流式对话、思维链解析，还可直接在输入框内切换绘图与语音录入。' },
        { title: '第三步：在节点工作流中串联多模态', desc: '进入「工作流」（/workflow），从右上角模板下拉选择「创意扩写 → 视觉生成」或「脚本 → 并行配图与配音」，点击「运行工作流」即可自动依次执行。' }
      ]},
      { type: 'tip', title: '跨工作区联动', content: '对话中生成的图像可直接一键送入「灵感画板」无限画布继续图生图派生；工作流生成的图像也会自动沉淀到 IndexedDB assets 表中。' }
    ]
  },
  'chat-guide': {
    title: '智能对话与深度推理',
    sectionTitle: '核心工作区手册',
    description: '掌握三轨模型切换、流式思维链（<think> 与 reasoning_content）解析、多模态输入与 IndexedDB 会话管理。',
    blocks: [
      { type: 'h2', id: 'reasoning', content: '流式思维链解析' },
      { type: 'p', content: '统一 AI Gateway 会自动识别云端 reasoning_content 字段以及 Ollama / LM Studio / WebLLM 正文中内嵌的 <think>...</think> 标签，实时拆分为独立可折叠的思考过程与正式回答。' },
      { type: 'code', lang: 'typescript', code: `// src/core/ai/gateway.ts 统一流式输出拆分
interface ParsedMessage {
  reasoning: string; // 思考过程
  content: string;   // 最终回答正文
}` },
      { type: 'h2', id: 'params-guide', content: '常用推理参数对照' },
      { type: 'table', headers: ['参数名称', '推荐范围', '作用说明'], rows: [
        ['Temperature', '0.2 ~ 0.8', '越低越严谨确定（适合代码与推导），越高越发散（适合创意写作）'],
        ['Max Tokens', '1024 ~ 8192', '控制单次输出长度上限'],
        ['System Prompt', '自定义文本', '为当前会话设定角色、语气与输出格式约束']
      ]},
      { type: 'h2', id: 'multimodal', content: '多模态与持久化能力' },
      { type: 'p', content: '会话历史默认保存在浏览器 IndexedDB threads 表中；支持图文输入、对话内文生图（需当前 Key 拥有图像模型）、麦克风语音转写与回答朗读，且支持一键送入灵感画板无限画布。' }
    ]
  },
  'image-guide': {
    title: '灵感画板与无限画布',
    sectionTitle: '核心工作区手册',
    description: '基于点阵无限画布管理多模型生成图像，记录图生图与同 Seed 变体的派生血缘。',
    blocks: [
      { type: 'h2', id: 'canvas-features', content: '无限画布核心操作' },
      { type: 'steps', items: [
        { title: '动态模型列表', desc: '仅展示当前 API Key 实际可用的图像模型；未配置密钥或无可用图像模型时会明确提示。' },
        { title: '拖拽与缩放', desc: '按住背景拖拽或使用 Space + 拖拽平移画布，滚轮以光标为中心缩放，支持拖拽本地图片作为参考图节点。' },
        { title: '派生血缘与自动排版', desc: '选中任意节点可点击「以此图生图」或「同 Seed 变体」，系统会以贝塞尔连线记录父子派生关系，并持久化到 IndexedDB canvases 表。' }
      ]},
      { type: 'h2', id: 'formula', content: '提示词编写建议' },
      { type: 'code', lang: 'bash', code: `# 通用结构：主体 + 环境 + 风格媒介 + 光影色彩 + 画质修饰
a floating glass library above a sea of clouds, soft morning light through prisms, minimalist architectural photography` }
    ]
  },
  'workflow-guide': {
    title: '多模态节点工作流',
    sectionTitle: '核心工作区手册',
    description: '基于纯 TypeScript DAG 内核（src/core/workflow/）实现文本、推理、图像与语音节点的自由编排与串联运行。',
    blocks: [
      { type: 'h2', id: 'wf-nodes', content: '内置核心节点类型' },
      { type: 'table', headers: ['节点', '输入端口', '输出端口', '职责说明'], rows: [
        ['文本输入 (prompt)', '无', 'text', '提供工作流初始创意、需求或提示词'],
        ['大模型推理 (llm)', 'text', 'text', '支持 {{input}} 模板、System Prompt 与 <think> 自动剥离'],
        ['图像生成 (image)', 'text / image', 'image / text', '根据上游提示词与可选参考图调用真实图像模型出图'],
        ['语音合成 (tts)', 'text', 'audio', '将上游文本合成为可内联播放的音频流']
      ]},
      { type: 'h2', id: 'wf-usage', content: '操作与执行机制' },
      { type: 'steps', items: [
        { title: '强类型端口连线', desc: '从节点右侧输出圆点拖拽至兼容类型的左侧输入圆点即可连线（文本/图像/音频严格校验，自动禁止自环）；点击连线即可选中删除。' },
        { title: '拓扑调度与局部运行', desc: '执行器采用 Kahn 拓扑排序并自动检测循环依赖。选中任意节点后点击「仅运行到此节点」，只会重算其上游依赖子图。' },
        { title: '模板、排版与备份', desc: '顶部内置 3 个跨模态模板，支持一键拓扑自动排版、防抖自动保存至 IndexedDB，以及工作流 JSON 导入导出。' }
      ]}
    ]
  },
  'voice-guide': {
    title: '智能语音合成与转写',
    sectionTitle: '核心工作区手册',
    description: '通过统一 AI Gateway 接入云端语音合成（TTS）与音频转写（ASR）模型。',
    blocks: [
      { type: 'h2', id: 'tts-steps', content: '使用流程' },
      { type: 'steps', items: [
        { title: '准备文本或音频', desc: '在 TTS 模式输入待合成文本，或在 ASR 模式上传/录制音频文件。' },
        { title: '选择模型与音色参数', desc: '根据当前 API Key 可用语音模型选择合适的引擎、音色与语速。' },
        { title: '试听与下载', desc: '合成完成后可在内置波形播放器中即时试听并下载音频文件。' }
      ]},
      { type: 'tip', title: '停顿控制技巧', content: '合理使用逗号、省略号与破折号可显著改善语音合成的呼吸感与停顿节奏。' }
    ]
  },
  'prompt-guide': {
    title: '提示词工程库',
    sectionTitle: '核心工作区手册',
    description: '检索结构化高质量 Prompt 模板并一键载入智能对话，也可结合 CRISPE 框架自建系统人设。',
    blocks: [
      { type: 'h2', id: 'crispe-framework', content: 'CRISPE 提示词框架' },
      { type: 'steps', items: [
        { title: 'C (Capacity / 角色)', desc: '明确模型所扮演的专业领域与经验背景。' },
        { title: 'R (Role / 人设)', desc: '补充具体技能栈、方法论或视角限定。' },
        { title: 'I (Insight / 背景)', desc: '提供项目上下文、约束条件与目标受众。' },
        { title: 'S (Statement / 任务)', desc: '精准描述期望产出的具体动作与交付物。' },
        { title: 'P (Personality / 风格)', desc: '约定行文风格、结构层级与严谨程度。' },
        { title: 'E (Experiment / 示例)', desc: '给出 1–2 个输入/输出示例以收敛格式稳定性。' }
      ]}
    ]
  },
  'scenario-guide': {
    title: '第13号列车',
    sectionTitle: '扩展实验模块',
    description: '独立的互动叙事实验模块，演示状态机分支、记忆碎片收集与按需 LLM 增强对话。',
    blocks: [
      { type: 'h2', id: 'story-worldview', content: '模块说明' },
      { type: 'p', content: '第13号列车属于平台可插拔扩展实验模块（/scenario），支持离线原版剧本零延迟体验，也可在配置模型后开启 AI 动态场景生成与分支推演。' }
    ]
  },
  'game-guide': {
    title: '永恒之刃',
    sectionTitle: '扩展实验模块',
    description: '独立的交互式状态推演实验模块，展示外部互动项目挂载至平台的参考模式。',
    blocks: [
      { type: 'h2', id: 'game-intro', content: '模块说明' },
      { type: 'p', content: '永恒之刃（/game）作为可插拔模块独立运行，模型切换直接复用平台全局设置弹窗，与核心工作区内核保持解耦。' }
    ]
  },
  faq: {
    title: '常见问题与排错 (FAQ)',
    sectionTitle: '帮助与排错',
    description: '高频配置、模型选择与本地存储问题排查指南。',
    blocks: [
      { type: 'h2', id: 'faq-1', content: 'Q1：提示「请先在模型选择器中选择一个可用模型」？' },
      { type: 'p', content: 'MagicForge 已移除全部硬编码默认保底模型。请先在模型选择器中配置云端 API Key 后从实时列表选择，或连接本机 Ollama / 加载浏览器 WebGPU 模型。' },
      { type: 'h2', id: 'faq-2', content: 'Q2：生图或对话报错 401 / 余额不足？' },
      { type: 'p', content: '平台不再在接口报错时伪造本地假图或默认推荐。请检查 API Key 是否完整有效、当前账号余额是否充足，以及所选模型是否在当前 Key 授权范围内。' },
      { type: 'h2', id: 'faq-3', content: 'Q3：本机 Ollama 服务显示无法连接？' },
      { type: 'p', content: '请确认 Ollama 已启动，且已设置环境变量 OLLAMA_ORIGINS="*" 允许浏览器跨域直连，设置后需要完全退出并重启 Ollama。' },
      { type: 'h2', id: 'faq-4', content: 'Q4：数据保存在哪里？会丢失吗？' },
      { type: 'p', content: '对话会话、画布节点、资产与工作流均保存在当前浏览器的 IndexedDB（magicforge_db）中，刷新页面不会丢失；清理浏览器站点数据前建议通过工作流 JSON 导出做好备份。' }
    ]
  },
  feedback: {
    title: '联系与开源社区',
    sectionTitle: '帮助与排错',
    description: '欢迎提交 Issue、建议或参与共建。',
    blocks: [
      { type: 'h2', id: 'channels', content: '交流与支持渠道' },
      { type: 'steps', items: [
        { title: '开源代码仓库', desc: '访问 GitHub (github.com/NanChen042/magicforge) 提交 Issue 或 Pull Request。' },
        { title: '技术博客', desc: '访问 CSDN (blog.csdn.net/nanchen_J) 阅读架构与实践文章。' },
        { title: '微信交流', desc: '在首页页脚点击「微信交流」获取联系方式。' }
      ]}
    ]
  }
}

// 搜索过滤
const filteredNavSections = computed(() => {
  if (!searchQuery.value.trim()) return docSections
  const query = searchQuery.value.toLowerCase()
  return docSections
    .map(section => ({
      ...section,
      items: section.items.filter(item => 
        item.title.toLowerCase().includes(query) ||
        (docContents[item.id] && docContents[item.id].description.toLowerCase().includes(query))
      )
    }))
    .filter(section => section.items.length > 0)
})

const currentDoc = computed(() => {
  return docContents[currentDocId.value] || docContents['overview']
})

const currentHeadings = computed(() => {
  return currentDoc.value.blocks.filter((b: any) => b.type === 'h2' || b.type === 'h3')
})

const activeHeadingId = ref('')

watch(currentDocId, () => {
  nextTick(() => {
    activeHeadingId.value = currentHeadings.value[0]?.id || ''
  })
}, { immediate: true })

function scrollToHeading(id: string) {
  activeHeadingId.value = id
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// 扁平化所有文章以计算上一篇/下一篇
const allDocsList = computed(() => {
  const list: { id: string; title: string }[] = []
  docSections.forEach(sec => {
    sec.items.forEach(it => list.push(it))
  })
  return list
})

const currentIndex = computed(() => {
  return allDocsList.value.findIndex(d => d.id === currentDocId.value)
})

const prevDoc = computed(() => {
  if (currentIndex.value > 0) return allDocsList.value[currentIndex.value - 1]
  return null
})

const nextDoc = computed(() => {
  if (currentIndex.value < allDocsList.value.length - 1) return allDocsList.value[currentIndex.value + 1]
  return null
})

function selectDoc(id: string) {
  currentDocId.value = id
  const mainEl = document.querySelector('main')
  if (mainEl) {
    mainEl.scrollTo({ top: 0, behavior: 'smooth' })
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function highlightCode(code: string, lang: string) {
  try {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  } catch (e) {
    return code
  }
}

function copyCode(code: string, index: number) {
  navigator.clipboard.writeText(code)
  copiedIndex.value = index
  setTimeout(() => {
    if (copiedIndex.value === index) copiedIndex.value = null
  }, 2000)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.4);
  border-radius: 4px;
}
</style>
