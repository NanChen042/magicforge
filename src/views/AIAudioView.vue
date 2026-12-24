<template>
  <div class="audio-studio min-h-full w-full bg-transparent text-slate-900 font-sans pt-6 pb-28 sm:pt-8 md:pb-8 lg:py-10 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto space-y-5">

      <!-- 与顶部导航栏对齐的轻量工作台工具栏 -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <!-- 左侧模式分段切换 -->
        <div
          role="tablist"
          aria-label="语音工作台模式"
          class="inline-flex items-center p-1 rounded-full bg-slate-100/85 border border-slate-200/70"
        >
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'speech'"
          @click="activeTab = 'speech'"
          @mouseenter="hoveredTab = 'speech'"
          @mouseleave="hoveredTab = null"
          class="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] transition-all cursor-pointer select-none outline-none"
          :class="activeTab === 'speech'
            ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200/60'
            : 'text-slate-500 hover:text-slate-800 font-medium border border-transparent'"
        >
          <AnimateIcon
            name="volume"
            :active="activeTab === 'speech' || hoveredTab === 'speech'"
            class="w-3.5 h-3.5"
            :class="activeTab === 'speech' ? 'text-blue-600' : 'text-slate-400'"
          />
          <span>文本转语音</span>
        </button>

        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'transcription'"
          @click="activeTab = 'transcription'"
          @mouseenter="hoveredTab = 'transcription'"
          @mouseleave="hoveredTab = null"
          class="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] transition-all cursor-pointer select-none outline-none"
          :class="activeTab === 'transcription'
            ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200/60'
            : 'text-slate-500 hover:text-slate-800 font-medium border border-transparent'"
        >
          <AnimateIcon
            name="audio-lines"
            :active="activeTab === 'transcription' || hoveredTab === 'transcription'"
            class="w-3.5 h-3.5"
            :class="activeTab === 'transcription' ? 'text-blue-600' : 'text-slate-400'"
          />
          <span>语音转写</span>
        </button>
      </div>

      <!-- 右侧当前生效状态摘要 + 实时迷你智能体状态 + 静默密钥入口 -->
      <div class="flex items-center gap-3 min-w-0">
        <div
          v-if="audioAgentStatus"
          class="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-blue-50/80 border border-blue-100/90 text-blue-700 text-[11px] font-medium shrink-0 whitespace-nowrap"
        >
          <ParticleAgent
            density="mini"
            :state="audioAgentStatus.state"
            theme="light"
            bg-class="bg-transparent"
            :follow-cursor="false"
            class="w-6 h-6 shrink-0"
          />
          <span>{{ audioAgentStatus.label }}</span>
        </div>

        <div class="hidden sm:flex items-center gap-2 text-xs text-slate-500 truncate">
          <template v-if="activeTab === 'speech'">
            <span class="font-medium text-slate-700">{{ shortSpeechModelName }}</span>
            <span class="text-slate-300">·</span>
            <span>{{ currentVoiceMeta?.shortName || voice }}</span>
            <span class="text-slate-300">·</span>
            <span class="font-mono tabular-nums text-blue-600 font-medium">{{ speed.toFixed(1) }}×</span>
          </template>
          <template v-else>
            <span class="font-medium text-slate-700">{{ selectedAsrModelName }}</span>
            <span class="text-slate-300">·</span>
            <span>{{ asrInputMode === 'record' ? '实时录音' : '文件转写' }}</span>
          </template>
        </div>

        <button
          v-if="!apiStore.mediaApiKey"
          type="button"
          @click="apiStore.openSettingsModal('cloud')"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-xs text-slate-500 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
          title="点击配置全局 API Key"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
          <span>配置 API 密钥</span>
        </button>
      </div>
      </div>

      <!-- 统一比例居中演播室容器（左右对齐顶部导航栏） -->
      <div class="rounded-2xl border border-slate-200/85 bg-white shadow-[0_12px_40px_-18px_rgba(15,23,42,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_384px]">

        <!-- ========================= 左侧主画布 ========================= -->
        <div class="min-w-0 flex flex-col bg-transparent relative">
          <!-- 顶部极细建筑点阵纹理 -->
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-45"
            style="
              background-image: radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px);
              background-size: 24px 24px;
              -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, black 35%, transparent 100%);
              mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, black 35%, transparent 100%);
            "
          />

          <!-- ─── 模式 A：文本转语音 (TTS) ─── -->
          <template v-if="activeTab === 'speech'">
            <div class="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-7 lg:p-8">

              <!-- 无边框编辑区 -->
              <textarea
                v-model="speechText"
                maxlength="4096"
                rows="8"
                class="flex-1 min-h-[240px] sm:min-h-[280px] w-full resize-none bg-transparent text-base sm:text-[17px] leading-[1.85] text-slate-800 placeholder:text-slate-300 outline-none custom-scrollbar"
                placeholder="在此输入或粘贴需要合成语音的中英文文本，支持故事叙述、科技解说与角色台词..."
                @keydown.ctrl.enter.prevent="generateSpeech"
                @keydown.meta.enter.prevent="generateSpeech"
              />

            <!-- 错误内联提示 -->
            <div
              v-if="speechError"
              class="mt-3 flex items-start justify-between gap-3 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <span class="leading-relaxed">{{ speechError }}</span>
              <button
                type="button"
                @click="speechError = ''"
                class="text-rose-400 hover:text-rose-700 shrink-0 cursor-pointer"
                aria-label="关闭错误提示"
              >
                ✕
              </button>
            </div>

            <!-- 底部编辑控制栏 -->
            <div class="border-t border-slate-100 pt-4 mt-4 flex flex-wrap items-center justify-between gap-3">
              <!-- 示例预设与清空 -->
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="p in speechPresets"
                  :key="p.label"
                  type="button"
                  @click="speechText = p.text"
                  class="px-3 py-1 rounded-full bg-slate-100/80 hover:bg-blue-50 text-slate-600 hover:text-blue-600 border border-transparent hover:border-blue-200/70 text-xs font-medium transition-colors cursor-pointer select-none"
                >
                  {{ p.label }}
                </button>
                <button
                  v-if="speechText.length > 0"
                  type="button"
                  @click="speechText = ''"
                  class="px-2.5 py-1 rounded-full text-xs text-slate-400 hover:text-slate-700 hover:bg-slate-100/70 transition-colors cursor-pointer"
                >
                  清空
                </button>
              </div>

              <!-- 字数计数与主生成按钮 -->
              <div class="flex items-center gap-3.5 ml-auto">
                <span class="text-xs font-mono tabular-nums text-slate-400">
                  {{ speechText.length }} / 4096
                </span>

                <button
                  type="button"
                  @click="generateSpeech"
                  :disabled="speechLoading || !speechText.trim()"
                  title="Ctrl + Enter 生成语音"
                  class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_20px_-6px_rgba(37,99,235,0.45)] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  <span
                    v-if="speechLoading"
                    class="w-3.5 h-3.5 border-2 border-white/80 border-t-transparent rounded-full animate-spin"
                  />
                  <svg
                    v-else
                    class="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path stroke-linecap="round" d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                  <span>{{ speechLoading ? '正在合成...' : '生成语音' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- 底部悬浮演播室音频播放器（生成音频后显现） -->
          <Transition
            enter-active-class="transition duration-250 ease-out"
            enter-from-class="opacity-0 translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-150 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-2"
          >
            <div
              v-if="speechUrl"
              class="relative z-20 shrink-0 border-t border-slate-200/80 bg-slate-50/40 px-6 sm:px-7 py-4"
            >
              <audio
                ref="ttsAudioRef"
                :src="speechUrl"
                class="hidden"
                @timeupdate="onTtsTimeUpdate"
                @loadedmetadata="onTtsLoadedMetadata"
                @play="ttsIsPlaying = true"
                @pause="ttsIsPlaying = false"
                @ended="onTtsEnded"
              />

              <div class="max-w-3xl mx-auto flex flex-wrap sm:flex-nowrap items-center gap-3.5 sm:gap-4">
                <!-- 圆形播放/暂停键 -->
                <button
                  type="button"
                  @click="toggleTtsPlay"
                  class="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-sm shadow-blue-600/30 transition-all cursor-pointer shrink-0"
                  :aria-label="ttsIsPlaying ? '暂停播放' : '播放合成语音'"
                >
                  <svg v-if="ttsIsPlaying" class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                  <svg v-else class="w-4 h-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.14v14l11-7-11-7z" />
                  </svg>
                </button>

                <!-- 48 柱可拖拽/点击寻址波形条 -->
                <div class="flex-1 min-w-[180px] flex flex-col gap-1">
                  <div
                    role="slider"
                    tabindex="0"
                    aria-label="音频播放进度"
                    :aria-valuemin="0"
                    :aria-valuemax="Math.round(ttsDuration || 0)"
                    :aria-valuenow="Math.round(ttsCurrentTime || 0)"
                    @click="seekTtsWaveform"
                    class="h-8 flex items-center justify-between gap-[3px] cursor-pointer select-none group"
                  >
                    <span
                      v-for="(barHeight, idx) in ttsWaveformHeights"
                      :key="idx"
                      class="flex-1 max-w-[4px] rounded-full transition-colors duration-150"
                      :class="(idx / ttsWaveformHeights.length) <= ttsProgressRatio
                        ? 'bg-blue-600'
                        : 'bg-slate-200 group-hover:bg-slate-300'"
                      :style="{ height: `${barHeight}px` }"
                    />
                  </div>
                  <div class="flex items-center justify-between text-[11px] text-slate-400">
                    <span class="truncate">
                      {{ shortSpeechModelName }} · {{ currentVoiceMeta?.shortName || voice }} · {{ speed.toFixed(1) }}×
                    </span>
                    <span class="font-mono tabular-nums text-slate-500 shrink-0 ml-2">
                      {{ formatAudioTime(ttsCurrentTime) }} / {{ formatAudioTime(ttsDuration) }}
                    </span>
                  </div>
                </div>

                <!-- 下载 MP3 -->
                <a
                  :href="speechUrl"
                  download="magicforge-speech.mp3"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-blue-200 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors shrink-0"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-4-4-4 4m0 0-4-4m4 4V4" />
                  </svg>
                  <span>MP3</span>
                </a>
              </div>
            </div>
          </Transition>
        </template>

        <!-- ─── 模式 B：语音转写 (ASR) ─── -->
        <template v-else-if="activeTab === 'transcription'">
          <div class="relative z-10 flex-1 flex flex-col p-6 sm:p-7 lg:p-8 space-y-5">

            <!-- 录入方式切换与自动转写开关 -->
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="inline-flex p-0.5 rounded-full bg-slate-100/80 border border-slate-200/60">
                <button
                  type="button"
                  @click="asrInputMode = 'record'"
                  class="px-3.5 py-1 rounded-full text-xs transition-all cursor-pointer select-none"
                  :class="asrInputMode === 'record'
                    ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 font-medium'"
                >
                  麦克风录音
                </button>
                <button
                  type="button"
                  @click="asrInputMode = 'upload'"
                  class="px-3.5 py-1 rounded-full text-xs transition-all cursor-pointer select-none"
                  :class="asrInputMode === 'upload'
                    ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 font-medium'"
                >
                  上传音频
                </button>
              </div>

              <button
                v-if="asrInputMode === 'record'"
                type="button"
                role="switch"
                :aria-checked="autoTranscribeAfterRecord"
                @click="autoTranscribeAfterRecord = !autoTranscribeAfterRecord"
                class="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-800 cursor-pointer select-none"
              >
                <span
                  class="relative inline-flex h-4 w-7 items-center rounded-full transition-colors"
                  :class="autoTranscribeAfterRecord ? 'bg-blue-600' : 'bg-slate-200'"
                >
                  <span
                    class="inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform"
                    :class="autoTranscribeAfterRecord ? 'translate-x-3.5' : 'translate-x-0.5'"
                  />
                </span>
                <span>录音结束自动转写</span>
              </button>
            </div>

            <!-- 方式 1：实时麦克风录音 -->
            <div v-if="asrInputMode === 'record'">
              <!-- 待机声学舞台 -->
              <div
                v-if="!isRecording && !recordedAudioUrl"
                class="rounded-2xl border border-slate-200/80 bg-slate-50/40 py-11 px-6 flex flex-col items-center justify-center text-center gap-4"
              >
                <div class="relative flex items-center justify-center">
                  <span class="absolute w-24 h-24 rounded-full border border-blue-200/60" aria-hidden="true" />
                  <span class="absolute w-32 h-32 rounded-full border border-blue-100/50" aria-hidden="true" />
                  <button
                    type="button"
                    @click="startRecording"
                    class="relative w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] transition-all cursor-pointer"
                    title="点击开始录音"
                  >
                    <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                  </button>
                </div>
                <div class="space-y-1">
                  <div class="text-sm font-semibold text-slate-800">点击麦克风开始实时录音</div>
                  <div class="text-xs text-slate-400">支持中英双语、多语种及方言即时识别</div>
                </div>
              </div>

              <!-- 录音进行中：32 柱实时音频频谱 -->
              <div
                v-else-if="isRecording"
                class="rounded-2xl border border-blue-200/80 bg-blue-50/30 p-6 space-y-5"
              >
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="relative flex h-2.5 w-2.5">
                      <span
                        v-if="!isPaused"
                        class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"
                      />
                      <span
                        class="relative inline-flex rounded-full h-2.5 w-2.5"
                        :class="isPaused ? 'bg-amber-500' : 'bg-rose-500'"
                      />
                    </span>
                    <span class="text-xs font-semibold" :class="isPaused ? 'text-amber-700' : 'text-rose-600'">
                      {{ isPaused ? '录音已暂停' : '正在拾音...' }}
                    </span>
                  </div>
                  <span class="font-mono tabular-nums text-xs font-semibold text-slate-700 bg-white px-2.5 py-1 rounded-full border border-slate-200/80">
                    {{ formattedRecordTime }}
                  </span>
                </div>

                <!-- 实时频率柱状图 -->
                <div class="h-16 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center gap-1 px-5 overflow-hidden">
                  <span
                    v-for="(height, idx) in visualizerBars"
                    :key="idx"
                    class="flex-1 max-w-[5px] bg-gradient-to-t from-blue-600 to-sky-400 rounded-full transition-all duration-75"
                    :style="{ height: `${Math.max(5, isPaused ? 5 : height)}px` }"
                  />
                </div>

                <div class="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    @click="cancelRecording"
                    class="px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    放弃
                  </button>
                  <button
                    type="button"
                    @click="togglePauseRecording"
                    class="px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    {{ isPaused ? '继续' : '暂停' }}
                  </button>
                  <button
                    type="button"
                    @click="stopRecording"
                    class="px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/25 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <span class="w-2 h-2 rounded-xs bg-white" />
                    <span>{{ autoTranscribeAfterRecord ? '完成并转写' : '完成录音' }}</span>
                  </button>
                </div>
              </div>

              <!-- 录音完成预览 -->
              <div
                v-else-if="recordedAudioUrl"
                class="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 space-y-4"
              >
                <div class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-2 text-slate-700 font-medium">
                    <span class="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>录音已就绪</span>
                    <span class="font-mono tabular-nums text-slate-400">({{ formattedRecordTime }})</span>
                  </div>
                  <button
                    type="button"
                    @click="resetRecording"
                    class="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    重新录制
                  </button>
                </div>

                <audio :src="recordedAudioUrl" controls class="w-full h-10 rounded-lg" />

                <div
                  v-if="localAsrStatus"
                  class="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2 text-xs text-teal-700"
                >
                  <span class="w-3.5 h-3.5 border-[1.5px] border-teal-600 border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>{{ localAsrStatus }}</span>
                </div>

                <div class="flex justify-end">
                  <button
                    type="button"
                    @click="transcribe"
                    :disabled="transcriptionLoading"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span
                      v-if="transcriptionLoading"
                      class="w-3.5 h-3.5 border-2 border-white/80 border-t-transparent rounded-full animate-spin"
                    />
                    <span>{{ transcriptionLoading ? '正在转写...' : `开始转写 (${selectedAsrModelName})` }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- 方式 2：本地音频文件上传 -->
            <div v-else-if="asrInputMode === 'upload'" class="space-y-4">
              <div
                class="rounded-2xl border border-dashed py-10 px-6 text-center transition-all cursor-pointer"
                :class="isDragging
                  ? 'border-blue-600 bg-blue-50/40'
                  : (audioFile ? 'border-blue-400 bg-blue-50/20' : 'border-slate-300 hover:border-blue-400 bg-slate-50/40')"
                @click="triggerFileInput"
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="handleFileDrop"
              >
                <input
                  ref="fileInputRef"
                  type="file"
                  accept="audio/*"
                  class="hidden"
                  @change="handleFileInputChange"
                />

                <div v-if="audioFile" class="space-y-2">
                  <div class="w-10 h-10 mx-auto rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                    <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>
                  <div class="text-sm font-semibold text-slate-800">{{ audioFile.name }}</div>
                  <div class="text-xs font-mono text-slate-400">
                    {{ (audioFile.size / 1024 / 1024).toFixed(2) }} MB · {{ audioFile.type || 'audio' }}
                  </div>
                  <button
                    type="button"
                    @click.stop="clearAudio"
                    class="text-xs text-rose-500 hover:text-rose-600 hover:underline cursor-pointer"
                  >
                    移除文件
                  </button>
                </div>

                <div v-else class="space-y-2">
                  <div class="w-10 h-10 mx-auto rounded-full bg-white border border-slate-200/80 text-slate-500 flex items-center justify-center shadow-2xs">
                    <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </div>
                  <div class="text-sm font-medium text-slate-700">点击或拖拽音频文件到此处</div>
                  <div class="text-xs text-slate-400">支持 MP3、WAV、M4A、OGG、AAC、FLAC，最大 50MB</div>
                </div>
              </div>

              <div
                v-if="localAsrStatus"
                class="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2 text-xs text-teal-700"
              >
                <span class="w-3.5 h-3.5 border-[1.5px] border-teal-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>{{ localAsrStatus }}</span>
              </div>

              <div class="flex justify-end">
                <button
                  type="button"
                  @click="transcribe"
                  :disabled="transcriptionLoading || !audioFile"
                  class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <span
                    v-if="transcriptionLoading"
                    class="w-3.5 h-3.5 border-2 border-white/80 border-t-transparent rounded-full animate-spin"
                  />
                  <span>{{ transcriptionLoading ? '正在转写...' : '开始语音转写' }}</span>
                </button>
              </div>
            </div>

            <!-- 识别结果区 -->
            <div class="border-t border-slate-100 pt-5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-semibold text-slate-700">识别文本</span>
                  <span v-if="transcription" class="text-[11px] font-mono tabular-nums text-slate-400">
                    {{ transcription.length }} 字
                  </span>
                </div>

                <div v-if="transcription" class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="sendToTts"
                    class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 text-xs font-medium transition-colors cursor-pointer"
                  >
                    发送到语音合成
                  </button>
                  <button
                    type="button"
                    @click="transcription = ''"
                    class="px-2 py-1 text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    清空
                  </button>
                  <button
                    type="button"
                    @click="copyTranscription"
                    class="px-3 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-medium transition-colors cursor-pointer"
                  >
                    {{ copied ? '已复制 ✓' : '复制文本' }}
                  </button>
                </div>
              </div>

              <textarea
                v-model="transcription"
                rows="6"
                readonly
                class="w-full resize-none rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-300 outline-none focus:border-blue-400 custom-scrollbar"
                placeholder="完成录音或上传音频后，转写结果将显示在此处..."
              />
            </div>

          </div>
        </template>

      </div>

      <!-- ========================= 右侧参数检视面板 ========================= -->
      <aside class="border-t lg:border-t-0 lg:border-l border-slate-200/80 bg-slate-50/50">

        <!-- ─── TTS 右侧参数 ─── -->
        <template v-if="activeTab === 'speech'">
          <!-- 1. 合成模型 -->
          <section class="p-5 sm:p-6 border-b border-slate-200/75 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-xs font-semibold text-slate-800">合成模型</h2>
              <span class="text-[11px] text-slate-400">2 个可用</span>
            </div>

            <div class="space-y-2">
              <button
                v-for="m in ttsModelOptions"
                :key="m.id"
                type="button"
                @click="speechModel = m.id"
                class="w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer select-none"
                :class="speechModel === m.id
                  ? 'bg-white border-blue-500/85 shadow-[0_6px_18px_-8px_rgba(37,99,235,0.22)] ring-1 ring-blue-500/15'
                  : 'bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300'"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span
                      class="w-2 h-2 rounded-full shrink-0 transition-colors"
                      :class="speechModel === m.id ? 'bg-blue-600' : 'bg-slate-300'"
                    />
                    <span class="text-xs font-semibold text-slate-900 truncate">{{ m.name }}</span>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                    :class="m.free
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                      : 'bg-slate-100 text-slate-600'"
                  >
                    {{ m.badge }}
                  </span>
                </div>
                <p class="text-[11px] text-slate-500 leading-relaxed mt-1.5 pl-4">
                  {{ m.desc }}
                </p>
              </button>
            </div>
          </section>

          <!-- 2. 角色音色 -->
          <section class="p-5 sm:p-6 border-b border-slate-200/75 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-xs font-semibold text-slate-800">角色音色</h2>
              <span class="text-[11px] text-blue-600 font-medium">
                {{ currentVoiceMeta?.shortName || voice }}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="v in voicePresets"
                :key="v.id"
                type="button"
                @click="voice = v.id"
                class="group p-2.5 rounded-xl border text-left transition-all cursor-pointer select-none"
                :class="voice === v.id
                  ? 'bg-white border-blue-500/85 shadow-[0_6px_16px_-8px_rgba(37,99,235,0.22)] ring-1 ring-blue-500/15'
                  : 'bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300'"
              >
                <div class="flex items-center gap-2">
                  <span
                    class="w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 transition-colors"
                    :class="voice === v.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/80'"
                  >
                    {{ v.avatar }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-semibold text-slate-900 truncate leading-tight">
                      {{ v.shortName }}
                    </div>
                    <div class="text-[10px] text-slate-400 truncate mt-0.5">
                      {{ v.enName }} · {{ v.gender }}
                    </div>
                  </div>
                </div>
                <p class="text-[10px] text-slate-500 truncate mt-2">
                  {{ v.desc }}
                </p>
              </button>
            </div>
          </section>

          <!-- 3. 语速与音频规格 -->
          <section class="p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between">
              <label for="speed-slider" class="text-xs font-semibold text-slate-800">朗读语速</label>
              <output class="font-mono tabular-nums text-xs font-semibold text-blue-600">
                {{ speed.toFixed(1) }}×
              </output>
            </div>

            <input
              id="speed-slider"
              type="range"
              v-model.number="speed"
              min="0.5"
              max="2.0"
              step="0.1"
              class="studio-slider w-full cursor-pointer"
              :style="{ '--slider-pct': `${((speed - 0.5) / 1.5) * 100}%` }"
            />

            <div class="flex items-center justify-between gap-1.5">
              <button
                v-for="presetSpeed in speedQuickOptions"
                :key="presetSpeed"
                type="button"
                @click="speed = presetSpeed"
                class="flex-1 py-1 rounded-lg border text-[11px] font-mono tabular-nums transition-colors cursor-pointer"
                :class="Math.abs(speed - presetSpeed) < 0.01
                  ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold'
                  : 'bg-white border-slate-200/80 text-slate-500 hover:text-slate-800'"
              >
                {{ presetSpeed }}×
              </button>
            </div>

            <div class="pt-3 border-t border-slate-200/70 flex items-center justify-between text-[11px] text-slate-400">
              <span>输出规格</span>
              <span class="font-mono">MP3 · 32 kHz</span>
            </div>
          </section>
        </template>

        <!-- ─── ASR 右侧参数 ─── -->
        <template v-else-if="activeTab === 'transcription'">
          <section class="p-5 sm:p-6 border-b border-slate-200/75 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-xs font-semibold text-slate-800">识别模型</h2>
              <span class="text-[11px] text-slate-400">{{ asrModelOptions.length }} 个可用</span>
            </div>

            <div class="space-y-2">
              <button
                v-for="m in asrModelOptions"
                :key="m.id"
                type="button"
                @click="transcriptionModel = m.id"
                class="w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer select-none"
                :class="transcriptionModel === m.id
                  ? 'bg-white border-blue-500/85 shadow-[0_6px_18px_-8px_rgba(37,99,235,0.22)] ring-1 ring-blue-500/15'
                  : 'bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300'"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span
                      class="w-2 h-2 rounded-full shrink-0 transition-colors"
                      :class="transcriptionModel === m.id ? 'bg-blue-600' : 'bg-slate-300'"
                    />
                    <span class="text-xs font-semibold text-slate-900 truncate">{{ m.name }}</span>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                    :class="m.free
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                      : 'bg-slate-100 text-slate-600'"
                  >
                    {{ m.badge }}
                  </span>
                </div>
                <p class="text-[11px] text-slate-500 leading-relaxed mt-1.5 pl-4">
                  {{ m.desc }}
                </p>
              </button>
            </div>
          </section>

          <section class="p-5 sm:p-6 space-y-3">
            <h2 class="text-xs font-semibold text-slate-800">当前模型规格</h2>
            <dl class="space-y-2.5 text-xs">
              <div class="flex items-start justify-between gap-4">
                <dt class="text-slate-400 shrink-0">支持语种</dt>
                <dd class="text-slate-700 text-right">
                  {{
                    transcriptionModel === 'local/whisper-tiny'
                      ? '中 / 英 / 99+ 语言'
                      : transcriptionModel === 'FunAudioLLM/SenseVoiceSmall'
                        ? '中 / 英 / 粤 / 日 / 韩'
                        : '普通话 / 英文 / 60+ 方言'
                  }}
                </dd>
              </div>
              <div class="flex items-start justify-between gap-4">
                <dt class="text-slate-400 shrink-0">核心能力</dt>
                <dd class="text-slate-700 text-right">
                  {{
                    transcriptionModel === 'local/whisper-tiny'
                      ? '纯浏览器本地推理 · 数据不上传'
                      : transcriptionModel === 'FunAudioLLM/SenseVoiceSmall'
                        ? '多情感与声学事件识别'
                        : '抗噪混合方言稳健转写'
                  }}
                </dd>
              </div>
              <div class="flex items-start justify-between gap-4">
                <dt class="text-slate-400 shrink-0">{{ transcriptionModel === 'local/whisper-tiny' ? '运行方式' : '典型延迟' }}</dt>
                <dd class="font-mono text-slate-700 text-right">
                  {{
                    transcriptionModel === 'local/whisper-tiny'
                      ? '首次下载 ~40MB · 离线缓存'
                      : transcriptionModel === 'FunAudioLLM/SenseVoiceSmall'
                        ? '~70ms 级响应'
                        : '工业级长语音'
                  }}
                </dd>
              </div>
            </dl>
          </section>
        </template>

      </aside>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useApiStore } from '@/stores/api';
import { aiGateway } from '@/core/ai/gateway';
import { copyToClipboard } from '@/utils/clipboard';
import { transcribeAudioLocal } from '@/services/hfLocalAi';
import AnimateIcon from '@/components/ui/AnimateIcon.vue';
import ParticleAgent from '@/components/ui/ParticleAgent.vue';
import type { ParticleAgentState } from '@/utils/particleAgentEngine';

const route = useRoute();
const apiStore = useApiStore();
const activeTab = ref<'speech' | 'transcription'>('speech');
const hoveredTab = ref<'speech' | 'transcription' | null>(null);

onMounted(() => {
  if (typeof route.query.text === 'string' && route.query.text.trim()) {
    activeTab.value = 'speech';
    speechText.value = route.query.text.trim();
  }
  if (!apiStore.mediaApiKey.trim()) {
    transcriptionModel.value = 'local/whisper-tiny';
  }
});

const audioAgentStatus = computed<{ state: ParticleAgentState; label: string } | null>(() => {
  if (isRecording.value) return { state: 'voice', label: '实时拾音' };
  if (transcriptionLoading.value) return { state: 'reading', label: '正在转写' };
  if (speechLoading.value) return { state: 'thinking', label: '语音合成中' };
  if (ttsIsPlaying.value) return { state: 'speaking', label: '正在播报' };
  return null;
});

// TTS State
const speechText = ref('欢迎使用 MagicForge 智能语音工作站，这里融合了深度推理与超拟人声音合成。');
const speechModel = ref('FunAudioLLM/CosyVoice2-0.5B');
const voice = ref('alex');
const speed = ref(1.0);
const speechLoading = ref(false);
const speechUrl = ref('');
const speechError = ref('');

// Custom Studio Audio Player State
const ttsAudioRef = ref<HTMLAudioElement | null>(null);
const ttsIsPlaying = ref(false);
const ttsCurrentTime = ref(0);
const ttsDuration = ref(0);

// 48 根静态演播室声波包络（用于点击波形跳转进度）
const ttsWaveformHeights = Array.from({ length: 48 }, (_, i) => {
  const wave = Math.abs(Math.sin(i * 0.42) * 0.65 + Math.cos(i * 0.95) * 0.35);
  return Math.round(6 + wave * 20);
});

const ttsProgressRatio = computed(() => {
  if (!ttsDuration.value || ttsDuration.value <= 0) return 0;
  return Math.min(1, Math.max(0, ttsCurrentTime.value / ttsDuration.value));
});

const toggleTtsPlay = () => {
  const audio = ttsAudioRef.value;
  if (!audio) return;
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
};

const seekTtsWaveform = (event: MouseEvent) => {
  const audio = ttsAudioRef.value;
  const target = event.currentTarget as HTMLElement | null;
  if (!audio || !target || !ttsDuration.value) return;
  const rect = target.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  audio.currentTime = ratio * ttsDuration.value;
  ttsCurrentTime.value = audio.currentTime;
};

const onTtsTimeUpdate = () => {
  if (ttsAudioRef.value) {
    ttsCurrentTime.value = ttsAudioRef.value.currentTime;
  }
};

const onTtsLoadedMetadata = () => {
  if (ttsAudioRef.value && Number.isFinite(ttsAudioRef.value.duration)) {
    ttsDuration.value = ttsAudioRef.value.duration;
  }
};

const onTtsEnded = () => {
  ttsIsPlaying.value = false;
  ttsCurrentTime.value = 0;
};

const formatAudioTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// ASR State
const asrInputMode = ref<'record' | 'upload'>('record');
const fileInputRef = ref<HTMLInputElement | null>(null);
const audioFile = ref<File | null>(null);
const isDragging = ref(false);
const transcriptionModel = ref('FunAudioLLM/SenseVoiceSmall');
const transcriptionLoading = ref(false);
const localAsrStatus = ref('');
const transcription = ref('');
const copied = ref(false);

// Real-time Recording State
const isRecording = ref(false);
const isPaused = ref(false);
const recordSeconds = ref(0);
const recordedAudioUrl = ref('');
const autoTranscribeAfterRecord = ref(true);
const visualizerBars = ref<number[]>(new Array(32).fill(8));

let mediaStream: MediaStream | null = null;
let mediaRecorder: MediaRecorder | null = null;
let audioChunks: Blob[] = [];
let recordInterval: ReturnType<typeof setInterval> | null = null;
let audioCtx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let animFrameId: number | null = null;
let selectedMimeType = 'audio/webm';
let isRecordingCancelled = false;

const formattedRecordTime = computed(() => {
  const m = Math.floor(recordSeconds.value / 60);
  const s = recordSeconds.value % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
});

// TTS Model Options
const ttsModelOptions = [
  {
    id: 'FunAudioLLM/CosyVoice2-0.5B',
    name: 'CosyVoice2 (0.5B)',
    shortName: 'CosyVoice2',
    badge: '超拟人',
    desc: '多风格多情感高拟真语音合成，语调自然流畅',
    free: false,
  },
  {
    id: 'fnlp/MOSS-TTSD-v0.5',
    name: 'MOSS-TTSD (2.05B)',
    shortName: 'MOSS-TTSD',
    badge: '双人对话',
    desc: '双语口语对话语音大模型，兼具真实口语表现力',
    free: false,
  },
];

// Voice Preset Personas
const voicePresets = [
  { id: 'alex', name: '沉稳青年 (Alex)', shortName: '沉稳青年', enName: 'Alex', avatar: 'A', gender: '男', desc: '科技解说 · 沉着清晰' },
  { id: 'bella', name: '温柔女声 (Bella)', shortName: '温柔女声', enName: 'Bella', avatar: 'B', gender: '女', desc: '情感故事 · 治愈甜美' },
  { id: 'benjamin', name: '磁性大叔 (Benjamin)', shortName: '磁性大叔', enName: 'Benjamin', avatar: 'B', gender: '男', desc: '纪录片 · 浑厚低沉' },
  { id: 'claire', name: '干练知性 (Claire)', shortName: '干练知性', enName: 'Claire', avatar: 'C', gender: '女', desc: '新闻播报 · 职场助理' },
  { id: 'david', name: '活力阳光 (David)', shortName: '活力阳光', enName: 'David', avatar: 'D', gender: '男', desc: '短视频 · 热情灵动' },
  { id: 'diana', name: '高冷优雅 (Diana)', shortName: '高冷优雅', enName: 'Diana', avatar: 'D', gender: '女', desc: '旁白解说 · 优雅清冷' },
];

const speedQuickOptions = [0.75, 1.0, 1.25, 1.5];

// ASR Model Options
const asrModelOptions = [
  {
    id: 'FunAudioLLM/SenseVoiceSmall',
    name: 'SenseVoice Small',
    badge: '免费 · 低延迟',
    desc: '支持中/英/粤/日/韩，兼具情感与声音事件精准识别',
    free: true,
  },
  {
    id: 'TeleAI/TeleSpeechASR',
    name: 'TeleSpeech ASR',
    badge: '多方言抗噪',
    desc: '支持中英文及 60+ 方言自由混说，嘈杂环境抗噪识别',
    free: false,
  },
  {
    id: 'local/whisper-tiny',
    name: 'Whisper Tiny (浏览器离线)',
    badge: '完全离线 · 免 Key',
    desc: 'Hugging Face 开源模型，首次加载 ~40MB 后本地缓存，断网无 Key 也能转写',
    free: true,
  },
];

const shortSpeechModelName = computed(() => {
  const m = ttsModelOptions.find(opt => opt.id === speechModel.value);
  return m ? m.shortName : speechModel.value;
});

const selectedAsrModelName = computed(() => {
  const m = asrModelOptions.find(opt => opt.id === transcriptionModel.value);
  return m ? m.name : transcriptionModel.value;
});

const speechPresets = [
  { label: '欢迎致辞', text: '欢迎使用 MagicForge 智能工坊，探索思维链推理与多模态创作的无限可能。' },
  { label: '科技解说', text: '大语言模型正在重构软件工程，从流式交互到智能体协作，代码正在赋予机器思考的能力。' },
  { label: '情感独白', text: '雨滴落在窗台，那些关于未来的代码与梦想，在夜色中渐渐清晰。' },
];

const currentVoiceMeta = computed(() => {
  return voicePresets.find(v => v.id === voice.value);
});

// Recording Methods
const updateVisualizer = () => {
  if (!analyser || isPaused.value) {
    if (isRecording.value) {
      animFrameId = requestAnimationFrame(updateVisualizer);
    }
    return;
  }

  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(dataArray);

  const barCount = 32;
  const step = Math.floor(dataArray.length / barCount) || 1;
  const newBars: number[] = [];

  for (let i = 0; i < barCount; i++) {
    let sum = 0;
    const count = Math.min(step, dataArray.length - i * step);
    for (let j = 0; j < count; j++) {
      sum += dataArray[i * step + j];
    }
    const avg = count > 0 ? sum / count : 0;
    const height = Math.round(6 + (avg / 255) * 44);
    newBars.push(height);
  }

  visualizerBars.value = newBars;
  animFrameId = requestAnimationFrame(updateVisualizer);
};

const cleanupAudioStream = () => {
  if (recordInterval) {
    clearInterval(recordInterval);
    recordInterval = null;
  }
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
  if (audioCtx && audioCtx.state !== 'closed') {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
  analyser = null;
};

const startRecording = async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    ElMessage.error('当前浏览器不支持录音功能，请使用现代浏览器并确保在 HTTPS 或本地环境下运行');
    return;
  }

  try {
    isRecordingCancelled = false;
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      selectedMimeType = 'audio/webm;codecs=opus';
    } else if (MediaRecorder.isTypeSupported('audio/webm')) {
      selectedMimeType = 'audio/webm';
    } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
      selectedMimeType = 'audio/mp4';
    } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
      selectedMimeType = 'audio/ogg;codecs=opus';
    } else {
      selectedMimeType = '';
    }

    mediaRecorder = selectedMimeType ? new MediaRecorder(mediaStream, { mimeType: selectedMimeType }) : new MediaRecorder(mediaStream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      if (isRecordingCancelled) {
        audioChunks = [];
        return;
      }
      const type = selectedMimeType || 'audio/webm';
      const audioBlob = new Blob(audioChunks, { type });
      const extension = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';
      const file = new File([audioBlob], `recording_${Date.now()}.${extension}`, { type });

      audioFile.value = file;
      if (recordedAudioUrl.value) {
        URL.revokeObjectURL(recordedAudioUrl.value);
      }
      recordedAudioUrl.value = URL.createObjectURL(audioBlob);

      if (autoTranscribeAfterRecord.value) {
        transcribe();
      }
    };

    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      const source = audioCtx.createMediaStreamSource(mediaStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
    }

    mediaRecorder.start(100);
    isRecording.value = true;
    isPaused.value = false;
    recordSeconds.value = 0;

    recordInterval = setInterval(() => {
      if (!isPaused.value) {
        recordSeconds.value++;
      }
    }, 1000);

    updateVisualizer();
  } catch (err) {
    console.error('麦克风录音初始化失败:', err);
    ElMessage.error('无法访问麦克风，请检查浏览器权限设置');
  }
};

