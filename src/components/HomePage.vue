<template>
  <div ref="rootRef" class="min-h-screen bg-[#2563eb] selection:bg-indigo-500/30 text-slate-800 font-sans w-full">
    <!-- 上层冰白流光幕布：随滚动上移揭示底部固定克莱因蓝页脚（使用 overflow-clip 以便 sticky 正常触发并严密裁切圆角） -->
    <div
      ref="curtainRef"
      class="relative z-10 flow-root overflow-x-clip bg-[#f8fafc] rounded-b-[24px] sm:rounded-b-[32px] shadow-[0_24px_56px_-20px_rgba(15,23,42,0.22)] pb-2 sm:pb-6"
    >
      <!-- 首页专属幕布内流光背景：不会透穿底部克莱因蓝页脚 -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 z-0 overflow-clip rounded-b-[24px] sm:rounded-b-[32px]"
      >
        <ShaderArt
          :global-pointer="true"
          class-name="sticky top-0 h-screen w-full"
        />
      </div>

      <!-- 1. 全宽首屏 Hero 区域（常规流无缝贴合顶栏，无任何断层留白） -->
      <div class="relative z-10">
        <HeroSection
          ref="heroRef"
          :external-agent="useFloatingAgent"
          :active-state="heroState"
          @update:active-state="heroState = $event"
          @agent-click="handleHeroAgentClick"
        />
      </div>

      <!-- 2. 核心内容标准版心容器 -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 relative z-10">
        <div ref="valueSectionRef"><ValueShowcase /></div>
        <div ref="matrixSectionRef"><CapabilitiesMatrix /></div>
      </div>
    </div>
    <MainFooter />

    <!-- 3. 桌面端：全页无缝粒子伴随飞行系统（首屏居中雕塑 <-> 无边框自由悬浮于右下角） -->
    <template v-if="useFloatingAgent">
      <!-- 3A. 全局唯一 WebGL 粒子画布（Rig 临界阻尼弹簧 + 粒子尾迹，进入蓝色页脚时自动反转为白色粒子） -->
      <ParticleAgent
        ref="floatingAgentRef"
        :state="effectiveAgentState"
        :rig="rigRef"
        :theme="overFooter ? 'dark' : 'light'"
        bg-class="bg-transparent"
        class="fixed inset-0 z-[35] pointer-events-none"
      />

      <!-- 3B. 右下角纯粹无文字热区 + 悬停左展极简胶囊 -->
      <div
        class="fixed right-7 bottom-7 z-[40] flex items-center select-none transition-all duration-300"
        :class="isDocked ? 'opacity-100 pointer-events-auto scale-100' : 'opacity-0 pointer-events-none scale-90'"
      >
        <div
          class="relative flex items-center"
          @mouseenter="handleDockedEnter"
          @mouseleave="dockHovered = false"
        >
          <!-- 仅悬停时向左展开的极简液态玻璃操作胶囊 -->
          <LiquidGlass
            :blur="0"
            :refraction-scale="1.45"
            shimmer
            class="mr-3 rounded-full transition-all duration-200"
            content-class="flex items-center gap-1 p-1"
            :class="dockHovered && isDocked
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-2 pointer-events-none'"
          >
            <button
              type="button"
              @click="scrollToHero"
              class="rounded-full px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-600 hover:bg-white/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              回到顶部
            </button>
            <router-link
              to="/api-demo"
              class="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-blue-500 to-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.5),inset_0_1px_0_rgba(255,255,255,0.4)] transition-all whitespace-nowrap hover:brightness-105"
            >
              <span>AI 对话</span>
              <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </router-link>
          </LiquidGlass>

          <!-- 透明圆形点击热区：无边框无底座，点击激起脉冲并飞回首屏 -->
          <button
            type="button"
            aria-label="唤醒粒子智能体并回到首屏"
            @click="handleDockedOrbClick"
            class="relative w-[104px] h-[104px] rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          />
        </div>
      </div>
    </template>

    <!-- 4. 移动端或减弱动画降级：单颗紧凑返回顶部按钮（接近页脚时自动隐藏，绝不遮挡底部字标） -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-3 scale-90"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-3 scale-90"
    >
      <LiquidGlass
        v-if="!useFloatingAgent && mobileShowDock && !overFooter"
        as="button"
        type="button"
        position="fixed"
        interactive
        :blur="0"
        :refraction-scale="1.45"
        shimmer
        aria-label="返回顶部"
        class="bottom-[84px] right-4 z-[40] w-11 h-11 rounded-full cursor-pointer"
        content-class="flex items-center justify-center w-full h-full text-slate-800 hover:text-blue-600"
        @click="scrollToHero"
      >
        <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m18 15-6-6-6 6" />
        </svg>
      </LiquidGlass>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import HeroSection from './home/HeroSection.vue'
