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

        <!-- 侧栏收起且当前已有对话时提供快速新建对话入口 -->
        <button
          v-if="!isSidebarVisible && conversationHistory.length > 0"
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

        <!-- 顶部已移至底部输入框右下角集成模型选择器，此处保持极简留白 -->
        <span class="text-xs font-medium text-slate-400 truncate pl-1 hidden sm:inline">
          {{ activeProvider === 'ollama' ? 'Ollama 本地' : activeProvider === 'lmstudio' ? 'LM Studio 本地' : activeProvider === 'webllm' ? '浏览器离线' : apiStore.activeCloudPreset.name }}
        </span>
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
            :isReasoningModel="Boolean(isThinkingActive ?? showReasoningTab)"
            :speakingIndex="speakingMessageIndex"
            :ttsLoadingIndex="ttsLoadingIndex"
            :referencedDocuments="getReferencedDocuments(index)"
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

      <!-- 3. 弹簧展开式单行胶囊输入框（默认 48px 单行，点击弹开多行工具栏 + 顶部滑出附件托盘 + 右下角变形动作按钮） -->
      <div
        :class="conversationHistory.length === 0
          ? 'max-w-3xl w-full mx-auto'
          : 'shrink-0 px-4 sm:px-6 pt-2 pb-[92px] md:pb-4 bg-gradient-to-t from-white via-white/95 to-transparent relative z-20'"
      >
        <div
          ref="composerRootRef"
          class="relative mx-auto flex flex-col w-full"
          :style="{
            maxWidth: `${composerMaxWidth}px`,
            transition: isSmoothResize
              ? 'max-width 0.15s ease-out'
              : 'max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
          }"
          @focusout="handleComposerBlur"
          @dragenter.prevent="handleDragEnter"
          @dragover.prevent="handleDragOver"
          @dragleave="handleDragLeave"
          @drop.prevent="handleDropFiles"
        >
          <input
            type="file"
            ref="fileInputRef"
            accept="image/*"
            multiple
            class="hidden"
            @change="handleFileInputChange"
          />
          <input
            type="file"
            ref="docInputRef"
            :accept="DOCUMENT_ACCEPT_EXTENSIONS"
            multiple
            class="hidden"
            @change="handleDocInputChange"
          />

          <!-- 独立顶部滑出附件托盘（从主输入框后方弹簧上浮） -->
          <div
            :aria-hidden="!(hasAttachments && isExpanded)"
            class="w-full relative z-0 overflow-hidden"
            :style="{
              height: hasAttachments && isExpanded ? '66px' : '0px',
              transition: isSmoothResize
                ? 'height 0.15s ease-out'
                : 'height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            }"
          >
            <div
              class="absolute -bottom-2 left-5 right-5 h-[66px] rounded-t-2xl border border-b-0 border-slate-200/80 bg-[#f4f5f7] px-2.5 pt-2 pb-1 flex items-start gap-2 overflow-x-auto no-scrollbar"
              :style="{
                transform: hasAttachments && isExpanded ? 'translateY(0)' : 'translateY(100%)',
                opacity: hasAttachments && isExpanded ? 1 : 0,
                transition: isSmoothResize
                  ? 'transform 0.15s ease-out, opacity 0.15s ease-out'
                  : 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s ease-out',
              }"
            >
              <!-- 图片缩略图（悬停放大 & 显示删除 ×，点击原图预览） -->
              <button
                v-for="(img, idx) in (uploadedImages || [])"
                :key="`img-${idx}`"
                type="button"
                @mousedown.prevent
                @click.stop="previewAttachmentUrl = img.preview"
                class="group relative size-11 shrink-0 overflow-hidden rounded-xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-transform duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] hover:scale-[1.04] active:scale-[0.96] cursor-pointer"
                :title="img.file.name"
              >
                <img :src="img.preview" :alt="img.file.name" class="size-full object-cover" draggable="false" />
                <span class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-start justify-end">
                  <span
                    role="button"
                    tabindex="-1"
                    @mousedown.prevent.stop
                    @click.stop="$emit('remove-image', idx)"
                    class="m-1 size-4 rounded-full bg-white/95 text-slate-600 hover:text-slate-950 shadow-xs flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all"
                    title="删除图片"
                    aria-label="删除图片"
                  >
                    <svg class="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </span>
                </span>
              </button>

              <!-- 文档胶囊（与图片缩略图同高对齐） -->
              <div
                v-for="(doc, idx) in (uploadedDocuments || [])"
                :key="doc.id"
                class="h-11 shrink-0 inline-flex items-center gap-2 max-w-[210px] pl-2.5 pr-1.5 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                :title="`${doc.name} · ${formatFileSize(doc.size)} · ${doc.charCount} 字${doc.truncated ? '（已截断）' : ''}`"
              >
                <span
                  class="w-6 h-6 rounded-lg flex items-center justify-center font-mono text-[8px] font-bold shrink-0 border"
                  :class="docBadgeClass(doc.ext)"
                >
                  {{ doc.ext.slice(0, 4) }}
                </span>
                <span class="text-[12px] font-medium text-slate-800 truncate">{{ doc.name }}</span>
                <button
                  type="button"
                  @mousedown.prevent
                  @click.stop="$emit('remove-document', idx)"
                  class="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  title="移除文档"
                  aria-label="移除文档"
                >
                  <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <!-- 解析中状态 -->
              <div
                v-if="isParsingDocs"
                class="h-11 shrink-0 inline-flex items-center gap-2 px-3 rounded-xl bg-white border border-slate-200/80 text-[12px] text-slate-500"
              >
                <span class="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span>解析文档中…</span>
              </div>
            </div>
          </div>

          <!-- 主变形纯白输入卡片 -->
          <div
            @mousedown="handleCardMouseDown"
            class="relative w-full border z-10"
            :class="[
              isDraggingFiles
                ? 'border-blue-400 ring-2 ring-blue-500/15 bg-blue-50/25'
                : 'bg-white border-slate-200/85 hover:border-slate-300/85 focus-within:border-slate-300/95 shadow-[0_3px_14px_-4px_rgba(15,23,42,0.07),0_1px_2px_rgba(15,23,42,0.04)] focus-within:shadow-[0_10px_30px_-10px_rgba(15,23,42,0.12),0_1px_3px_rgba(15,23,42,0.05)]',
              isExpanded ? 'cursor-text' : 'cursor-default',
            ]"
            :style="{
              height: isExpanded ? `${containerHeight}px` : '48px',
              borderRadius: isExpanded ? '18px' : '24px',
              overflow: isExpanded ? 'visible' : 'hidden',
              transition: isSmoothResize
                ? 'max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), height 0.15s ease-out, border-radius 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color 0.2s ease, box-shadow 0.2s ease'
                : 'max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-radius 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color 0.2s ease, box-shadow 0.2s ease',
            }"
          >
            <!-- 展开态多行输入框 -->
            <textarea
              id="message-input"
              ref="inputRef"
              :value="userInput"
              @input="handleInput"
              @paste="handlePaste"
              @scroll="updateFades"
              @keydown.enter.exact.prevent="handleEnter"
              @keydown.enter.shift.exact="handleShiftEnter"
              @keydown.escape="handleTextareaEscape"
              :disabled="isVoiceRecording"
              :placeholder="expandedPlaceholder"
              aria-label="消息输入框"
              class="custom-scrollbar absolute top-0 inset-x-0 z-[1] w-full resize-none border-0 bg-transparent pl-4 pr-12 pt-3.5 pb-2 text-[14.5px] leading-[22px] text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-0 font-sans"
              :class="[
                isExpanded ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-1 pointer-events-none',
                isTextareaScrolling ? 'overflow-y-auto' : 'overflow-y-hidden',
                isVoiceRecording ? 'pointer-events-none' : '',
              ]"
              :style="{
                height: `${textareaHeight}px`,
                transition: isSmoothResize
                  ? 'height 0.15s ease-out'
                  : 'opacity 0.28s ease-out, transform 0.28s ease-out, height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }"
            />

            <!-- 顶部 & 底部滚动渐隐遮罩 -->
            <div
              ref="topFadeRef"
              class="pointer-events-none absolute left-4 right-12 top-0 z-[2] h-7 bg-gradient-to-b from-white via-white/90 to-transparent rounded-t-[18px]"
              style="opacity: 0;"
            />
            <div
              ref="bottomFadeRef"
              class="pointer-events-none absolute left-4 right-12 z-[2] h-7 bg-gradient-to-t from-white via-white/90 to-transparent"
              :style="{
                opacity: 0,
                top: `${Math.max(0, textareaHeight - 28)}px`,
                transition: isSmoothResize
                  ? 'top 0.15s ease-out'
                  : 'top 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }"
            />

            <!-- 收起态单行占位触发钮 -->
            <button
              type="button"
              @click="expandComposer(true)"
              class="absolute inset-x-0 top-0 z-[2] h-12 pl-[18px] pr-12 text-left text-[14px] font-medium text-slate-400 truncate outline-none cursor-text"
              :class="!isExpanded ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-[1.03] translate-y-1 pointer-events-none'"
              :style="{
                transition: isSmoothResize ? 'none' : 'all 0.32s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }"
              aria-label="展开输入框"
            >
              {{ collapsedPlaceholder }}
            </button>

            <!-- 底部工具栏（展开且非录音态浮现） -->
            <div
              class="absolute bottom-2 left-2.5 right-12 z-[10] flex items-center justify-between gap-2 transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
              :class="isExpanded && !isVoiceRecording && !isVoiceTranscribing
                ? 'opacity-100 blur-0 translate-y-0 pointer-events-auto'
                : 'opacity-0 blur-[2px] translate-y-2 pointer-events-none'"
            >
              <!-- 左侧：+ 菜单 + 思考/联网开关（或画图比例） -->
              <div class="flex items-center gap-1 min-w-0">
                <div ref="plusMenuRef" class="relative shrink-0">
                  <button
                    type="button"
                    @mousedown.prevent
                    @click.stop="plusMenuOpen = !plusMenuOpen"
                    class="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                    :class="plusMenuOpen ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'"
                    title="添加附件或切换能力"
                    aria-label="添加附件或切换能力"
                    :aria-expanded="plusMenuOpen"
                  >
                    <svg
                      class="w-[17px] h-[17px] transition-transform duration-150"
                      :class="plusMenuOpen ? 'rotate-45' : ''"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      stroke-width="1.9"
                      stroke-linecap="round"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>

                  <transition
                    enter-active-class="transition duration-150 ease-out"
                    enter-from-class="opacity-0 scale-95 translate-y-1"
                    enter-to-class="opacity-100 scale-100 translate-y-0"
                    leave-active-class="transition duration-100 ease-in"
                    leave-from-class="opacity-100 scale-100 translate-y-0"
                    leave-to-class="opacity-0 scale-95 translate-y-1"
                  >
                    <div
                      v-if="plusMenuOpen"
                      class="absolute left-0 z-50 w-56 rounded-2xl bg-white border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)] p-1.5 flex flex-col gap-0.5 text-xs"
                      :class="conversationHistory.length === 0 ? 'top-full mt-2 origin-top-left' : 'bottom-full mb-2 origin-bottom-left'"
                      @click.stop
                    >
                      <button
                        type="button"
                        @click="plusMenuOpen = false; triggerDocUpload()"
                        class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors cursor-pointer text-left"
                      >
                        <svg class="w-4 h-4 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                        <div class="min-w-0">
                          <div class="font-medium">上传文档</div>
                          <div class="text-[10.5px] text-slate-400">PDF / Word / MD / 代码</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        @click="plusMenuOpen = false; triggerImageUpload()"
                        class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors cursor-pointer text-left"
                      >
                        <svg class="w-4 h-4 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <div class="min-w-0">
                          <div class="font-medium">上传图片（识图）</div>
                          <div class="text-[10.5px] text-slate-400">{{ supportsVision ? '当前模型支持视觉' : '将自动尝试切换视觉模型' }}</div>
                        </div>
                      </button>

                      <div class="my-1 border-t border-slate-100" />

                      <button
                        type="button"
                        @click="plusMenuOpen = false; toggleImageMode()"
                        class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors cursor-pointer text-left"
                        :class="composerMode === 'image' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'"
                      >
                        <span class="flex items-center gap-2.5">
                          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                          <span class="font-medium">对话内画图</span>
                        </span>
                        <span v-if="composerMode === 'image'" class="text-[10px] font-semibold">已开</span>
                      </button>

                      <button
                        type="button"
                        @click="plusMenuOpen = false; $emit('update:autoToolsEnabled', !autoToolsEnabled)"
                        class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors cursor-pointer text-left"
                        :class="autoToolsEnabled ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'"
                      >
                        <span class="flex items-center gap-2.5">
                          <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                          </svg>
                          <div class="min-w-0">
                            <div class="font-medium">自动工具调用</div>
                            <div class="text-[10.5px] opacity-75">生图 / 生成文档 / 查时间</div>
                          </div>
                        </span>
                        <span v-if="autoToolsEnabled" class="text-[10px] font-semibold shrink-0">已开</span>
                      </button>

                      <button
                        type="button"
                        :disabled="isTransforming || !userInput.trim()"
                        @click="plusMenuOpen = false; $emit('optimize')"
                        class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer text-left"
                      >
                        <svg class="w-4 h-4 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        <span class="font-medium">润色当前提示词</span>
                      </button>

                      <template v-if="conversationHistory.length > 0">
                        <div class="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          @click="plusMenuOpen = false; $emit('clear')"
                          class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                        >
                          <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span class="font-medium">清空当前对话</span>
                        </button>
                      </template>
                    </div>
                  </transition>
                </div>

                <!-- 思考 & 联网常驻开关胶囊（仅对话模式显示） -->
                <template v-if="composerMode === 'chat'">
                  <button
                    v-if="showReasoningTab"
                    type="button"
                    @mousedown.prevent
                    @click="handleToggleReasoning"
                    class="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer shrink-0"
                    :class="(canToggleThinking ? thinkingEnabled : true)
                      ? 'bg-blue-50 text-blue-600 border-blue-200/80 hover:bg-blue-100/75'
                      : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-800'"
                    :title="thinkingButtonTitle"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span>思考</span>
                  </button>

                  <button
                    type="button"
                    @mousedown.prevent
                    @click="handleToggleWebSearch"
                    class="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer shrink-0"
                    :class="webSearchEnabled && autoToolsEnabled
                      ? 'bg-blue-50 text-blue-600 border-blue-200/80 hover:bg-blue-100/75'
                      : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-800'"
                    :title="webSearchEnabled && autoToolsEnabled ? '已开启联网搜索（点击关闭）' : '点击开启联网搜索'"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M3 12h18" />
                      <path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18" />
                    </svg>
                    <span>联网</span>
                  </button>
                </template>

                <template v-if="composerMode === 'image'">
                  <button
                    type="button"
                    @mousedown.prevent
                    @click="toggleImageMode"
                    class="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-blue-50 text-blue-600 text-[11.5px] font-medium hover:bg-blue-100/80 transition-colors cursor-pointer shrink-0"
                  >
                    <span>画图</span>
                    <span class="opacity-65">×</span>
                  </button>
                  <div class="hidden sm:inline-flex items-center p-0.5 rounded-full bg-slate-100">
                    <button
                      v-for="opt in quickImageRatios"
                      :key="opt.value"
                      type="button"
                      @mousedown.prevent
                      @click="$emit('update:chatImageSize', opt.value)"
                      class="px-2 py-0.5 rounded-full text-[10.5px] font-mono transition-colors cursor-pointer"
                      :class="chatImageSize === opt.value ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
                    >
                      {{ opt.label }}
                    </button>
                  </div>
                </template>
              </div>

              <!-- 右侧：内联紧凑模型选择器 -->
              <div class="flex items-center gap-1 shrink-0">
                <ModelSelector
                  compact
                  placement="right"
                  :open-up="conversationHistory.length > 0"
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
                  @open-change="isModelMenuOpen = $event"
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
            </div>

            <!-- 语音录制/转写波形覆盖条（紧贴右侧按钮左侧滑入） -->
            <div
              class="absolute right-12 bottom-2 z-[10] flex h-8 items-center justify-end gap-2 transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] pointer-events-none"
              :class="isVoiceRecording || isVoiceTranscribing
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 translate-x-4'"
            >
              <AgentVisualizer
                v-if="isVoiceRecording"
                variant="bar"
                state="listening"
                size="sm"
              />
              <span class="text-[12px] font-medium text-blue-600 whitespace-nowrap">
                {{ isVoiceTranscribing ? '正在转写…' : '正在聆听…' }}
              </span>
            </div>

            <!-- 右下角圆形变形主按钮（在 麦克风 / 发送 ↑ / 停止 ■ / 加载中 间弹簧旋转切换） -->
            <button
              type="button"
              @mousedown.prevent.stop
              @click="handleMorphActionClick"
              :disabled="isVoiceTranscribing"
              :title="morphActionTitle"
              :aria-label="morphActionTitle"
              class="absolute right-2 bottom-2 z-[10] size-8 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white shadow-[0_2px_10px_-2px_rgba(37,99,235,0.48)] transition-colors duration-200 cursor-pointer flex items-center justify-center"
            >
              <span class="relative flex size-full items-center justify-center">
                <!-- Spinner -->
                <span
                  class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
                  :class="isVoiceTranscribing ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'"
                >
                  <span class="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                </span>
                <!-- Send Arrow -->
                <span
                  class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
                  :class="morphActionMode === 'send' ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-45 pointer-events-none'"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 19V5m0 0-6 6m6-6 6 6" />
                  </svg>
                </span>
                <!-- Voice Mic -->
                <span
                  class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
                  :class="morphActionMode === 'mic' ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-45 pointer-events-none'"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="23" />
                  </svg>
                </span>
                <!-- Stop Square -->
                <span
                  class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
                  :class="morphActionMode === 'stop' ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-45 pointer-events-none'"
                >
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="6" width="12" height="12" rx="2" ry="2" />
                  </svg>
                </span>
              </span>
            </button>
          </div>

          <p
            v-if="conversationHistory.length > 0"
            class="text-center mt-2 text-[10px] text-slate-400 tracking-wide"
          >
            内容由人工智能生成，仅供参考。
          </p>
        </div>
      </div>

      <!-- 附件图片点击原图预览弹窗 -->
      <Teleport to="body">
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="previewAttachmentUrl"
            class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-6"
            @click="previewAttachmentUrl = null"
          >
            <img
              :src="previewAttachmentUrl"
              alt="附件预览"
              class="max-w-[min(88vw,720px)] max-h-[82vh] rounded-2xl shadow-2xl object-contain bg-white"
              @click.stop
            />
            <button
              type="button"
              @click="previewAttachmentUrl = null"
              class="fixed top-5 right-5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-md flex items-center justify-center transition-colors cursor-pointer"
              aria-label="关闭预览"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </transition>
      </Teleport>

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
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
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
import { formatMessageForCopy } from '@/utils/markdown';
import { useApiStore } from '@/stores/api';
import {
  DOCUMENT_ACCEPT_EXTENSIONS,
  formatFileSize,
  isSupportedDocumentFile,
  type DocumentAttachmentMeta,
  type ParsedDocumentAttachment,
} from '@/utils/documentParser';
import type { ToolCallTrace, WebSourceItem } from '@/core/ai/tools';
import type { GeneratedDocumentArtifact } from '@/utils/documentGenerator';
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
  documents?: DocumentAttachmentMeta[];
  toolCalls?: ToolCallTrace[];
  webSources?: WebSourceItem[];
  generatedDocuments?: GeneratedDocumentArtifact[];
  generatedImage?: GeneratedImageArtifact;
  generatedImages?: GeneratedImageArtifact[];
  isGeneratingImage?: boolean;
  pendingImagePrompt?: string;
  pendingImageSize?: string;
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
  canToggleThinking?: boolean;
  isThinkingActive?: boolean;
  thinkingEnabled?: boolean;
  modelType?: 'chat' | 'reasoning' | 'multimodal' | 'ocr' | 'translate' | 'coder';
  followUpSuggestions?: string[];
  isLoadingFollowUp?: boolean;
  showFollowUp?: boolean;
  supportsVision?: boolean;
  uploadedImages?: UploadedImage[];
  uploadedDocuments?: ParsedDocumentAttachment[];
  isParsingDocs?: boolean;
  autoToolsEnabled?: boolean;
  webSearchEnabled?: boolean;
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
  'update:autoToolsEnabled': [enabled: boolean];
  'update:webSearchEnabled': [enabled: boolean];
  'update:thinkingEnabled': [enabled: boolean];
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
  'upload-documents': [files: File[]];
  'remove-document': [index: number];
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
  { label: '3:4', value: '960x1280' },
  { label: '9:16', value: '720x1280' },
];

