<template>
  <div class="relative inline-block text-left" ref="selectorRef" :class="{ 'z-50': isOpen }">
    <!-- Trigger Button -->
    <button
      @click="isOpen = !isOpen"
      type="button"
      class="group inline-flex items-center transition-colors cursor-pointer select-none"
      :class="compact
        ? (isOpen
          ? 'gap-1 sm:gap-1.5 h-8 px-1.5 sm:px-2.5 rounded-lg bg-[#f1f2f4] text-slate-900 text-[12.5px] sm:text-[13px] font-medium'
          : 'gap-1 sm:gap-1.5 h-8 px-1.5 sm:px-2.5 rounded-lg text-slate-700 hover:bg-[#f4f5f7] hover:text-slate-950 text-[12.5px] sm:text-[13px] font-medium')
        : [
          'gap-2 min-h-[38px] sm:min-h-0 px-3 py-1.5 bg-white hover:bg-slate-50 border rounded-lg text-xs font-semibold shadow-2xs',
          isOpen ? 'border-blue-400 ring-2 ring-blue-500/10 text-blue-700 bg-blue-50/40' : 'border-slate-200 hover:border-blue-300 text-zinc-800',
        ]"
      title="切换 AI 模型与运行引擎"
    >
      <!-- Compact official AI brand icon (no square background box) -->
      <ModelBrandIcon
        v-if="compact"
        :model-id="modelValue"
        :provider="activeProvider"
        :size="16"
      />

      <!-- Standard boxed Model / Provider Icon -->
      <span v-else class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px]" :class="activeTypeBadgeClass">
        <svg v-if="activeProvider === 'webllm'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
        </svg>
        <svg v-else-if="activeProvider === 'ollama' || activeProvider === 'lmstudio'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="3" width="20" height="8" rx="2" />
          <rect x="2" y="13" width="20" height="8" rx="2" />
          <circle cx="6" cy="7" r="1" fill="currentColor" />
          <circle cx="6" cy="17" r="1" fill="currentColor" />
        </svg>
        <svg v-else-if="activeType === 'reasoning'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2a6 6 0 0 0-6 6c0 2.5 1.5 4.5 3.5 5.5V17a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-3.5C16.5 12.5 18 10.5 18 8a6 6 0 0 0-6-6z"/>
          <path d="M9 21h6"/>
        </svg>
        <svg v-else-if="activeType === 'multimodal'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        <svg v-else-if="activeType === 'coder'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 18 22 12 16 6"/>
          <polyline points="8 6 2 12 8 18"/>
        </svg>
        <svg v-else class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z"/>
        </svg>
      </span>

      <!-- Model Name -->
      <span
        class="truncate"
        :class="compact ? 'max-w-[104px] sm:max-w-[180px] font-medium' : 'max-w-[132px] sm:max-w-[196px] font-semibold'"
      >
        {{ compact ? compactDisplayName : currentDisplayName }}
      </span>

      <!-- Provider / Loading / Feature Badge -->
      <span v-if="webLlmLoadingId" class="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded">
        {{ webLlmLoadProgress }}%
      </span>
      <span v-else-if="!compact && activeProvider === 'ollama'" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded">
        Ollama
      </span>
      <span v-else-if="!compact && activeProvider === 'lmstudio'" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-teal-50 text-teal-700 border border-teal-200/80 rounded">
        LM Studio
      </span>
      <span v-else-if="!compact && activeProvider === 'webllm'" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded">
        WebGPU
      </span>
      <span v-else-if="!compact && activeIsFree" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded">
        免费
      </span>
      <span v-else-if="!compact && activeType === 'reasoning'" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200/80 rounded">
        思考
      </span>

      <!-- Chevron Icon -->
      <svg
        class="w-3.5 h-3.5 text-slate-400 transition-transform duration-150"
        :class="compact
          ? { 'rotate-180': isOpen }
          : { 'rotate-180 text-blue-600': isOpen, 'group-hover:text-zinc-600': !isOpen }"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- Dropdown Popover (teleported to body with fixed viewport clamping) -->
    <Teleport to="body">
      <transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="transform scale-95 opacity-0"
        enter-to-class="transform scale-100 opacity-100"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="transform scale-100 opacity-100"
        leave-to-class="transform scale-95 opacity-0"
      >
        <!-- Minimalist Compact Popover (Claude / Cursor shortlist menu) -->
        <div
          v-if="isOpen && compact && !expandedMode"
          ref="popoverRef"
          data-model-selector-popover
          :style="popoverStyle"
          class="bg-white rounded-[14px] border border-slate-200/85 shadow-[0_14px_36px_-10px_rgba(15,23,42,0.16),0_2px_6px_-1px_rgba(15,23,42,0.05)] p-1.5 flex flex-col overflow-hidden text-slate-800"
        >
          <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div v-if="loading && allProcessedModels.length === 0" class="py-5 flex items-center justify-center gap-2 text-xs text-slate-400">
            <span class="w-3.5 h-3.5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
            <span>正在加载模型...</span>
          </div>

          <div
            v-else-if="compactCloudGroups.length === 0 && compactLocalItems.length === 0 && compactWebLlmItems.length === 0"
            class="px-3 py-4 text-center space-y-2.5"
          >
            <p class="text-xs text-slate-500">暂无可用模型</p>
            <div class="flex items-center justify-center gap-3">
              <button
                type="button"
                @click="handleOpenCloudConfig"
                class="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
              >
                配置 API Key
              </button>
              <button
                type="button"
                @click.stop="openExpandedLocal"
                class="text-xs font-medium text-slate-600 hover:underline cursor-pointer"
              >
                本地 / 离线
              </button>
            </div>
          </div>

          <template v-else>
            <!-- Grouped Cloud Shortlist -->
            <template v-for="(group, gIdx) in compactCloudGroups" :key="group.key">
              <div v-if="gIdx > 0" class="my-1 border-t border-slate-100" />
              <button
                v-for="item in group.items"
                :key="item.id"
                type="button"
                @click="selectModel(item.id, 'cloud')"
                class="w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-[9px] text-[13px] transition-colors cursor-pointer"
                :class="activeProvider === 'cloud' && modelValue === item.id
                  ? 'bg-[#f2f3f5] text-slate-900 font-medium'
                  : 'text-slate-700 hover:bg-[#f6f7f9] hover:text-slate-950'"
                :title="item.id"
              >
                <ModelBrandIcon :model-id="item.id" provider="cloud" :size="16" />
                <span class="flex-1 truncate text-left">{{ item.displayName }}</span>
                <svg
                  v-if="activeProvider === 'cloud' && modelValue === item.id"
                  class="w-3.5 h-3.5 text-slate-700 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </button>
            </template>

            <!-- Detected Local Models (if any) -->
            <template v-if="compactLocalItems.length > 0">
              <div class="my-1 border-t border-slate-100" />
              <button
                v-for="item in compactLocalItems"
                :key="`${item.provider}:${item.id}`"
                type="button"
                @click="selectModel(item.id, item.provider)"
                class="w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-[9px] text-[13px] transition-colors cursor-pointer"
                :class="activeProvider === item.provider && modelValue === item.id
                  ? 'bg-[#f2f3f5] text-slate-900 font-medium'
                  : 'text-slate-700 hover:bg-[#f6f7f9] hover:text-slate-950'"
              >
                <ModelBrandIcon :model-id="item.id" :provider="item.provider" :size="16" />
                <span class="flex-1 truncate text-left">{{ item.name }}</span>
                <svg
                  v-if="activeProvider === item.provider && modelValue === item.id"
                  class="w-3.5 h-3.5 text-slate-700 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </button>
            </template>

            <!-- Loaded/Cached WebGPU Models (if any) -->
            <template v-if="compactWebLlmItems.length > 0">
              <div class="my-1 border-t border-slate-100" />
              <button
                v-for="item in compactWebLlmItems"
                :key="item.id"
                type="button"
                @click="handleSelectWebLlm(item.id)"
                class="w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-[9px] text-[13px] transition-colors cursor-pointer"
                :class="activeProvider === 'webllm' && modelValue === item.id
                  ? 'bg-[#f2f3f5] text-slate-900 font-medium'
                  : 'text-slate-700 hover:bg-[#f6f7f9] hover:text-slate-950'"
              >
                <ModelBrandIcon :model-id="item.id" provider="webllm" :size="16" />
                <span class="flex-1 truncate text-left">{{ item.name }}</span>
                <svg
                  v-if="activeProvider === 'webllm' && modelValue === item.id"
                  class="w-3.5 h-3.5 text-slate-700 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </button>
            </template>
          </template>
        </div>

        <!-- Quiet single-line footer -->
        <div class="mt-1 pt-1 border-t border-slate-100 flex items-center justify-between gap-1 px-1 text-[11px] text-slate-500">
          <button
            type="button"
            @click.stop="openExpandedCloud"
            class="px-1.5 py-1 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer truncate"
          >
            全部模型<span v-if="allProcessedModels.length > 0" class="text-slate-400 ml-0.5">({{ allProcessedModels.length }})</span>
          </button>
          <div class="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              @click.stop="openExpandedLocal"
              class="px-1.5 py-1 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              本地/离线
            </button>
            <button
              type="button"
              @click="handleOpenModelManager"
              class="px-1.5 py-1 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              管理
            </button>
          </div>
        </div>
      </div>

      <!-- Full 3-Track Expanded Popover (for !compact or expandedMode) -->
      <div
        v-else-if="isOpen"
        ref="popoverRef"
        data-model-selector-popover
        :style="popoverStyle"
        class="bg-white rounded-2xl border border-slate-200/85 shadow-[0_18px_44px_-12px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.05)] overflow-hidden flex flex-col text-slate-800"
      >
        <!-- Unified Single-Row Header: Back Icon + 3-Track Segmented Switcher -->
        <div class="px-2.5 py-2 border-b border-slate-100 bg-[#f8fafc] flex items-center gap-1.5 shrink-0 select-none">
          <button
            v-if="compact && expandedMode"
            type="button"
            @click.stop="expandedMode = false"
            class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
            title="返回精简列表"
            aria-label="返回精简列表"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <div class="flex-1 grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-slate-200/60">
            <button
              type="button"
              @click="switchTrack('cloud')"
              class="flex items-center justify-center gap-1.5 h-7 px-2 rounded-[9px] text-[12px] transition-all cursor-pointer"
              :class="activeTrack === 'cloud' ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] font-semibold' : 'text-slate-600 hover:text-slate-900 font-medium'"
            >
              <span>云端</span>
            </button>
            <button
              type="button"
              @click="switchTrack('local')"
              class="flex items-center justify-center gap-1.5 h-7 px-2 rounded-[9px] text-[12px] transition-all cursor-pointer"
              :class="activeTrack === 'local' ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] font-semibold' : 'text-slate-600 hover:text-slate-900 font-medium'"
            >
              <span
                v-if="totalLocalModels > 0"
                class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
              />
              <span>本地</span>
            </button>
            <button
              type="button"
              @click="switchTrack('webllm')"
              class="flex items-center justify-center gap-1.5 h-7 px-2 rounded-[9px] text-[12px] transition-all cursor-pointer"
              :class="activeTrack === 'webllm' ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] font-semibold' : 'text-slate-600 hover:text-slate-900 font-medium'"
            >
              <span
                v-if="webLlmLoadedId"
                class="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"
              />
              <span>离线</span>
            </button>
          </div>
        </div>

        <!-- ==================== TRACK 1: 云端模型 ==================== -->
        <template v-if="activeTrack === 'cloud'">
          <div class="p-2.5 border-b border-slate-100 bg-white space-y-2 shrink-0">
            <!-- Row 1: Search + Refresh + Manage -->
            <div class="flex items-center gap-1.5">
              <div class="relative flex-1 min-w-0">
                <svg class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="搜索模型..."
                  class="w-full pl-8 pr-6 py-1.5 text-[12.5px] bg-slate-50/80 border border-slate-200/80 rounded-xl outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 placeholder-slate-400 transition-all font-sans"
                />
                <button
                  v-if="searchQuery"
                  type="button"
                  @click="searchQuery = ''"
                  class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <button
                type="button"
                @click="$emit('refresh-models')"
                class="w-8 h-8 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                :disabled="loading"
                title="刷新模型列表"
                aria-label="刷新模型列表"
              >
                <svg class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <button
                type="button"
                @click="handleOpenModelManager"
                class="px-2 h-8 rounded-xl text-[11.5px] font-medium text-slate-500 hover:text-blue-600 hover:bg-slate-100/80 transition-colors cursor-pointer shrink-0"
              >
                管理
              </button>
            </div>

            <!-- Row 2: Concise Filter Pills -->
            <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
              <button
                v-for="tab in filterTabs"
                :key="tab.id"
                type="button"
                @click="activeTab = tab.id"
                class="px-2.5 py-1 text-[11.5px] rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer"
                :class="activeTab === tab.id ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'"
              >
                {{ tab.name }}
              </button>
            </div>
          </div>

          <div class="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
            <div v-if="loading" class="py-10 text-center text-[12px] text-slate-400 space-y-2">
              <div class="inline-block w-4 h-4 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin"></div>
              <div>正在加载模型...</div>
            </div>

            <div v-else-if="error" class="p-4 text-center space-y-2">
              <div class="text-[12px] text-slate-600 leading-relaxed">{{ error }}</div>
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="handleOpenCloudConfig"
                  class="text-[12px] font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  配置 API Key
                </button>
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="text-[12px] font-medium text-slate-600 hover:underline cursor-pointer"
                >
                  离线模型
                </button>
              </div>
            </div>

            <div v-else-if="allProcessedModels.length === 0" class="py-9 px-4 text-center space-y-2.5">
              <div class="text-[12px] text-slate-500">暂无可用云端模型</div>
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="handleOpenCloudConfig"
                  class="text-[12px] font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  配置 API Key
                </button>
                <button
                  type="button"
                  @click="switchTrack('local')"
                  class="text-[12px] font-medium text-slate-600 hover:underline cursor-pointer"
                >
                  本地服务
                </button>
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="text-[12px] font-medium text-slate-600 hover:underline cursor-pointer"
                >
                  离线模型
                </button>
              </div>
            </div>

            <div v-else-if="filteredCloudModels.length === 0" class="py-10 text-center text-[12px] text-slate-400 space-y-1.5">
              <p>未找到匹配模型</p>
              <button
                v-if="searchQuery || activeTab !== 'all'"
                type="button"
                @click="resetFilter"
                class="text-blue-600 font-medium hover:underline text-[12px] cursor-pointer"
              >
                清除筛选
              </button>
            </div>

            <template v-else>
              <div
                v-if="activeTab === 'free'"
                class="mx-1 mb-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-[10.5px] text-slate-500"
              >
                <span class="truncate">限速免费名单以厂商官网实时定价为准</span>
                <a
                  v-if="freePricingUrl"
                  :href="freePricingUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-blue-600 hover:underline whitespace-nowrap shrink-0 font-medium"
                  @click.stop
                >
                  查看官网定价 ↗
                </a>
              </div>
              <div
                v-for="item in filteredCloudModels"
                :key="item.id"
                @click="selectModel(item.id, 'cloud')"
                class="group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer select-none text-left"
                :class="activeProvider === 'cloud' && item.id === modelValue
                  ? 'bg-blue-50/75 text-slate-900'
                  : 'hover:bg-slate-50 text-slate-700'"
              >
              <ModelBrandIcon :model-id="item.id" provider="cloud" :size="18" class="shrink-0" />

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span
                    class="text-[13px] truncate"
                    :class="activeProvider === 'cloud' && item.id === modelValue ? 'text-slate-900 font-semibold' : 'text-slate-800 font-medium'"
                  >
                    {{ item.displayName }}
                  </span>
                  <span v-if="item.type === 'reasoning'" class="px-1.5 py-0 text-[10px] font-medium bg-purple-50 text-purple-600 rounded shrink-0">
                    思考
                  </span>
                  <span v-else-if="item.type === 'multimodal'" class="px-1.5 py-0 text-[10px] font-medium bg-teal-50 text-teal-600 rounded shrink-0">
                    视觉
                  </span>
                  <span v-if="item.free" class="px-1.5 py-0 text-[10px] font-medium bg-emerald-50 text-emerald-700 rounded shrink-0">
                    免费
                  </span>
                </div>
                <div class="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                  {{ item.id }}
                </div>
              </div>

              <div class="shrink-0 flex items-center gap-1">
                <button
                  type="button"
                  @click.stop="apiStore.togglePinnedCloudModel(item.id)"
                  class="w-6 h-6 rounded-md flex items-center justify-center text-[13px] transition-colors cursor-pointer"
                  :class="apiStore.isModelPinned(item.id)
                    ? 'text-amber-500 hover:bg-amber-50'
                    : 'text-slate-300 opacity-0 group-hover:opacity-100 hover:text-amber-500 hover:bg-slate-100'"
                  :title="apiStore.isModelPinned(item.id) ? '取消置顶' : '置顶到常用列表'"
                >
                  {{ apiStore.isModelPinned(item.id) ? '★' : '☆' }}
                </button>
                <svg
                  v-if="activeProvider === 'cloud' && item.id === modelValue"
                  class="w-4 h-4 text-blue-600 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.4"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            </template>
          </div>
        </template>

        <!-- ==================== TRACK 2: 本地服务 (Ollama + LM Studio) ==================== -->
        <template v-else-if="activeTrack === 'local'">
          <!-- Compact Status Strip -->
          <div class="px-3 py-2 border-b border-slate-100 bg-white flex items-center justify-between gap-2 text-[11.5px] shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <span class="inline-flex items-center gap-1.5 text-slate-600">
                <span class="w-1.5 h-1.5 rounded-full" :class="ollamaStatus === 'connected' ? 'bg-emerald-500' : ollamaStatus === 'checking' ? 'bg-blue-500 animate-pulse' : 'bg-slate-300'" />
                <span>Ollama{{ ollamaStatus === 'connected' ? ` (${ollamaModels.length})` : '' }}</span>
              </span>
              <span class="inline-flex items-center gap-1.5 text-slate-600">
                <span class="w-1.5 h-1.5 rounded-full" :class="lmStudioStatus === 'connected' ? 'bg-teal-500' : lmStudioStatus === 'checking' ? 'bg-blue-500 animate-pulse' : 'bg-slate-300'" />
                <span>LM Studio{{ lmStudioStatus === 'connected' ? ` (${lmStudioModels.length})` : '' }}</span>
              </span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="handleOpenLocalConfig"
                class="text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
              >
                端口
              </button>
              <button
                type="button"
                @click="$emit('refresh-local')"
                class="text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                :disabled="isCheckingLocal"
              >
                探测
              </button>
            </div>
          </div>

          <div class="flex-1 min-h-0 overflow-y-auto p-2 space-y-2 custom-scrollbar">
            <!-- Ollama Detected Models -->
            <div v-if="ollamaModels.length > 0" class="space-y-0.5">
              <div class="text-[11px] font-medium text-slate-400 px-2.5 pt-1 pb-0.5">Ollama</div>
              <div
                v-for="item in ollamaModels"
                :key="`ollama:${item.id}`"
                @click="selectModel(item.id, 'ollama')"
                class="group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer"
                :class="activeProvider === 'ollama' && item.id === modelValue
                  ? 'bg-blue-50/75 text-slate-900'
                  : 'hover:bg-slate-50 text-slate-800'"
              >
                <ModelBrandIcon :model-id="item.id" provider="ollama" :size="18" class="shrink-0" />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[13px] font-medium truncate">{{ item.name }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0 text-[10px] font-medium bg-purple-50 text-purple-600 rounded shrink-0">思考</span>
                    <span v-else-if="item.type === 'multimodal'" class="px-1.5 py-0 text-[10px] font-medium bg-teal-50 text-teal-600 rounded shrink-0">视觉</span>
                    <span v-if="item.sizeLabel" class="text-[11px] font-mono text-slate-400 shrink-0">{{ item.sizeLabel }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  @click.stop="emit('delete-ollama', item.id)"
                  class="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                  title="删除模型"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <svg v-if="activeProvider === 'ollama' && item.id === modelValue" class="w-4 h-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            <!-- LM Studio Detected Models -->
            <div v-if="lmStudioModels.length > 0" class="space-y-0.5">
              <div class="text-[11px] font-medium text-slate-400 px-2.5 pt-1 pb-0.5">LM Studio</div>
              <div
                v-for="item in lmStudioModels"
                :key="`lmstudio:${item.id}`"
                @click="selectModel(item.id, 'lmstudio')"
                class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer"
                :class="activeProvider === 'lmstudio' && item.id === modelValue
                  ? 'bg-blue-50/75 text-slate-900'
                  : 'hover:bg-slate-50 text-slate-800'"
              >
                <ModelBrandIcon :model-id="item.id" provider="lmstudio" :size="18" class="shrink-0" />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[13px] font-medium truncate">{{ item.name }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0 text-[10px] font-medium bg-purple-50 text-purple-600 rounded shrink-0">思考</span>
                  </div>
                </div>
                <svg v-if="activeProvider === 'lmstudio' && item.id === modelValue" class="w-4 h-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            <!-- Ollama Pull / Download Panel -->
            <div v-if="ollamaStatus === 'connected'" class="rounded-xl bg-slate-50/70 p-2.5 space-y-2">
              <div class="flex items-center gap-1.5">
                <input
                  v-model="pullModelInput"
                  type="text"
                  placeholder="拉取 Ollama 模型，如 qwen3:8b"
                  class="flex-1 px-2.5 py-1.5 text-[12px] font-mono bg-white border border-slate-200/80 rounded-lg outline-none focus:border-blue-500"
                  @keydown.enter.prevent="handlePullOllama(pullModelInput)"
                />
                <button
                  v-if="!pullState?.active"
                  type="button"
                  @click="handlePullOllama(pullModelInput)"
                  :disabled="!pullModelInput.trim()"
                  class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                >
                  拉取
                </button>
                <button
                  v-else
                  type="button"
                  @click="emit('cancel-pull-ollama')"
                  class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-medium transition-colors cursor-pointer shrink-0"
                >
                  取消
                </button>
              </div>

              <div v-if="pullState?.active || pullState?.error || (pullState?.status && pullState.percent === 100)" class="space-y-1">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-mono text-slate-600 truncate pr-2">{{ pullState.modelName }} · {{ pullState.status }}</span>
                  <span v-if="pullState.percent !== null" class="font-mono font-semibold text-blue-600 shrink-0">{{ pullState.percent }}%</span>
                </div>
                <div v-if="pullState.active || pullState.percent === 100" class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-200"
                    :class="pullState.percent === 100 ? 'bg-emerald-500' : 'bg-blue-600'"
                    :style="{ width: `${pullState.percent ?? 15}%` }"
                  />
                </div>
                <div v-if="pullState.error" class="text-[11px] text-rose-600">
                  {{ pullState.error }}
                </div>
              </div>

              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="rec in recommendedOllamaModels"
                  :key="rec.id"
                  type="button"
                  :disabled="pullState?.active"
                  @click="handlePullOllama(rec.id)"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-white border border-slate-200/80 hover:border-blue-300 hover:text-blue-700 text-slate-600 transition-colors cursor-pointer disabled:opacity-40"
                  :title="`${rec.description} (${rec.sizeLabel})`"
                >
                  <span>+ {{ rec.name }}</span>
                </button>
              </div>
            </div>

            <!-- Empty / Disconnected Guide -->
            <div v-if="ollamaStatus !== 'connected' && lmStudioStatus !== 'connected'" class="px-3 py-6 text-center space-y-2.5">
              <p class="text-[12.5px] text-slate-500">未检测到本机 Ollama 或 LM Studio</p>
              <div class="flex items-center justify-center gap-2">
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium transition-colors cursor-pointer"
                >
                  切换离线模型
                </button>
                <button
                  type="button"
                  @click="showCorsGuide = !showCorsGuide"
                  class="px-3 py-1.5 rounded-xl border border-slate-200/85 hover:bg-slate-50 text-slate-600 text-[12px] font-medium transition-colors cursor-pointer"
                >
                  {{ showCorsGuide ? '收起' : 'CORS 配置' }}
                </button>
              </div>

              <div v-if="showCorsGuide" class="space-y-1.5 pt-2 text-left text-[11px]">
                <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                  <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ winCorsCmd }}</code>
                  <button type="button" @click="copyText(winCorsCmd)" class="text-[10.5px] font-medium text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
                <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                  <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ macCorsCmd }}</code>
                  <button type="button" @click="copyText(macCorsCmd)" class="text-[10.5px] font-medium text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- ==================== TRACK 3: 浏览器离线 (WebGPU / WebLLM) ==================== -->
        <template v-else>
          <div class="flex-1 min-h-0 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            <div v-if="!webGpuSupported" class="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[12px] text-amber-800 leading-relaxed">
              当前浏览器不支持 WebGPU，请使用最新版 Chrome / Edge。
            </div>

            <div
              v-for="item in webLlmModels"
              :key="item.id"
              @click="handleSelectWebLlm(item.id)"
              class="w-full px-2.5 py-2.5 rounded-xl transition-colors text-left space-y-2"
              :class="[
                !webGpuSupported ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
                activeProvider === 'webllm' && item.id === modelValue
                  ? 'bg-blue-50/75 text-slate-900'
                  : 'hover:bg-slate-50 text-slate-800'
              ]"
            >
              <div class="flex items-start gap-2.5">
                <ModelBrandIcon :model-id="item.id" provider="webllm" :size="18" class="shrink-0 mt-0.5" />

                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[13px] font-medium text-slate-900">{{ item.name }}</span>
                    <span class="text-[11px] font-mono text-slate-400">{{ item.sizeLabel }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0 text-[10px] font-medium bg-purple-50 text-purple-600 rounded">思考</span>
                    <span v-if="webLlmLoadedId === item.id" class="px-1.5 py-0 text-[10px] font-medium bg-emerald-50 text-emerald-700 rounded">运行中</span>
                    <span v-else-if="isWebLlmCached(item.id)" class="px-1.5 py-0 text-[10px] font-medium bg-slate-100 text-slate-600 rounded">已缓存</span>
                  </div>
                  <div class="flex items-center justify-between gap-2 mt-0.5">
                    <p class="text-[11.5px] text-slate-500 truncate">{{ item.description }}</p>
                    <button
                      v-if="isWebLlmCached(item.id) && webLlmLoadingId !== item.id"
                      type="button"
                      @click.stop="emit('delete-webllm-cache', item.id)"
                      class="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer shrink-0"
                    >
                      清除缓存
                    </button>
                  </div>
                </div>
              </div>

              <!-- Loading Progress Bar -->
              <div v-if="webLlmLoadingId === item.id" class="space-y-1 pl-7">
                <div class="flex items-center justify-between text-[11px] text-blue-700">
                  <span class="truncate pr-2">{{ webLlmLoadText || '正在下载并编译模型…' }}</span>
                  <span class="font-mono font-semibold shrink-0">{{ webLlmLoadProgress }}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-blue-100 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-blue-600 transition-all duration-200"
                    :style="{ width: `${webLlmLoadProgress}%` }"
                  />
                </div>
              </div>
            </div>

            <div v-if="webLlmLoadError" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200/80 text-[11.5px] text-rose-700">
              {{ webLlmLoadError }}
            </div>
          </div>
        </template>
      </div>
      </transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { useApiStore } from '@/stores/api';
import ModelBrandIcon from './ModelBrandIcon.vue';
import type { SiliconFlowModel } from '@/services/siliconFlowClient';
import type { LocalModelInfo, LocalServiceStatus, PullProgressState } from '@/services/localModelService';
import type { WebLlmModelOption } from '@/services/webLlmService';
import {
  RECOMMENDED_OLLAMA_MODELS,
  getModelConfig,
  isChatOrLLMModel,
  isCloudModelFree,
  getModelDisplayName,
  inferLocalModelType,
  resolveModelProfile,
  type ModelType,
  type ChatProvider,
} from '@/constants/modelConfig';

const props = withDefaults(defineProps<{
  modelValue: string;
  activeProvider?: ChatProvider;
  availableModels?: SiliconFlowModel[];
  loading?: boolean;
  error?: string;
  placement?: 'left' | 'right';
  compact?: boolean;
  openUp?: boolean;
  ollamaModels?: LocalModelInfo[];
  ollamaStatus?: LocalServiceStatus;
  ollamaError?: string;
  lmStudioModels?: LocalModelInfo[];
  lmStudioStatus?: LocalServiceStatus;
  lmStudioError?: string;
  pullState?: PullProgressState;
  webLlmModels?: WebLlmModelOption[];
  webGpuSupported?: boolean;
  webLlmLoadedId?: string | null;
  webLlmLoadingId?: string | null;
  webLlmLoadProgress?: number;
  webLlmLoadText?: string;
  webLlmLoadError?: string;
  webLlmCachedIds?: string[];
}>(), {
  activeProvider: 'cloud',
  availableModels: () => [],
  loading: false,
  error: '',
  placement: 'left',
  compact: false,
  openUp: false,
  ollamaModels: () => [],
  ollamaStatus: 'idle',
  ollamaError: '',
  lmStudioModels: () => [],
  lmStudioStatus: 'idle',
  lmStudioError: '',
  webLlmModels: () => [],
  webGpuSupported: false,
  webLlmLoadedId: null,
  webLlmLoadingId: null,
  webLlmLoadProgress: 0,
  webLlmLoadText: '',
  webLlmLoadError: '',
  webLlmCachedIds: () => [],
});

const emit = defineEmits<{
  'update:modelValue': [modelId: string];
  'select-model': [payload: { modelId: string; provider: ChatProvider }];
  'refresh-models': [];
  'refresh-local': [];
  'pull-ollama': [modelName: string];
  'cancel-pull-ollama': [];
  'delete-ollama': [modelName: string];
  'open-local-config': [];
  'open-cloud-config': [];
  'open-model-manager': [];
  'check-webllm-cache': [];
  'load-webllm': [modelId: string];
  'delete-webllm-cache': [modelId: string];
  'open-change': [open: boolean];
}>();

const apiStore = useApiStore();
const isOpen = ref(false);
const expandedMode = ref(false);
const activeTrack = ref<'cloud' | 'local' | 'webllm'>('cloud');
const searchQuery = ref('');
const activeTab = ref<'pinned' | 'all' | 'featured' | 'reasoning' | 'chat' | 'vision' | 'free'>('all');
const selectorRef = ref<HTMLElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
const pullModelInput = ref('');
const showCorsGuide = ref(false);
const popoverStyle = ref<Record<string, string>>({});

const updatePopoverPlacement = () => {
  if (typeof window === 'undefined' || !selectorRef.value) return;
  const rect = selectorRef.value.getBoundingClientRect();
  const topInset = 124; // 64px global navbar + 52px chat header + 8px gap
  const bottomInset = 16;
  const spaceAbove = Math.max(0, rect.top - topInset);
  const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - bottomInset);
  const isCompactList = props.compact && !expandedMode.value;
  const desiredMax = isCompactList ? 310 : 360;
  const panelWidth = Math.min(window.innerWidth - 24, isCompactList ? 252 : 392);

  const shouldOpenUp = props.openUp
    ? !(spaceAbove < 220 && spaceBelow > spaceAbove)
    : spaceBelow >= desiredMax
      ? false
      : spaceAbove > spaceBelow;

  const rawLeft = props.placement === 'right' || props.compact
    ? rect.right - panelWidth
    : rect.left;
  const clampedLeft = Math.round(Math.max(12, Math.min(window.innerWidth - panelWidth - 12, rawLeft)));
  const maxHeight = Math.floor(Math.min(desiredMax, Math.max(200, (shouldOpenUp ? spaceAbove : spaceBelow) - 8)));

  popoverStyle.value = {
    position: 'fixed',
    left: `${clampedLeft}px`,
    width: `${Math.round(panelWidth)}px`,
    maxHeight: `${maxHeight}px`,
    ...(isCompactList ? {} : { height: `${maxHeight}px` }),
    zIndex: '70',
    ...(shouldOpenUp
      ? {
          bottom: `${Math.round(window.innerHeight - rect.top + 8)}px`,
          transformOrigin: props.placement === 'right' || props.compact ? 'bottom right' : 'bottom left',
        }
      : {
          top: `${Math.round(rect.bottom + 8)}px`,
          transformOrigin: props.placement === 'right' || props.compact ? 'top right' : 'top left',
        }),
  };
};

