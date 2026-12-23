<template>
  <div
    class="h-screen w-full relative font-sans selection:bg-blue-500/20 selection:text-blue-900 flex flex-col overflow-hidden"
    :class="isHomeRoute ? 'bg-[#f8fafc]' : 'bg-white'"
  >

    <header
      class="fixed top-0 left-0 right-0 z-50 h-16 pointer-events-none"
      @click="closeMenus"
    >
      <!-- 滚动/打开菜单时平滑淡入白底（不加 backdrop-blur，避免成为 backdrop root 导致子级 LiquidGlass 变暗） -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 transition-all duration-300 ease-out"
        :class="headerBackdropClass"
      />
      
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div class="flex justify-between items-center h-full">
          
          <!-- 左侧：纯净无边框品牌 Logo（不套玻璃泡，保持品牌识别锐利） -->
          <router-link to="/" class="flex items-center cursor-pointer shrink-0 select-none pointer-events-auto" aria-label="MagicForge 首页">
            <img
              src="@/assets/magicforge-logo.png"
              alt="MagicForge 多模态 AI 工作台"
              class="h-8 sm:h-9 w-auto object-contain"
            />
          </router-link>

          <!-- 中间：桌面端光学液态玻璃胶囊导航（顶栏透明时启用零磨砂双白边折射，滚至白底时无缝退场无双层边框） -->
          <LiquidGlass
            as="nav"
            aria-label="主导航"
            variant="clear"
            :disabled="headerHasWhiteBg"
            :blur="0"
            :refraction-scale="1.45"
            shimmer
            overflow-visible
            class="hidden md:flex ml-6 lg:ml-8 mr-auto rounded-full pointer-events-auto"
            content-class="flex items-center gap-0.5 p-1"
          >
            <router-link
              v-for="item in directNavItems"
              :key="item.path"
              :to="item.path"
              :aria-current="route.path === item.path ? 'page' : undefined"
              class="nav-pill-tab"
              :class="route.path === item.path
                ? (headerHasWhiteBg ? 'nav-pill-active-flat' : 'nav-pill-active')
                : 'nav-pill-idle'"
            >
              <span>{{ item.name }}</span>
            </router-link>

            <!-- 互动体验轻量下拉 -->
            <div
              class="relative flex items-center"
              @mouseenter="openExperienceMenu"
              @mouseleave="scheduleCloseExperienceMenu"
            >
              <button
                type="button"
                :aria-expanded="experienceMenuOpen"
                aria-haspopup="true"
                @click.stop="toggleExperienceMenu"
                class="nav-pill-tab gap-1 cursor-pointer"
                :class="isExperienceActive
                  ? (headerHasWhiteBg ? 'nav-pill-active-flat' : 'nav-pill-active')
                  : 'nav-pill-idle'"
              >
                <span>实验室</span>
                <svg
                  class="w-3.5 h-3.5 transition-transform duration-200 text-slate-400"
                  :class="{ 'rotate-180 text-slate-700': experienceMenuOpen, 'text-blue-500': isExperienceActive }"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>

              <Transition
                enter-active-class="transition duration-150 ease-out"
                enter-from-class="opacity-0 -translate-y-1"
                enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-100 ease-in"
                leave-from-class="opacity-100 translate-y-0"
                leave-to-class="opacity-0 -translate-y-1"
              >
                <div
                  v-if="experienceMenuOpen"
                  class="absolute left-0 top-full pt-2.5 z-50"
                  @click.stop
                >
                  <div class="w-44 rounded-2xl border border-slate-200/80 bg-white/98 py-1.5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)]">
                    <router-link
                      v-for="item in experienceItems"
                      :key="item.path"
                      :to="item.path"
                      class="flex items-center gap-2.5 mx-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors"
                      :class="route.path === item.path ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80'"
                      @click="closeMenus"
                    >
                      <component
                        :is="item.icon"
                        class="w-4 h-4 shrink-0"
                        :class="route.path === item.path ? 'text-blue-600' : 'text-slate-400'"
                      />
                      <span>{{ item.name }}</span>
                    </router-link>
                  </div>
                </div>
              </Transition>
            </div>

            <!-- 提示词 -->
            <router-link
              to="/prompt-library"
              :aria-current="route.path === '/prompt-library' ? 'page' : undefined"
              class="nav-pill-tab"
              :class="route.path === '/prompt-library'
                ? (headerHasWhiteBg ? 'nav-pill-active-flat' : 'nav-pill-active')
                : 'nav-pill-idle'"
            >
              <span>提示词</span>
            </router-link>
          </LiquidGlass>

          <!-- 右侧：清爽无框内联动作区（帮助中心 + API 设置图标） -->
          <div class="hidden sm:flex items-center gap-1 ml-4 relative pointer-events-auto">
            <router-link
              to="/docs"
              :aria-current="route.path === '/docs' ? 'page' : undefined"
              class="nav-pill-tab gap-1.5"
              :class="route.path === '/docs'
                ? (headerHasWhiteBg ? 'nav-pill-active-flat' : 'nav-pill-active')
                : 'nav-pill-idle'"
              title="帮助中心与开发文档"
            >
              <svg class="w-4 h-4 shrink-0" :class="route.path === '/docs' ? 'text-blue-600' : 'text-slate-500'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>帮助中心</span>
            </router-link>

            <button
              type="button"
              class="relative w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-900/[0.045] transition-colors cursor-pointer"
              :title="apiStore.apiKey ? 'API 凭证已就绪（点击修改）' : 'API 设置'"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
              @click.stop="apiStore.openSettingsModal()"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-400'"
                aria-hidden="true"
              />
            </button>

            <!-- GitHub 账号登录与云端同步（API Key 始终仅留本地） -->
            <div v-if="authStore.isAuthenticated" class="relative ml-1.5" @click.stop>
              <button
                type="button"
                @click="accountMenuOpen = !accountMenuOpen"
                class="relative w-8 h-8 rounded-full p-0 ring-1 ring-slate-200/90 hover:ring-slate-300 bg-white transition-all cursor-pointer flex items-center justify-center"
                :title="`${authStore.displayName}（点击管理云同步）`"
                aria-label="打开账号与云同步菜单"
              >
                <img
                  v-if="authStore.avatarUrl && !avatarLoadError"
                  :src="authStore.avatarUrl"
                  :alt="authStore.displayName"
                  class="w-full h-full rounded-full object-cover"
                  @error="avatarLoadError = true"
                />
                <span
                  v-else
                  class="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[12px] font-semibold flex items-center justify-center select-none"
                >
                  {{ authStore.displayName.slice(0, 1).toUpperCase() }}
                </span>
                <span
                  class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white"
                  :class="authStore.isSyncing ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500'"
                  :title="authStore.isSyncing ? '正在同步' : '已连接云同步'"
                />
              </button>

              <Transition
                enter-active-class="transition duration-150 ease-out"
                enter-from-class="opacity-0 -translate-y-1 scale-95"
                enter-to-class="opacity-100 translate-y-0 scale-100"
                leave-active-class="transition duration-100 ease-in"
                leave-from-class="opacity-100 translate-y-0 scale-100"
                leave-to-class="opacity-0 -translate-y-1 scale-95"
              >
                <div
                  v-if="accountMenuOpen"
                  class="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-slate-200/85 bg-white shadow-[0_18px_42px_-12px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.06)] p-1.5 z-50"
                >
                  <!-- User Header -->
                  <div class="flex items-center gap-2.5 px-2.5 py-2.5">
                    <div class="w-9 h-9 rounded-full ring-1 ring-slate-200/80 shrink-0 overflow-hidden bg-slate-100 flex items-center justify-center">
                      <img
                        v-if="authStore.avatarUrl && !avatarLoadError"
                        :src="authStore.avatarUrl"
                        :alt="authStore.displayName"
                        class="w-full h-full object-cover"
                        @error="avatarLoadError = true"
                      />
                      <span
                        v-else
                        class="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[13px] font-semibold flex items-center justify-center select-none"
                      >
                        {{ authStore.displayName.slice(0, 1).toUpperCase() }}
                      </span>
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="text-[13.5px] font-semibold text-slate-900 truncate leading-tight">
                        {{ authStore.displayName }}
                      </div>
                      <div class="text-[11.5px] text-slate-400 truncate mt-0.5">
                        {{ authStore.user?.email || 'GitHub 账号' }}
                      </div>
                    </div>
                  </div>

                  <!-- Compact Sync Status Pill -->
                  <div class="mx-1.5 mb-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100/90 flex items-center justify-between gap-2 text-[11px]">
                    <span class="inline-flex items-center gap-1.5 text-slate-600 font-medium min-w-0">
                      <span
                        class="w-1.5 h-1.5 rounded-full shrink-0"
                        :class="authStore.isSyncing ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500'"
                      />
                      <span class="truncate">{{ authStore.isSyncing ? '正在同步…' : '已云端同步' }}</span>
                    </span>
                    <span class="text-slate-400 shrink-0">Key 仅留本地</span>
                  </div>

                  <!-- Action Rows -->
                  <div class="flex flex-col gap-0.5">
                    <button
                      type="button"
                      :disabled="authStore.isSyncing"
                      @click="authStore.syncNow(false); accountMenuOpen = false"
                      class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[12.5px] font-medium text-slate-700 hover:bg-slate-100/90 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <span class="inline-flex items-center gap-2 min-w-0">
                        <svg
                          class="w-3.5 h-3.5 text-slate-400 shrink-0"
                          :class="authStore.isSyncing ? 'animate-spin' : ''"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                          <path d="M3 3v5h5" />
                          <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                          <path d="M16 16h5v5" />
                        </svg>
                        <span>立即双向同步</span>
                      </span>
                      <span v-if="lastSyncTimeLabel" class="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {{ lastSyncTimeLabel }}
                      </span>
                    </button>

                    <button
                      type="button"
                      @click="apiStore.openSettingsModal(); accountMenuOpen = false"
                      class="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-[12.5px] font-medium text-slate-700 hover:bg-slate-100/90 transition-colors cursor-pointer"
                    >
                      <svg
                        class="w-3.5 h-3.5 text-slate-400 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                      </svg>
                      <span>API 与模型设置</span>
                    </button>

                    <div class="mx-1.5 my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      @click="authStore.signOut(); accountMenuOpen = false"
                      class="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-[12.5px] font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50/75 transition-colors cursor-pointer"
                    >
                      <svg
                        class="w-3.5 h-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>退出登录</span>
                    </button>
                  </div>
                </div>
              </Transition>
            </div>
            <button
              v-else
              type="button"
              :disabled="authStore.isLoading"
              @click.stop="authStore.signInWithGitHub()"
              class="ml-1 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              title="使用 GitHub 登录以同步对话、画布与资产（API Key 仅留本地）"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
              <span>登录</span>
            </button>
          </div>

          <!-- 移动端右上角：透明顶栏时使用零磨砂纯白双边 LiquidGlass 圆钮，白底状态无缝切换扁平圆钮 -->
          <div class="md:hidden flex items-center gap-2 pointer-events-auto">
            <LiquidGlass
              as="button"
              type="button"
              variant="clear"
              :disabled="headerHasWhiteBg"
              :blur="0"
              :refraction-scale="1.45"
              shimmer
              class="sm:hidden w-10 h-10 rounded-full cursor-pointer select-none transition-colors"
              :class="headerHasWhiteBg ? 'bg-slate-100/75 hover:bg-slate-100 border border-slate-200/70' : ''"
              content-class="relative w-full h-full flex items-center justify-center text-slate-700 hover:text-slate-950"
              :aria-label="apiStore.apiKey ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
              @click.stop="apiStore.openSettingsModal()"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
              <span
                class="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
                :class="apiStore.apiKey ? 'bg-emerald-500' : 'bg-slate-400'"
                aria-hidden="true"
              />
            </LiquidGlass>
            <LiquidGlass
              as="button"
              type="button"
              variant="clear"
              :disabled="headerHasWhiteBg"
              :blur="0"
              :refraction-scale="1.45"
              shimmer
              :aria-expanded="mobileMenuOpen"
              aria-controls="mobile-navigation"
              :aria-label="showMobileTabBar ? (mobileMenuOpen ? '关闭更多菜单' : '打开更多菜单') : (mobileMenuOpen ? '关闭导航菜单' : '打开导航菜单')"
              class="w-11 h-11 rounded-full cursor-pointer transition-colors"
              :class="headerHasWhiteBg ? 'bg-slate-100/75 hover:bg-slate-100 border border-slate-200/70' : ''"
              content-class="w-full h-full flex items-center justify-center"
              @click="mobileMenuOpen = !mobileMenuOpen"
            >
              <!-- 底部 Tab 栏可见时使用“更多 (⋯)”图标，避免暗示重复的全站菜单 -->
              <div v-if="showMobileTabBar" class="flex justify-center items-center w-5 h-5 relative text-slate-800">
                <svg
                  class="w-[18px] h-[18px] transition-all duration-200 absolute"
                  :class="mobileMenuOpen ? 'opacity-0 scale-75 rotate-45' : 'opacity-100 scale-100 rotate-0'"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="5.5" cy="12" r="1.75" />
                  <circle cx="12" cy="12" r="1.75" />
                  <circle cx="18.5" cy="12" r="1.75" />
                </svg>
                <svg
                  class="w-[18px] h-[18px] transition-all duration-200 absolute"
                  :class="mobileMenuOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-75 -rotate-45'"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </div>
              <!-- 工作台/画布等隐藏底栏的路由保留汉堡菜单图标 -->
              <div v-else class="flex flex-col justify-center items-center gap-[5px] w-5 h-5 relative">
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'rotate-45' : '-translate-y-[5.5px]'"></span>
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? 'opacity-0' : 'opacity-100'"></span>
                <span class="w-4.5 h-[1.5px] bg-slate-800 rounded-full transition-all duration-300 absolute" :class="mobileMenuOpen ? '-rotate-45' : 'translate-y-[5.5px]'"></span>
              </div>
            </LiquidGlass>
          </div>
        </div>
      </div>
    </header>

    <!-- 移动端右上角悬浮玻璃 Popover 菜单（Apple iOS 气泡风，不把顶栏染白、不遮挡底栏） -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="mobileMenuOpen"
          class="md:hidden fixed inset-0 z-[55] bg-slate-950/[0.04]"
          @click="mobileMenuOpen = false"
        />
      </Transition>
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 scale-95 -translate-y-1.5"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-95 -translate-y-1.5"
      >
        <LiquidGlass
          v-if="mobileMenuOpen"
          id="mobile-navigation"
          as="nav"
          position="fixed"
          variant="clear"
          :radius="22"
          :blur="0"
          :refraction-scale="1.35"
          shimmer
          aria-label="移动端扩展导航"
          class="md:hidden top-[68px] right-4 z-[60] w-[240px] max-h-[calc(100dvh-6rem)] origin-top-right shadow-[0_22px_50px_-14px_rgba(15,23,42,0.20),0_4px_14px_-4px_rgba(15,23,42,0.06)]"
          content-class="w-full max-h-[calc(100dvh-6rem)] overflow-y-auto p-2 bg-white/92 rounded-[22px] flex flex-col gap-0.5"
        >
          <!-- 仅在隐藏底部 Tab 栏的全屏互动实验路由（/game、/scenario）展示返回工作台列表 -->
          <template v-if="!showMobileTabBar">
            <div class="px-2.5 pt-1.5 pb-1 text-[10.5px] font-medium tracking-wide text-slate-500">返回工作台</div>
            <router-link
              v-for="item in mobileWorkspaceItems"
              :key="item.path"
              :to="item.path"
              @click="mobileMenuOpen = false"
              class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors"
              :class="$route.path === item.path ? 'bg-blue-50/90 text-blue-600' : 'text-slate-800 hover:bg-slate-900/[0.045]'"
              :aria-current="$route.path === item.path ? 'page' : undefined"
            >
              <span
                class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                :class="$route.path === item.path ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900/[0.055] text-slate-700'"
              >
                <component :is="item.icon" class="w-3.5 h-3.5" />
              </span>
              <span class="text-[13px] font-medium leading-tight">{{ item.name }}</span>
            </router-link>
            <div class="mx-2 my-1.5 border-t border-slate-900/[0.08]" />
          </template>

          <div class="px-2.5 pt-1.5 pb-1 text-[10.5px] font-medium tracking-wide text-slate-500">工具与文档</div>
          <router-link
            v-for="item in mobileSecondaryItems"
            :key="item.path"
            :to="item.path"
            @click="mobileMenuOpen = false"
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors"
            :class="$route.path === item.path ? 'bg-blue-50/90 text-blue-600' : 'text-slate-800 hover:bg-slate-900/[0.045]'"
            :aria-current="$route.path === item.path ? 'page' : undefined"
          >
            <span
              class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
              :class="$route.path === item.path ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900/[0.055] text-slate-700'"
            >
              <component :is="item.icon" class="w-3.5 h-3.5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-[13px] font-medium leading-tight truncate">{{ item.name }}</div>
              <div class="text-[10.5px] text-slate-500 leading-tight mt-0.5 truncate">{{ item.description }}</div>
            </div>
          </router-link>

          <div class="mx-2 my-1.5 border-t border-slate-900/[0.08]" />

          <div class="px-2.5 pt-0.5 pb-1 text-[10.5px] font-medium tracking-wide text-slate-500">实验室</div>
          <router-link
            v-for="item in experienceItems"
            :key="item.path"
            :to="item.path"
            @click="mobileMenuOpen = false"
            class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors"
            :class="$route.path === item.path ? 'bg-blue-50/90 text-blue-600' : 'text-slate-800 hover:bg-slate-900/[0.045]'"
            :aria-current="$route.path === item.path ? 'page' : undefined"
          >
            <span
              class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
              :class="$route.path === item.path ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900/[0.055] text-slate-700'"
            >
              <component :is="item.icon" class="w-3.5 h-3.5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-[13px] font-medium leading-tight truncate">{{ item.name }}</div>
              <div class="text-[10.5px] text-slate-500 leading-tight mt-0.5 truncate">{{ item.description }}</div>
            </div>
          </router-link>

          <div class="mx-2 my-1.5 border-t border-slate-900/[0.08]" />
          <div class="px-1.5 pb-1">
            <template v-if="authStore.isAuthenticated">
              <div class="flex items-center gap-2.5 px-2 py-2">
                <div class="w-7 h-7 rounded-full ring-1 ring-slate-200/80 overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center">
                  <img
                    v-if="authStore.avatarUrl && !avatarLoadError"
                    :src="authStore.avatarUrl"
                    :alt="authStore.displayName"
                    class="w-full h-full object-cover"
                    @error="avatarLoadError = true"
                  />
                  <span
                    v-else
                    class="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[11px] font-semibold flex items-center justify-center select-none"
                  >
                    {{ authStore.displayName.slice(0, 1).toUpperCase() }}
                  </span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-[12.5px] font-semibold text-slate-900 truncate">{{ authStore.displayName }}</div>
                  <div class="text-[10.5px] text-slate-500">已云端同步 · Key 仅留本地</div>
                </div>
              </div>
              <div class="flex gap-1.5 mt-0.5">
                <button
                  type="button"
                  :disabled="authStore.isSyncing"
                  @click="authStore.syncNow(false); mobileMenuOpen = false"
                  class="flex-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[11.5px] font-medium text-slate-700 cursor-pointer"
                >
                  立即同步
                </button>
                <button
                  type="button"
                  @click="authStore.signOut(); mobileMenuOpen = false"
                  class="flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 text-[11.5px] font-medium cursor-pointer"
                >
                  退出登录
                </button>
              </div>
            </template>
            <button
              v-else
              type="button"
              :disabled="authStore.isLoading"
              @click="authStore.signInWithGitHub(); mobileMenuOpen = false"
              class="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
              <span>GitHub 登录云同步</span>
            </button>
          </div>
        </LiquidGlass>
      </Transition>
    </Teleport>

    <main
      ref="mainRef"
      class="flex-1 w-full box-border relative z-10 overflow-auto flex flex-col min-h-0"
      :class="isHomeRoute ? '' : 'pt-16'"
      @scroll.passive="handleMainScroll"
    >
      <!-- 沉浸式应用页面（首页、聊天、画板、语音、游戏、列车、文档）采用 100% 视口无约束布局 -->
      <template v-if="isImmersiveRoute">
        <router-view v-slot="{ Component }">
          <component :is="Component" class="flex-1 min-h-0 w-full" />
        </router-view>
      </template>
      <!-- 标准文档/表单类页面采用居中版心布局 -->
      <div v-else class="max-w-[1600px] mx-auto w-full px-3 md:px-6 flex-1 flex flex-col min-h-0">
        <router-view v-slot="{ Component }">
          <component :is="Component" class="flex-1 min-h-0" />
        </router-view>
      </div>
    </main>

    <footer class="relative z-10 border-t border-slate-200/75 bg-white/75 backdrop-blur-md" v-if="!isImmersiveRoute">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/60 border border-zinc-100 shadow-2xs">
          <div class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </div>
          <span class="text-[11px] font-semibold text-zinc-600 tracking-wide">All systems operational</span>
        </div>
        <div class="flex items-center gap-4 text-xs text-zinc-500 font-medium">
          <span>MagicForge Engine 2.0</span>
          <span>•</span>
          <span class="font-mono">v2.4.0</span>
        </div>
      </div>
    </footer>

    <ApiConfigModal />

    <!-- 移动端底部悬浮液态玻璃 Tab 栏（Apple HIG 光学清透玻璃 + 流体变形滑动透镜 + 自适应极性） -->
    <Teleport to="body">
      <LiquidGlass
        v-if="showMobileTabBar"
        as="nav"
        position="fixed"
        :variant="mobileTabOverDark ? 'dark' : 'clear'"
        shimmer
        aria-label="移动端快捷导航"
        :blur="0"
        :refraction-scale="1.45"
        class="md:hidden left-1/2 -translate-x-1/2 bottom-[max(16px,env(safe-area-inset-bottom))] z-[45] w-[calc(100vw-32px)] max-w-[356px] rounded-full"
        content-class="relative p-1.5 grid grid-cols-5 gap-0.5 w-full"
      >
        <!-- 流体变形滑动玻璃透镜指示器 -->
        <span
          v-show="activeMobileTabIndex >= 0"
          aria-hidden="true"
          class="fluid-tab-droplet pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-full"
          :class="[
            mobileTabOverDark ? 'fluid-tab-droplet-dark' : 'fluid-tab-droplet-light',
            tabDropletMorphing ? 'fluid-tab-morph' : '',
          ]"
          :style="{
            width: 'calc((100% - 12px) / 5)',
            transform: `translateX(${Math.max(0, activeMobileTabIndex) * 100}%)`,
          }"
        />

        <router-link
          v-for="tab in mobileTabItems"
          :key="tab.path"
          :to="tab.path"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-full text-[10px] font-medium transition-colors duration-200 select-none active:scale-95"
          :class="$route.path === tab.path
            ? (mobileTabOverDark ? 'text-white font-semibold' : 'text-blue-600 font-semibold [text-shadow:0_0_10px_rgba(255,255,255,0.9)]')
            : (mobileTabOverDark
              ? 'text-white/78 hover:text-white'
              : 'text-slate-900 hover:text-slate-950 [text-shadow:0_0_10px_rgba(255,255,255,0.9)]')"
          :aria-current="$route.path === tab.path ? 'page' : undefined"
        >
          <component :is="tab.icon" class="w-[18px] h-[18px] shrink-0" />
          <span class="leading-none">{{ tab.shortName }}</span>
        </router-link>
      </LiquidGlass>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useApiStore } from '@/stores/api';
