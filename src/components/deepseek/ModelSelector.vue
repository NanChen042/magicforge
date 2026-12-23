<template>
  <div class="relative inline-block text-left" ref="selectorRef" :class="{ 'z-50': isOpen }">
    <!-- Trigger Button -->
    <button
      @click="isOpen = !isOpen"
      type="button"
      class="group inline-flex items-center transition-colors cursor-pointer select-none"
      :class="compact
        ? (isOpen
          ? 'gap-1.5 h-8 px-2.5 rounded-lg bg-[#f1f2f4] text-slate-900 text-[13px] font-medium'
          : 'gap-1.5 h-8 px-2.5 rounded-lg text-slate-700 hover:bg-[#f4f5f7] hover:text-slate-950 text-[13px] font-medium')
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
      <span class="max-w-[132px] sm:max-w-[196px] truncate" :class="compact ? 'font-medium' : 'font-semibold'">
        {{ currentDisplayName }}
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
      <span v-else-if="!compact && activeConfig?.free" class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded">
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

    <!-- Dropdown Popover -->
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
        class="absolute right-0 w-[252px] max-w-[calc(100vw-1.5rem)] bg-white rounded-[14px] border border-slate-200/85 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_6px_-1px_rgba(15,23,42,0.05)] p-1.5 z-50 text-slate-800"
        :class="openUp ? 'bottom-full mb-2 origin-bottom-right' : 'top-full mt-2 origin-top-right'"
      >
        <div class="max-h-[340px] overflow-y-auto custom-scrollbar">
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
        class="absolute w-[min(calc(100vw-1.5rem),480px)] bg-white rounded-xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden flex flex-col text-slate-800"
        :class="[
          placement === 'right' ? 'right-0' : '-left-10 sm:left-0',
          openUp ? 'bottom-full mb-2 origin-bottom-right' : 'mt-2',
        ]"
        style="max-height: min(520px, calc(100dvh - 10rem));"
      >
        <!-- Back to compact bar (when expanded from compact menu) -->
        <div v-if="compact && expandedMode" class="px-3 pt-2 pb-1 bg-slate-50/70 flex items-center justify-between">
          <button
            type="button"
            @click.stop="expandedMode = false"
            class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <span>← 返回精简列表</span>
          </button>
          <span class="text-[10.5px] text-slate-400">完整模型库与本地引擎</span>
        </div>

        <!-- Top 3-Track Segmented Switcher -->
        <div class="p-2.5 border-b border-slate-100 bg-slate-50/70">
          <div class="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/60">
            <button
              type="button"
              @click="switchTrack('cloud')"
              class="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-all cursor-pointer"
              :class="activeTrack === 'cloud' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'"
            >
              <span>云端模型</span>
            </button>
            <button
              type="button"
              @click="switchTrack('local')"
              class="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-all cursor-pointer"
              :class="activeTrack === 'local' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'"
            >
              <span
                v-if="totalLocalModels > 0"
                class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
              />
              <span>本地服务</span>
              <span v-if="totalLocalModels > 0" class="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1 rounded">
                {{ totalLocalModels }}
              </span>
            </button>
            <button
              type="button"
              @click="switchTrack('webllm')"
              class="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-all cursor-pointer"
              :class="activeTrack === 'webllm' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'"
            >
              <span
                v-if="webLlmLoadedId"
                class="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"
              />
              <span>浏览器离线</span>
            </button>
          </div>
        </div>

        <!-- ==================== TRACK 1: 云端模型 ==================== -->
        <template v-if="activeTrack === 'cloud'">
          <div class="p-3 border-b border-slate-100 bg-white space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="font-semibold text-xs text-zinc-900 truncate">{{ apiStore.activeCloudPreset.name }}</span>
                <span class="text-[10px] text-zinc-400 font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200/80 shrink-0">
                  {{ filteredCloudModels.length }} 可用
                </span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  @click="handleOpenModelManager"
                  class="text-[11px] text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                >
                  模型管理
                </button>
                <button
                  type="button"
                  @click="handleOpenCloudConfig"
                  class="text-[11px] text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
                >
                  厂商
                </button>
                <button
                  type="button"
                  @click="$emit('refresh-models')"
                  class="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600 font-medium cursor-pointer"
                  :disabled="loading"
                >
                  <svg class="w-3 h-3" :class="{ 'animate-spin': loading }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>{{ loading ? '刷新中' : '刷新' }}</span>
                </button>
              </div>
            </div>

            <!-- Search Input -->
            <div class="relative">
              <svg class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                v-model="searchQuery"
                type="text"
                placeholder="搜索模型名称、ID 或厂商 (如 Qwen, R1, V3...)"
                class="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 placeholder-zinc-400 transition-all font-sans"
              />
              <button
                v-if="searchQuery"
                @click="searchQuery = ''"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <!-- Filter Category Pills -->
            <div class="flex items-center gap-1.5 overflow-x-auto pt-0.5 no-scrollbar">
              <button
                v-for="tab in filterTabs"
                :key="tab.id"
                type="button"
                @click="activeTab = tab.id"
                class="px-2.5 py-1 text-[11px] rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer"
                :class="activeTab === tab.id ? 'bg-blue-600 text-white shadow-2xs' : 'bg-white hover:bg-slate-100 text-zinc-600 border border-slate-200/80'"
              >
                {{ tab.name }}
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar min-h-[220px]">
            <div v-if="loading" class="py-12 text-center text-xs text-zinc-400 space-y-2">
              <div class="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <div>正在加载最新可用模型...</div>
            </div>

            <div v-else-if="error" class="p-4 text-center space-y-2">
              <div class="text-xs text-slate-600 leading-relaxed">{{ error }}</div>
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="handleOpenCloudConfig"
                  class="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  配置 API Key
                </button>
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  或试试浏览器离线模型
                </button>
              </div>
            </div>

            <div v-else-if="allProcessedModels.length === 0" class="py-10 px-4 text-center space-y-2.5">
              <div class="text-xs text-slate-600 leading-relaxed">暂无可用云端模型，请先配置 API Key 或点击刷新获取模型列表</div>
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="handleOpenCloudConfig"
                  class="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  配置 API Key
                </button>
                <button
                  type="button"
                  @click="switchTrack('local')"
                  class="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                >
                  使用本地服务
                </button>
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  浏览器离线模型
                </button>
              </div>
            </div>

            <div v-else-if="filteredCloudModels.length === 0" class="py-12 text-center text-xs text-zinc-400 space-y-2">
              <p>未找到与 "{{ searchQuery }}" 匹配的模型</p>
              <button
                v-if="searchQuery || activeTab !== 'all'"
                type="button"
                @click="resetFilter"
                class="text-blue-600 font-medium hover:underline text-xs cursor-pointer"
              >
                清除筛选条件
              </button>
            </div>

            <div
              v-else
              v-for="item in filteredCloudModels"
              :key="item.id"
              @click="selectModel(item.id, 'cloud')"
              class="group w-full flex items-start gap-3 p-2.5 rounded-lg border transition-all cursor-pointer select-none text-left"
              :class="activeProvider === 'cloud' && item.id === modelValue
                ? 'bg-blue-50/80 border-blue-200 text-blue-900 shadow-2xs'
                : 'bg-white hover:bg-slate-50/80 border-transparent hover:border-slate-200/90 text-zinc-700'"
            >
              <div
                class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors mt-0.5 bg-white"
                :class="activeProvider === 'cloud' && item.id === modelValue ? 'border-blue-300 shadow-2xs' : 'border-slate-200/80'"
              >
                <ModelBrandIcon :model-id="item.id" provider="cloud" :size="18" />
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-semibold leading-none" :class="activeProvider === 'cloud' && item.id === modelValue ? 'text-blue-900 font-bold' : 'text-zinc-800'">
                    {{ item.displayName }}
                  </span>
                  <span v-if="item.free" class="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded">
                    免费
                  </span>
                  <span v-if="item.type === 'reasoning'" class="px-1.5 py-0.5 text-[9px] font-medium bg-purple-100 text-purple-800 rounded">
                    深度思考
                  </span>
                  <span v-else-if="item.type === 'multimodal'" class="px-1.5 py-0.5 text-[9px] font-medium bg-teal-100 text-teal-800 rounded">
                    视觉多模态
                  </span>
                  <span v-else-if="item.type === 'coder'" class="px-1.5 py-0.5 text-[9px] font-medium bg-pink-100 text-pink-800 rounded">
                    代码专精
                  </span>
                  <span v-if="item.isCurated" class="px-1.5 py-0.5 text-[9px] font-medium bg-blue-100 text-blue-800 rounded">
                    精选
                  </span>
                  <span v-if="apiStore.defaultSlots.chat === item.id" class="px-1.5 py-0.5 text-[9px] font-medium bg-slate-100 text-slate-700 rounded">
                    对话默认
                  </span>
                  <span v-if="apiStore.defaultSlots.reasoning === item.id" class="px-1.5 py-0.5 text-[9px] font-medium bg-purple-50 text-purple-700 border border-purple-200/70 rounded">
                    思考默认
                  </span>
                  <span v-if="apiStore.defaultSlots.vision === item.id" class="px-1.5 py-0.5 text-[9px] font-medium bg-teal-50 text-teal-700 border border-teal-200/70 rounded">
                    识图默认
                  </span>
                </div>
                <p class="text-[11px] text-zinc-500 line-clamp-1 mt-1 leading-normal font-sans">
                  {{ item.description || item.id }}
                </p>
                <div class="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                  {{ item.id }}
                </div>
              </div>

              <div class="shrink-0 flex items-center gap-1.5 mt-0.5">
                <button
                  type="button"
                  @click.stop="apiStore.togglePinnedCloudModel(item.id)"
                  class="w-6 h-6 rounded-md flex items-center justify-center text-xs transition-colors cursor-pointer"
                  :class="apiStore.isModelPinned(item.id)
                    ? 'text-amber-500 hover:bg-amber-50'
                    : 'text-slate-300 hover:text-amber-500 hover:bg-slate-100'"
                  :title="apiStore.isModelPinned(item.id) ? '从常用精选移除' : '置顶到常用精选'"
                >
                  {{ apiStore.isModelPinned(item.id) ? '★' : '☆' }}
                </button>
                <div v-if="activeProvider === 'cloud' && item.id === modelValue" class="text-blue-600">
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div class="px-3.5 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-zinc-500 flex items-center justify-between">
            <span class="truncate">兼容 SiliconFlow / DeepSeek / OpenRouter 等接口</span>
            <a
              href="https://cloud.siliconflow.cn/models"
              target="_blank"
              rel="noopener noreferrer"
              class="text-blue-600 hover:underline font-medium shrink-0 flex items-center gap-0.5"
            >
              <span>模型广场</span>
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </template>

        <!-- ==================== TRACK 2: 本地服务 (Ollama + LM Studio) ==================== -->
        <template v-else-if="activeTrack === 'local'">
          <!-- Status Strip -->
          <div class="px-3 py-2.5 border-b border-slate-100 bg-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0 flex-wrap">
              <span
                class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border"
                :class="ollamaStatus === 'connected' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="ollamaStatus === 'connected' ? 'bg-emerald-500' : ollamaStatus === 'checking' ? 'bg-amber-400 animate-pulse' : 'bg-slate-300'" />
                <span>Ollama{{ ollamaStatus === 'connected' ? ` · ${ollamaModels.length}` : '' }}</span>
              </span>
              <span
                class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border"
                :class="lmStudioStatus === 'connected' ? 'bg-teal-50 border-teal-200 text-teal-700' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="lmStudioStatus === 'connected' ? 'bg-teal-500' : lmStudioStatus === 'checking' ? 'bg-amber-400 animate-pulse' : 'bg-slate-300'" />
                <span>LM Studio{{ lmStudioStatus === 'connected' ? ` · ${lmStudioModels.length}` : '' }}</span>
              </span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="handleOpenLocalConfig"
                class="text-[11px] text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
              >
                端口设置
              </button>
              <button
                type="button"
                @click="$emit('refresh-local')"
                class="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                :disabled="isCheckingLocal"
              >
                <svg class="w-3 h-3" :class="{ 'animate-spin': isCheckingLocal }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>重新探测</span>
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar min-h-[240px]">
            <!-- Ollama Detected Models -->
            <div v-if="ollamaModels.length > 0" class="space-y-1.5">
              <div class="text-[11px] font-semibold text-slate-500 px-1 flex items-center justify-between">
                <span>Ollama 已安装模型</span>
                <span class="font-mono text-[10px] text-slate-400">免 Key · 本地推理</span>
              </div>
              <div
                v-for="item in ollamaModels"
                :key="`ollama:${item.id}`"
                @click="selectModel(item.id, 'ollama')"
                class="group w-full flex items-center gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer"
                :class="activeProvider === 'ollama' && item.id === modelValue
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-white hover:bg-slate-50 border-slate-100 hover:border-slate-200 text-slate-800'"
              >
                <div class="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold border"
                  :class="activeProvider === 'ollama' && item.id === modelValue ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'"
                >
                  OL
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-semibold truncate">{{ item.name }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0.5 text-[9px] font-medium bg-purple-100 text-purple-800 rounded">思考</span>
                    <span v-else-if="item.type === 'multimodal'" class="px-1.5 py-0.5 text-[9px] font-medium bg-teal-100 text-teal-800 rounded">视觉</span>
                    <span v-else-if="item.type === 'coder'" class="px-1.5 py-0.5 text-[9px] font-medium bg-pink-100 text-pink-800 rounded">代码</span>
                  </div>
                  <div class="text-[10px] font-mono text-slate-400 mt-0.5 flex items-center gap-2">
                    <span v-if="item.sizeLabel">{{ item.sizeLabel }}</span>
                    <span v-if="item.parameterSize">{{ item.parameterSize }}</span>
                    <span v-if="item.quantization">{{ item.quantization }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  @click.stop="emit('delete-ollama', item.id)"
                  class="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                  title="从本机删除该模型"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <svg v-if="activeProvider === 'ollama' && item.id === modelValue" class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            <!-- LM Studio Detected Models -->
            <div v-if="lmStudioModels.length > 0" class="space-y-1.5">
              <div class="text-[11px] font-semibold text-slate-500 px-1 flex items-center justify-between">
                <span>LM Studio 已加载模型</span>
                <span class="font-mono text-[10px] text-slate-400">OpenAI 兼容</span>
              </div>
              <div
                v-for="item in lmStudioModels"
                :key="`lmstudio:${item.id}`"
                @click="selectModel(item.id, 'lmstudio')"
                class="w-full flex items-center gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer"
                :class="activeProvider === 'lmstudio' && item.id === modelValue
                  ? 'bg-teal-50/70 border-teal-200 text-teal-950'
                  : 'bg-white hover:bg-slate-50 border-slate-100 hover:border-slate-200 text-slate-800'"
              >
                <div class="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold border"
                  :class="activeProvider === 'lmstudio' && item.id === modelValue ? 'bg-teal-600 text-white border-teal-600' : 'bg-teal-50 text-teal-700 border-teal-200/70'"
                >
                  LM
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-semibold truncate">{{ item.name }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0.5 text-[9px] font-medium bg-purple-100 text-purple-800 rounded">思考</span>
                  </div>
                </div>
                <svg v-if="activeProvider === 'lmstudio' && item.id === modelValue" class="w-4 h-4 text-teal-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            <!-- Ollama Pull / Download Panel -->
            <div v-if="ollamaStatus === 'connected'" class="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-slate-800">拉取新 Ollama 模型</span>
                <span class="text-[10px] text-slate-400">下载完成自动出现在列表</span>
              </div>
              <div class="flex items-center gap-1.5">
                <input
                  v-model="pullModelInput"
                  type="text"
                  placeholder="输入模型标签，如 qwen3:8b"
                  class="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                  @keydown.enter.prevent="handlePullOllama(pullModelInput)"
                />
                <button
                  v-if="!pullState?.active"
                  type="button"
                  @click="handlePullOllama(pullModelInput)"
                  :disabled="!pullModelInput.trim()"
                  class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  拉取
                </button>
                <button
                  v-else
                  type="button"
                  @click="emit('cancel-pull-ollama')"
                  class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  取消
                </button>
              </div>

              <!-- Live Pull Progress -->
              <div v-if="pullState?.active || pullState?.error || (pullState?.status && pullState.percent === 100)" class="space-y-1.5 pt-0.5">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-mono text-slate-700 truncate pr-2">{{ pullState.modelName }} · {{ pullState.status }}</span>
                  <span v-if="pullState.percent !== null" class="font-mono font-semibold text-blue-600 shrink-0">{{ pullState.percent }}%</span>
                </div>
                <div v-if="pullState.active || pullState.percent === 100" class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-200"
                    :class="pullState.percent === 100 ? 'bg-emerald-500' : 'bg-blue-600'"
                    :style="{ width: `${pullState.percent ?? 15}%` }"
                  />
                </div>
                <div v-if="pullState.error" class="text-[11px] text-rose-600 bg-rose-50 border border-rose-200/70 rounded-md px-2 py-1">
                  {{ pullState.error }}
                </div>
              </div>

              <!-- Recommended Quick Pull Chips -->
              <div class="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  v-for="rec in recommendedOllamaModels"
                  :key="rec.id"
                  type="button"
                  :disabled="pullState?.active"
                  @click="handlePullOllama(rec.id)"
                  class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-white border border-slate-200/90 hover:border-blue-300 hover:text-blue-700 text-slate-600 transition-colors cursor-pointer disabled:opacity-40"
                  :title="`${rec.description} (${rec.sizeLabel})`"
                >
                  <span>+ {{ rec.name }}</span>
                  <span class="text-slate-400 font-mono">{{ rec.sizeLabel }}</span>
                </button>
              </div>
            </div>

            <!-- Empty / Disconnected Guide -->
            <div v-if="ollamaStatus !== 'connected' && lmStudioStatus !== 'connected'" class="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 space-y-3">
              <div class="text-center space-y-1">
                <p class="text-xs font-semibold text-slate-800">未检测到本机 Ollama 或 LM Studio</p>
                <p class="text-[11px] text-slate-500 leading-relaxed">
                  启动本机服务后点击「重新探测」即可零 Key 对话；不想安装桌面软件？可切换到「浏览器离线」免安装体验。
                </p>
              </div>

              <div class="flex items-center justify-center gap-2">
                <button
                  type="button"
                  @click="switchTrack('webllm')"
                  class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  体验浏览器离线模型
                </button>
                <button
                  type="button"
                  @click="showCorsGuide = !showCorsGuide"
                  class="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-medium transition-colors cursor-pointer"
                >
                  {{ showCorsGuide ? '收起 CORS 指南' : 'CORS 跨域配置' }}
                </button>
              </div>

              <div v-if="showCorsGuide" class="space-y-2 pt-2 border-t border-slate-200/70 text-[11px]">
                <p class="text-slate-500">浏览器直连 Ollama 时需允许跨域并重启 Ollama：</p>
                <div class="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ winCorsCmd }}</code>
                  <button type="button" @click="copyText(winCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
                <div class="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <code class="flex-1 font-mono text-[10px] text-slate-700 truncate">{{ macCorsCmd }}</code>
                  <button type="button" @click="copyText(macCorsCmd)" class="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer">复制</button>
                </div>
              </div>
            </div>
          </div>

          <div class="px-3.5 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-zinc-500 flex items-center justify-between">
            <span>本地对话免 Key · 绘图与语音仍由云端提供</span>
            <button type="button" @click="handleOpenLocalConfig" class="text-blue-600 hover:underline font-medium cursor-pointer">
              管理端口
            </button>
          </div>
        </template>

        <!-- ==================== TRACK 3: 浏览器离线 (WebGPU / WebLLM) ==================== -->
        <template v-else>
          <div class="px-3 py-2.5 border-b border-slate-100 bg-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-900">WebGPU 浏览器离线模型</span>
              <span class="px-1.5 py-0.5 text-[10px] font-medium rounded bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                免安装 · 零 Key
              </span>
            </div>
            <span class="text-[10px] text-slate-400">权重缓存于本机浏览器</span>
          </div>

          <div class="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar min-h-[240px]">
            <div v-if="!webGpuSupported" class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
              当前浏览器未检测到 WebGPU 支持。建议使用最新版 Chrome 或 Edge 浏览器体验零安装本地推理，或切换至「本地服务」连接 Ollama / LM Studio。
            </div>

            <div
              v-for="item in webLlmModels"
              :key="item.id"
              @click="handleSelectWebLlm(item.id)"
              class="w-full p-2.5 rounded-lg border transition-all text-left space-y-2"
              :class="[
                !webGpuSupported ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
                activeProvider === 'webllm' && item.id === modelValue
                  ? 'bg-indigo-50/75 border-indigo-200 text-indigo-950'
                  : 'bg-white hover:bg-slate-50 border-slate-100 hover:border-slate-200 text-slate-800'
              ]"
            >
              <div class="flex items-start gap-2.5">
                <div
                  class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-bold border mt-0.5"
                  :class="activeProvider === 'webllm' && item.id === modelValue ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-indigo-50 text-indigo-700 border-indigo-200/70'"
                >
                  {{ item.type === 'reasoning' ? 'R1' : 'GPU' }}
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-semibold">{{ item.name }}</span>
                    <span class="px-1.5 py-0.5 text-[9px] font-mono bg-slate-100 text-slate-600 rounded">{{ item.sizeLabel }}</span>
                    <span v-if="item.type === 'reasoning'" class="px-1.5 py-0.5 text-[9px] font-medium bg-purple-100 text-purple-800 rounded">思考推理</span>
                    <span v-if="item.recommended" class="px-1.5 py-0.5 text-[9px] font-medium bg-blue-100 text-blue-800 rounded">推荐</span>
                    <span v-if="webLlmLoadedId === item.id" class="px-1.5 py-0.5 text-[9px] font-semibold bg-emerald-100 text-emerald-800 rounded">运行中</span>
                    <span v-else-if="isWebLlmCached(item.id)" class="px-1.5 py-0.5 text-[9px] font-medium bg-slate-200/80 text-slate-700 rounded">已缓存</span>
                  </div>
                  <p class="text-[11px] text-slate-500 mt-1 leading-snug">{{ item.description }}</p>
                  <div class="flex items-center justify-between mt-1">
                    <span class="text-[10px] font-mono text-slate-400">{{ item.vramLabel }}</span>
                    <button
                      v-if="isWebLlmCached(item.id) && webLlmLoadingId !== item.id"
                      type="button"
                      @click.stop="emit('delete-webllm-cache', item.id)"
                      class="text-[10px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                    >
                      清除缓存
                    </button>
                  </div>
                </div>
              </div>

              <!-- Loading Progress Bar -->
              <div v-if="webLlmLoadingId === item.id" class="space-y-1 pt-1">
                <div class="flex items-center justify-between text-[10px] text-indigo-700">
                  <span class="truncate pr-2">{{ webLlmLoadText || '正在下载并编译模型...' }}</span>
                  <span class="font-mono font-semibold shrink-0">{{ webLlmLoadProgress }}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-indigo-100 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-indigo-600 transition-all duration-200"
                    :style="{ width: `${webLlmLoadProgress}%` }"
                  />
                </div>
              </div>
            </div>

            <div v-if="webLlmLoadError" class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
              {{ webLlmLoadError }}
            </div>
          </div>

          <div class="px-3.5 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-zinc-500 flex items-center justify-between">
            <span>首次选择会自动下载权重，之后可断网复用</span>
            <span class="text-[10px] font-mono text-slate-400">WebLLM</span>
          </div>
        </template>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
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
}>();