import ValueShowcase from './home/ValueShowcase.vue'
import CapabilitiesMatrix from './home/CapabilitiesMatrix.vue'
import MainFooter from './home/MainFooter.vue'
import ParticleAgent from './ui/ParticleAgent.vue'
import ShaderArt from './ui/ShaderArt.vue'
import LiquidGlass from './ui/LiquidGlass.vue'
import {
  createDefaultRig,
  UNITS_PER_SLOT,
  type ParticleAgentState,
  type Rig,
} from '@/utils/particleAgentEngine'

const ORB_SIZE = 104
const ORB_OFFSET = 28

const rootRef = ref<HTMLElement | null>(null)
const curtainRef = ref<HTMLElement | null>(null)
const heroRef = ref<InstanceType<typeof HeroSection> | null>(null)
const floatingAgentRef = ref<InstanceType<typeof ParticleAgent> | null>(null)

const valueSectionRef = ref<HTMLElement | null>(null)
const matrixSectionRef = ref<HTMLElement | null>(null)

const heroState = ref<ParticleAgentState>('idle')
const sectionState = ref<ParticleAgentState>('thinking')
const flightT = ref(0)
const overFooter = ref(false)
const dockHovered = ref(false)
const mobileShowDock = ref(false)

const isDesktop = ref(false)
const prefersReduced = ref(false)
let desktopQuery: MediaQueryList | null = null
let reducedQuery: MediaQueryList | null = null

const useFloatingAgent = computed(() => isDesktop.value && !prefersReduced.value)
const isDocked = computed(() => flightT.value >= 0.72)

// 离开首屏且未手动锁定其它动作时，随页面板块自动切换伴随态
const effectiveAgentState = computed<ParticleAgentState>(() => {
  if (flightT.value >= 0.45 && heroState.value === 'idle') {
    return sectionState.value
  }
  return heroState.value
})

// 传给单一全页 ParticleAgent 的可变 Rig 引用与二阶弹簧速度
const rigRef: { current: Rig | null } = {
  current: createDefaultRig(0, 0, 150),
}
let rigInitialized = false
let vx = 0
let vy = 0
let vu = 0
let vRoll = 0
let vYaw = 0

const springStep = (
  pos: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): [number, number] => {
  const substeps = dt > 0.02 ? 2 : 1
  const h = dt / substeps
  let p = pos
  let v = vel
  for (let i = 0; i < substeps; i++) {
    const accel = (target - p) * stiffness - v * damping
    v += accel * h
    p += v * h
  }
  return [p, v]
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

let scrollContainer: HTMLElement | null = null
let flightRaf = 0
let lastTick = 0
let prevRawT = 0

const updateSectionState = () => {
  const focusY = window.innerHeight * 0.48
  const sections: [HTMLElement | null, ParticleAgentState][] = [
    [matrixSectionRef.value, 'research'],
    [valueSectionRef.value, 'thinking'],
  ]
  for (const [el, state] of sections) {
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.top <= focusY && r.bottom >= focusY * 0.4) {
      sectionState.value = state
      return
    }
  }
  sectionState.value = 'thinking'
}

