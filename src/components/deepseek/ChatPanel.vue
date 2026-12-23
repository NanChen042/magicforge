<template>
  <div class="w-full h-full flex flex-col bg-transparent overflow-hidden min-h-0 relative">

    <!-- 1. 极简通透顶栏（增加 relative 确保 z-30 层叠上下文，杜绝模型下拉透穿下方内容） -->
    <header class="relative h-14 sm:h-13 shrink-0 px-3 sm:px-6 border-b border-slate-200/60 bg-white flex items-center justify-between gap-2 z-30">
      <div class="flex items-center gap-1.5 min-w-0">
        <!-- 展开/收起左侧历史目录（全端可用：桌面端折叠侧栏，移动端打开抽屉） -->
        <button
          type="button"
          @click="$emit('toggle-sidebar')"
          class="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg transition-colors cursor-pointer shrink-0"
          :class="isSidebarVisible ? 'xl:text-blue-600 xl:bg-blue-50/70 text-slate-600 hover:bg-slate-100' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'"
          :title="isSidebarVisible ? '收起历史会话' : '展开历史会话'"
          aria-label="切换历史会话侧栏"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <line x1="9" y1="3" x2="9" y2="21" />
          </svg>
        </button>

        <!-- 侧栏收起时提供快速新建对话入口 -->
        <button
          v-if="!isSidebarVisible"
          type="button"
          @click="$emit('create-new')"
          class="hidden xl:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50/60 transition-colors cursor-pointer shrink-0"
          title="开启新对话"
          aria-label="开启新对话"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </button>

        <!-- 模型选择器（云端 / 本地服务 / 浏览器离线三轨） -->
        <ModelSelector
          :model-value="modelName || ''"
          :active-provider="activeProvider"
          :available-models="availableModels || []"
          :loading="modelsLoading"
          :error="modelLoadError"
          :ollama-models="ollamaModels"
          :ollama-status="ollamaStatus"
          :ollama-error="ollamaError"
          :lm-studio-models="lmStudioModels"
          :lm-studio-status="lmStudioStatus"
          :lm-studio-error="lmStudioError"
          :pull-state="pullState"
          :web-llm-models="webLlmModels"
          :web-gpu-supported="webGpuSupported"
          :web-llm-loaded-id="webLlmLoadedId"
          :web-llm-loading-id="webLlmLoadingId"
          :web-llm-load-progress="webLlmLoadProgress"
          :web-llm-load-text="webLlmLoadText"
          :web-llm-load-error="webLlmLoadError"
          :web-llm-cached-ids="webLlmCachedIds"
          @update:model-value="$emit('update:modelName', $event)"
          @select-model="$emit('select-model', $event)"
          @refresh-models="$emit('refresh-models')"
          @refresh-local="$emit('refresh-local')"
          @pull-ollama="$emit('pull-ollama', $event)"
          @cancel-pull-ollama="$emit('cancel-pull-ollama')"
          @delete-ollama="$emit('delete-ollama', $event)"
          @open-local-config="$emit('open-local-config')"
          @open-cloud-config="$emit('open-cloud-config')"
          @open-model-manager="$emit('open-model-manager')"
          @check-webllm-cache="$emit('check-webllm-cache')"
          @load-webllm="$emit('load-webllm', $event)"
          @delete-webllm-cache="$emit('delete-webllm-cache', $event)"
        />
      </div>

      <!-- 右侧操作区：流式态指示 + 导出 + 右侧抽屉参数调节 -->
      <div class="flex items-center gap-1.5 shrink-0">
        <div v-if="chatAgentStatus" class="hidden sm:flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-blue-50/80 border border-blue-100/90 text-blue-700 mr-1">
          <ParticleAgent
            density="mini"
            :state="chatAgentStatus.state"
            theme="light"
            bg-class="bg-transparent"
            :follow-cursor="false"
            class="w-6 h-6 shrink-0"
          />
          <span class="text-[11px] font-medium whitespace-nowrap">{{ chatAgentStatus.label }}</span>
        </div>

        <el-dropdown v-if="conversationHistory.length > 0" trigger="click" @command="handleExport">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="导出对话记录"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span class="hidden sm:inline">导出</span>
          </button>
          <template #dropdown>
            <el-dropdown-menu class="p-1 min-w-[150px]">
              <el-dropdown-item command="markdown" class="text-xs">导出为 Markdown (.md)</el-dropdown-item>
              <el-dropdown-item command="json" class="text-xs">导出为 JSON (.json)</el-dropdown-item>
              <el-dropdown-item command="text" class="text-xs">复制纯文本内容</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <!-- 按需展开右侧参数调节抽屉 -->
        <button
          type="button"
          @click="$emit('open-settings')"
          @mouseenter="settingsHovered = true"
          @mouseleave="settingsHovered = false"
          class="inline-flex items-center justify-center gap-1.5 min-w-[36px] h-9 sm:h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          :class="isDesktopConfigVisible ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'"
          title="模型与采样参数调节"
        >
          <AnimateIcon
            name="sliders"
            :active="Boolean(isDesktopConfigVisible) || settingsHovered"
            class="w-3.5 h-3.5"
          />
          <span class="hidden sm:inline">参数调节</span>
        </button>
      </div>
    </header>

    <!-- 浏览器离线模型加载进度条（关闭下拉后仍可实时查看） -->
    <div
      v-if="webLlmLoadingId"
      class="shrink-0 px-4 sm:px-6 py-2 bg-indigo-50/90 border-b border-indigo-100 flex items-center gap-3 z-20"
    >
      <div class="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex items-center justify-between text-[11px] text-indigo-900 gap-2">
          <span class="truncate font-medium">正在加载浏览器离线模型 {{ webLlmLoadingId }}</span>
          <span class="font-mono font-semibold shrink-0">{{ webLlmLoadProgress }}%</span>
        </div>
        <div class="w-full h-1 rounded-full bg-indigo-100 overflow-hidden">
          <div
            class="h-full rounded-full bg-indigo-600 transition-all duration-200"
            :style="{ width: `${webLlmLoadProgress}%` }"
          />
        </div>
      </div>
    </div>

    <!-- 2. 主内容区：空态垂直居中创作流 / 对话态顶部滚动流 + 底部悬浮输入台 -->
    <div
      class="flex-1 min-h-0 flex flex-col relative"
      :class="conversationHistory.length === 0 ? 'justify-center overflow-y-auto px-4 sm:px-6 pt-6 pb-28 md:py-8 custom-scrollbar' : ''"
    >
      <!-- 空状态欢迎语（粒子聚散轮播标题，居于输入框正上方） -->
      <div
        v-if="conversationHistory.length === 0"
        class="max-w-3xl w-full mx-auto mb-5 text-center flex flex-col items-center"
      >
        <ParticleTitle
          :texts="emptyStateTitles"
          class-name="h-[118px] sm:h-[136px]"
        />
        <p class="-mt-2 px-3 text-xs sm:text-sm text-slate-400 text-balance">
          支持深度思考、对话内生图与语音实时交互
        </p>
      </div>

      <!-- 已有消息流（可滚动阅读区） -->
      <div
        v-else
        ref="chatContainerRef"
        @scroll="handleScroll"
        class="chat-container flex-1 min-h-0 px-4 sm:px-6 pt-6 pb-4 relative"
      >
        <div class="max-w-3xl mx-auto space-y-2">
          <MessageItem
            v-for="(item, index) in conversationHistory"
            :key="index"
            :message="item"
            :index="index"
            :isLast="index === conversationHistory.length - 1"
            :isThinking="isThinking"
            :isProcessing="isProcessing"
            :isStopped="isLastMessageStopped"
            :reasoning="index === conversationHistory.length - 1 && item.role === 'assistant' ? (reasoningContent || item.reasoning) : item.reasoning"
            :isReasoningModel="showReasoningTab"
            :speakingIndex="speakingMessageIndex"
            :ttsLoadingIndex="ttsLoadingIndex"
            @regenerate="$emit('regenerate')"
            @open-settings="$emit('open-settings')"
            @switch-free-model="$emit('switch-free-model')"
            @speak-message="(idx, text) => $emit('speak-message', idx, text)"
            @open-in-canvas="$emit('open-in-canvas', $event)"
          />

          <FollowUpSuggestions
            :suggestions="followUpSuggestions || []"
            :isLoading="isLoadingFollowUp || false"
            :show="showFollowUp || false"
            @select="$emit('select-follow-up', $event)"
            @refresh="$emit('refresh-follow-up')"
          />
        </div>

        <!-- 回到底部悬浮按钮 -->
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-2"
        >
          <button
            v-if="showScrollToBottom"
            @click="scrollToBottom"
            class="fixed bottom-48 md:bottom-36 right-8 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-md border border-slate-200/80 hover:text-blue-600 hover:border-blue-200 transition-all cursor-pointer"
            title="回到底部"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </button>
        </transition>
      </div>

      <!-- 3. 悬浮三合一多模态输入框（空态居于屏幕视觉中心，对话态停靠底部无分割线渐隐） -->
      <div
        :class="conversationHistory.length === 0
          ? 'max-w-3xl w-full mx-auto'
          : 'shrink-0 px-4 sm:px-6 pt-2 pb-[92px] md:pb-4 bg-gradient-to-t from-slate-50/85 via-white/55 to-transparent relative z-20'"
      >
        <div class="max-w-3xl mx-auto">

          <!-- 上传的图片预览栏 -->
          <div v-if="uploadedImages && uploadedImages.length > 0" class="mb-2.5 flex flex-wrap gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200/80">
            <div
              v-for="(img, idx) in uploadedImages"
              :key="idx"
              class="relative group w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-white shadow-2xs"
            >
              <img :src="img.preview" :alt="img.file.name" class="w-full h-full object-cover" />
              <button
                type="button"
                @click="$emit('remove-image', idx)"
                class="absolute top-0.5 right-0.5 w-4 h-4 bg-slate-900/80 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-rose-600"
                title="删除图片"
              >
                <svg class="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <span class="self-center text-xs text-slate-400 ml-1">{{ uploadedImages.length }}/4 张</span>
          </div>

          <div class="relative rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_36px_-16px_rgba(15,23,42,0.12)] transition-all duration-200 focus-within:border-blue-500/80 focus-within:shadow-[0_16px_42px_-16px_rgba(37,99,235,0.16)]">
            <input
              type="file"
              ref="fileInputRef"
              accept="image/*"
              multiple
              class="hidden"
              @change="handleFileInputChange"
            />

            <textarea
              id="message-input"
              ref="inputRef"
              :value="userInput"
              @input="handleInput"
              @keydown.enter.exact.prevent="handleEnter"
              @keydown.enter.shift.exact="handleShiftEnter"
              :rows="conversationHistory.length === 0 ? 3 : 2"
              :placeholder="composerMode === 'image' ? '描述想生成的画面，直接在对话中出图...' : '输入问题、粘贴代码或点击语音输入...'"
              class="w-full resize-none border-0 bg-transparent px-4 pt-3.5 pb-13 text-sm sm:text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-0 font-sans"
            />

            <!-- 悬浮控台内部工具条 -->
            <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <div class="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                <!-- 深度思考 -->
                <button
                  type="button"
                  @click="handleToggleReasoning"
                  class="flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium transition-all cursor-pointer select-none border"
                  :class="composerMode === 'chat' && showReasoningTab
                    ? 'bg-blue-50 text-blue-600 border-blue-200 shadow-2xs font-semibold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'"
                  :title="showReasoningTab ? '深度思考 (R1) 已开启' : '点击开启深度思考 (R1)'"
                >
                  <svg class="w-3.5 h-3.5" :class="composerMode === 'chat' && showReasoningTab ? 'text-blue-600' : 'text-slate-500'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span>深度思考</span>
                </button>

                <!-- 对话内画图 -->
                <button
                  type="button"
                  @click="toggleImageMode"
                  class="flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium transition-all cursor-pointer select-none border"
                  :class="composerMode === 'image'
                    ? 'bg-blue-50 text-blue-600 border-blue-200 shadow-2xs font-semibold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'"
                  title="开启后直接在对话流中生成画作"
                >
                  <svg class="w-3.5 h-3.5" :class="composerMode === 'image' ? 'text-blue-600' : 'text-slate-500'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  <span>画图</span>
                </button>

                <!-- 画图比例紧凑选择 -->
                <div
                  v-if="composerMode === 'image'"
                  class="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70"
                >
                  <button
                    v-for="opt in quickImageRatios"
                    :key="opt.value"
                    type="button"
                    @click="$emit('update:chatImageSize', opt.value)"
                    class="px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors cursor-pointer"
                    :class="chatImageSize === opt.value ? 'bg-white text-blue-600 font-semibold shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
                  >
                    {{ opt.label }}
                  </button>
                </div>

                <!-- 识图上传 -->
                <button
                  v-if="composerMode === 'chat'"
                  type="button"
                  @click="triggerImageUpload"
                  class="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  :class="supportsVision
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-slate-400 opacity-60 hover:bg-slate-50'"
                  :title="supportsVision ? '上传图片（当前视觉模型支持识图）' : '当前模型不支持视觉识图'"
                >
                  <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span class="hidden sm:inline">识图</span>
                </button>

                <!-- 提示词润色 -->
                <button
                  type="button"
                  @click="$emit('optimize')"
                  :disabled="isTransforming || !userInput.trim()"
                  class="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="优化/扩展当前提示词"
                >
                  <svg v-if="!isTransforming" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div v-else class="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                  <span class="hidden sm:inline">润色</span>
                </button>

                <!-- 清空 -->
                <button
                  v-if="conversationHistory.length > 0"
                  type="button"
                  @click="$emit('clear')"
                  class="flex items-center gap-1 px-2 py-1 text-xs text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="清空当前对话"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span class="hidden sm:inline">清空</span>
                </button>
              </div>

              <!-- 语音录入 + 发送/停止按钮 -->
              <div class="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  @click="$emit('toggle-voice-input')"
                  :disabled="isVoiceTranscribing || isProcessing"
                  class="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  :class="isVoiceRecording
                    ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-2xs'
                    : 'bg-white border-slate-200/85 text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/40'"
                  :title="isVoiceRecording ? '点击停止并识别语音' : '点击开始语音输入'"
                >
                  <span
                    v-if="isVoiceTranscribing"
                    class="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
                  />
                  <AgentVisualizer
                    v-else-if="isVoiceRecording"
                    variant="bar"
                    state="listening"
                    size="sm"
                  />
                  <svg v-else class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="23" />
                    <line x1="8" y1="23" x2="16" y2="23" />
                  </svg>
                  <span v-if="isVoiceRecording" class="text-[11px] font-semibold">停止</span>
                  <span v-else-if="isVoiceTranscribing" class="text-[11px]">识别中</span>
                </button>

                <button
                  v-if="isProcessing"
                  type="button"
                  @click="$emit('stop')"
                  class="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-all cursor-pointer shadow-sm active:scale-95"
                  title="停止生成"
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect>
                  </svg>
                </button>
                <button
                  v-else
                  type="button"
                  @click="$emit('send')"
                  :disabled="!userInput.trim()"
                  class="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                  :title="composerMode === 'image' ? '生成图像 (Enter)' : '发送消息 (Enter)'"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <p
            v-if="conversationHistory.length > 0"
            class="text-center mt-2 text-[10px] text-slate-400 tracking-wide"
          >
            内容由人工智能生成，仅供参考。
          </p>
        </div>
      </div>

      <!-- 空状态下方推荐灵感芯片与热门话题 -->
      <div
        v-if="conversationHistory.length === 0"
        class="max-w-3xl w-full mx-auto mt-5"
      >
        <EmptyState
          :hotTopics="hotTopics"
          :isLoadingTopics="isLoadingTopics"
          @select-question="$emit('select-question', $event)"
          @refresh-topics="$emit('refresh-topics')"
          @select-mode="handleEmptyModeSelect"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { ElMessage, ElNotification } from 'element-plus';