import { useAuthStore } from '@/stores/auth';
import ApiConfigModal from '@/components/common/ApiConfigModal.vue';
import LiquidGlass from '@/components/ui/LiquidGlass.vue';
import { 
  House, 
  ChatDotRound, 
  Picture, 
  Connection,
  Microphone, 
  MagicStick, 
  Film, 
  Document,
  Reading 
} from '@element-plus/icons-vue';

const route = useRoute();
const apiStore = useApiStore();
const authStore = useAuthStore();
const mainRef = ref<HTMLElement | null>(null);
const isScrolled = ref(false);
const mobileMenuOpen = ref(false);
const accountMenuOpen = ref(false);
const avatarLoadError = ref(false);
const experienceMenuOpen = ref(false);

watch(() => authStore.avatarUrl, () => {
  avatarLoadError.value = false;
});

const lastSyncTimeLabel = computed(() => {
  if (!authStore.lastSyncedAt) return '';
  const d = new Date(authStore.lastSyncedAt);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
});
const mobileTabOverDark = ref(false);
let closeGroupTimer: ReturnType<typeof setTimeout> | null = null;

const handleMainScroll = () => {
  isScrolled.value = (mainRef.value?.scrollTop ?? 0) > 20;
};

// Mobile bottom tab fluid droplet stretch state
const tabDropletMorphing = ref(false);
let tabMorphTimer: ReturnType<typeof setTimeout> | null = null;