const handleWindowResize = () => {
  if (isOpen.value) {
    updatePopoverPlacement();
  }
};

const recommendedOllamaModels = RECOMMENDED_OLLAMA_MODELS;
const winCorsCmd = '[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")';
const macCorsCmd = 'launchctl setenv OLLAMA_ORIGINS "*"';

const pinnedCount = computed(() => apiStore.activePinnedModels.length);

const filterTabs = computed(() => {
  const base: Array<{ id: 'pinned' | 'all' | 'featured' | 'reasoning' | 'chat' | 'vision' | 'free'; name: string }> = [
    { id: 'all', name: '全部' },
    { id: 'reasoning', name: '思考' },
    { id: 'vision', name: '视觉' },
    { id: 'free', name: '免费' },
  ];
  if (pinnedCount.value > 0) {
    return [{ id: 'pinned' as const, name: `常用` }, ...base];
  }
  return base;
});

watch([isOpen, expandedMode], ([open]) => {
  emit('open-change', open);
  if (!open) {
    expandedMode.value = false;
    return;
  }
  if (activeTrack.value === 'cloud') {
    activeTab.value = pinnedCount.value > 0 ? 'pinned' : 'all';
  }
  void nextTick(updatePopoverPlacement);
});

const openExpandedCloud = () => {
  expandedMode.value = true;
  activeTrack.value = 'cloud';
};