const togglePauseRecording = () => {
  if (!mediaRecorder || !isRecording.value) return;
  if (isPaused.value) {
    mediaRecorder.resume();
    isPaused.value = false;
  } else {
    mediaRecorder.pause();
    isPaused.value = true;
  }
};

const stopRecording = () => {
  if (mediaRecorder && isRecording.value) {
    mediaRecorder.stop();
    isRecording.value = false;
    isPaused.value = false;
    cleanupAudioStream();
  }
};

const cancelRecording = () => {
  if (mediaRecorder && isRecording.value) {
    isRecordingCancelled = true;
    mediaRecorder.stop();
    isRecording.value = false;
    isPaused.value = false;
    cleanupAudioStream();
    audioChunks = [];
    if (recordedAudioUrl.value) {
      URL.revokeObjectURL(recordedAudioUrl.value);
      recordedAudioUrl.value = '';
    }
    audioFile.value = null;
  }
};

const resetRecording = () => {
  if (recordedAudioUrl.value) {
    URL.revokeObjectURL(recordedAudioUrl.value);
    recordedAudioUrl.value = '';
  }
  audioFile.value = null;
  transcription.value = '';
  recordSeconds.value = 0;
};

// File Input Handlers
const triggerFileInput = () => {
  fileInputRef.value?.click();
};

