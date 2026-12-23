# MagicForge

**模块化、可扩展、本地优先的多模态 AI 工作台与工作流平台。**

基于 **Vue 3 + TypeScript + Vite 7 + Pinia + Tailwind CSS v4 + Dexie.js + Supabase** 构建，统一接入云端 OpenAI 兼容接口、本机推理服务（Ollama / LM Studio）与浏览器端 WebGPU 离线引擎（WebLLM），整合对话推理、文档解析与生成、可扩展工具调用、无限画布、多模态 DAG 节点工作流与语音工坊。

长期架构分层与演进规范见 [ARCHITECTURE.md](./ARCHITECTURE.md)。

---

## 核心特性

- **三层模型管理与三轨统一路由**：
  - **云端接口**：兼容 SiliconFlow、DeepSeek 官方、OpenRouter 及任意 OpenAI 兼容网关，支持厂商独立凭据、默认功能槽位（对话 / 思考 / 视觉）、官方 AI 品牌 SVG 图标与 `enable_thinking` 混合思考原位开关；
  - **本机服务**：自动探测本机 `Ollama` / `LM Studio`，支持 Ollama 模型在线拉取与删除；
  - **浏览器离线**：基于 `@mlc-ai/web-llm` 的 WebGPU 本地推理，首次缓存后可断网复用。
- **可扩展工具调用与文档工作流**：
  - 内置 `web_search`（通过 Supabase Edge Function 轻量代理聚合 Tavily / DuckDuckGo / Wikipedia / Wikimedia Commons）、`generate_image`（默认支持免费 `Kwai-Kolors/Kolors`，对话内 Bento 多图画廊与灯箱）、`create_document`（纯前端生成 `.docx` / `.md` / `.txt` / `.csv` / `.html` 并支持一键导出 PDF）与 `get_current_time`；
  - 支持直接粘贴截图或拖入 PDF / Word / Markdown / CSV / JSON / 代码文件进行浏览器端纯本地解析；
  - 支持结构化可视化解释图块（`layers` 分层架构、`compare` 对比卡片、`showcase` 图文清单/双列卡片）并支持逐项流式容错渲染。
- **统一 `AI Gateway`**：全部对话、图像、语音合成/转写与模型列表请求均收敛至 `src/core/ai/gateway.ts`，统一鉴权、流式 `<think>` 推理链拆解、混合思考参数透传、取消信号与错误上报。
- **Local-First 本地持久化 + Supabase 云同步**：
  - 默认以 `Dexie.js / IndexedDB` 存储 `projects / threads / canvases / assets / workflows`；
  - 支持 **GitHub OAuth 一键登录**，登录后通过 Supabase Postgres（严格 RLS 用户隔离）双向合并同步对话、画布、资产与工作流；**API Key 始终仅保留在当前浏览器本地，绝不同步上云**。
- **多模态 DAG 节点工作流（`/workflow`）**：纯 TypeScript 节点注册表 + Kahn 拓扑排序执行器，支持 `文本输入 → 大模型推理 → 图像生成 / 语音合成` 自由连线编排、单节点祖先子图运行、内置模板、自动排版与 JSON 备份。
- **WebGL 动态视觉与光学液态玻璃**：全站共用冰蓝流光 WebGL 背景（`ShaderArt.vue`）、首页跨板块飞行的粒子雕塑（`ParticleAgent.vue`）、对话空状态文字粒子聚合（`ParticleTitle.vue`）、零磨砂光学折射液态玻璃导航（`LiquidGlass.vue`）以及克莱因蓝揭幕页脚贴纸交互（`StickerSwapWordmark.vue`）。

---

## 工作区与路由