const openExpandedLocal = () => {
  expandedMode.value = true;
  switchTrack('local');
};

const totalLocalModels = computed(() => props.ollamaModels.length + props.lmStudioModels.length);
const isCheckingLocal = computed(() => props.ollamaStatus === 'checking' || props.lmStudioStatus === 'checking');

const switchTrack = (track: 'cloud' | 'local' | 'webllm') => {
  activeTrack.value = track;
  if (track === 'webllm') {
    emit('check-webllm-cache');
  } else if (track === 'local' && props.ollamaStatus === 'idle' && props.lmStudioStatus === 'idle') {
    emit('refresh-local');
  }
};

const handleClickOutside = (e: MouseEvent) => {
  const target = e.target as Node;
  if (selectorRef.value?.contains(target) || popoverRef.value?.contains(target)) {
    return;
  }
  isOpen.value = false;
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  window.addEventListener('resize', handleWindowResize);
  window.addEventListener('scroll', handleWindowResize, true);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('resize', handleWindowResize);
  window.removeEventListener('scroll', handleWindowResize, true);
});

const activeConfig = computed(() => props.activeProvider === 'cloud' ? getModelConfig(props.modelValue) : undefined);

const activeIsFree = computed(() =>
  props.activeProvider === 'cloud' && isCloudModelFree(props.modelValue, apiStore.activeCloudProviderId),
);