import MessageItem from './chat/MessageItem.vue';
import EmptyState from './chat/EmptyState.vue';
import FollowUpSuggestions from './chat/FollowUpSuggestions.vue';
import ModelSelector from './ModelSelector.vue';
import AgentVisualizer from '@/components/ui/AgentVisualizer.vue';
import ParticleAgent from '@/components/ui/ParticleAgent.vue';
import ParticleTitle from '@/components/ui/ParticleTitle.vue';
import AnimateIcon from '@/components/ui/AnimateIcon.vue';
import type { ParticleAgentState } from '@/utils/particleAgentEngine';
import { isReasoningModel, type ChatProvider } from '@/constants/modelConfig';
import { useApiStore } from '@/stores/api';
import type { LocalModelInfo, LocalServiceStatus, PullProgressState } from '@/services/localModelService';
import type { WebLlmModelOption } from '@/services/webLlmService';

const apiStore = useApiStore();

interface GeneratedImageArtifact {
  url: string;
  prompt: string;
  model?: string;
  seed: number | null;
  imageSize?: string;
}

interface Message {
  role: string;
  content: string;
  reasoning?: string;
  images?: string[];
  generatedImage?: GeneratedImageArtifact;
  isGeneratingImage?: boolean;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_hit_tokens?: number;
  };
}