const thinkingButtonTitle = computed(() => {
  if (props.canToggleThinking) {
    return props.thinkingEnabled
      ? '深度思考已开启（点击关闭，保持当前模型）'
      : '深度思考已关闭（点击开启，保持当前模型）';
  }
  return '当前为纯推理模型，默认始终开启深度思考';
});

const handleToggleReasoning = () => {
  if (props.composerMode === 'image') {
    emit('update:composerMode', 'chat');
  }
  if (props.canToggleThinking) {
    emit('update:thinkingEnabled', !props.thinkingEnabled);
    return;
  }
  if (props.showReasoningTab) {
    ElMessage.info('当前模型为纯推理模型，默认始终开启深度思考；如需自由开关可切换至 Qwen3 / DeepSeek-V3.1 / GLM-4.5 等混合思考模型');
    return;
  }
  ElMessage.info('当前模型不支持深度思考，可在右侧模型选择器切换至 Qwen3 / DeepSeek-R1 等模型');
};

const handleToggleWebSearch = () => {
  if (props.webSearchEnabled && props.autoToolsEnabled) {
    emit('update:webSearchEnabled', false);
  } else {
    emit('update:webSearchEnabled', true);
    if (!props.autoToolsEnabled) {
      emit('update:autoToolsEnabled', true);
    }
  }
};