const tickFlight = (now: number) => {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000))
  lastTick = now

  const scrollTop = scrollContainer ? scrollContainer.scrollTop : window.scrollY
  mobileShowDock.value = scrollTop > 420

  const curtainCheckEl = curtainRef.value
  if (curtainCheckEl && !useFloatingAgent.value) {
    const tabCenterY = window.innerHeight - 41
    overFooter.value = curtainCheckEl.getBoundingClientRect().bottom < tabCenterY
  }

  if (useFloatingAgent.value) {
    const slotEl = heroRef.value?.getSlotElement()
    if (slotEl && rigRef.current) {
      const rect = slotEl.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const restX = rect.left + rect.width / 2
        const restY = rect.top + scrollTop + rect.height / 2
        const restUnit = (rect.height * 0.8) / UNITS_PER_SLOT

        const dockX = window.innerWidth - ORB_OFFSET - ORB_SIZE / 2
        const dockY = window.innerHeight - ORB_OFFSET - ORB_SIZE / 2 + 4
        const dockUnit = 38

        const travelDist = Math.max(window.innerHeight * 0.78, 520)
        const rawT = clamp01(scrollTop / travelDist)
        const t = rawT * rawT * (3 - 2 * rawT)
        flightT.value = t

        // 检测右下角粒子伴随体是否已越过白色内容幕布底缘进入蓝色 Sticky 页脚
        const curtainEl = curtainRef.value
        if (curtainEl) {
          const dockCenterY = window.innerHeight - ORB_OFFSET - ORB_SIZE / 2
          overFooter.value = t >= 0.72 && curtainEl.getBoundingClientRect().bottom < dockCenterY + 12
        }

        // 着陆 / 归位时激起细腻粒子涟漪
        if (prevRawT < 0.92 && t >= 0.92) {
          floatingAgentRef.value?.ripple(0.85)
        } else if (prevRawT > 0.08 && t <= 0.08) {
          floatingAgentRef.value?.ripple(0.85)
        }
        prevRawT = t

        // 舒展曲线弧线飞行 + 中途轻微侧倾动势
        const p0x = restX
        const p0y = restY - scrollTop * 0.12
        const ctrlX = Math.max(restX, dockX) + 56
        const ctrlY = (restY + dockY) * 0.5 + 16

        const inv = 1 - t
        const targetX = inv * inv * p0x + 2 * inv * t * ctrlX + t * t * dockX
        const targetY = inv * inv * p0y + 2 * inv * t * ctrlY + t * t * dockY
        const targetU = restUnit + (dockUnit - restUnit) * t
        const targetRoll = Math.sin(t * Math.PI) * 0.12
        const targetYaw = Math.sin(t * Math.PI) * -0.2

        const rig = rigRef.current
        if (!rigInitialized) {
          rig.x = targetX
          rig.y = targetY
          rig.u = targetU
          rig.roll = targetRoll
          rig.yaw = targetYaw
          vx = vy = vu = vRoll = vYaw = 0
          rigInitialized = true
        } else {
          const prevX = rig.x
          const prevY = rig.y
          const prevU = rig.u

          ;[rig.x, vx] = springStep(rig.x, vx, targetX, 220, 28, dt)
          ;[rig.y, vy] = springStep(rig.y, vy, targetY, 220, 28, dt)
          ;[rig.u, vu] = springStep(rig.u, vu, targetU, 220, 28, dt)
          ;[rig.roll, vRoll] = springStep(rig.roll, vRoll, targetRoll, 220, 28, dt)
          ;[rig.yaw, vYaw] = springStep(rig.yaw, vYaw, targetYaw, 220, 28, dt)

          const stepDx = rig.x - prevX
          const stepDy = rig.y - prevY
          const stepDu = rig.u - prevU
          const unitSafe = Math.max(rig.u, 24)
          if (Math.hypot(stepDx, stepDy) > 0.15 || Math.abs(stepDu) > 0.15) {
            floatingAgentRef.value?.wake(stepDx / unitSafe, -stepDy / unitSafe, stepDu / unitSafe)
          }
        }

        if (t >= 0.45) {
          updateSectionState()
        }
        if (t < 0.72 && dockHovered.value) {
          dockHovered.value = false
        }
      }
    }
  } else {
    flightT.value = 0
    dockHovered.value = false
  }

  flightRaf = requestAnimationFrame(tickFlight)
}