interface UploadedImage {
  file: File;
  preview: string;
  base64?: string;
}

interface SiliconFlowModel {
  id: string;
  name?: string;
  type?: 'chat' | 'reasoning' | 'multimodal' | 'ocr' | 'translate' | 'coder';
}

const props = defineProps<{
  modelName?: string;
  activeProvider?: ChatProvider;
  conversationHistory: Message[];
  reasoningContent: string;
  isProcessing: boolean;
  isThinking: boolean;
  isLastMessageStopped: boolean;
  error: string | null;
  streamProgress: number;
  isDesktopConfigVisible?: boolean;
  isSidebarVisible?: boolean;
  userInput: string;
  isTransforming: boolean;
  hotTopics: string[];
  isLoadingTopics: boolean;
  showReasoningTab: boolean;
  modelType?: 'chat' | 'reasoning' | 'multimodal' | 'ocr' | 'translate' | 'coder';
  followUpSuggestions?: string[];
  isLoadingFollowUp?: boolean;
  showFollowUp?: boolean;
  supportsVision?: boolean;
  uploadedImages?: UploadedImage[];
  availableModels?: SiliconFlowModel[];
  modelsLoading?: boolean;
  modelLoadError?: string;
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
  composerMode?: 'chat' | 'image';
  chatImageSize?: string;
  isVoiceRecording?: boolean;
  isVoiceTranscribing?: boolean;
  speakingMessageIndex?: number | null;
  ttsLoadingIndex?: number | null;
}>();