const toggleImageMode = () => {
  const next = props.composerMode === 'image' ? 'chat' : 'image';
  emit('update:composerMode', next);
  nextTick(() => inputRef.value?.focus());
};

const handleEmptyModeSelect = (mode: 'chat' | 'image' | 'voice') => {
  if (mode === 'image') {
    emit('update:composerMode', 'image');
    expandComposer(true);
  } else if (mode === 'voice') {
    emit('toggle-voice-input');
  } else {
    emit('update:composerMode', 'chat');
    if (props.canToggleThinking && !props.thinkingEnabled) {
      emit('update:thinkingEnabled', true);
    }
    expandComposer(true);
  }
};

const inputRef = ref<HTMLTextAreaElement | null>(null);
const composerRootRef = ref<HTMLElement | null>(null);
const topFadeRef = ref<HTMLElement | null>(null);
const bottomFadeRef = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const docInputRef = ref<HTMLInputElement | null>(null);
const plusMenuRef = ref<HTMLElement | null>(null);
const plusMenuOpen = ref(false);
const isModelMenuOpen = ref(false);
const isExpanded = ref(false);
const isSmoothResize = ref(false);
const textareaHeight = ref(68);
const isTextareaScrolling = ref(false);
const previewAttachmentUrl = ref<string | null>(null);
const isDraggingFiles = ref(false);
let dragCounter = 0;
const showScrollToBottom = ref(false);
const chatContainerRef = ref<HTMLElement | null>(null);