const freePricingUrl = computed(() => {
  if (apiStore.activeCloudProviderId === 'openrouter') return 'https://openrouter.ai/models?max_price=0';
  if (apiStore.activeCloudProviderId === 'deepseek') return 'https://api-docs.deepseek.com/quick_start/pricing';
  if (apiStore.activeCloudProviderId === 'siliconflow') return 'https://cloud.siliconflow.cn/models';
  return '';
});

const currentDisplayName = computed(() => {
  if (props.activeProvider === 'webllm') {
    const found = props.webLlmModels.find((m) => m.id === props.modelValue);
    return found?.name || props.modelValue || '选择离线模型';
  }
  if (props.activeProvider === 'ollama' || props.activeProvider === 'lmstudio') {
    return props.modelValue || '选择本地模型';
  }
  return activeConfig.value?.name || getModelDisplayName(props.modelValue) || '选择模型';
});

const compactDisplayName = computed(() => {
  const raw = currentDisplayName.value;
  const short = raw.includes('/') ? (raw.split('/').pop() || raw) : raw;
  return short.length > 14 ? short.replace(/-(?:Instruct|Chat)$/i, '') : short;
});

const activeType = computed<ModelType>(() => {
  if (props.activeProvider === 'webllm') {
    return props.webLlmModels.find((m) => m.id === props.modelValue)?.type || inferLocalModelType(props.modelValue);
  }
  if (props.activeProvider === 'ollama' || props.activeProvider === 'lmstudio') {
    return inferLocalModelType(props.modelValue);
  }
  return activeConfig.value?.type || 'chat';
});

