<template>
  <div
    class="h-screen w-full relative font-sans selection:bg-blue-500/20 selection:text-blue-900 flex flex-col overflow-hidden"
    :class="isHomeRoute ? 'bg-[#f8fafc]' : 'bg-white'"
  >

    <header
      class="fixed top-0 left-0 right-0 z-50 h-14 md:h-16 pointer-events-none"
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
          
          <!-- 左侧：移动端菜单按钮（≡）+ 纯净无边框品牌 Logo -->
          <div class="flex items-center gap-2 shrink-0 pointer-events-auto">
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
              aria-label="打开导航菜单"
              class="md:hidden w-8 h-8 rounded-lg cursor-pointer transition-colors"
              :class="headerHasWhiteBg ? 'border border-slate-200/85 bg-white hover:bg-slate-50 text-slate-700' : ''"
              content-class="w-full h-full flex items-center justify-center"
              @click.stop="accountMenuOpen = false; loginMenuOpen = false; mobileMenuOpen = !mobileMenuOpen"
            >
              <svg
                class="w-[17px] h-[17px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            </LiquidGlass>

            <router-link to="/" class="flex items-center cursor-pointer shrink-0 select-none" aria-label="MagicForge 首页">
              <img
                src="@/assets/magicforge-logo.png"
                alt="MagicForge 多模态 AI 工作台"
                class="h-7 md:h-9 w-auto object-contain"
              />
            </router-link>
          </div>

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

          <!-- 右侧：桌面端快捷入口 + 全端统一账号头像/登录菜单 -->
          <div class="flex items-center gap-1 ml-auto md:ml-4 relative pointer-events-auto">
            <div class="hidden md:flex items-center gap-1">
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
                :title="hasReadyCredential ? 'API 凭证已就绪（点击修改）' : 'API 设置'"
                :aria-label="hasReadyCredential ? 'API 凭证已就绪，点击打开设置' : '打开 API 设置'"
                @click.stop="apiStore.openSettingsModal()"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                </svg>
                <span
                  class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                  :class="hasReadyCredential ? 'bg-emerald-500' : 'bg-slate-400'"
                  aria-hidden="true"
                />
              </button>
            </div>

            <!-- GitHub 账号登录与云端同步（API Key 始终仅留本地） -->
            <div v-if="authStore.isAuthenticated" class="relative ml-1 md:ml-1.5" @click.stop>
              <button
                type="button"
                @click="mobileMenuOpen = false; accountMenuOpen = !accountMenuOpen"
                class="relative w-8 h-8 rounded-full p-0 ring-1 ring-slate-200/90 hover:ring-slate-300 bg-white transition-all cursor-pointer flex items-center justify-center"
                :title="`${authStore.displayName}（点击管理云同步）`"
                aria-label="打开账号与云同步菜单"
              >
                <img
                  v-if="authStore.avatarUrl && !avatarLoadError"
                  :src="authStore.avatarUrl"
                  :alt="authStore.displayName"
                  referrerpolicy="no-referrer"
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
                  class="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/85 bg-white shadow-[0_18px_42px_-12px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.06)] p-1.5 z-50"
                >
                  <!-- User Header -->
                  <div class="flex items-center gap-2.5 px-2.5 py-2.5">
                    <div class="w-9 h-9 rounded-full ring-1 ring-slate-200/80 shrink-0 overflow-hidden bg-slate-100 flex items-center justify-center">
                      <img
                        v-if="authStore.avatarUrl && !avatarLoadError"
                        :src="authStore.avatarUrl"
                        :alt="authStore.displayName"
                        referrerpolicy="no-referrer"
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
                        {{ authStore.user?.email || authStore.providerLabel }}
                      </div>
                    </div>
                  </div>

                  <!-- Compact Sync Status Pill -->
                  <div
                    class="mx-1.5 mb-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100/90 flex items-center justify-between gap-2 text-[11px]"
                    :title="authStore.syncError || undefined"
                  >
                    <span class="inline-flex items-center gap-1.5 font-medium min-w-0" :class="authStore.syncError ? 'text-amber-700' : 'text-slate-600'">
                      <span
                        class="w-1.5 h-1.5 rounded-full shrink-0"
                        :class="authStore.isSyncing ? 'bg-blue-500 animate-pulse' : (authStore.syncError ? 'bg-amber-500' : 'bg-emerald-500')"
                      />
                      <span class="truncate">{{ authStore.isSyncing ? '正在同步…' : (authStore.syncError ? '同步异常' : '已云端同步') }}</span>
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
            <div v-else class="relative ml-1" @click.stop>
              <button
                type="button"
                :disabled="authStore.isLoading"
                @click="mobileMenuOpen = false; loginMenuOpen = !loginMenuOpen"
                class="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                :aria-expanded="loginMenuOpen"
                aria-haspopup="true"
              >
                <span>登录</span>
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
                  v-if="loginMenuOpen"
                  class="absolute right-0 top-full mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/85 bg-white shadow-[0_18px_42px_-12px_rgba(15,23,42,0.18),0_2px_8px_-2px_rgba(15,23,42,0.06)] p-2 z-50"
                >
                  <div class="px-2 pt-1 pb-1.5 text-[11px] font-medium text-slate-400">选择登录方式</div>

                  <button
                    type="button"
                    :disabled="authStore.isLoading"
                    @click="loginMenuOpen = false; authStore.signInWithGoogle()"
                    class="w-full flex items-center gap-2.5 h-10 px-3 rounded-xl border border-slate-200/85 bg-white hover:bg-slate-50 disabled:opacity-50 text-[13px] font-medium text-slate-800 transition-colors cursor-pointer"
                  >
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                    </svg>
                    <span>使用 Google 登录</span>
                  </button>

                  <button
                    type="button"
                    :disabled="authStore.isLoading"
                    @click="loginMenuOpen = false; authStore.signInWithGitHub()"
                    class="mt-1.5 w-full flex items-center gap-2.5 h-10 px-3 rounded-xl border border-slate-200/85 bg-white hover:bg-slate-50 disabled:opacity-50 text-[13px] font-medium text-slate-800 transition-colors cursor-pointer"
                  >
                    <svg class="w-4 h-4 shrink-0 text-slate-900" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                    </svg>
                    <span>使用 GitHub 登录</span>
                  </button>

                  <div class="px-2 pt-2 pb-0.5 text-[10.5px] text-slate-400 leading-snug">
                    登录后同步对话与画布 · Key 仅留本地
                  </div>
                </div>
              </Transition>
            </div>
          </div>

        </div>
      </div>
    </header>

    <!-- 移动端左侧滑出导航抽屉（GitHub 风格：纯粹导航 + 左侧蓝条高亮） -->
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
          class="md:hidden fixed inset-0 z-[65] bg-slate-950/30 backdrop-blur-[1.5px]"
          @click="mobileMenuOpen = false"
        />
      </Transition>
      <Transition
        enter-active-class="transition-transform duration-250 ease-out"
        enter-from-class="-translate-x-full"
        enter-to-class="translate-x-0"
        leave-active-class="transition-transform duration-200 ease-in"
        leave-from-class="translate-x-0"
        leave-to-class="-translate-x-full"
      >
        <nav
          v-if="mobileMenuOpen"
          id="mobile-navigation"
          aria-label="导航菜单"
          class="md:hidden fixed top-0 left-0 bottom-0 z-[70] w-[min(82vw,304px)] rounded-r-2xl bg-white border-r border-slate-200/80 shadow-[16px_0_48px_-12px_rgba(15,23,42,0.18)] flex flex-col"
        >
          <!-- 抽屉顶部：品牌标识 + 关闭按钮 -->
          <div class="h-14 px-4 flex items-center justify-between shrink-0">
            <router-link to="/" @click="mobileMenuOpen = false" class="flex items-center select-none" aria-label="MagicForge 首页">
              <img
                src="@/assets/magicforge-logo.png"
                alt="MagicForge"
                class="h-7 w-auto object-contain"
              />
            </router-link>
            <button
              type="button"
              @click="mobileMenuOpen = false"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="关闭导航菜单"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <!-- 可滚动导航列表 -->
          <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-2">
            <div class="space-y-0.5">
              <router-link
                v-for="item in directNavItems"
                :key="item.path"
                :to="item.path"
                @click="mobileMenuOpen = false"
                class="relative flex items-center gap-3 h-10 px-3 rounded-lg text-[13.5px] transition-colors"
                :class="$route.path === item.path ? 'bg-slate-100/90 text-slate-950 font-semibold' : 'text-slate-700 hover:bg-slate-100/70 hover:text-slate-950 font-medium'"
                :aria-current="$route.path === item.path ? 'page' : undefined"
              >
                <span
                  v-if="$route.path === item.path"
                  class="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-full bg-blue-600"
                  aria-hidden="true"
                />
                <component
                  :is="item.icon"
                  class="w-[17px] h-[17px] shrink-0"
                  :class="$route.path === item.path ? 'text-slate-900' : 'text-slate-500'"
                />
                <span class="truncate">{{ item.name }}</span>
              </router-link>
            </div>

            <div class="my-2.5 mx-1 border-t border-slate-100" />

            <div class="space-y-0.5">
              <router-link
                v-for="item in mobileSecondaryLinks"
                :key="item.path"
                :to="item.path"
                @click="mobileMenuOpen = false"
                class="relative flex items-center gap-3 h-10 px-3 rounded-lg text-[13.5px] transition-colors"
                :class="$route.path === item.path ? 'bg-slate-100/90 text-slate-950 font-semibold' : 'text-slate-700 hover:bg-slate-100/70 hover:text-slate-950 font-medium'"
                :aria-current="$route.path === item.path ? 'page' : undefined"
              >
                <span
                  v-if="$route.path === item.path"
                  class="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-full bg-blue-600"
                  aria-hidden="true"
                />
                <component
                  :is="item.icon"
                  class="w-[17px] h-[17px] shrink-0"
                  :class="$route.path === item.path ? 'text-slate-900' : 'text-slate-500'"
                />
                <span class="truncate">{{ item.name }}</span>
              </router-link>
            </div>

            <div class="my-2.5 mx-1 border-t border-slate-100" />

            <div class="px-3 pb-1 text-[11px] font-medium text-slate-400">实验室</div>
            <div class="space-y-0.5">
              <router-link
                v-for="item in experienceItems"
                :key="item.path"
                :to="item.path"
                @click="mobileMenuOpen = false"
                class="relative flex items-center gap-3 h-10 px-3 rounded-lg text-[13.5px] transition-colors"
                :class="$route.path === item.path ? 'bg-slate-100/90 text-slate-950 font-semibold' : 'text-slate-700 hover:bg-slate-100/70 hover:text-slate-950 font-medium'"
                :aria-current="$route.path === item.path ? 'page' : undefined"
              >
                <span
                  v-if="$route.path === item.path"
                  class="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-full bg-blue-600"
                  aria-hidden="true"
                />
                <component
                  :is="item.icon"
                  class="w-[17px] h-[17px] shrink-0"
                  :class="$route.path === item.path ? 'text-slate-900' : 'text-slate-500'"
                />
                <span class="truncate">{{ item.name }}</span>
              </router-link>
            </div>
          </div>

          <!-- 抽屉底部兜底：API 与模型设置（便于未登录用户快速直达） -->
          <div class="shrink-0 border-t border-slate-100 p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <button
              type="button"
              @click="mobileMenuOpen = false; apiStore.openSettingsModal()"
              class="w-full flex items-center justify-between gap-2 h-10 px-3 rounded-lg text-[13.5px] font-medium text-slate-700 hover:bg-slate-100/80 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <span class="flex items-center gap-3 min-w-0">
                <svg class="w-[17px] h-[17px] text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                </svg>
                <span class="truncate">API 与模型设置</span>
              </span>
              <span class="inline-flex items-center gap-1.5 text-[11.5px] font-medium shrink-0" :class="hasReadyCredential ? 'text-emerald-600' : 'text-slate-400'">
                <span class="w-1.5 h-1.5 rounded-full" :class="hasReadyCredential ? 'bg-emerald-500' : 'bg-slate-300'" aria-hidden="true" />
                <span>{{ hasReadyCredential ? '已就绪' : '未配置' }}</span>
              </span>
            </button>
          </div>
        </nav>
      </Transition>
    </Teleport>

    <main
      ref="mainRef"
      class="flex-1 w-full box-border relative z-10 overflow-auto flex flex-col min-h-0"
      :class="isHomeRoute ? '' : 'pt-14 md:pt-16'"
      @scroll.passive="handleMainScroll"
    >
      <!-- 全视口沉浸式应用容器 -->
      <router-view v-slot="{ Component }">
        <component :is="Component" class="flex-1 min-h-0 w-full" />
      </router-view>
    </main>

    <ApiConfigModal />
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
const loginMenuOpen = ref(false);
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
let closeGroupTimer: ReturnType<typeof setTimeout> | null = null;