const hasAttachments = computed(() =>
  Boolean(
    (props.uploadedDocuments && props.uploadedDocuments.length > 0) ||
    (props.uploadedImages && props.uploadedImages.length > 0) ||
    props.isParsingDocs
  )
);

const containerHeight = computed(() => Math.max(118, textareaHeight.value + 50));

const composerMaxWidth = computed(() => {
  if (isExpanded.value) return 768;
  return props.conversationHistory.length === 0 ? 440 : 520;
});

const collapsedPlaceholder = computed(() =>
  props.composerMode === 'image' ? '描述想生成的画面…' : '输入问题、粘贴截图或拖入文档…'
);

const expandedPlaceholder = computed(() =>
  props.composerMode === 'image'
    ? '描述想生成的画面，直接在对话中出图…'
    : '输入问题、直接粘贴截图，或拖入图片 / PDF / Word / Markdown 文档…'
);

const updateFades = () => {
  const el = inputRef.value;
  if (!el) return;
  const { scrollTop, scrollHeight, clientHeight } = el;
  if (topFadeRef.value) {
    topFadeRef.value.style.opacity = String(Math.min(scrollTop / 20, 1));
  }
  if (bottomFadeRef.value) {
    const bottomScroll = scrollHeight - clientHeight - scrollTop;
    bottomFadeRef.value.style.opacity = String(Math.min(Math.max(bottomScroll - 14, 0) / 10, 1));
  }
};

