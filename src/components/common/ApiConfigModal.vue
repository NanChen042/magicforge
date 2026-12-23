<template>
  <el-dialog
    v-model="apiStore.settingsModalOpen"
    width="560px"
    align-center
    :append-to-body="true"
    :show-close="false"
    class="api-config-dialog"
  >
    <template #header>
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white select-none">
        <div class="flex items-center gap-2.5 min-w-0">
          <svg class="w-4 h-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
          </svg>
          <div class="min-w-0">
            <h3 class="text-sm font-semibold text-slate-900 tracking-tight leading-snug">模型与服务配置</h3>
            <p class="text-[11px] text-slate-400 truncate">按厂商独立管理凭证、常用精选模型、默认槽位与本地端口</p>
          </div>
        </div>

        <button
          type="button"
          @click="apiStore.closeSettingsModal()"
          class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          aria-label="关闭"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </template>

    <div class="px-5 py-4 space-y-4 text-left font-sans bg-white max-h-[min(68vh,560px)] overflow-y-auto custom-scrollbar">
      <!-- 3-Tab Segmented Switcher -->
      <div class="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100">
        <button
          type="button"
          @click="activeTab = 'cloud'"
          class="py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
          :class="activeTab === 'cloud' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <span>云端厂商</span>
          <span
            v-if="configuredCount > 0"
            class="px-1 py-0 text-[10px] font-mono rounded bg-emerald-50 text-emerald-700"
          >
            {{ configuredCount }}
          </span>
        </button>
        <button
          type="button"
          @click="activeTab = 'models'"
          class="py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
          :class="activeTab === 'models' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <span>模型管理</span>
          <span
            v-if="pinnedCountForEditing > 0"
            class="px-1 py-0 text-[10px] font-mono rounded bg-blue-50 text-blue-700"
          >
            {{ pinnedCountForEditing }}
          </span>
        </button>
        <button
          type="button"
          @click="activeTab = 'local'"
          class="py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
          :class="activeTab === 'local' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <span>本地服务</span>
          <span
            v-if="ollamaStatus === 'connected' || lmStudioStatus === 'connected'"
            class="w-1.5 h-1.5 rounded-full bg-emerald-500"
          />
        </button>
      </div>

      <!-- ==================== TAB 1: 云端厂商（按厂商独立配置） ==================== -->
      <template v-if="activeTab === 'cloud'">
        <!-- Provider Selector Grid -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-slate-700">选择要配置的云端厂商（凭证彼此独立）</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              v-for="preset in CLOUD_PROVIDER_PRESETS"
              :key="preset.id"
              type="button"
              @click="selectProviderTab(preset.id)"
              class="relative px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1"
              :class="selectedProviderId === preset.id
                ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-500/10'
                : 'bg-slate-50/60 border-slate-200/80 hover:border-slate-300 hover:bg-white'"
              :title="preset.note"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-semibold text-slate-900 truncate">{{ preset.name }}</span>
                <span
                  class="w-1.5 h-1.5 rounded-full shrink-0"
                  :class="draftProviders[preset.id].apiKey.trim() ? 'bg-emerald-500' : 'bg-slate-300'"
                  :title="draftProviders[preset.id].apiKey.trim() ? '已填入密钥' : '未配置密钥'"
                />
              </div>
              <div class="flex items-center gap-1 min-h-[14px]">
                <span
                  v-if="draftActiveCloudId === preset.id"
                  class="px-1 py-0 text-[9px] font-medium rounded bg-blue-600 text-white leading-tight"
                >
                  当前对话
                </span>
                <span
                  v-if="draftMediaCloudId === preset.id"
                  class="px-1 py-0 text-[9px] font-medium rounded bg-emerald-100 text-emerald-800 leading-tight"
                >
                  图/音
                </span>
              </div>
            </button>
          </div>
          <p v-if="editingPreset" class="text-[11px] text-slate-400 leading-relaxed">{{ editingPreset.note }}</p>
        </div>

        <!-- Per-Provider Credentials Form -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-900">{{ editingPreset?.name }} 配置</span>
            <button
              type="button"
              @click="draftActiveCloudId = selectedProviderId"
              class="px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
              :class="draftActiveCloudId === selectedProviderId
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'"
            >
              {{ draftActiveCloudId === selectedProviderId ? '✓ 当前对话厂商' : '设为当前对话厂商' }}
            </button>
          </div>

          <!-- API Key -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label :for="`api-key-${selectedProviderId}`" class="text-xs font-medium text-slate-700">
                API Key
              </label>
              <a
                v-if="editingPreset?.keyUrl"
                :href="editingPreset.keyUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-[11px] text-blue-600 hover:text-blue-700 font-medium"
              >
                获取密钥 ↗
              </a>
            </div>
            <div class="relative">
              <input
                :id="`api-key-${selectedProviderId}`"
                v-model="draftProviders[selectedProviderId].apiKey"
                :type="showKey ? 'text' : 'password'"
                autocomplete="off"
                placeholder="sk-..."
                class="w-full rounded-lg border border-slate-200/90 bg-white pl-3 pr-14 py-2 text-xs font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/10"
              />
              <button
                type="button"
                @click="showKey = !showKey"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {{ showKey ? '隐藏' : '显示' }}
              </button>
            </div>
            <p v-if="keyPrefixWarning" class="text-[11px] text-amber-600 leading-relaxed">
              {{ keyPrefixWarning }}
            </p>
          </div>

          <!-- API Base URL -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label :for="`api-url-${selectedProviderId}`" class="text-xs font-medium text-slate-700">
                API Base URL
              </label>
              <button
                v-if="editingPreset?.baseUrl"
                type="button"
                @click="draftProviders[selectedProviderId].baseUrl = editingPreset.baseUrl"
                class="text-[11px] text-slate-400 hover:text-blue-600 font-medium transition-colors cursor-pointer"
              >
                恢复默认
              </button>
            </div>
            <input
              :id="`api-url-${selectedProviderId}`"
              v-model="draftProviders[selectedProviderId].baseUrl"
              type="text"
              :placeholder="editingPreset?.baseUrl || 'https://your-gateway.example/v1'"
              class="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/10"
            />
          </div>
        </div>

        <!-- Dedicated Media Provider Selector -->
        <div class="rounded-xl border border-slate-200/75 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-medium text-slate-800">图像 / 语音媒体厂商</div>
            <div class="text-[11px] text-slate-400 leading-snug mt-0.5">
              切换对话厂商时，画板与语音可保持走独立媒体接口
            </div>
          </div>
          <select
            v-model="draftMediaCloudId"
            class="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
          >
            <option v-for="p in CLOUD_PROVIDER_PRESETS" :key="p.id" :value="p.id">
              {{ p.name }}
            </option>
          </select>
        </div>

        <!-- Optional Web Search (Tavily) Key -->
        <div class="rounded-xl border border-slate-200/75 bg-white px-3.5 py-2.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label for="tavily-api-key" class="text-xs font-medium text-slate-800">
              联网搜索（Tavily Key · 可选）
            </label>
            <a
              href="https://app.tavily.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] text-blue-600 hover:text-blue-700 font-medium shrink-0"
            >
              获取免费 Key ↗
            </a>
          </div>
          <input
            id="tavily-api-key"
            v-model="draftTavilyKey"
            :type="showKey ? 'text' : 'password'"
            autocomplete="off"
            placeholder="tvly-..."
            class="w-full rounded-lg border border-slate-200/90 bg-slate-50/70 px-3 py-1.5 text-xs font-mono text-slate-900 placeholder-slate-400 outline-none transition-all focus:bg-white focus:border-blue-600 focus:ring-3 focus:ring-blue-600/10"
          />
          <p class="text-[11px] text-slate-400 leading-snug">
            留空默认尝试内置免费维基知识检索；填入 Tavily Key（每月免费 1000 次）可升级全网实时搜索与配图
          </p>
        </div>

        <!-- Remember Keys Locally Toggle -->
        <div class="rounded-xl border border-slate-200/75 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-medium text-slate-800">在本机浏览器记住 API 密钥</div>
            <div class="text-[11px] text-slate-400 leading-snug mt-0.5">
              开启后刷新页面或更新代码后无需重填（仅存当前浏览器 localStorage，绝不上传服务端）；关闭则仅暂存内存
            </div>
          </div>
          <el-switch
            v-model="draftRememberKeys"
            active-color="#2563eb"
            style="--el-switch-on-color: #2563eb;"
            class="shrink-0"
          />
        </div>

        <!-- Test Result Banner -->
        <div
          v-if="testStatus !== 'idle'"
          class="px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed"
          :class="{
            'bg-blue-50/70 border-blue-200/80 text-blue-800': testStatus === 'testing',
            'bg-emerald-50/80 border-emerald-200/80 text-emerald-800': testStatus === 'success',
            'bg-rose-50/80 border-rose-200/80 text-rose-700': testStatus === 'error'
          }"
        >
          {{ testMessage }}
        </div>

        <!-- Privacy Footnote -->
        <div class="flex items-start gap-2 pt-0.5 text-[11px] text-slate-400 leading-relaxed">
          <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
          <span>
            {{ draftRememberKeys
              ? '已开启本机记住密钥：厂商密钥仅保存在当前浏览器 localStorage，绝不上传任何第三方服务器（后续接入云同步也不会上传密钥）。'
              : '当前为会话内存模式：所有厂商密钥仅保存在本次页面内存中，刷新或关闭页面后自动清除。' }}
          </span>
        </div>
      </template>

      <!-- ==================== TAB 2: 模型管理（精选置顶 + 默认功能槽位） ==================== -->
      <template v-else-if="activeTab === 'models'">
        <!-- Default Role Slots -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-900">默认功能槽位</span>
            <span class="text-[10.5px] text-slate-400">可留空（不强制默认兜底）</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label class="space-y-1">
              <span class="text-[11px] font-medium text-slate-600 block">默认对话</span>
              <select
                :value="apiStore.defaultSlots.chat"
                @change="apiStore.setDefaultSlot('chat', ($event.target as HTMLSelectElement).value)"
                class="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 outline-none focus:border-blue-500 cursor-pointer truncate"
              >
                <option value="">未指定</option>
                <option v-for="m in managerModels" :key="`slot-chat-${m.id}`" :value="m.id">
                  {{ m.displayName }}
                </option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="text-[11px] font-medium text-slate-600 block">默认深度思考</span>
              <select
                :value="apiStore.defaultSlots.reasoning"
                @change="apiStore.setDefaultSlot('reasoning', ($event.target as HTMLSelectElement).value)"
                class="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 outline-none focus:border-blue-500 cursor-pointer truncate"
              >
                <option value="">未指定</option>
                <option v-for="m in reasoningSlotOptions" :key="`slot-reason-${m.id}`" :value="m.id">
                  {{ m.displayName }}
                </option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="text-[11px] font-medium text-slate-600 block">默认视觉识图</span>
              <select
                :value="apiStore.defaultSlots.vision"
                @change="apiStore.setDefaultSlot('vision', ($event.target as HTMLSelectElement).value)"
                class="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 outline-none focus:border-blue-500 cursor-pointer truncate"
              >
                <option value="">未指定</option>
                <option v-for="m in visionSlotOptions" :key="`slot-vision-${m.id}`" :value="m.id">
                  {{ m.displayName }}
                </option>
              </select>
            </label>
          </div>
        </div>

        <!-- Curated / Pinned List Controls -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <select
                v-model="selectedProviderId"
                class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
              >
                <option v-for="p in CLOUD_PROVIDER_PRESETS" :key="p.id" :value="p.id">
                  {{ p.name }}
                </option>
              </select>
              <span class="text-[11px] text-slate-400 truncate">
                已置顶 {{ pinnedCountForEditing }} 个 · 共 {{ managerModels.length }} 个
              </span>
            </div>
            <button
              type="button"
              @click="handleFetchModelsForManager"
              :disabled="managerLoading"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-blue-600 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <svg class="w-3 h-3" :class="{ 'animate-spin': managerLoading }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{{ managerLoading ? '拉取中' : '拉取/刷新列表' }}</span>
            </button>
          </div>

          <input
            v-model="managerSearch"
            type="text"
            placeholder="搜索模型 ID 或名称，点击右侧星标置顶到顶部常用下拉..."
            class="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-blue-500"
          />

          <div v-if="managerError" class="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200/70 text-[11px] text-rose-700">
            {{ managerError }}
          </div>

          <div class="rounded-xl border border-slate-200/80 divide-y divide-slate-100 max-h-[250px] overflow-y-auto custom-scrollbar bg-white">
            <div v-if="managerLoading && managerModels.length === 0" class="py-8 text-center text-xs text-slate-400">
              正在拉取模型列表...
            </div>
            <div v-else-if="filteredManagerModels.length === 0" class="py-8 px-4 text-center text-xs text-slate-400 space-y-1.5">
              <p v-if="managerModels.length === 0">暂无已拉取的模型列表</p>
              <p v-else>未找到匹配的模型</p>
              <p v-if="managerModels.length === 0" class="text-[11px]">
                请先在「云端厂商」填入该厂商 API Key，再点击「拉取/刷新列表」。
              </p>
            </div>
            <div
              v-else
              v-for="m in filteredManagerModels"
              :key="m.id"
              class="px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
            >
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-semibold text-slate-800 truncate">{{ m.displayName }}</span>
                  <span v-if="m.profile.supportsReasoning" class="px-1.5 py-0 text-[9.5px] font-medium bg-purple-50 text-purple-700 border border-purple-200/60 rounded">
                    深度思考
                  </span>
                  <span v-if="m.profile.supportsVision" class="px-1.5 py-0 text-[9.5px] font-medium bg-teal-50 text-teal-700 border border-teal-200/60 rounded">
                    视觉
                  </span>
                  <span v-if="m.profile.type === 'coder'" class="px-1.5 py-0 text-[9.5px] font-medium bg-pink-50 text-pink-700 border border-pink-200/60 rounded">
                    代码
                  </span>
                  <span v-if="m.free" class="px-1.5 py-0 text-[9.5px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded">
                    免费
                  </span>
                </div>
                <div class="text-[10px] font-mono text-slate-400 truncate mt-0.5">{{ m.id }}</div>
              </div>

              <button
                type="button"
                @click="apiStore.togglePinnedCloudModel(m.id, selectedProviderId)"
                class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
                :class="apiStore.isModelPinned(m.id, selectedProviderId)
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:border-amber-200 hover:text-amber-700'"
                :title="apiStore.isModelPinned(m.id, selectedProviderId) ? '取消置顶' : '置顶到常用下拉'"
              >
                <span>{{ apiStore.isModelPinned(m.id, selectedProviderId) ? '★ 已置顶' : '☆ 置顶' }}</span>
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- ==================== TAB 3: 本地服务 (Ollama + LM Studio) ==================== -->
      <template v-else>
        <!-- Ollama -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-900">Ollama</span>
              <span
                class="px-1.5 py-0.5 text-[10px] font-medium rounded border"
                :class="ollamaStatus === 'connected'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : ollamaStatus === 'checking'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-500'"
              >
                {{ ollamaStatus === 'connected' ? `已连接 · ${ollamaModels.length} 个模型` : ollamaStatus === 'checking' ? '探测中...' : '未检测到服务' }}
              </span>
            </div>
            <button
              type="button"
              @click="draftOllamaUrl = 'http://localhost:11434'"
              class="text-[11px] text-slate-400 hover:text-blue-600 cursor-pointer"
            >
              恢复默认
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input
              v-model="draftOllamaUrl"
              type="text"
              placeholder="http://localhost:11434"
              class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="button"
              @click="refreshOllama(draftOllamaUrl)"
              :disabled="ollamaStatus === 'checking'"
              class="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              探测
            </button>
          </div>
          <p v-if="ollamaStatus === 'disconnected' && ollamaError" class="text-[11px] text-slate-500">
            {{ ollamaError }}
          </p>
        </div>

        <!-- LM Studio -->
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-900">LM Studio</span>
              <span
                class="px-1.5 py-0.5 text-[10px] font-medium rounded border"
                :class="lmStudioStatus === 'connected'
                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                  : lmStudioStatus === 'checking'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-500'"
              >
                {{ lmStudioStatus === 'connected' ? `已连接 · ${lmStudioModels.length} 个模型` : lmStudioStatus === 'checking' ? '探测中...' : '未检测到服务' }}
              </span>
            </div>
            <button
              type="button"
              @click="draftLmStudioUrl = 'http://localhost:1234'"
              class="text-[11px] text-slate-400 hover:text-blue-600 cursor-pointer"
            >
              恢复默认
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input
              v-model="draftLmStudioUrl"
              type="text"
              placeholder="http://localhost:1234"
              class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="button"
              @click="refreshLmStudio(draftLmStudioUrl)"
              :disabled="lmStudioStatus === 'checking'"
              class="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              探测
            </button>
          </div>
          <p v-if="lmStudioStatus === 'disconnected' && lmStudioError" class="text-[11px] text-slate-500">
            {{ lmStudioError }}
          </p>
        </div>

        <!-- CORS Guide -->
        <div class="rounded-xl border border-slate-200/70 bg-white p-3 space-y-2">
          <button
            type="button"
            @click="showCorsHelp = !showCorsHelp"
            class="w-full flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer"
          >
            <span>Ollama 浏览器跨域 (CORS) 配置说明</span>
            <span class="text-[11px] text-blue-600">{{ showCorsHelp ? '收起' : '展开' }}</span>
          </button>
          <div v-if="showCorsHelp" class="space-y-2 pt-1 text-[11px] text-slate-500">
            <p>执行以下命令允许浏览器直连本机 Ollama，然后重启 Ollama：</p>
            <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ winCorsCmd }}</code>
              <button type="button" @click="copyCmd(winCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
            </div>
            <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ macCorsCmd }}</code>
              <button type="button" @click="copyCmd(macCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 select-none">
        <button
          v-if="activeTab === 'cloud'"
          type="button"
          @click="handleTestConnection"
          :disabled="testStatus === 'testing' || !draftProviders[selectedProviderId].apiKey.trim()"
          class="px-3.5 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {{ testStatus === 'testing' ? '测试中...' : '测试当前厂商' }}
        </button>
        <button
          v-else-if="activeTab === 'local'"
          type="button"
          @click="refreshAllLocal(draftOllamaUrl, draftLmStudioUrl)"
          class="px-3.5 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-all cursor-pointer"
        >
          重新探测全部
        </button>
        <span v-else class="text-[11px] text-slate-400">
          置顶与默认槽位自动保存
        </span>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="apiStore.closeSettingsModal()"
            class="px-4 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-all cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            @click="handleSave"
            class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_-2px_rgba(37,99,235,0.5)] transition-all cursor-pointer"
          >
            保存配置
          </button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useApiStore, type SettingsModalTab } from '@/stores/api'