| 路由 | 模块 | 说明 |
| :--- | :--- | :--- |
| `/` | 首页 | 产品架构总览、三轨引擎路由图与交互式粒子主视觉 |
| `/api-demo` | 智能对话 | 三轨模型切换、流式思维链与原位思考开关、工具调用、文档解析/生成、多模态画廊与语音交互 |
| `/ai-image` | 灵感画板 | 文生图、图生图派生、Seed 同源变体、点阵无限画布与模板画廊 |
| `/workflow` | 节点工作流 | 多模态 DAG 编排画布（文本 / 推理 / 图像 / 语音串联、拓扑排版、JSON 导入导出） |
| `/ai-audio` | 智能语音 | 文本转语音（TTS）、多音色调节与音频转写（ASR） |
| `/prompt-library` | 提示词工程库 | 分类提示词检索与一键载入智能对话 |
| `/docs` | 帮助中心 | 内置使用指南、三轨接入说明与常见问题排错 |
| `/scenario` | 实验室 · 第13号列车 | 独立可插拔的互动叙事模块 |
| `/game` | 实验室 · 永恒之刃 | 独立可插拔的互动推演模块 |

---

## 目录结构

```text
magicforge/
├── public/                        # 静态图标与 SPA 重定向配置
├── src/
│   ├── core/                      # 纯 TypeScript 领域核心层
│   │   ├── ai/
│   │   │   ├── gateway.ts         # 统一 AI Gateway 与 TransportAdapter 契约
│   │   │   └── tools.ts           # 可扩展对话工具注册表（搜索/生图/文档/时间）
│   │   ├── storage/
│   │   │   ├── db.ts              # Dexie IndexedDB 数据库定义（v2）
│   │   │   ├── types.ts           # Project / Thread / Canvas / Asset / Workflow 模型
│   │   │   ├── repository.ts      # StorageAdapter 与旧版数据自动迁移
│   │   │   └── cloudSync.ts       # Supabase 双向合并与防抖写穿透同步
│   │   └── workflow/              # DAG 节点注册表、Kahn 执行器与内置模板
│   ├── components/
│   │   ├── home/                  # 首页各区块（Hero / Value / Matrix / Footer）
│   │   ├── deepseek/              # 对话工作台（ModelSelector / ChatPanel / ChatToolCalls / Gallery / SourcePopover）
│   │   ├── image-generator/       # 无限画布、DiffusionLoader 与画廊子组件
│   │   ├── workflow/              # 工作流画布与检查器
│   │   ├── common/                # 全局三层模型与服务配置弹窗（ApiConfigModal）
│   │   └── ui/                    # 视觉原语（LiquidGlass / AgentProgress / ParticleAgent / ParticleTitle）
│   ├── views/                     # 路由视图入口
│   ├── composables/               # Vue 组合式状态与动作封装
│   ├── services/                  # OpenAI 兼容客户端、Ollama/LM Studio、WebLLM 与 Supabase 客户端
│   ├── stores/                    # Pinia 全局状态（api / auth / prompt / game）
│   ├── constants/                 # 模型预设、能力协议与混合思考识别
│   ├── router/                    # Vue Router 路由表
│   └── utils/                     # Markdown/可视化图块解析、文档解析与 Word/PDF 导出
├── ARCHITECTURE.md                # 长期架构规范与演进路线图
├── .env.example                   # Supabase 前端公开环境变量模板
├── index.html
├── package.json
└── vite.config.ts
```

---

## 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 8

### 安装与启动

```bash
pnpm install
cp .env.example .env   # 填入 VITE_SUPABASE_URL 与 VITE_SUPABASE_PUBLISHABLE_KEY
pnpm dev
```

### 常用命令

```bash
pnpm type-check   # 运行 vue-tsc 严格类型检查
pnpm build        # 生产环境构建（输出至 dist/）
pnpm preview      # 本地预览 dist/ 构建产物
```

---

## 隐私与安全

- 页面内输入的云端 API Key **始终仅留在当前浏览器**（可选择开启本地 `localStorage` 记住，仅当前设备可见），**绝不同步到 Supabase 数据库**；浏览器直连目标推理接口。
- 对话、画布、资产与工作流默认保存在本地 IndexedDB；启用 GitHub 登录后通过 Supabase Postgres 严格 RLS 策略按 `auth.uid()` 隔离进行云端双向同步。
- `web-search` Supabase Edge Function 代理仅做无状态检索转发，不读写用户数据表或存储任何密钥。