const handleHeroAgentClick = () => {
  floatingAgentRef.value?.pulse()
  floatingAgentRef.value?.ripple(1.4)
}

const scrollToHero = () => {
  dockHovered.value = false
  if (scrollContainer) {
    scrollContainer.scrollTo({ top: 0, behavior: 'smooth' })
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const handleDockedEnter = () => {
  dockHovered.value = true
  floatingAgentRef.value?.ripple(0.45)
}

const handleDockedOrbClick = () => {
  dockHovered.value = false
  floatingAgentRef.value?.pulse()
  floatingAgentRef.value?.ripple(1.2)
  scrollToHero()
}

const handleGlobalPointerMove = (event: PointerEvent) => {
  if (!useFloatingAgent.value || event.pointerType === 'touch') return
  floatingAgentRef.value?.setPointer(event.clientX, event.clientY, true)
}

const handleGlobalPointerLeave = () => {
  floatingAgentRef.value?.setPointer(0, 0, false)
}

const syncMediaFlags = () => {
  const prevDesktop = useFloatingAgent.value
  isDesktop.value = desktopQuery?.matches ?? false
  prefersReduced.value = reducedQuery?.matches ?? false
  if (useFloatingAgent.value && !prevDesktop) {
    rigInitialized = false
  }
}

onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 1024px)')
  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncMediaFlags()
  desktopQuery.addEventListener('change', syncMediaFlags)
  reducedQuery.addEventListener('change', syncMediaFlags)

  scrollContainer = rootRef.value?.closest('main') ?? null
  window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true })
  document.addEventListener('mouseleave', handleGlobalPointerLeave)

  lastTick = performance.now()
  flightRaf = requestAnimationFrame(tickFlight)
})

watch(
  overFooter,
  (val) => {
    window.dispatchEvent(new CustomEvent('mf:footer-overlap', { detail: val }))
  },
  { immediate: true },
)

onUnmounted(() => {
  window.dispatchEvent(new CustomEvent('mf:footer-overlap', { detail: false }))
  if (flightRaf) {
    cancelAnimationFrame(flightRaf)
    flightRaf = 0
  }
  window.removeEventListener('pointermove', handleGlobalPointerMove)
  document.removeEventListener('mouseleave', handleGlobalPointerLeave)
  desktopQuery?.removeEventListener('change', syncMediaFlags)
  reducedQuery?.removeEventListener('change', syncMediaFlags)
  desktopQuery = null
  reducedQuery = null
  scrollContainer = null
})
</script>

<style>
/* 
   === 3. 铁轨飞逝动画 === 
   模拟地面纹理高速向后移动
*/
.track-lines {
  animation: trackMove 0.5s linear infinite;
  /* 0.5s 极快循环 */
  transform-origin: bottom;
  transform: perspective(100px) rotateX(45deg);
  /* 3D 透视效果 */
}

@keyframes trackMove {
  from {
    background-position: 0 0;
  }

  to {
    background-position: 0 40px;
  }

  /* 对应 bg-size 的高度 */
}

/* 之前其他的动画(star-bg, speed-line)请保留 */
.perspective-track {
  perspective: 200px;
  transform-style: preserve-3d;
}

/* ============================================================================
   全局动画定义 (非 scoped，避免 Vue 哈希冲突)
   ============================================================================ */

/* 1. 星空移动动画 */
.star-bg {
  animation: moveStars 60s linear infinite;
}

@keyframes moveStars {
  from {
    background-position: 0 0;
  }

  to {
    background-position: -1000px 0;
  }
}