const validateAndSetAudioFile = (file: File) => {
  const isAudioMime = file.type.startsWith('audio/');
  const isAudioExt = /\.(mp3|wav|m4a|ogg|aac|webm|flac)$/i.test(file.name);
  if (!isAudioMime && !isAudioExt) {
    ElMessage.warning('请上传有效的音频文件 (MP3, WAV, M4A, OGG, AAC)');
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    ElMessage.warning('音频文件大小不能超过 50MB');
    return;
  }
  audioFile.value = file;
};

const handleFileInputChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files[0]) {
    validateAndSetAudioFile(target.files[0]);
  }
};

const handleFileDrop = (event: DragEvent) => {
  isDragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    validateAndSetAudioFile(file);
  }
};

const clearAudio = () => {
  audioFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

const generateSpeech = async () => {
  if (!speechText.value.trim()) {
    ElMessage.warning('请输入需要合成的文本内容');
    return;
  }
  if (!apiStore.mediaApiKey.trim()) {
    ElMessage.warning('请先配置图像/语音媒体厂商 API Key');
    apiStore.openSettingsModal('cloud');
    return;
  }

  speechLoading.value = true;
  speechError.value = '';
  ttsIsPlaying.value = false;
  ttsCurrentTime.value = 0;
  ttsDuration.value = 0;

  if (speechUrl.value) {
    URL.revokeObjectURL(speechUrl.value);
    speechUrl.value = '';
  }

  try {
    const audioBlob = await aiGateway.createSpeech(
      {
        model: speechModel.value,
        input: speechText.value.trim(),
        voice: voice.value,
        response_format: 'mp3',
        speed: speed.value,
      },
      {
        apiUrl: apiStore.mediaApiUrl,
        apiKey: apiStore.mediaApiKey,
      },
    );

    speechUrl.value = URL.createObjectURL(audioBlob);
    ElMessage.success('语音合成成功');

    await nextTick();
    ttsAudioRef.value?.play().catch(() => {});
  } catch (err: any) {
    console.error('语音合成失败:', err);
    speechError.value = err.message || '语音合成失败，请检查 API Key 或模型配额';
    ElMessage.error(speechError.value);
  } finally {
    speechLoading.value = false;
  }
};

const transcribe = async () => {
  if (!audioFile.value) {
    ElMessage.warning('请先录制语音或上传音频文件');
    return;
  }

  const useLocalWhisper = transcriptionModel.value === 'local/whisper-tiny';
  if (!useLocalWhisper && !apiStore.mediaApiKey.trim()) {
    ElMessage.warning('云端转写需配置 API Key，已自动建议切换「Whisper Tiny (浏览器离线)」');
    apiStore.openSettingsModal('cloud');
    return;
  }

  transcriptionLoading.value = true;
  localAsrStatus.value = '';
  transcription.value = '';

  try {
    if (useLocalWhisper) {
      localAsrStatus.value = '正在准备本地 Whisper 模型…';
      const result = await transcribeAudioLocal(audioFile.value, {
        language: 'chinese',
        onProgress: (p) => {
          localAsrStatus.value = p.message;
        },
      });
      transcription.value = result.text;
      ElMessage.success('浏览器离线转写完成');
    } else {
      const result = await aiGateway.transcribeAudio(
        audioFile.value,
        transcriptionModel.value,
        {
          apiUrl: apiStore.mediaApiUrl,
          apiKey: apiStore.mediaApiKey,
        },
      );
      transcription.value = result.text;
      ElMessage.success('音频转写完成');
    }
  } catch (err: any) {
    console.error('音频转写失败:', err);
    ElMessage.error(err.message || '音频转写失败，请检查文件格式或网络');
  } finally {
    transcriptionLoading.value = false;
    localAsrStatus.value = '';
  }
};

const copyTranscription = async () => {
  if (!transcription.value) return;
  const ok = await copyToClipboard(transcription.value);
  if (ok) {
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 1800);
  } else {
    ElMessage.error('复制失败，请手动选择复制');
  }
};

const sendToTts = () => {
  if (!transcription.value) return;
  speechText.value = transcription.value;
  activeTab.value = 'speech';
};

onUnmounted(() => {
  isRecordingCancelled = true;
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    try {
      mediaRecorder.stop();
    } catch {
      // Ignore teardown errors
    }
  }
  if (speechUrl.value) {
    URL.revokeObjectURL(speechUrl.value);
  }
  if (recordedAudioUrl.value) {
    URL.revokeObjectURL(recordedAudioUrl.value);
  }
  cleanupAudioStream();
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.studio-slider {
  -webkit-appearance: none;
  appearance: none;
  height: 5px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    #2563eb 0%,
    #2563eb var(--slider-pct, 33.3%),
    #e2e8f0 var(--slider-pct, 33.3%),
    #e2e8f0 100%
  );
  outline: none;
}

.studio-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: #2563eb;
  border: 2.5px solid #ffffff;
  box-shadow: 0 1px 4px rgba(37, 99, 235, 0.38);
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.studio-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
  box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.14);
}

.studio-slider::-moz-range-thumb {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: #2563eb;
  border: 2.5px solid #ffffff;
  box-shadow: 0 1px 4px rgba(37, 99, 235, 0.38);
  cursor: pointer;
}
</style>
