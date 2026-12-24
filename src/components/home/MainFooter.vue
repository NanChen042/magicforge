<template>
  <!-- Fancy Components 风格 Sticky Reveal Footer：随上方白色内容幕布上移而视差揭幕 -->
  <footer class="md:sticky md:bottom-0 z-0 w-full bg-[#2563eb] text-white select-none overflow-hidden">
    <!-- 细腻径向光影层次，保持通透的克莱因蓝建筑感 -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0"
      style="
        background:
          radial-gradient(ellipse 75% 55% at 50% 0%, rgba(96, 165, 250, 0.28), transparent 70%),
          linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(29, 78, 216, 0.42) 100%);
      "
    />

    <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-16 pb-8 md:pb-7 flex flex-col justify-between min-h-0 sm:min-h-[400px]">

      <!-- 上半部分：品牌短句 + 3 列导航 -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10">

        <!-- 左侧：精简品牌理念与外联胶囊 -->
        <div class="md:col-span-5 space-y-4 sm:space-y-5 text-center sm:text-left">
          <p class="text-sm sm:text-base text-white/90 font-normal leading-relaxed max-w-sm mx-auto sm:mx-0">
            模块化、可扩展的多模态 AI 工作台，连接云端算力与本地推理。
          </p>

          <div class="flex flex-wrap justify-center sm:justify-start gap-2">
            <LiquidGlass
              as="a"
              variant="dark"
              :blur="0"
              :refraction-scale="1.45"
              shimmer
              href="https://github.com/NanChen042/magicforge"
              target="_blank"
              rel="noopener noreferrer"
              class="rounded-full"
              content-class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white/95 hover:text-white transition-colors"
            >
              <span>GitHub</span>
              <span aria-hidden="true">↗</span>
            </LiquidGlass>

            <LiquidGlass
              as="button"
              type="button"
              variant="dark"
              :blur="0"
              :refraction-scale="1.45"
              shimmer
              @click="showContactModal = true"
              class="rounded-full cursor-pointer"
              content-class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white/95 hover:text-white transition-colors"
            >
              <span>邮件联系</span>
            </LiquidGlass>

            <LiquidGlass
              as="button"
              type="button"
              variant="dark"
              :blur="0"
              :refraction-scale="1.45"
              shimmer
              @click="showJoinModal = true"
              class="rounded-full cursor-pointer"
              content-class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white/95 hover:text-white transition-colors"
            >
              <span>微信交流</span>
            </LiquidGlass>
          </div>
        </div>

        <!-- 右侧：3 列编辑风导航索引 -->
        <div class="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 text-left">

          <!-- Column 1: 核心工作区 -->
          <div class="space-y-3">
            <h4 class="text-xs font-semibold text-white/55 tracking-wide">
              核心工作区
            </h4>
            <ul class="space-y-2.5 text-xs sm:text-sm">
              <li><router-link to="/api-demo" class="text-white/75 hover:text-white transition-colors">智能对话</router-link></li>
              <li><router-link to="/ai-image" class="text-white/75 hover:text-white transition-colors">灵感画板</router-link></li>
              <li><router-link to="/workflow" class="text-white/75 hover:text-white transition-colors">节点工作流</router-link></li>
              <li><router-link to="/ai-audio" class="text-white/75 hover:text-white transition-colors">智能语音</router-link></li>
              <li><router-link to="/prompt-library" class="text-white/75 hover:text-white transition-colors">提示词工程库</router-link></li>
            </ul>
          </div>

          <!-- Column 2: 开发者与扩展 -->
          <div class="hidden sm:block space-y-3">
            <h4 class="text-xs font-semibold text-white/55 tracking-wide">
              开发者与扩展
            </h4>
            <ul class="space-y-2.5 text-sm">
              <li><router-link to="/docs" class="text-white/75 hover:text-white transition-colors">开发文档中心</router-link></li>
              <li><router-link to="/scenario" class="text-white/75 hover:text-white transition-colors">第13号列车（实验）</router-link></li>
              <li><router-link to="/game" class="text-white/75 hover:text-white transition-colors">永恒之刃（实验）</router-link></li>
              <li>
                <a
                  href="https://github.com/NanChen042/magicforge"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white/75 hover:text-white transition-colors"
                >
                  开源代码仓库 ↗
                </a>
              </li>
            </ul>
          </div>

          <!-- Column 3: 关于与支持 -->
          <div class="space-y-3">
            <h4 class="text-xs font-semibold text-white/55 tracking-wide">
              关于与支持
            </h4>
            <ul class="space-y-2.5 text-xs sm:text-sm">
              <li class="sm:hidden">
                <router-link to="/docs" class="text-white/75 hover:text-white transition-colors">开发文档中心</router-link>
              </li>
              <li>
                <a
                  href="https://blog.csdn.net/nanchen_J?type=blog"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white/75 hover:text-white transition-colors inline-flex items-center gap-1"
                >
                  我的博客 ↗
                </a>
              </li>
              <li>
                <a href="#" @click.prevent="showJoinModal = true" class="text-white/75 hover:text-white transition-colors">加入交流群</a>
              </li>
              <li>
                <a href="#" @click.prevent="showContactModal = true" class="text-white/75 hover:text-white transition-colors">邮件联系我们</a>
              </li>
              <li>
                <router-link to="/privacy" class="text-white/75 hover:text-white transition-colors">隐私政策</router-link>
              </li>
            </ul>
          </div>

        </div>

      </div>

      <!-- 下半部分：版权基线 + 巨型建筑感品牌字标 -->
      <div class="mt-6 sm:mt-10 pt-4 sm:pt-5 border-t border-white/15 space-y-2.5 sm:space-y-4">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left">
          <p class="text-xs text-white/65 font-mono">
            © 2026 MagicForge Studio. All rights reserved.
          </p>
          <div class="text-[11px] text-white/65 font-mono flex items-center gap-2">
            <span>多模态 AI 工作台与工作流平台</span>
            <span class="text-white/35">·</span>
            <router-link to="/privacy" class="text-white/75 hover:text-white transition-colors underline underline-offset-2">
              隐私政策 (Privacy)
            </router-link>
          </div>
        </div>

        <StickerSwapWordmark
          prefix="Magic"
          word="Forge"
          :stickers="FOOTER_STICKERS"
          :interval="3200"
          class="font-display text-[clamp(3.1rem,12.2vw,10.25rem)] font-bold tracking-[-0.055em] leading-[0.88] text-white/95 select-none pb-1"
        />
      </div>
    </div>
  </footer>

  <!-- 联系方式弹窗 -->
  <Teleport to="body">
    <div v-if="showContactModal" class="fixed inset-0 z-50 flex items-center justify-center p-4" @click.self="showContactModal = false">
      <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"></div>
      <div class="relative bg-white rounded-2xl border border-slate-200/80 shadow-2xl p-8 flex flex-col items-center gap-4 w-72 z-10">
        <button
          type="button"
          @click="showContactModal = false"
          aria-label="关闭弹窗"
          class="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-slate-500 cursor-pointer"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div class="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
          <svg class="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </div>
        <p class="text-sm font-semibold text-slate-800">联系方式</p>
        <a href="mailto:1159063863@qq.com" class="text-sm text-blue-600 hover:text-blue-700 transition-colors break-all">1159063863@qq.com</a>
        <p class="text-xs text-slate-400">欢迎通过邮件与我们联系</p>
      </div>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="showJoinModal" class="fixed inset-0 z-50 flex items-center justify-center p-4" @click.self="showJoinModal = false">
      <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"></div>
      <div class="relative bg-white rounded-2xl border border-slate-200/80 shadow-2xl p-8 flex flex-col items-center gap-4 w-72 z-10">
        <button
          type="button"
          @click="showJoinModal = false"
          aria-label="关闭弹窗"
          class="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-slate-500 cursor-pointer"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <p class="text-sm font-semibold text-slate-800 tracking-wide">微信号：SouthernWind_J</p>
        <img src="@/assets/usercode.jpg" alt="微信二维码" class="w-44 rounded-lg object-cover border border-slate-100 shadow-sm" />
        <p class="text-xs text-slate-400">扫码添加微信，加入我们</p>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import StickerSwapWordmark from '@/components/ui/StickerSwapWordmark.vue'
import LiquidGlass from '@/components/ui/LiquidGlass.vue'
import { FOOTER_STICKERS } from '@/constants/footerStickers'

const showJoinModal = ref(false)
const showContactModal = ref(false)
</script>