/* 2. 速度线飞逝动画 */
.speed-line {
  transform: translateX(100%);
  animation: flyLines 2s linear infinite;
}

@keyframes flyLines {
  0% {
    transform: translateX(100%) scaleX(0.5);
    opacity: 0;
  }

  10% {
    opacity: 1;
  }

  100% {
    transform: translateX(-150%) scaleX(1.5);
    opacity: 0;
  }
}

/* 3. 悬浮动画 */
@keyframes floatSlow {

  0%,
  100% {
    transform: translateY(0) rotate(-6deg);
  }

  50% {
    transform: translateY(-15px) rotate(-3deg);
  }
}

.animate-float-slow {
  animation: floatSlow 6s ease-in-out infinite;
}

/* 4. 极慢速旋转 (顺时针) */
@keyframes spinSlower {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

.animate-spin-slower {
  animation: spinSlower 20s linear infinite;
}

/* 5. 极慢速旋转 (逆时针) */
@keyframes reverseSpin {
  from {
    transform: rotate(360deg);
  }

  to {
    transform: rotate(0deg);
  }
}

.animate-reverse-spin {
  animation: reverseSpin 25s linear infinite;
}

/* 6. 淡入上升动画 */
.animate-fade-in-up {
  animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  opacity: 0;
  transform: translateY(15px);
}

@keyframes fadeInUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 7. 延迟类 */
.animation-delay-200 {
  animation-delay: 0.15s;
}

.animation-delay-400 {
  animation-delay: 0.3s;
}

.animation-delay-600 {
  animation-delay: 0.45s;
}

.animation-delay-2000 {
  animation-delay: 2s;
}

.animation-delay-4000 {
  animation-delay: 4s;
}

/* 8. 文字流光动画 */
.animate-gradient-x {
  background-size: 200% auto;
  animation: gradientX 3s linear infinite;
}

@keyframes gradientX {
  0% {
    background-position: 0% 50%;
  }

  100% {
    background-position: 200% 50%;
  }
}

/* 9. Blob 动画 */
.animate-blob {
  animation: blob 7s infinite;
}

@keyframes blob {
  0% {
    transform: translate(0px, 0px) scale(1);
  }

  33% {
    transform: translate(30px, -50px) scale(1.1);
  }

  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }

  100% {
    transform: translate(0px, 0px) scale(1);
  }
}

/* 10. 扫描线动画 */
@keyframes scan {
  0% {
    transform: translateY(-100%);
    opacity: 0;
  }

  50% {
    opacity: 1;
  }

  100% {
    transform: translateY(100%);
    opacity: 0;
  }
}

.animate-scan {
  animation: scan 4s linear infinite;
}

/* 11. 快速扫描动画 */
@keyframes scan-fast {
  0% {
    transform: translateX(-100%);
  }

  50%,
  100% {
    transform: translateX(100%);
  }
}

/* 12. 缓慢缩放动画 */
@keyframes slowZoom {
  0% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.1);
  }

  100% {
    transform: scale(1);
  }
}

.animate-slow-zoom {
  animation: slowZoom 20s ease-in-out infinite;
}

/* 13. 微光划过动画 */
@keyframes shine {
  100% {
    transform: translateX(100%);
  }
}

/* 14. 网格流动动画 */
@keyframes gridFlow {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: 0 40px;
  }
}

.animate-grid-flow {
  animation: gridFlow 3s linear infinite;
}

/* 15. 数据流下落动画 */
@keyframes drop {
  0% {
    transform: translateY(-100%);
  }

  100% {
    transform: translateY(500%);
  }
}

.animate-drop {
  animation: drop 4s cubic-bezier(0.4, 0.26, 0, 0.97) infinite;
}

/* 16. 滚动条样式 (用于代码块) */
pre::-webkit-scrollbar {
  height: 6px;
}

pre::-webkit-scrollbar-track {
  background: transparent;
}

pre::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
}
</style>