const activeTypeBadgeClass = computed(() => {
  if (props.activeProvider === 'webllm') return 'bg-indigo-100 text-indigo-700';
  if (props.activeProvider === 'ollama') return 'bg-emerald-100 text-emerald-700';
  if (props.activeProvider === 'lmstudio') return 'bg-teal-100 text-teal-700';
  switch (activeType.value) {
    case 'reasoning':
      return 'bg-purple-100 text-purple-700';
    case 'multimodal':
      return 'bg-emerald-100 text-emerald-700';
    case 'coder':
      return 'bg-pink-100 text-pink-700';
    default:
      return 'bg-blue-100 text-blue-700';
  }
});

interface EnhancedModelItem {
  id: string;
  displayName: string;
  type: ModelType;
  description: string;
  free: boolean;
  provider: string;
  isCurated: boolean;
}

const allProcessedModels = computed<EnhancedModelItem[]>(() => {
  const modelMap = new Map<string, EnhancedModelItem>();

  if (props.availableModels && props.availableModels.length > 0) {
    props.availableModels.forEach((m) => {
      if (!isChatOrLLMModel(m.id)) return;
      if (modelMap.has(m.id)) return;

      const config = getModelConfig(m.id);
      const profile = resolveModelProfile(m.id, 'cloud');

      modelMap.set(m.id, {
        id: m.id,
        displayName: config?.name || getModelDisplayName(m.id),
        type: profile.type,
        description: config?.description || `${profile.paramProfileLabel} · ${m.id}`,
        free: isCloudModelFree(m.id, apiStore.activeCloudProviderId),
        provider: config?.provider || m.id.split('/')[0] || 'AI',
        isCurated: Boolean(config),
      });
    });
  }

  return Array.from(modelMap.values());
});