import {
  DEFAULT_API_URL,
  CLOUD_PROVIDER_PRESETS,
  getModelConfig,
  getModelDisplayName,
  isChatOrLLMModel,
  resolveModelProfile,
  type CloudProviderId,
  type CloudProviderPreset,
} from '@/constants/modelConfig'
import { SiliconFlowClient } from '@/services/siliconFlowClient'
import { useLocalModels } from '@/services/localModelService'

const apiStore = useApiStore()
const {
  ollamaStatus,
  ollamaModels,
  ollamaError,
  lmStudioStatus,
  lmStudioModels,
  lmStudioError,
  refreshOllama,
  refreshLmStudio,
  refreshAllLocal,
} = useLocalModels()

const activeTab = ref<SettingsModalTab>('cloud')
const selectedProviderId = ref<CloudProviderId>('siliconflow')
const draftActiveCloudId = ref<CloudProviderId>('siliconflow')
const draftMediaCloudId = ref<CloudProviderId>('siliconflow')

const draftProviders = reactive<Record<CloudProviderId, { baseUrl: string; apiKey: string }>>({
  siliconflow: { baseUrl: 'https://api.siliconflow.cn/v1', apiKey: '' },
  deepseek: { baseUrl: 'https://api.deepseek.com/v1', apiKey: '' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', apiKey: '' },
  custom: { baseUrl: '', apiKey: '' },
})

const draftOllamaUrl = ref('http://localhost:11434')
const draftLmStudioUrl = ref('http://localhost:1234')
const draftTavilyKey = ref('')
const draftRememberKeys = ref(true)
const showKey = ref(false)
const showCorsHelp = ref(false)
const testStatus = ref<'idle' | 'testing' | 'success' | 'error'>('idle')
const testMessage = ref('')

const managerSearch = ref('')
const managerLoading = ref(false)
const managerError = ref('')

const winCorsCmd = '[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")'
const macCorsCmd = 'launchctl setenv OLLAMA_ORIGINS "*"'

const editingPreset = computed<CloudProviderPreset | undefined>(() =>
  CLOUD_PROVIDER_PRESETS.find((p) => p.id === selectedProviderId.value),
)

const keyPrefixWarning = computed(() => {
  if (!['siliconflow', 'deepseek', 'openrouter'].includes(selectedProviderId.value)) {
    return ''
  }
  const key = (draftProviders[selectedProviderId.value]?.apiKey || '').trim()
  if (key.length < 3 || key.startsWith('sk-')) return ''
  return `提示：${editingPreset.value?.name || selectedProviderId.value} 的 API Key 通常以 sk- 开头，请检查是否误输入为 pk- 或复制不完整。`
})

const configuredCount = computed(() =>
  (['siliconflow', 'deepseek', 'openrouter', 'custom'] as CloudProviderId[]).filter((id) =>
    Boolean(draftProviders[id].apiKey.trim()),
  ).length,
)

const pinnedCountForEditing = computed(
  () => (apiStore.pinnedCloudModels[selectedProviderId.value] || []).length,
)

const managerModels = computed(() => {
  const cached = apiStore.cloudModelCache[selectedProviderId.value] || []
  return cached
    .filter((m) => isChatOrLLMModel(m.id))
    .map((m) => {
      const config = getModelConfig(m.id)
      const lower = m.id.toLowerCase()
      return {
        id: m.id,
        displayName: config?.name || getModelDisplayName(m.id),
        free: config?.free ?? (lower.includes('7b') || lower.includes('1.5b') || lower.includes('free')),
        profile: resolveModelProfile(m.id, 'cloud'),
      }
    })
})

const filteredManagerModels = computed(() => {
  const q = managerSearch.value.trim().toLowerCase()
  const list = managerModels.value
  const sorted = [...list].sort((a, b) => {
    const ap = apiStore.isModelPinned(a.id, selectedProviderId.value) ? 1 : 0
    const bp = apiStore.isModelPinned(b.id, selectedProviderId.value) ? 1 : 0
    if (ap !== bp) return bp - ap
    return a.id.localeCompare(b.id)
  })
  if (!q) return sorted
  return sorted.filter(
    (m) => m.id.toLowerCase().includes(q) || m.displayName.toLowerCase().includes(q),
  )
})

const reasoningSlotOptions = computed(() => {
  const matched = managerModels.value.filter((m) => m.profile.supportsReasoning)
  return matched.length > 0 ? matched : managerModels.value
})

const visionSlotOptions = computed(() => {
  const matched = managerModels.value.filter((m) => m.profile.supportsVision)
  return matched.length > 0 ? matched : managerModels.value
})

const selectProviderTab = (id: CloudProviderId) => {
  selectedProviderId.value = id
  testStatus.value = 'idle'
  testMessage.value = ''
  managerError.value = ''
}

watch(
  () => apiStore.settingsModalOpen,
  (open) => {
    if (open) {
      activeTab.value = apiStore.settingsModalTab || 'cloud'
      selectedProviderId.value = apiStore.activeCloudProviderId
      draftActiveCloudId.value = apiStore.activeCloudProviderId
      draftMediaCloudId.value = apiStore.mediaCloudProviderId
      for (const id of ['siliconflow', 'deepseek', 'openrouter', 'custom'] as CloudProviderId[]) {
        draftProviders[id].baseUrl = apiStore.cloudProviders[id].baseUrl
        draftProviders[id].apiKey = apiStore.cloudProviders[id].apiKey
      }
      draftOllamaUrl.value = apiStore.ollamaUrl || 'http://localhost:11434'
      draftLmStudioUrl.value = apiStore.lmStudioUrl || 'http://localhost:1234'
      draftTavilyKey.value = apiStore.tavilyApiKey || ''
      draftRememberKeys.value = apiStore.rememberKeysLocally
      showKey.value = false
      testStatus.value = 'idle'
      testMessage.value = ''
      managerSearch.value = ''
      managerError.value = ''
    }
  },
)

const handleTestConnection = async () => {
  const targetId = selectedProviderId.value
  const current = draftProviders[targetId]
  if (!current.apiKey.trim()) {
    ElMessage.warning('请先填入 API Key')
    return
  }

  testStatus.value = 'testing'
  testMessage.value = `正在校验 ${editingPreset.value?.name || targetId} 连通性与可用模型列表...`

  try {
    const client = new SiliconFlowClient({
      apiUrl: current.baseUrl || editingPreset.value?.baseUrl || DEFAULT_API_URL,
      apiKey: current.apiKey.trim(),
    })
    const models = await client.listModels()
    apiStore.setCloudModelCache(targetId, models)
    testStatus.value = 'success'
    testMessage.value = `连接成功！已检测到 ${models.length} 个可用模型，并同步至「模型管理」。`
  } catch (err) {
    testStatus.value = 'error'
    testMessage.value = err instanceof Error ? `连接失败：${err.message}` : '连接失败，请检查地址与密钥'
  }
}

const handleFetchModelsForManager = async () => {
  const targetId = selectedProviderId.value
  const current = draftProviders[targetId]
  const effectiveKey = current.apiKey.trim() || apiStore.cloudProviders[targetId].apiKey.trim()
  const effectiveUrl = current.baseUrl.trim() || editingPreset.value?.baseUrl || DEFAULT_API_URL

  if (!effectiveKey) {
    managerError.value = `请先在「云端厂商」填入 ${editingPreset.value?.name || targetId} 的 API Key。`
    return
  }

  managerLoading.value = true
  managerError.value = ''
  try {
    const client = new SiliconFlowClient({ apiUrl: effectiveUrl, apiKey: effectiveKey })
    const models = await client.listModels()
    apiStore.setCloudModelCache(targetId, models)
    ElMessage.success(`已拉取 ${models.filter((m) => isChatOrLLMModel(m.id)).length} 个对话模型`)
  } catch (err) {
    managerError.value = err instanceof Error ? err.message : '拉取模型列表失败'
  } finally {
    managerLoading.value = false
  }
}

const copyCmd = async (cmd: string) => {
  try {
    await navigator.clipboard.writeText(cmd)
    ElMessage.success('已复制命令')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}

const handleSave = () => {
  apiStore.setRememberKeysLocally(draftRememberKeys.value)
  apiStore.setTavilyApiKey(draftTavilyKey.value)
  for (const id of ['siliconflow', 'deepseek', 'openrouter', 'custom'] as CloudProviderId[]) {
    apiStore.setCloudProviderConfig(id, {
      baseUrl: draftProviders[id].baseUrl,
      apiKey: draftProviders[id].apiKey,
    })
  }
  apiStore.setActiveCloudProvider(draftActiveCloudId.value)
  apiStore.setMediaCloudProvider(draftMediaCloudId.value)
  apiStore.setOllamaUrl(draftOllamaUrl.value)
  apiStore.setLmStudioUrl(draftLmStudioUrl.value)
  apiStore.closeSettingsModal()
  ElMessage.success('模型与服务配置已保存')
}
</script>