const apiStore = useApiStore();
const isOpen = ref(false);
const expandedMode = ref(false);
const activeTrack = ref<'cloud' | 'local' | 'webllm'>('cloud');
const searchQuery = ref('');
const activeTab = ref<'pinned' | 'all' | 'featured' | 'reasoning' | 'chat' | 'vision' | 'free'>('all');
const selectorRef = ref<HTMLElement | null>(null);
const pullModelInput = ref('');
const showCorsGuide = ref(false);

const recommendedOllamaModels = RECOMMENDED_OLLAMA_MODELS;
const winCorsCmd = '[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")';
const macCorsCmd = 'launchctl setenv OLLAMA_ORIGINS "*"';

const pinnedCount = computed(() => apiStore.activePinnedModels.length);

const filterTabs = computed(() => {
  const base: Array<{ id: 'pinned' | 'all' | 'featured' | 'reasoning' | 'chat' | 'vision' | 'free'; name: string }> = [
    { id: 'all', name: '全部' },
    { id: 'featured', name: '推荐' },
    { id: 'reasoning', name: '思考' },
    { id: 'chat', name: '对话' },
    { id: 'vision', name: '视觉' },
    { id: 'free', name: '免费' },
  ];
  if (pinnedCount.value > 0) {
    return [{ id: 'pinned' as const, name: `常用精选 (${pinnedCount.value})` }, ...base];
  }
  return base;
});

watch(isOpen, (open) => {
  if (!open) {
    expandedMode.value = false;
    return;
  }
  if (activeTrack.value === 'cloud') {
    activeTab.value = pinnedCount.value > 0 ? 'pinned' : 'all';
  }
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
  if (selectorRef.value && !selectorRef.value.contains(e.target as Node)) {
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

const activeConfig = computed(() => props.activeProvider === 'cloud' ? getModelConfig(props.modelValue) : undefined);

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
      const lower = m.id.toLowerCase();
      const isFree = lower.includes('7b') || lower.includes('1.5b') || lower.includes('free');

      modelMap.set(m.id, {
        id: m.id,
        displayName: config?.name || getModelDisplayName(m.id),
        type: profile.type,
        description: config?.description || `${profile.paramProfileLabel} · ${m.id}`,
        free: config?.free ?? isFree,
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
  if (props.webLlmLoadedId !== modelId) {
    emit('load-webllm', modelId);
  } else {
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