const measureTextareaHeight = () => {
  const el = inputRef.value;
  if (!el) return;
  const prevHeight = el.style.height;
  el.style.transition = 'none';
  el.style.height = '0px';
  const scrollHeight = el.scrollHeight;
  el.style.height = prevHeight;
  void el.offsetHeight;
  el.style.transition = '';

  const nextHeight = Math.max(68, Math.min(scrollHeight, 160));
  textareaHeight.value = nextHeight;
  isTextareaScrolling.value = scrollHeight > 160;
  window.setTimeout(updateFades, 0);
};

const expandComposer = (focusInput = true) => {
  isSmoothResize.value = false;
  isExpanded.value = true;
  if (focusInput && !props.isVoiceRecording) {
    window.setTimeout(() => {
      const el = inputRef.value;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 50);
  }
};

const canCollapseComposer = () =>
  !props.userInput.trim() &&
  !hasAttachments.value &&
  !props.isVoiceRecording &&
  !props.isVoiceTranscribing &&
  props.composerMode === 'chat' &&
  !plusMenuOpen.value &&
  !isModelMenuOpen.value &&
  !previewAttachmentUrl.value;

const handleCardMouseDown = (e: MouseEvent) => {
  if (isExpanded.value && e.target !== inputRef.value && !props.isVoiceRecording) {
    const target = e.target as HTMLElement;
    if (!target.closest('button')) {
      e.preventDefault();
      inputRef.value?.focus();
    }
  }
};

const handleComposerBlur = (e: FocusEvent) => {
  const related = e.relatedTarget as HTMLElement | null;
  if (related) {
    if (composerRootRef.value?.contains(related)) return;
    if (related.closest('[data-model-selector-popover]')) return;
  }
  window.setTimeout(() => {
    if (canCollapseComposer() && !composerRootRef.value?.contains(document.activeElement)) {
      isSmoothResize.value = false;
      isExpanded.value = false;
    }
  }, 60);
};

const handleTextareaEscape = () => {
  if (!props.userInput.trim() && !hasAttachments.value && props.composerMode === 'chat') {
    isSmoothResize.value = false;
    isExpanded.value = false;
    plusMenuOpen.value = false;
    inputRef.value?.blur();
  }
};

const morphActionMode = computed<'stop' | 'send' | 'mic'>(() => {
  if (props.isProcessing || props.isVoiceRecording) return 'stop';
  if (canSend.value) return 'send';
  return 'mic';
});

const morphActionTitle = computed(() => {
  if (props.isVoiceTranscribing) return '正在转写语音…';
  if (props.isProcessing) return '停止生成';
  if (props.isVoiceRecording) return '点击停止并识别语音';
  if (canSend.value) return props.composerMode === 'image' ? '生成图像 (Enter)' : '发送消息 (Enter)';
  return '点击开始语音输入';
});

const handleMorphActionClick = () => {
  if (props.isVoiceTranscribing) return;
  if (props.isProcessing) {
    emit('stop');
    return;
  }
  if (props.isVoiceRecording) {
    emit('toggle-voice-input');
    return;
  }
  if (canSend.value) {
    emit('send');
    return;
  }
  expandComposer(false);
  emit('toggle-voice-input');
};

watch(
  [() => props.userInput, hasAttachments, () => props.isVoiceRecording, () => props.composerMode, isDraggingFiles],
  ([val, att, rec, mode, dragging]) => {
    if ((val && val.trim() !== '') || att || rec || mode === 'image' || dragging) {
      if (!isExpanded.value) {
        isSmoothResize.value = false;
        isExpanded.value = true;
      }
    }
    void nextTick(measureTextareaHeight);
  }
);

watch(isExpanded, (expanded) => {
  if (expanded) {
    void nextTick(measureTextareaHeight);
  } else {
    plusMenuOpen.value = false;
  }
});

const docBadgeClass = (ext: string) => {
  const e = (ext || '').toUpperCase();
  if (e === 'PDF') return 'bg-rose-50 text-rose-600 border-rose-200/70';
  if (e === 'DOCX' || e === 'DOC') return 'bg-blue-50 text-blue-600 border-blue-200/70';
  if (e === 'CSV' || e === 'TSV') return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
  if (e === 'JSON' || e === 'YAML' || e === 'YML') return 'bg-amber-50 text-amber-700 border-amber-200/70';
  return 'bg-slate-100 text-slate-600 border-slate-200/80';
};

const getReferencedDocuments = (index: number): DocumentAttachmentMeta[] | undefined => {
  const msg = props.conversationHistory[index];
  if (!msg || msg.role !== 'assistant' || index <= 0) return undefined;
  const prev = props.conversationHistory[index - 1];
  if (prev && prev.role === 'user' && prev.documents && prev.documents.length > 0) {
    return prev.documents;
  }
  return undefined;
};

const handleOutsideComposerClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  if (plusMenuRef.value && !plusMenuRef.value.contains(target)) {
    plusMenuOpen.value = false;
  }
  if (
    !composerRootRef.value?.contains(target) &&
    !target.closest('[data-model-selector-popover]') &&
    canCollapseComposer()
  ) {
    isSmoothResize.value = false;
    isExpanded.value = false;
  }
};