const emit = defineEmits<{
  'open-settings': [];
  'toggle-sidebar': [];
  'create-new': [];
  'update:userInput': [value: string];
  'update:modelName': [value: string];
  'select-model': [payload: { modelId: string; provider: ChatProvider }];
  'update:composerMode': [mode: 'chat' | 'image'];
  'update:chatImageSize': [size: string];
  'send': [];
  'regenerate': [];
  'clear': [];
  'optimize': [];
  'stop': [];
  'select-question': [question: string];
  'refresh-topics': [];
  'scroll': [event: Event];
  'select-follow-up': [question: string];
  'refresh-follow-up': [];
  'upload-images': [files: File[]];
  'remove-image': [index: number];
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
  'switch-free-model': [];
  'toggle-voice-input': [];
  'speak-message': [index: number, content: string];
  'open-in-canvas': [payload: GeneratedImageArtifact];
}>();

const settingsHovered = ref(false);

const chatAgentStatus = computed<{ state: ParticleAgentState; label: string } | null>(() => {
  if (props.isVoiceRecording) return { state: 'voice', label: '正在聆听' };
  if (props.isVoiceTranscribing) return { state: 'reading', label: '语音转写' };
  if (props.webLlmLoadingId) return { state: 'research', label: '加载本地模型' };
  if (props.isThinking) return { state: 'thinking', label: '深度思考' };
  if (props.isProcessing) return { state: 'streaming', label: '正在输出' };
  if (props.speakingMessageIndex !== null && props.speakingMessageIndex !== undefined) {
    return { state: 'speaking', label: '语音播报' };
  }
  return null;
});