const filteredCloudModels = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  const tab = activeTab.value;

  return allProcessedModels.value.filter((item) => {
    if (tab === 'pinned' && !apiStore.isModelPinned(item.id)) return false;
    if (tab === 'featured' && !item.isCurated) return false;
    if (tab === 'reasoning' && item.type !== 'reasoning') return false;
    if (tab === 'chat' && item.type !== 'chat') return false;
    if (tab === 'vision' && item.type !== 'multimodal') return false;
    if (tab === 'free' && !item.free) return false;

    if (query) {
      return (
        item.displayName.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.provider.toLowerCase().includes(query)
      );
    }
    return true;
  });
});

const getModelBrandText = (id: string): string => {
  const lower = id.toLowerCase();
  if (lower.includes('deepseek')) return 'DS';
  if (lower.includes('qwen')) return '通义';
  if (lower.includes('glm') || lower.includes('zhipu') || lower.includes('chatglm')) return '智谱';
  if (lower.includes('llama') || lower.includes('meta')) return 'Meta';
  if (lower.includes('yi') || lower.includes('01-ai')) return '零一';
  if (lower.includes('kimi') || lower.includes('moonshot')) return 'Kimi';
  if (lower.includes('hunyuan')) return '混元';
  if (lower.includes('baichuan')) return '百川';
  if (lower.includes('internlm')) return '书生';
  return id.substring(0, 2).toUpperCase();
};