const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && previewAttachmentUrl.value) {
    previewAttachmentUrl.value = null;
  }
};

onMounted(() => {
  document.addEventListener('click', handleOutsideComposerClick);
  document.addEventListener('keydown', handleGlobalKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideComposerClick);
  document.removeEventListener('keydown', handleGlobalKeydown);
});

const canSend = computed(() => {
  if (props.userInput.trim().length > 0) return true;
  if (props.composerMode === 'chat') {
    if (props.uploadedDocuments && props.uploadedDocuments.length > 0) return true;
    if (props.uploadedImages && props.uploadedImages.length > 0) return true;
  }
  return false;
});

const handleInput = (e: Event) => {
  isSmoothResize.value = true;
  const target = e.target as HTMLTextAreaElement;
  emit('update:userInput', target.value);
};

const handleEnter = () => {
  if (!props.isProcessing && canSend.value) {
    emit('send');
  }
};

const handleShiftEnter = () => {
  // 允许换行
};

const triggerDocUpload = () => {
  docInputRef.value?.click();
};

const handleDocInputChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    emit('upload-documents', Array.from(target.files));
    target.value = '';
  }
};

const handleDragEnter = () => {
  if (props.composerMode !== 'chat') return;
  dragCounter += 1;
  isDraggingFiles.value = true;
};