const handleMainScroll = () => {
  isScrolled.value = (mainRef.value?.scrollTop ?? 0) > 20;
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
  loginMenuOpen.value = false;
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
});

onUnmounted(() => {
  clearCloseTimer();
  window.removeEventListener('click', closeMenus);
  window.removeEventListener('keydown', handleKeydown);
});

watch(
  () => route.path,
  () => {
    mobileMenuOpen.value = false;
    isScrolled.value = false;
    if (mainRef.value) mainRef.value.scrollTop = 0;
    closeMenus();
  },
  { flush: 'post' },
);

const isHomeRoute = computed(() => route.path === '/');

const hasReadyCredential = computed(() =>
  Boolean(apiStore.apiKey || apiStore.mediaApiKey || apiStore.activeProvider !== 'cloud'),
);

const headerHasWhiteBg = computed(() => {
  return !isHomeRoute.value || isScrolled.value;
});

const headerBackdropClass = computed(() => {
  if (headerHasWhiteBg.value) {
    return 'bg-white/95 border-b border-slate-200/75 opacity-100 pointer-events-auto';
  }
  return 'bg-transparent border-b border-transparent opacity-0';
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
const mobileSecondaryLinks = [
  { path: navItems[7].path, name: '提示词', icon: navItems[7].icon },
  { path: navItems[8].path, name: '帮助中心', icon: navItems[8].icon },
];

const isExperienceActive = computed(() => {
  return experienceItems.some((item) => item.path === route.path);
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

@media (prefers-reduced-motion: reduce) {
  .nav-pill-tab {
    transition: none;
  }
}
</style>