const emptyStateTitles = [
  '今天想一起创作什么？',
  '思考、绘图与语音，一处协同',
  '写下灵感，让想法即刻成形',
];

const quickImageRatios = [
  { label: '1:1', value: '1024x1024' },
  { label: '16:9', value: '2048x1152' },
  { label: '3:4', value: '960x1280' },
];

const toggleReasoningMode = () => {
  const provider = props.activeProvider || 'cloud';

  if (provider === 'webllm') {
    if (props.showReasoningTab) {
      const target = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
      emit('select-model', { modelId: target, provider: 'webllm' });
      ElMessage({ type: 'info', message: '已切换为浏览器离线轻量对话模型' });
    } else {
      const target = 'Qwen3-1.7B-q4f16_1-MLC';
      emit('select-model', { modelId: target, provider: 'webllm' });
      ElMessage({ type: 'success', message: '已切换为浏览器离线思考模型 (Qwen3 1.7B)' });
    }
    return;
  }

  if (provider === 'ollama' || provider === 'lmstudio') {
    const localPool = provider === 'ollama' ? (props.ollamaModels || []) : (props.lmStudioModels || []);
    if (props.showReasoningTab) {
      const chatModel = localPool.find((m) => m.type === 'chat');
      if (chatModel) {
        emit('select-model', { modelId: chatModel.id, provider });
        ElMessage({ type: 'info', message: `已切换为本地对话模型：${chatModel.name}` });
      } else {
        ElMessage.info('当前本地未检测到其他对话模型，可在模型选择器中拉取或切换');
      }
    } else {
      const reasonModel = localPool.find((m) => m.type === 'reasoning');
      if (reasonModel) {
        emit('select-model', { modelId: reasonModel.id, provider });
        ElMessage({ type: 'success', message: `已切换为本地思考模型：${reasonModel.name}` });
      } else {
        ElMessage.info('当前本地未检测到推理模型（如 deepseek-r1 / qwen3），可在模型选择器「本地服务」中一键拉取');
      }
    }
    return;
  }

  const cloudPool = props.availableModels ?? [];
  const slots = apiStore.defaultSlots;
  if (props.showReasoningTab) {
    const slotChat = slots.chat ? cloudPool.find((m) => m.id === slots.chat) : undefined;
    const chatModel = slotChat || cloudPool.find((m) => !isReasoningModel(m.id));
    if (chatModel) {
      emit('update:modelName', chatModel.id);
      ElMessage({ type: 'info', message: `已切换为普通对话模型：${chatModel.id}` });
    } else {
      ElMessage.info('当前模型列表中未找到其他普通对话模型，请在「模型管理」中配置默认对话槽位');
    }
  } else {
    const slotReason = slots.reasoning ? cloudPool.find((m) => m.id === slots.reasoning) : undefined;
    const reasoningModel = slotReason || cloudPool.find((m) => isReasoningModel(m.id));
    if (reasoningModel) {
      emit('update:modelName', reasoningModel.id);
      ElMessage({ type: 'success', message: `已开启深度思考模型：${reasoningModel.id}` });
    } else {
      ElMessage.info('未找到深度思考模型，请在「模型管理」中绑定默认深度思考槽位');
    }
  }
};