const handleDragOver = () => {
  if (props.composerMode !== 'chat') return;
  isDraggingFiles.value = true;
};

const handleDragLeave = () => {
  dragCounter = Math.max(0, dragCounter - 1);
  if (dragCounter === 0) {
    isDraggingFiles.value = false;
  }
};

const attachImageFiles = (imgFiles: File[]) => {
  if (imgFiles.length === 0) return;
  if (props.supportsVision) {
    emit('upload-images', imgFiles);
    return;
  }
  const visionSlot = apiStore.defaultSlots.vision;
  const cloudPool = props.availableModels ?? [];
  if (
    (props.activeProvider || 'cloud') === 'cloud' &&
    visionSlot &&
    cloudPool.some((m) => m.id === visionSlot)
  ) {
    emit('update:modelName', visionSlot);
    ElMessage.success(`已自动切换至默认视觉模型：${visionSlot}`);
    emit('upload-images', imgFiles);
    return;
  }
  emit('upload-images', imgFiles);
  ElMessage.warning('已附加图片，但当前模型不支持识图，请在右下角切换至带「视觉」标识的模型（或在模型管理绑定默认视觉槽位）');
};

const normalizePastedImage = (file: File, index: number): File => {
  const generic = !file.name || file.name === 'image.png' || file.name === 'blob';
  if (!generic) return file;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rawExt = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '');
  const ext = rawExt || 'png';
  const suffix = index > 0 ? `-${index + 1}` : '';
  return new File([file], `screenshot-${stamp}${suffix}.${ext}`, {
    type: file.type || 'image/png',
    lastModified: Date.now(),
  });
};

