<template>
  <el-dialog
    v-model="apiStore.settingsModalOpen"
    width="740px"
    align-center
    :append-to-body="true"
    :show-close="false"
    class="api-config-dialog"
  >
    <div class="flex flex-col sm:flex-row h-[min(85dvh,580px)] sm:h-[min(78vh,580px)] w-full bg-white text-left font-sans overflow-hidden">
      <!-- ==================== Desktop Left Sidebar ==================== -->
      <aside class="hidden sm:flex sm:w-[196px] shrink-0 flex-col justify-between bg-[#f8fafc] border-r border-slate-200/70 p-3 select-none">
        <div>
          <div class="px-2.5 pt-2 pb-3">
            <h3 class="text-[13.5px] font-semibold text-slate-900 tracking-tight leading-snug">设置</h3>
            <p class="text-[11px] text-slate-400 mt-0.5">模型与连接管理</p>
          </div>

          <nav class="flex flex-col gap-1" aria-label="设置分区">
            <button
              type="button"
              @click="activeTab = 'cloud'"
              class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] transition-all cursor-pointer"
              :class="activeTab === 'cloud'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/75 font-semibold'
                : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium'"
            >
              <span class="inline-flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 shrink-0" :class="activeTab === 'cloud' ? 'text-blue-600' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                </svg>
                <span class="truncate">云端接口</span>
              </span>
              <span
                v-if="configuredCount > 0"
                class="px-1.5 py-0.5 text-[10px] font-mono leading-none rounded-md bg-emerald-50 text-emerald-700 shrink-0"
              >
                {{ configuredCount }}
              </span>
            </button>

            <button
              type="button"
              @click="activeTab = 'models'"
              class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] transition-all cursor-pointer"
              :class="activeTab === 'models'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/75 font-semibold'
                : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium'"
            >
              <span class="inline-flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 shrink-0" :class="activeTab === 'models' ? 'text-blue-600' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span class="truncate">模型管理</span>
              </span>
              <span
                v-if="pinnedCountForEditing > 0"
                class="px-1.5 py-0.5 text-[10px] font-mono leading-none rounded-md bg-blue-50 text-blue-700 shrink-0"
              >
                {{ pinnedCountForEditing }}
              </span>
            </button>

            <button
              type="button"
              @click="activeTab = 'local'"
              class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] transition-all cursor-pointer"
              :class="activeTab === 'local'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/75 font-semibold'
                : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium'"
            >
              <span class="inline-flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 shrink-0" :class="activeTab === 'local' ? 'text-blue-600' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="4" width="20" height="6" rx="2" />
                  <rect x="2" y="14" width="20" height="6" rx="2" />
                  <line x1="6" y1="7" x2="6.01" y2="7" />
                  <line x1="6" y1="17" x2="6.01" y2="17" />
                </svg>
                <span class="truncate">本地服务</span>
              </span>
              <span
                v-if="ollamaStatus === 'connected' || lmStudioStatus === 'connected'"
                class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                title="本地服务已连接"
              />
            </button>
          </nav>
        </div>

        <div class="px-2.5 py-2 text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
          <span>密钥仅存本机，不上传云端</span>
        </div>
      </aside>

      <!-- ==================== Mobile Header + Horizontal Tabs ==================== -->
      <div class="sm:hidden flex flex-col border-b border-slate-100 bg-[#f8fafc] px-4 pt-3.5 pb-2.5 gap-2.5 shrink-0 select-none">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-slate-900 tracking-tight">模型与服务配置</h3>
          <button
            type="button"
            @click="apiStore.closeSettingsModal()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="关闭"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/60">
          <button
            type="button"
            @click="activeTab = 'cloud'"
            class="py-1.5 rounded-lg text-xs transition-all cursor-pointer inline-flex items-center justify-center gap-1"
            :class="activeTab === 'cloud' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 font-medium'"
          >
            <span>云端接口</span>
            <span v-if="configuredCount > 0" class="text-[10px] font-mono text-emerald-600">{{ configuredCount }}</span>
          </button>
          <button
            type="button"
            @click="activeTab = 'models'"
            class="py-1.5 rounded-lg text-xs transition-all cursor-pointer inline-flex items-center justify-center gap-1"
            :class="activeTab === 'models' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 font-medium'"
          >
            <span>模型管理</span>
            <span v-if="pinnedCountForEditing > 0" class="text-[10px] font-mono text-blue-600">{{ pinnedCountForEditing }}</span>
          </button>
          <button
            type="button"
            @click="activeTab = 'local'"
            class="py-1.5 rounded-lg text-xs transition-all cursor-pointer inline-flex items-center justify-center gap-1"
            :class="activeTab === 'local' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 font-medium'"
          >
            <span>本地服务</span>
            <span v-if="ollamaStatus === 'connected' || lmStudioStatus === 'connected'" class="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </button>
        </div>
      </div>

      <!-- ==================== Right Main Pane ==================== -->
      <div class="flex-1 min-w-0 flex flex-col bg-white overflow-hidden">
        <!-- Desktop Section Header -->
        <header class="hidden sm:flex items-center justify-between px-6 h-14 border-b border-slate-100 shrink-0 select-none">
          <div class="min-w-0">
            <h4 class="text-[14.5px] font-semibold text-slate-900 tracking-tight leading-tight">
              {{ sectionMeta.title }}
            </h4>
            <p class="text-[11.5px] text-slate-400 truncate mt-0.5">{{ sectionMeta.subtitle }}</p>
          </div>
          <button
            type="button"
            @click="apiStore.closeSettingsModal()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="关闭"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <!-- Scrollable Body -->
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 custom-scrollbar">
          <!-- ==================== TAB 1: 云端接口 ==================== -->
          <div v-if="activeTab === 'cloud'" class="space-y-0">
            <!-- Provider Segmented Pill Bar -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100/90">
              <button
                v-for="preset in CLOUD_PROVIDER_PRESETS"
                :key="preset.id"
                type="button"
                @click="selectProviderTab(preset.id)"
                class="h-8 px-2.5 rounded-lg text-[12px] transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0"
                :class="selectedProviderId === preset.id
                  ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)] font-semibold'
                  : 'text-slate-500 hover:text-slate-800 font-medium'"
                :title="preset.note"
              >
                <span
                  class="w-1.5 h-1.5 rounded-full shrink-0"
                  :class="draftProviders[preset.id].apiKey.trim() ? 'bg-emerald-500' : 'bg-slate-300'"
                />
                <span class="truncate">{{ preset.name }}</span>
              </button>
            </div>

            <!-- Note + Active Provider Toggle -->
            <div class="flex items-center justify-between gap-3 pt-2.5 pb-1">
              <p class="text-[11.5px] text-slate-400 truncate">{{ editingPreset?.note }}</p>
              <button
                type="button"
                @click="draftActiveCloudId = selectedProviderId"
                class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer"
                :class="draftActiveCloudId === selectedProviderId
                  ? 'bg-blue-50 border-blue-200/80 text-blue-600'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'"
              >
                {{ draftActiveCloudId === selectedProviderId ? '✓ 当前对话' : '设为当前' }}
              </button>
            </div>

            <!-- Credentials Form -->
            <div class="space-y-3.5 pt-4">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <label :for="`api-key-${selectedProviderId}`" class="text-[12.5px] font-medium text-slate-700">
                    API Key
                  </label>
                  <div class="flex items-center gap-3 shrink-0">
                    <a
                      v-if="selectedProviderId === 'siliconflow'"
                      href="https://cloud.siliconflow.cn/expensebill"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-[11.5px] text-slate-400 hover:text-blue-600 font-medium transition-colors"
                    >
                      账单余额 ↗
                    </a>
                    <a
                      v-if="editingPreset?.keyUrl"
                      :href="editingPreset.keyUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-[11.5px] text-blue-600 hover:text-blue-700 font-medium"
                    >
                      获取密钥 ↗
                    </a>
                  </div>
                </div>
                <div class="relative">
                  <input
                    :id="`api-key-${selectedProviderId}`"
                    v-model="draftProviders[selectedProviderId].apiKey"
                    :type="showKey ? 'text' : 'password'"
                    autocomplete="off"
                    placeholder="sk-..."
                    class="w-full rounded-xl border border-slate-200/85 bg-slate-50/60 pl-3.5 pr-14 py-2.5 text-[12.5px] font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                  />
                  <button
                    type="button"
                    @click="showKey = !showKey"
                    class="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-500 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                  >
                    {{ showKey ? '隐藏' : '显示' }}
                  </button>
                </div>
                <p v-if="keyPrefixWarning" class="text-[11px] text-amber-600 leading-relaxed">
                  {{ keyPrefixWarning }}
                </p>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label :for="`api-url-${selectedProviderId}`" class="text-[12.5px] font-medium text-slate-700">
                    API Base URL
                  </label>
                  <button
                    v-if="editingPreset?.baseUrl"
                    type="button"
                    @click="draftProviders[selectedProviderId].baseUrl = editingPreset.baseUrl"
                    class="text-[11.5px] text-slate-400 hover:text-blue-600 font-medium transition-colors cursor-pointer"
                  >
                    恢复默认
                  </button>
                </div>
                <input
                  :id="`api-url-${selectedProviderId}`"
                  v-model="draftProviders[selectedProviderId].baseUrl"
                  type="text"
                  :placeholder="editingPreset?.baseUrl || 'https://your-gateway.example/v1'"
                  class="w-full rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-2.5 text-[12.5px] font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <!-- Test Result Banner -->
            <div
              v-if="testStatus !== 'idle'"
              class="mt-4 px-3.5 py-2.5 rounded-xl border text-[12px] leading-relaxed"
              :class="{
                'bg-blue-50/70 border-blue-200/80 text-blue-700': testStatus === 'testing',
                'bg-emerald-50/80 border-emerald-200/80 text-emerald-700': testStatus === 'success',
                'bg-rose-50/80 border-rose-200/80 text-rose-700': testStatus === 'error'
              }"
            >
              {{ testMessage }}
            </div>

            <!-- Hairline Divider + Collapsible Advanced Preferences -->
            <div class="border-t border-slate-100 my-5" />

            <div>
              <button
                type="button"
                @click="showAdvanced = !showAdvanced"
                class="w-full flex items-center justify-between gap-2 py-1 text-left cursor-pointer group"
                :aria-expanded="showAdvanced"
              >
                <span class="text-[12.5px] font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                  高级与扩展设置
                </span>
                <span class="inline-flex items-center gap-1.5 text-[11.5px] text-slate-400 shrink-0">
                  <span class="hidden sm:inline">媒体厂商 · 搜索 · 镜像</span>
                  <svg
                    class="w-3.5 h-3.5 text-slate-400 transition-transform duration-200"
                    :class="{ 'rotate-180': showAdvanced }"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              <div v-if="showAdvanced" class="space-y-4 pt-4">
                <!-- Media Provider Row -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                  <div class="flex-1 min-w-0">
                    <div class="text-[13px] font-medium text-slate-800">图像 / 语音媒体厂商</div>
                    <div class="text-[11.5px] text-slate-400 mt-0.5">切换对话厂商时，画板与语音可保持独立接口</div>
                  </div>
                  <el-select
                    v-model="draftMediaCloudId"
                    class="mf-select shrink-0 w-full sm:w-[148px]"
                    popper-class="mf-select-popper"
                    :teleported="true"
                  >
                    <el-option
                      v-for="p in CLOUD_PROVIDER_PRESETS"
                      :key="p.id"
                      :label="p.name"
                      :value="p.id"
                    />
                  </el-select>
                </div>

                <!-- Tavily Key Row -->
                <div class="space-y-1.5 pt-1">
                  <div class="flex items-center justify-between gap-2">
                    <label for="tavily-api-key" class="text-[13px] font-medium text-slate-800">
                      联网搜索增强 <span class="text-slate-400 font-normal">（Tavily · 可选）</span>
                    </label>
                    <a
                      href="https://app.tavily.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-[11.5px] text-blue-600 hover:text-blue-700 font-medium shrink-0"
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
                    class="w-full rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-2 text-[12.5px] font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                  />
                  <p class="text-[11px] text-slate-400 leading-snug">
                    留空时默认走边缘代理免费聚合搜索与配图；填入 Tavily Key 可升级全网实时检索
                  </p>
                </div>

                <!-- Hugging Face Mirror Row -->
                <div class="space-y-1.5 pt-1">
                  <label for="hf-mirror-host" class="text-[13px] font-medium text-slate-800 block">
                    Hugging Face 镜像源 <span class="text-slate-400 font-normal">（可选 · 本地 RAG / 抠图 / Whisper）</span>
                  </label>
                  <input
                    id="hf-mirror-host"
                    v-model="draftHfMirror"
                    type="text"
                    autocomplete="off"
                    placeholder="默认官方源，国内可填 https://hf-mirror.com"
                    class="w-full rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-2 text-[12.5px] font-mono text-slate-900 placeholder-slate-400 outline-none transition-all hover:border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                  />
                </div>

                <!-- Remember Keys Row -->
                <div class="flex items-center justify-between gap-4 pt-1">
                  <div class="min-w-0">
                    <div class="text-[13px] font-medium text-slate-800">在本机浏览器记住 API 密钥</div>
                    <div class="text-[11.5px] text-slate-400 mt-0.5">
                      {{ draftRememberKeys
                        ? '仅保存至当前设备 localStorage，刷新后免重填'
                        : '当前仅暂存本次页面内存，关闭即清除' }}
                    </div>
                  </div>
                  <el-switch
                    v-model="draftRememberKeys"
                    class="app-switch shrink-0"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- ==================== TAB 2: 模型管理 ==================== -->
          <div v-else-if="activeTab === 'models'" class="space-y-4">
            <!-- Default Role Slots -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[12.5px] font-semibold text-slate-800">默认功能槽位</span>
                <span class="text-[11px] text-slate-400">可留空，不强制默认兜底</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label class="space-y-1">
                  <span class="text-[11px] font-medium text-slate-500 block">默认对话</span>
                  <el-select
                    :model-value="apiStore.defaultSlots.chat"
                    @update:model-value="(v: string) => apiStore.setDefaultSlot('chat', String(v || ''))"
                    filterable
                    clearable
                    placeholder="未指定"
                    class="mf-select w-full"
                    popper-class="mf-select-popper"
                    :teleported="true"
                  >
                    <el-option label="未指定" value="" />
                    <el-option
                      v-for="m in managerModels"
                      :key="`slot-chat-${m.id}`"
                      :label="m.displayName"
                      :value="m.id"
                    />
                  </el-select>
                </label>
                <label class="space-y-1">
                  <span class="text-[11px] font-medium text-slate-500 block">默认深度思考</span>
                  <el-select
                    :model-value="apiStore.defaultSlots.reasoning"
                    @update:model-value="(v: string) => apiStore.setDefaultSlot('reasoning', String(v || ''))"
                    filterable
                    clearable
                    placeholder="未指定"
                    class="mf-select w-full"
                    popper-class="mf-select-popper"
                    :teleported="true"
                  >
                    <el-option label="未指定" value="" />
                    <el-option
                      v-for="m in reasoningSlotOptions"
                      :key="`slot-reason-${m.id}`"
                      :label="m.displayName"
                      :value="m.id"
                    />
                  </el-select>
                </label>
                <label class="space-y-1">
                  <span class="text-[11px] font-medium text-slate-500 block">默认视觉识图</span>
                  <el-select
                    :model-value="apiStore.defaultSlots.vision"
                    @update:model-value="(v: string) => apiStore.setDefaultSlot('vision', String(v || ''))"
                    filterable
                    clearable
                    placeholder="未指定"
                    class="mf-select w-full"
                    popper-class="mf-select-popper"
                    :teleported="true"
                  >
                    <el-option label="未指定" value="" />
                    <el-option
                      v-for="m in visionSlotOptions"
                      :key="`slot-vision-${m.id}`"
                      :label="m.displayName"
                      :value="m.id"
                    />
                  </el-select>
                </label>
              </div>
            </div>

            <div class="border-t border-slate-100" />

            <!-- Toolbar: Provider Select + Search + Refresh -->
            <div class="space-y-2.5">
              <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <el-select
                  v-model="selectedProviderId"
                  class="mf-select shrink-0"
                  style="width: 132px"
                  popper-class="mf-select-popper"
                  :teleported="true"
                >
                  <el-option
                    v-for="p in CLOUD_PROVIDER_PRESETS"
                    :key="p.id"
                    :label="p.name"
                    :value="p.id"
                  />
                </el-select>

                <input
                  v-model="managerSearch"
                  type="text"
                  placeholder="搜索模型名称或 ID..."
                  class="flex-1 min-w-[140px] rounded-xl border border-slate-200/85 bg-slate-50/60 px-3 py-2 text-[12px] text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-blue-500"
                />

                <button
                  type="button"
                  @click="handleFetchModelsForManager"
                  :disabled="managerLoading"
                  class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/85 bg-white hover:bg-slate-50 text-[12px] font-medium text-slate-700 hover:text-blue-600 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <svg class="w-3.5 h-3.5" :class="{ 'animate-spin': managerLoading }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>{{ managerLoading ? '拉取中' : '刷新' }}</span>
                </button>
              </div>

              <div v-if="managerError" class="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200/70 text-[11.5px] text-rose-700">
                {{ managerError }}
              </div>

              <div class="rounded-xl border border-slate-200/80 divide-y divide-slate-100 max-h-[260px] overflow-y-auto custom-scrollbar bg-white">
                <div v-if="managerLoading && managerModels.length === 0" class="py-10 text-center text-[12px] text-slate-400">
                  正在拉取模型列表...
                </div>
                <div v-else-if="filteredManagerModels.length === 0" class="py-10 px-4 text-center text-[12px] text-slate-400 space-y-1">
                  <p v-if="managerModels.length === 0">暂无已拉取的模型列表</p>
                  <p v-else>未找到匹配的模型</p>
                  <p v-if="managerModels.length === 0" class="text-[11px]">
                    请先在「云端接口」填入 API Key，再点击右上角「刷新」。
                  </p>
                </div>
                <div
                  v-else
                  v-for="m in filteredManagerModels"
                  :key="m.id"
                  class="px-3 py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50/80 transition-colors"
                >
                  <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    <ModelBrandIcon :model-id="m.id" class="w-4 h-4 shrink-0" />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-[12.5px] font-medium text-slate-800 truncate">{{ m.displayName }}</span>
                        <span v-if="m.profile.supportsReasoning" class="px-1.5 py-0 text-[9.5px] font-medium bg-purple-50 text-purple-700 rounded">
                          思考
                        </span>
                        <span v-if="m.profile.supportsVision" class="px-1.5 py-0 text-[9.5px] font-medium bg-teal-50 text-teal-700 rounded">
                          视觉
                        </span>
                        <span v-if="m.profile.type === 'coder'" class="px-1.5 py-0 text-[9.5px] font-medium bg-pink-50 text-pink-700 rounded">
                          代码
                        </span>
                        <span v-if="m.free" class="px-1.5 py-0 text-[9.5px] font-medium bg-emerald-50 text-emerald-700 rounded">
                          免费
                        </span>
                      </div>
                      <div class="text-[10.5px] font-mono text-slate-400 truncate mt-0.5">{{ m.id }}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    @click="apiStore.togglePinnedCloudModel(m.id, selectedProviderId)"
                    class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
                    :class="apiStore.isModelPinned(m.id, selectedProviderId)
                      ? 'bg-amber-50 border-amber-200/80 text-amber-700'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:border-amber-200 hover:text-amber-700'"
                    :title="apiStore.isModelPinned(m.id, selectedProviderId) ? '取消置顶' : '置顶到常用下拉'"
                  >
                    <span>{{ apiStore.isModelPinned(m.id, selectedProviderId) ? '★ 已置顶' : '☆ 置顶' }}</span>
                  </button>
                </div>
              </div>

              <div class="text-[11px] text-slate-400">
                已置顶 {{ pinnedCountForEditing }} 个 · 共 {{ managerModels.length }} 个对话模型
              </div>
            </div>
          </div>

          <!-- ==================== TAB 3: 本地服务 ==================== -->
          <div v-else class="space-y-5">
            <!-- Ollama -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="w-2 h-2 rounded-full shrink-0"
                    :class="ollamaStatus === 'connected'
                      ? 'bg-emerald-500'
                      : ollamaStatus === 'checking'
                        ? 'bg-blue-500 animate-pulse'
                        : 'bg-slate-300'"
                  />
                  <span class="text-[13px] font-semibold text-slate-900">Ollama</span>
                  <span class="text-[11.5px] text-slate-400">
                    {{ ollamaStatus === 'connected' ? `已连接 · ${ollamaModels.length} 个模型` : ollamaStatus === 'checking' ? '探测中…' : '未检测到服务' }}
                  </span>
                </div>
                <button
                  type="button"
                  @click="draftOllamaUrl = 'http://localhost:11434'"
                  class="text-[11.5px] text-slate-400 hover:text-blue-600 cursor-pointer"
                >
                  恢复默认
                </button>
              </div>
              <div class="flex items-center gap-2">
                <input
                  v-model="draftOllamaUrl"
                  type="text"
                  placeholder="http://localhost:11434"
                  class="flex-1 rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-2 text-[12.5px] font-mono text-slate-900 outline-none focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                />
                <button
                  type="button"
                  @click="refreshOllama(draftOllamaUrl)"
                  :disabled="ollamaStatus === 'checking'"
                  class="px-3.5 py-2 rounded-xl border border-slate-200/85 bg-white hover:bg-slate-50 text-[12px] font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  探测
                </button>
              </div>
              <p v-if="ollamaStatus === 'disconnected' && ollamaError" class="text-[11px] text-slate-400">
                {{ ollamaError }}
              </p>
            </div>

            <div class="border-t border-slate-100" />

            <!-- LM Studio -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="w-2 h-2 rounded-full shrink-0"
                    :class="lmStudioStatus === 'connected'
                      ? 'bg-emerald-500'
                      : lmStudioStatus === 'checking'
                        ? 'bg-blue-500 animate-pulse'
                        : 'bg-slate-300'"
                  />
                  <span class="text-[13px] font-semibold text-slate-900">LM Studio</span>
                  <span class="text-[11.5px] text-slate-400">
                    {{ lmStudioStatus === 'connected' ? `已连接 · ${lmStudioModels.length} 个模型` : lmStudioStatus === 'checking' ? '探测中…' : '未检测到服务' }}
                  </span>
                </div>
                <button
                  type="button"
                  @click="draftLmStudioUrl = 'http://localhost:1234'"
                  class="text-[11.5px] text-slate-400 hover:text-blue-600 cursor-pointer"
                >
                  恢复默认
                </button>
              </div>
              <div class="flex items-center gap-2">
                <input
                  v-model="draftLmStudioUrl"
                  type="text"
                  placeholder="http://localhost:1234"
                  class="flex-1 rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-2 text-[12.5px] font-mono text-slate-900 outline-none focus:bg-white focus:border-blue-500 focus:ring-3 focus:ring-blue-500/10"
                />
                <button
                  type="button"
                  @click="refreshLmStudio(draftLmStudioUrl)"
                  :disabled="lmStudioStatus === 'checking'"
                  class="px-3.5 py-2 rounded-xl border border-slate-200/85 bg-white hover:bg-slate-50 text-[12px] font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  探测
                </button>
              </div>
              <p v-if="lmStudioStatus === 'disconnected' && lmStudioError" class="text-[11px] text-slate-400">
                {{ lmStudioError }}
              </p>
            </div>

            <div class="border-t border-slate-100" />

            <!-- CORS Help -->
            <div class="space-y-2">
              <button
                type="button"
                @click="showCorsHelp = !showCorsHelp"
                class="w-full flex items-center justify-between text-[12.5px] font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <span>Ollama 浏览器跨域 (CORS) 配置说明</span>
                <span class="text-[11.5px] text-blue-600">{{ showCorsHelp ? '收起' : '展开' }}</span>
              </button>
              <div v-if="showCorsHelp" class="space-y-2 pt-1 text-[11.5px] text-slate-500">
                <p>执行以下命令允许浏览器直连本机 Ollama，然后重启 Ollama：</p>
                <div class="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  <code class="flex-1 font-mono text-[10.5px] text-slate-700 truncate">{{ winCorsCmd }}</code>
                  <button type="button" @click="copyCmd(winCorsCmd)" class="text-[11px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
                <div class="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  <code class="flex-1 font-mono text-[10.5px] text-slate-700 truncate">{{ macCorsCmd }}</code>
                  <button type="button" @click="copyCmd(macCorsCmd)" class="text-[11px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer Bar -->
        <footer class="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-white flex items-center justify-between gap-2 shrink-0 select-none">
          <button
            v-if="activeTab === 'cloud'"
            type="button"
            @click="handleTestConnection"
            :disabled="testStatus === 'testing' || !draftProviders[selectedProviderId].apiKey.trim()"
            class="px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[12px] font-medium text-slate-700 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {{ testStatus === 'testing' ? '测试中…' : '测试当前厂商' }}
          </button>
          <button
            v-else-if="activeTab === 'local'"
            type="button"
            @click="refreshAllLocal(draftOllamaUrl, draftLmStudioUrl)"
            class="px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[12px] font-medium text-slate-700 transition-all cursor-pointer"
          >
            重新探测全部
          </button>
          <span v-else class="text-[11.5px] text-slate-400">
            置顶与默认槽位自动保存
          </span>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="apiStore.closeSettingsModal()"
              class="px-3.5 py-1.5 rounded-xl text-[12.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              @click="handleSave"
              class="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-[12.5px] font-semibold shadow-[0_2px_8px_-2px_rgba(37,99,235,0.45)] transition-all cursor-pointer"
            >
              保存配置
            </button>
          </div>
        </footer>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ModelBrandIcon from '@/components/deepseek/ModelBrandIcon.vue'
