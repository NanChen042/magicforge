# MagicForge

**模块化、可扩展、本地优先的多模态 AI 工作台与工作流平台。**

基于 **Vue 3 + TypeScript + Vite 7 + Pinia + Tailwind CSS v4 + Dexie.js** 构建，统一接入云端 OpenAI 兼容接口、本机推理服务（Ollama / LM Studio）与浏览器端 WebGPU 离线引擎（WebLLM），整合对话推理、无限画布、多模态 DAG 节点工作流与语音工坊。

长期架构分层与演进规范见 [ARCHITECTURE.md](./ARCHITECTURE.md)。

---

## 核心特性

- **三轨统一模型路由**：在同一工作区内按需切换：
  - **云端接口**：兼容 SiliconFlow、DeepSeek 官方、OpenRouter 及任意 OpenAI 兼容网关；
  - **本机服务**：自动探测本机 `Ollama` / `LM Studio`，支持 Ollama 模型在线拉取与删除；
  - **浏览器离线**：基于 `@mlc-ai/web-llm` 的 WebGPU 本地推理，首次缓存后可断网复用。
- **统一 `AI Gateway`（无静默保底）**：全部对话、图像、语音合成/转写与模型列表请求均收敛至 `src/core/ai/gateway.ts`，统一鉴权、流式 `<think>` 推理链拆解、取消信号与错误上报；**不内置硬编码默认模型或假图渲染兜底**，未选定模型或接口报错时如实提示。
- **Local-First 本地持久化（`Dexie.js / IndexedDB`）**：统一以 `projects / threads / canvases / assets / workflows` 五张表存储会话、画布节点、生成资产与工作流图谱，兼容自动迁移旧版 `localStorage` / `sessionStorage` 数据，并支持 JSON 导入导出。
- **多模态 DAG 节点工作流（`/workflow`）**：纯 TypeScript 节点注册表 + Kahn 拓扑排序执行器，支持 `文本输入 → 大模型推理 → 图像生成 / 语音合成` 自由连线编排、单节点祖先子图运行、内置模板、自动排版与 JSON 备份。
- **WebGL 动态视觉与交互**：全站共用冰蓝流光 WebGL 背景（`ShaderArt.vue`）、首页跨板块飞行的粒子雕塑（`ParticleAgent.vue`）、对话空状态文字粒子聚合（`ParticleTitle.vue`）以及克莱因蓝揭幕页脚贴纸交互（`StickerSwapWordmark.vue`）。

---

## 工作区与路由

| 路由 | 模块 | 说明 |
| :--- | :--- | :--- |
| `/` | 首页 | 产品架构总览、三轨引擎路由图与交互式粒子主视觉 |
| `/api-demo` | 智能对话 | 三轨模型切换、流式思维链展示、多模态图文对话、语音录入/朗读与会话历史 |
| `/ai-image` | 灵感画板 | 文生图、图生图派生、Seed 同源变体、点阵无限画布与模板画廊 |
| `/workflow` | 节点工作流 | 多模态 DAG 编排画布（文本 / 推理 / 图像 / 语音串联、拓扑排版、JSON 导入导出） |
| `/ai-audio` | 智能语音 | 文本转语音（TTS）、多音色调节与音频转写（ASR） |
| `/prompt-library` | 提示词工程库 | 分类提示词检索与一键载入智能对话 |
| `/docs` | 帮助中心 | 内置使用指南、三轨接入说明与常见问题排错 |
| `/scenario` | 第13号列车（实验） | 独立可插拔的互动叙事模块 |
| `/game` | 永恒之刃（实验） | 独立可插拔的互动推演模块 |

---

## 目录结构

```text
magicforge/
├── public/                        # 静态图标与 SPA 重定向配置
├── src/
│   ├── core/                      # 纯 TypeScript 领域核心层（零 Vue 依赖）
│   │   ├── ai/
│   │   │   └── gateway.ts         # 统一 AI Gateway 与 TransportAdapter 契约
│   │   ├── storage/
│   │   │   ├── db.ts              # Dexie IndexedDB 数据库定义（v2）
│   │   │   ├── types.ts           # Project / Thread / Canvas / Asset / Workflow 模型
│   │   │   └── repository.ts      # StorageAdapter 与旧版数据自动迁移
│   │   └── workflow/
│   │       ├── types.ts           # 强类型端口与节点 Schema 定义
│   │       ├── registry.ts        # 可扩展节点注册表（prompt / llm / image / tts）
│   │       ├── runner.ts          # Kahn 拓扑排序 DAG 执行器
│   │       └── templates.ts       # 内置模板与 JSON 导入导出校验
│   ├── components/
│   │   ├── home/                  # 首页各区块（Hero / Value / Matrix / Footer）
│   │   ├── deepseek/              # 对话工作台子组件（ModelSelector / ChatPanel / Config）
│   │   ├── image-generator/       # 无限画布与画廊子组件
│   │   ├── workflow/              # 工作流画布与检查器（WorkflowCanvas / WorkflowInspector）
│   │   ├── common/                # 全局模型与服务配置弹窗（ApiConfigModal）
│   │   └── ui/                    # 视觉原语（ShaderArt / ParticleAgent / ParticleTitle / StickerSwapWordmark）
│   ├── views/                     # 路由视图入口
│   ├── composables/               # Vue 组合式状态与动作封装
│   ├── services/                  # OpenAI 兼容客户端、Ollama/LM Studio 探测与 WebLLM 服务
│   ├── stores/                    # Pinia 全局状态（api / prompt / game）
│   ├── constants/                 # 模型预设、能力映射与页脚贴纸资源
│   ├── router/                    # Vue Router 路由表
│   └── utils/                     # Markdown、防抖、剪贴板、粒子引擎与音频工具
├── ARCHITECTURE.md                # 长期架构规范与演进路线图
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
cp .env.example .env   # 可选：留空也可在页面内直接配置或使用本地/离线模型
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

- 页面内输入的云端 API Key **仅驻留当前会话内存**，不写入 `localStorage` 持久化明文，浏览器直连目标接口，不经过任何第三方中转服务器。
- 会话记录、画布节点、资产引用与工作流图谱默认全部保存在浏览器本地 IndexedDB 中。