const handleFooterOverlap = (event: Event) => {
  mobileTabOverDark.value = Boolean((event as CustomEvent<boolean>).detail);
};

const clearCloseTimer = () => {
  if (closeGroupTimer !== null) {
    clearTimeout(closeGroupTimer);
    closeGroupTimer = null;
  }
};

const openExperienceMenu = () => {
  clearCloseTimer();
  experienceMenuOpen.value = true;
};

const scheduleCloseExperienceMenu = () => {
  clearCloseTimer();
  closeGroupTimer = setTimeout(() => {
    experienceMenuOpen.value = false;
  }, 140);
};

const toggleExperienceMenu = () => {
  clearCloseTimer();
  experienceMenuOpen.value = !experienceMenuOpen.value;
};

const closeMenus = () => {
  clearCloseTimer();
  experienceMenuOpen.value = false;
  accountMenuOpen.value = false;
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closeMenus();
    mobileMenuOpen.value = false;
  }
};

onMounted(() => {
  void authStore.init();
  window.addEventListener('click', closeMenus);
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('mf:footer-overlap', handleFooterOverlap);
});

onUnmounted(() => {
  clearCloseTimer();
  if (tabMorphTimer !== null) clearTimeout(tabMorphTimer);
  window.removeEventListener('click', closeMenus);
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('mf:footer-overlap', handleFooterOverlap);
});