import { useApiStore, type SettingsModalTab } from '@/stores/api'
import {
  DEFAULT_API_URL,
  CLOUD_PROVIDER_PRESETS,
  getModelConfig,
  getModelDisplayName,
  isChatOrLLMModel,
  isCloudModelFree,
  resolveModelProfile,
  type CloudProviderId,
  type CloudProviderPreset,
} from '@/constants/modelConfig'
import { SiliconFlowClient } from '@/services/siliconFlowClient'
import { useLocalModels } from '@/services/localModelService'
import { getHfMirrorHost, setHfMirrorHost } from '@/services/hfLocalAi'
import { copyToClipboard } from '@/utils/clipboard'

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
const draftHfMirror = ref('')
const draftRememberKeys = ref(true)
const showKey = ref(false)
const showAdvanced = ref(false)
const showCorsHelp = ref(false)
const testStatus = ref<'idle' | 'testing' | 'success' | 'error'>('idle')
const testMessage = ref('')

const managerSearch = ref('')
const managerLoading = ref(false)
const managerError = ref('')

const winCorsCmd = '[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")'
const macCorsCmd = 'launchctl setenv OLLAMA_ORIGINS "*"'

const sectionMeta = computed(() => {
  if (activeTab.value === 'models') {
    return {
      title: '模型管理',
      subtitle: '配置默认功能槽位，并将常用模型置顶到对话框快捷菜单',
    }
  }
  if (activeTab.value === 'local') {
    return {
      title: '本地服务',
      subtitle: '连接本机 Ollama 或 LM Studio 进行零成本离线推理',
    }
  }
  return {
    title: '云端接口',
    subtitle: '按厂商独立管理 API 密钥、媒体接口与搜索增强',
  }
})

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
      return {
        id: m.id,
        displayName: config?.name || getModelDisplayName(m.id),
        free: isCloudModelFree(m.id, selectedProviderId.value),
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
      draftHfMirror.value = getHfMirrorHost()
      draftRememberKeys.value = apiStore.rememberKeysLocally
      showKey.value = false
      showAdvanced.value = false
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
    managerError.value = `请先在「云端接口」填入 ${editingPreset.value?.name || targetId} 的 API Key。`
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
  const ok = await copyToClipboard(cmd)
  if (ok) ElMessage.success('已复制命令')
  else ElMessage.warning('复制失败，请手动复制')
}

const handleSave = () => {
  apiStore.setRememberKeysLocally(draftRememberKeys.value)
  apiStore.setTavilyApiKey(draftTavilyKey.value)
  setHfMirrorHost(draftHfMirror.value)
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