const handleToggleReasoning = () => {
  if (props.composerMode === 'image') {
    emit('update:composerMode', 'chat');
    if (!props.showReasoningTab) {
      toggleReasoningMode();
    }
    return;
  }
  toggleReasoningMode();
};

const toggleImageMode = () => {
  const next = props.composerMode === 'image' ? 'chat' : 'image';
  emit('update:composerMode', next);
  nextTick(() => inputRef.value?.focus());
};

const handleEmptyModeSelect = (mode: 'chat' | 'image' | 'voice') => {
  if (mode === 'image') {
    emit('update:composerMode', 'image');
    nextTick(() => inputRef.value?.focus());
  } else if (mode === 'voice') {
    emit('toggle-voice-input');
  } else {
    emit('update:composerMode', 'chat');
    if (!props.showReasoningTab) {
      toggleReasoningMode();
    }
    nextTick(() => inputRef.value?.focus());
  }
};

const inputRef = ref<HTMLTextAreaElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const showScrollToBottom = ref(false);
const chatContainerRef = ref<HTMLElement | null>(null);

const handleInput = (e: Event) => {
  const target = e.target as HTMLTextAreaElement;
  emit('update:userInput', target.value);
};

const handleEnter = () => {
  if (!props.isProcessing && props.userInput.trim()) {
    emit('send');
  }
};

const handleShiftEnter = () => {
  // 允许换行
};

const triggerImageUpload = () => {
  if (!props.supportsVision) {
    const visionSlot = apiStore.defaultSlots.vision;
    const cloudPool = props.availableModels ?? [];
    if (
      (props.activeProvider || 'cloud') === 'cloud' &&
      visionSlot &&
      cloudPool.some((m) => m.id === visionSlot)
    ) {
      emit('update:modelName', visionSlot);
      ElMessage.success(`已切换至默认视觉模型：${visionSlot}`);
      nextTick(() => fileInputRef.value?.click());
      return;
    }
    ElMessage.warning('当前模型不支持视觉识图，可在「模型管理」绑定默认视觉模型或手动切换');
    return;
  }
  fileInputRef.value?.click();
};

const handleFileInputChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    emit('upload-images', Array.from(target.files));
    target.value = '';
  }
};

const handleScroll = (event: Event) => {
  const container = event.target as HTMLElement;
  const scrollOffset = container.scrollHeight - container.scrollTop - container.clientHeight;
  showScrollToBottom.value = scrollOffset > 120;
  emit('scroll', event);
};

const scrollToBottom = () => {
  if (chatContainerRef.value) {
    chatContainerRef.value.scrollTo({
      top: chatContainerRef.value.scrollHeight,
      behavior: 'smooth'
    });
  }
};

const handleExport = async (format: 'markdown' | 'json' | 'text') => {
  if (props.conversationHistory.length === 0) return;

  if (format === 'markdown') {
    let mdContent = `# 对话记录 - ${new Date().toLocaleString()}\n\n`;
    props.conversationHistory.forEach((msg) => {
      const roleName = msg.role === 'user' ? '用户' : 'MagicForge AI';
      mdContent += `### ${roleName}\n\n`;
      if (msg.reasoning) {
        mdContent += `> **思考过程**:\n> ${msg.reasoning.replace(/\n/g, '\n> ')}\n\n`;
      }
      mdContent += `${msg.content}\n\n---\n\n`;
    });
    downloadFile(mdContent, `chat-export-${Date.now()}.md`, 'text/markdown');
    ElMessage.success('已导出 Markdown 文件');
  } else if (format === 'json') {
    const jsonStr = JSON.stringify(props.conversationHistory, null, 2);
    downloadFile(jsonStr, `chat-export-${Date.now()}.json`, 'application/json');
    ElMessage.success('已导出 JSON 文件');
  } else if (format === 'text') {
    let textContent = '';
    props.conversationHistory.forEach((msg) => {
      textContent += `${msg.role === 'user' ? '用户' : 'AI'}: ${msg.content}\n\n`;
    });
    await navigator.clipboard.writeText(textContent);
    ElMessage.success('已复制对话文本至剪贴板');
  }
};

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const formatErrorTitle = (err: string) => {
  const lower = err.toLowerCase();
  if (lower.includes('insufficient') || lower.includes('balance') || lower.includes('30001')) {
    return '账户额度不足 (Balance Insufficient)';
  }
  if (lower.includes('401') || lower.includes('invalid_api_key')) {
    return 'API 密钥无效或未授权';
  }
  if (lower.includes('timeout') || lower.includes('network')) {
    return '网络连接超时';
  }
  return 'API 接口请求异常';
};

const formatErrorDesc = (err: string) => {
  const lower = err.toLowerCase();
  if (lower.includes('insufficient') || lower.includes('balance') || lower.includes('30001')) {
    return '您的 SiliconFlow 账户余额不足，请前往平台充值或更换有效的 API Key。';
  }
  if (lower.includes('401') || lower.includes('invalid_api_key')) {
    return '当前填写的 API Key 无法通过平台鉴权，请检查密钥是否正确。';
  }
  if (err.includes('{')) {
    try {
      const obj = JSON.parse(err.substring(err.indexOf('{')));
      if (obj.message) return obj.message;
    } catch {}
  }
  return err;
};

watch(() => props.error, (newErr) => {
  if (newErr) {
    ElNotification({
      title: formatErrorTitle(newErr),
      message: formatErrorDesc(newErr),
      type: 'error',
      duration: 5000,
      position: 'top-right'
    });
  }
});

defineExpose({
  chatContainerRef
});
</script>

<style scoped>
.chat-container {
  overflow-y: auto;
  scroll-behavior: smooth;
  scrollbar-width: thin;
  scrollbar-color: #e2e8f0 transparent;
}

.chat-container::-webkit-scrollbar,
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}

.chat-container::-webkit-scrollbar-track,
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.chat-container::-webkit-scrollbar-thumb,
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #e2e8f0;
  border-radius: 20px;
}

textarea::-webkit-resizer {
  display: none;
}
</style>