watch(
  () => route.path,
  () => {
    mobileMenuOpen.value = false;
    mobileTabOverDark.value = false;
    isScrolled.value = false;
    if (mainRef.value) mainRef.value.scrollTop = 0;
    closeMenus();
    if (activeMobileTabIndex.value >= 0) {
      tabDropletMorphing.value = true;
      if (tabMorphTimer !== null) clearTimeout(tabMorphTimer);
      tabMorphTimer = setTimeout(() => {
        tabDropletMorphing.value = false;
      }, 220);
    }
  },
  { flush: 'post' },
);

const isHomeRoute = computed(() => route.path === '/');

const headerHasWhiteBg = computed(() => {
  return !isHomeRoute.value || isScrolled.value;
});

const headerBackdropClass = computed(() => {
  if (headerHasWhiteBg.value) {
    return 'bg-white/95 border-b border-slate-200/75 opacity-100 pointer-events-auto';
  }
  return 'bg-transparent border-b border-transparent opacity-0';
});

const isImmersiveRoute = computed(() => {
  const immersivePaths = ['/', '/api-demo', '/ai-image', '/workflow', '/ai-audio', '/prompt-library', '/game', '/scenario', '/docs'];
  return immersivePaths.includes(route.path);
});

const showMobileTabBar = computed(() => {
  return !['/game', '/scenario'].includes(route.path);
});

