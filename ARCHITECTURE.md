# MagicForge 架构规范与演进总纲

> 本文档是 MagicForge 项目的长期架构与工程规范基准。所有新增功能、重构与外部模块迁移均须遵循以下原则，避免随功能增长退化为耦合的页面拼盘。

---

## 1. 产品定位（Product Positioning）

**MagicForge：模块化、可扩展的多模态 AI 工作台与工作流平台（Modular Multimodal AI Workspace & Workflow Platform）。**

- **核心底座**：以「多引擎模型路由 + 无限画布工作流 + 多模态创作工具」为核心，统一承载对话推理、图像生成、语音合成与转写等能力。
- **扩展边界**：通过清晰的模块化边界与纯 TypeScript 核心接口，未来独立开发的垂直行业模板或包含 AI 算法 / NPC 的外部项目，均可作为可插拔模块平滑迁移并挂载进平台，无需修改或耦合内核代码。

---

## 2. 五层解耦架构（5-Layer Architecture）

```text
┌──────────────────────────────────────────────────────────────────────┐
│ L5. 可插拔业务模块与行业模板层 (Pluggable Modules & Industry Packs)    │
│     行业工作流模板（JSON）/ 外部迁移模块（如独立互动项目、AI NPC 实验）  │
├──────────────────────────────────────────────────────────────────────┤
│ L4. 核心工作区壳层 (Core Workspaces)                                  │
│     智能对话与推理  |  多模态无限画布  |  语音工坊与资产库               │
├──────────────────────────────────────────────────────────────────────┤
│ L3. 编排与扩展内核 (Execution & Plugin Kernel)                        │
│     强类型节点 Schema  |  DAG 执行器  |  Skill / Tool / MCP 注册表     │
├──────────────────────────────────────────────────────────────────────┤
│ L2. 领域核心层 (src/core/ · 纯 TypeScript，100% 脱离 Vue 组件)        │
│     ai/gateway.ts  |  storage/ (Dexie v2)  |  workflow/ (DAG 引擎)   │
├──────────────────────────────────────────────────────────────────────┤
│ L1. 运行时与多端适配层 (Platform & Transport Adapters)                │
│     Web / PWA (直连 + WebGPU) | Tauri 2 桌面端 | 可选轻 BFF 云端后端    │
└──────────────────────────────────────────────────────────────────────┘
```

### 关键解耦契约
- **统一模型调用（`TransportAdapter` / `AI Gateway`）**：上层工作区只调用统一能力接口，不感知底层是 Cloud API（SiliconFlow / DeepSeek / OpenRouter）、本机服务（Ollama / LM Studio）、浏览器端 WebGPU，还是未来的后端代理网关。
- **统一数据持久化（`StorageAdapter`）**：以 `Project / Asset / Thread / Canvas` 为标准领域模型，屏蔽 `IndexedDB`、桌面端本地文件系统与云端同步之间的差异，杜绝通过 `sessionStorage` 硬编码跨页传值。

---

## 3. 前端工程与样式规范

1. **样式方案**：坚持 **Tailwind CSS v4（原子化 CSS） + `src/assets/main.css` 语义化 Design Tokens**（品牌主色 `#2563eb`、背景、边框、圆角、阴影集中管理），避免维护膨胀的全局 SCSS。
2. **组件库策略**：**不再引入新的重型组件库**，并逐步剥离现有 Element Plus（当前单包约 232 kB），向轻量无头交互原语（Reka UI / shadcn-vue 思路）+ Tailwind CSS 过渡，保持全站视觉与无障碍行为完全可控。
3. **代码整洁红线**：
   - 单个 Vue 组件原则上不超过 **400 行**，超出时必须按职责拆分视图、状态与纯逻辑；
   - 业务组件禁止直接编写原始 `fetch()` 或各自 `new ProviderClient()`，统一经由 `AI Gateway` 调用；
   - 废弃组件与未引用静态资源必须随重构立即清理；
   - `src/core/` 下纯 TypeScript 核心逻辑（流式解析、节点调度、存储迁移）应逐步纳入 **Vitest** 单元测试。
4. **GPU 与渲染预算**：
   - 谨慎评估同屏双 WebGL 场景（如首页 `ShaderArt` + `ParticleAgent`）对核显轻薄本与移动端的帧率与功耗影响；
   - 应为低配设备、省电模式及 `prefers-reduced-motion` 提供自动降频、降采样或 CSS 静态渐变降级策略。

---

## 4. 渐进式全栈与多端路线图

**核心策略：架构上全栈就绪，运维上按需演进，避免过早承担重型服务端成本。**

| 阶段 | 形态 | 核心目标 |
| :--- | :--- | :--- |
| **Phase 1（已完成）** | **规范地基与负债清理** | 清理死文件、确立本规范文档、统一克制专业的产品表达 |
| **Phase 2（已完成）** | **统一 `AI Gateway` 收口** | 收敛全站模型调用至 `src/core/ai/gateway.ts`，统一鉴权、错误处理、流式 `<think>` 解析、去硬编码保底模型与取消信号 |
| **Phase 3（已完成）** | **Local-First 资产层（IndexedDB）** | 引入 `Dexie.js` 持久化 `projects / assets / threads / canvases / workflows`，自动迁移旧版存储并支持 JSON 导入导出 |
| **Phase 4A（已完成）** | **多模态 DAG 工作流内核与节点画布** | 落地纯 TS 节点注册表、Kahn 拓扑 DAG 执行器、内置模板、JSON 导入导出及 `/workflow` 节点编排工作台（文本 / 推理 / 图像 / 语音串联） |
| **Phase 4B（规划中）** | **域驱动拆分、单测与多端 Shell** | 渐进重命名旧路由与视图（`/api-demo` → `/chat`）、拆分超大组件、补充 Vitest 核心单测；按需套壳 **Tauri 2** 桌面端或接入轻 BFF（Hono / Cloudflare Workers + Postgres / R2） |

---

## 5. 文档单一事实源（Documentation Source of Truth）

历史遗留的根目录 `docs/`、`assets/`、`Kolors_AI_Studio.md`、`llms*.txt` 及空的 `src/docs/` 已完成清理，全站文档统一收敛至三处：

1. [README.md](./README.md)：项目定位、功能总表、目录结构与本地启动指南；
2. [ARCHITECTURE.md](./ARCHITECTURE.md)：长期架构分层、工程规范与演进路线图；
3. [DocsView.vue](./src/views/DocsView.vue)（`/docs`）：应用内帮助中心与使用排查手册。

---

## 6. 文案语气规范

- **克制、精准、工程化**（参考 Linear / Vercel / Raycast）。
- 避免空洞的营销黑话（如“一条中枢”“锻造全新维度”“摒弃繁杂回归本质”“赋能”）。
- 避免过度口语化或自我设限的表述（如“主要帮你做什么”“直接离线跑”“个人工具”）。