const getModelBadgeStyle = (item: EnhancedModelItem): string => {
  const lower = item.id.toLowerCase();
  if (item.type === 'reasoning') return 'bg-purple-50 text-purple-700 border-purple-200';
  if (item.type === 'multimodal') return 'bg-teal-50 text-teal-700 border-teal-200';
  if (item.type === 'coder') return 'bg-pink-50 text-pink-700 border-pink-200';
  if (lower.includes('deepseek')) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (lower.includes('qwen')) return 'bg-violet-50 text-violet-700 border-violet-200';
  if (lower.includes('glm') || lower.includes('zhipu')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (lower.includes('llama') || lower.includes('meta')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (lower.includes('yi')) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-50 text-slate-700 border-slate-200';
};

const FAMILY_ORDER = ['deepseek', 'qwen', 'seed', 'glm', 'claude', 'openai', 'gemini', 'kimi', 'other'];

function getModelFamily(id: string): { key: string; label: string; colorClass: string } {
  const lower = (id || '').toLowerCase();
  if (lower.includes('deepseek')) return { key: 'deepseek', label: 'DeepSeek', colorClass: 'text-[#2563eb]' };
  if (lower.includes('qwen')) return { key: 'qwen', label: 'Qwen', colorClass: 'text-[#7c3aed]' };
  if (lower.includes('seed') || lower.includes('bytedance') || lower.includes('doubao')) {
    return { key: 'seed', label: 'Seed', colorClass: 'text-[#0ea5e9]' };
  }
  if (lower.includes('glm') || lower.includes('zhipu') || lower.includes('chatglm')) {
    return { key: 'glm', label: 'GLM', colorClass: 'text-[#10b981]' };
  }
  if (lower.includes('claude') || lower.includes('anthropic')) {
    return { key: 'claude', label: 'Claude', colorClass: 'text-[#d97757]' };
  }
  if (/(gpt|openai|\bo1\b|\bo3\b|\bo4\b)/.test(lower)) {
    return { key: 'openai', label: 'OpenAI', colorClass: 'text-slate-800' };
  }
  if (lower.includes('gemini') || lower.includes('google')) {
    return { key: 'gemini', label: 'Gemini', colorClass: 'text-[#2563eb]' };
  }
  if (lower.includes('kimi') || lower.includes('moonshot')) {
    return { key: 'kimi', label: 'Kimi', colorClass: 'text-[#0f172a]' };
  }
  return { key: 'other', label: 'Other', colorClass: 'text-slate-500' };
}

const activeFamily = computed(() => getModelFamily(props.modelValue));

const activeFamilyColorClass = computed(() => {
  if (props.activeProvider === 'webllm') return 'text-indigo-600';
  if (props.activeProvider === 'ollama' || props.activeProvider === 'lmstudio') return 'text-emerald-600';
  return activeFamily.value.colorClass;
});

const compactCloudGroups = computed<Array<{ key: string; items: EnhancedModelItem[] }>>(() => {
  const pool = allProcessedModels.value;
  if (pool.length === 0) return [];

  const chosen: EnhancedModelItem[] = [];
  const seen = new Set<string>();
  const familyCounts = new Map<string, number>();

  const addItem = (item: EnhancedModelItem) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    const key = getModelFamily(item.id).key;
    familyCounts.set(key, (familyCounts.get(key) || 0) + 1);
    chosen.push(item);
  };

  const pinnedIds = apiStore.activePinnedModels;
  if (pinnedIds.length > 0) {
    for (const id of pinnedIds) {
      const found = pool.find((m) => m.id === id);
      if (found) addItem(found);
    }
    if (props.activeProvider === 'cloud' && props.modelValue) {
      const active = pool.find((m) => m.id === props.modelValue);
      if (active) addItem(active);
    }
  } else {
    if (props.activeProvider === 'cloud' && props.modelValue) {
      const active = pool.find((m) => m.id === props.modelValue);
      if (active) addItem(active);
    }

    for (const item of pool) {
      if (chosen.length >= 9) break;
      if (!item.isCurated) continue;
      const key = getModelFamily(item.id).key;
      if ((familyCounts.get(key) || 0) >= 3) continue;
      addItem(item);
    }

    if (chosen.length < 6) {
      for (const item of pool) {
        if (chosen.length >= 8) break;
        const key = getModelFamily(item.id).key;
        if ((familyCounts.get(key) || 0) >= 3) continue;
        addItem(item);
      }
    }
  }

  const bucket = new Map<string, EnhancedModelItem[]>();
  for (const item of chosen) {
    const key = getModelFamily(item.id).key;
    const arr = bucket.get(key) || [];
    arr.push(item);
    bucket.set(key, arr);
  }

  return FAMILY_ORDER
    .filter((key) => bucket.has(key))
    .map((key) => ({ key, items: bucket.get(key)! }));
});

const compactLocalItems = computed<Array<{ id: string; name: string; provider: 'ollama' | 'lmstudio' }>>(() => {
  const list: Array<{ id: string; name: string; provider: 'ollama' | 'lmstudio' }> = [];
  for (const m of props.ollamaModels) {
    list.push({ id: m.id, name: m.name, provider: 'ollama' });
  }
  for (const m of props.lmStudioModels) {
    list.push({ id: m.id, name: m.name, provider: 'lmstudio' });
  }
  return list.slice(0, 4);
});

const compactWebLlmItems = computed<WebLlmModelOption[]>(() =>
  props.webLlmModels.filter((m) => m.id === props.webLlmLoadedId || props.webLlmCachedIds.includes(m.id)).slice(0, 3),
);

const isWebLlmCached = (id: string) => props.webLlmCachedIds.includes(id);

const selectModel = (modelId: string, provider: ChatProvider) => {
  emit('select-model', { modelId, provider });
  if (provider === 'cloud') {
    emit('update:modelValue', modelId);
  }
  isOpen.value = false;
};

const handleSelectWebLlm = (modelId: string) => {
  if (!props.webGpuSupported) return;
  emit('select-model', { modelId, provider: 'webllm' });
  if (props.webLlmLoadedId === modelId) {
    isOpen.value = false;
  }
};

const handlePullOllama = (name: string) => {
  const target = name.trim();
  if (!target) return;
  pullModelInput.value = target;
  emit('pull-ollama', target);
};

const handleOpenLocalConfig = () => {
  isOpen.value = false;
  emit('open-local-config');
};

const handleOpenCloudConfig = () => {
  isOpen.value = false;
  emit('open-cloud-config');
};

const handleOpenModelManager = () => {
  isOpen.value = false;
  emit('open-model-manager');
};

const resetFilter = () => {
  searchQuery.value = '';
  activeTab.value = 'all';
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制到剪贴板');
  } catch {
    ElMessage.warning('复制失败，请手动选中复制');
  }
};
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