const navItems = [
  { path: '/', name: '首页', description: '返回平台主视觉', icon: House },
  { path: '/api-demo', name: '智能对话', description: '多引擎流式推理', icon: ChatDotRound },
  { path: '/ai-image', name: '灵感画板', description: '多模型生图与画布', icon: Picture },
  { path: '/workflow', name: '工作流', description: '多模态 DAG 节点编排', icon: Connection },
  { path: '/ai-audio', name: '智能语音', description: '语音合成与转写', icon: Microphone },
  { path: '/game', name: '永恒之刃', description: 'AI 驱动赛博战术 RPG 推演', icon: MagicStick },
  { path: '/scenario', name: '第13号列车', description: '近地轨道无限流互动小说', icon: Film },
  { path: '/prompt-library', name: '提示词工程', description: '高阶 Prompt 模板精选库', icon: Document },
  { path: '/docs', name: '帮助中心', description: '开发文档与 API 接入参考', icon: Reading }
];

const directNavItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[4]];
const experienceItems = [navItems[5], navItems[6]];
const mobileWorkspaceItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[4]];
const mobileSecondaryItems = [navItems[7], navItems[8]];
const mobileTabItems = [
  { ...navItems[0], shortName: '首页' },
  { ...navItems[1], shortName: '对话' },
  { ...navItems[2], shortName: '画板' },
  { ...navItems[3], shortName: '工作流' },
  { ...navItems[4], shortName: '语音' },
];