const handlePaste = (e: ClipboardEvent) => {
  if (props.composerMode !== 'chat' || !e.clipboardData) return;

  const collected: File[] = [];
  const items = e.clipboardData.items;
  if (items && items.length > 0) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.kind === 'file') {
        const f = item.getAsFile();
        if (f) collected.push(f);
      }
    }
  }
  if (collected.length === 0 && e.clipboardData.files && e.clipboardData.files.length > 0) {
    for (let i = 0; i < e.clipboardData.files.length; i++) {
      const f = e.clipboardData.files[i];
      if (f) collected.push(f);
    }
  }

  if (collected.length === 0) return;

  const imgFiles: File[] = [];
  const docFiles: File[] = [];
  for (const file of collected) {
    if (file.type.startsWith('image/')) {
      imgFiles.push(normalizePastedImage(file, imgFiles.length));
    } else if (isSupportedDocumentFile(file)) {
      docFiles.push(file);
    }
  }

  if (imgFiles.length === 0 && docFiles.length === 0) return;

  const plainText = e.clipboardData.getData('text/plain');
  if (!plainText) {
    e.preventDefault();
  }

  if (docFiles.length > 0) {
    emit('upload-documents', docFiles);
  }
  if (imgFiles.length > 0) {
    attachImageFiles(imgFiles);
  }
};

const handleDropFiles = (e: DragEvent) => {
  dragCounter = 0;
  isDraggingFiles.value = false;
  if (props.composerMode !== 'chat') return;
  const files = Array.from(e.dataTransfer?.files || []);
  if (files.length === 0) return;

  const imgFiles = files.filter((f) => f.type.startsWith('image/'));
  const docFiles = files.filter((f) => !f.type.startsWith('image/') && isSupportedDocumentFile(f));
  const unsupportedCount = files.length - imgFiles.length - docFiles.length;

  if (docFiles.length > 0) {
    emit('upload-documents', docFiles);
  }
  if (imgFiles.length > 0) {
    attachImageFiles(imgFiles);
  }
  if (unsupportedCount > 0) {
    ElMessage.warning(`已跳过 ${unsupportedCount} 个暂不支持的文件格式`);
  }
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
    ElMessage.warning('当前模型不支持视觉识图，可先选择图片并在发送前切换至带「视觉」标识的模型');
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
      mdContent += `${formatMessageForCopy(msg.content)}\n\n---\n\n`;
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
      textContent += `${msg.role === 'user' ? '用户' : 'AI'}: ${formatMessageForCopy(msg.content)}\n\n`;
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