const isExperienceActive = computed(() => {
  return experienceItems.some((item) => item.path === route.path);
});

const activeMobileTabIndex = computed(() => {
  return mobileTabItems.findIndex((item) => item.path === route.path);
});
</script>

<style scoped>
/* Clean, neutral, restrained desktop navigation pills (zero heavy drop shadow, zero blue wash) */
.nav-pill-tab {
  position: relative;
  display: inline-flex;
  height: 32px;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  border-radius: 9999px;
  padding-inline: 14px;
  font-size: 13.5px;
  letter-spacing: 0.005em;
  outline: none;
  user-select: none;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.nav-pill-idle {
  font-weight: 500;
  color: #475569;
  background-color: transparent;
  box-shadow: none;
}

.nav-pill-idle:hover {
  color: #0f172a;
  background-color: rgba(15, 23, 42, 0.045);
}

.nav-pill-active {
  font-weight: 600;
  color: #2563eb;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.28) 100%);
  box-shadow:
    0 4px 14px -4px rgba(15, 23, 42, 0.16),
    0 0 0 0.75px rgba(255, 255, 255, 0.85),
    inset 0 1px 0.75px rgba(255, 255, 255, 1);
}

.nav-pill-active-flat {
  font-weight: 600;
  color: #2563eb;
  background-color: rgba(239, 246, 255, 0.9);
  box-shadow: none;
}

.fluid-tab-droplet {
  transition: transform 0.48s cubic-bezier(0.32, 1.38, 0.52, 1);
  transform-origin: center;
}

.fluid-tab-droplet-light {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.56) 0%,
    rgba(255, 255, 255, 0.26) 100%
  );
  box-shadow:
    0 4px 14px -4px rgba(15, 23, 42, 0.16),
    0 0 0 0.75px rgba(255, 255, 255, 0.85),
    inset 0 1px 0.75px rgba(255, 255, 255, 1);
}

.fluid-tab-droplet-dark {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0.12) 100%
  );
  box-shadow:
    0 3px 12px -3px rgba(15, 23, 42, 0.22),
    0 0 0 0.75px rgba(255, 255, 255, 0.34),
    inset 0 1px 0.75px rgba(255, 255, 255, 0.72);
}

.fluid-tab-morph {
  scale: 1.22 0.86;
}

@media (prefers-reduced-motion: reduce) {
  .nav-pill-tab,
  .fluid-tab-droplet {
    transition: none;
  }
  .fluid-tab-morph {
    scale: 1 1;
  }
}
</style>
