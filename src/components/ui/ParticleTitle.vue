<template>
  <div
    class="relative isolate flex w-full items-center justify-center overflow-visible select-none"
    :class="[className || 'h-[128px]', !reduced ? 'cursor-pointer' : '']"
    :title="!reduced ? '点击切换下一句欢迎语' : undefined"
    @click="handleClick"
  >
    <canvas
      v-if="!reduced"
      ref="canvasRef"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 h-full w-full"
    />

    <div
      v-if="showBrandMark && !reduced && markLeftPx !== null"
      class="pointer-events-none absolute top-1/2 z-10 flex items-center"
      :style="brandMarkStyle"
      aria-hidden="true"
    >
      <MagicForgeLogoMark :size="renderedMarkSize" skip-entrance />
    </div>

    <div
      v-if="reduced"
      class="relative z-10 flex items-center justify-center gap-3 px-4"
    >
      <MagicForgeLogoMark v-if="showBrandMark" :size="brandMarkSize" :animated="false" />
      <h1
        class="m-0 text-center text-2xl sm:text-[28px] font-semibold tracking-tight"
        :style="{ color: rgba(PALETTE.ink, 0.95) }"
      >
        {{ activeText }}
      </h1>
    </div>
    <h1 v-else class="sr-only">
      {{ activeText }}
    </h1>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import MagicForgeLogoMark from './MagicForgeLogoMark.vue';

type RGB = [number, number, number];
type Box = { x: number; y: number; w: number; h: number };
type Field = { cx: number; cy: number; rx: number; ry: number };
type Mode = 'smoke' | 'vortex' | 'sand' | 'burst' | 'sweep' | 'absorb';
type BlobDef = { rgb: RGB; a: number; fx: number; fy: number; fw: number; fh: number };
type Palette = { ink: RGB; page: RGB; blobs: BlobDef[] };
type Phase = 'text' | 'dissolving' | 'field' | 'gathering';

type Cell = {
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  hx: number;
  hy: number;
  nx: number;
  ny: number;
  r1: number;
  r2: number;
  r3: number;
  size: number;
  fx: number;
  fy: number;
  fc: RGB;
  lt: number;
  bend: number;
  pa: number;
};

type Engine = {
  start: () => void;
  setActive: (on: boolean) => void;
  resize: () => void;
  triggerNext: () => void;
  destroy: () => void;
};

const props = withDefaults(
  defineProps<{
    texts?: string[];
    className?: string;
    holdMs?: number;
    fieldMs?: number;
    travelMs?: number;
    showBrandMark?: boolean;
    brandMarkSize?: number;
  }>(),
  {
    texts: () => [
      '今天想一起创作什么？',
      '思考、绘图与语音，一处协同',
      '写下灵感，让想法即刻成形',
    ],
    className: '',
    holdMs: 4600,
    fieldMs: 40,
    travelMs: 1350,
    showBrandMark: false,
    brandMarkSize: 32,
  },
);

const markWidth = computed(() => (props.showBrandMark ? Math.round(props.brandMarkSize * 1.48) : 0));
const markGap = computed(() => (props.showBrandMark ? 12 : 0));

const MODES: Mode[] = ['smoke', 'vortex', 'sand', 'burst', 'sweep', 'absorb'];
const INTRO_LEAD = 0.08;
const FONT_STACK = 'Inter,"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const BLUE_TINT: RGB = [96, 165, 250];

// Locked to crisp MagicForge pure-white + ice-blue light field
const PALETTE: Palette = {
  ink: [15, 23, 42],
  page: [255, 255, 255],
  blobs: [
    { rgb: [191, 219, 254], a: 0.55, fx: 0.06, fy: 0.06, fw: 0.56, fh: 0.84 },
    { rgb: [224, 242, 254], a: 0.65, fx: 0.42, fy: 0.14, fw: 0.52, fh: 0.76 },
    { rgb: [224, 231, 255], a: 0.48, fx: 0.28, fy: 0.26, fw: 0.48, fh: 0.68 },
  ],
};

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
const ease = (t: number) => {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

function createModeBag(seed: number): () => Mode {
  const r = createRng(seed);
  let bag: Mode[] = [];
  let last: Mode | null = null;
  return () => {
    if (!bag.length) {
      bag = MODES.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag[bag.length - 1] === last) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
    }
    last = bag.pop() as Mode;
    return last;
  };
}

function blobStrength(b: BlobDef, A: Box, x: number, y: number) {
  const bw = b.fw * A.w;
  const bh = b.fh * A.h;
  const cx = A.x + b.fx * A.w + bw / 2;
  const cy = A.y + b.fy * A.h + bh / 2;
  return Math.max(0, 1 - Math.hypot((x - cx) / (bw / 2), (y - cy) / (bh / 2))) * b.a;
}

function rimMask(A: Box, x: number, y: number) {
  const r = Math.hypot((x - (A.x + A.w / 2)) / (A.w / 2), (y - (A.y + A.h / 2)) / (A.h / 2));
  return r < 0.55 ? 1 : r >= 1 ? 0 : 1 - (r - 0.55) / 0.45;
}

function glowAt(pal: Palette, A: Box, x: number, y: number): { c: RGB; s: number } {
  let [r, g, b] = pal.page;
  let vis = 0;
  const m = rimMask(A, x, y);
  for (const bl of pal.blobs) {
    const s = blobStrength(bl, A, x, y) * m;
    r = mix(r, bl.rgb[0], s);
    g = mix(g, bl.rgb[1], s);
    b = mix(b, bl.rgb[2], s);
    vis = Math.max(vis, s);
  }
  return { c: [r, g, b], s: vis };
}

function sampleFieldPoint(pal: Palette, rand: () => number, f: Field, A: Box) {
  let best: { x: number; y: number; c: RGB; s: number } | null = null;
  for (let k = 0; k < 4; k++) {
    const a = rand() * 6.2832;
    const q = Math.pow(rand(), 0.6);
    const x = f.cx + Math.cos(a) * f.rx * q;
    const y = f.cy + Math.sin(a) * f.ry * q;
    const g = glowAt(pal, A, x, y);
    if (!best || g.s > best.s) {
      best = {
        x,
        y,
        c: [
          mix(g.c[0], BLUE_TINT[0], 0.35),
          mix(g.c[1], BLUE_TINT[1], 0.35),
          mix(g.c[2], BLUE_TINT[2], 0.35),
        ],
        s: g.s,
      };
    }
  }
  return best as { x: number; y: number; c: RGB; s: number };
}

function plan(mode: Mode, p: Cell, W: number, H: number) {
  switch (mode) {
    case 'smoke':
      return { delay: (1 - clamp(p.ny)) * 0.35 + p.r3 * 0.25, bend: (p.r1 - 0.5) * 90 };
    case 'vortex':
      return {
        delay: (Math.hypot(p.hx - W / 2, p.hy - H / 2) / Math.max(1, W)) * 0.85 + p.r3 * 0.15,
        bend: (p.r2 > 0.5 ? 1 : -1) * (54 + p.r1 * 84),
      };
    case 'sand':
      return { delay: p.nx * 0.6 + p.r3 * 0.18, bend: (p.r1 - 0.5) * 42 };
    case 'burst':
      return { delay: p.r3 * 0.1, bend: (p.r2 - 0.5) * 20 };
    case 'sweep':
      return { delay: (1 - p.nx) * 0.6 + p.r3 * 0.18, bend: -(42 + p.r1 * 64) };
    default:
      return { delay: p.r1 * 0.55, bend: (p.r2 - 0.5) * 68 };
  }
}

function bowAt(a: [number, number], b: [number, number], bend: number, t: number) {
  const e = ease(t);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const bow = Math.sin(e * Math.PI) * bend;
  return [
    mix(a[0], b[0], e) + (-dy / L) * bow,
    mix(a[1], b[1], e) + (dx / L) * bow,
    e,
  ] as const;
}

const rgbStr = (a: RGB, b: RGB, t: number) => {
  const c = (i: number) => Math.max(0, Math.min(255, Math.round(mix(a[i], b[i], t))));
  return `rgb(${c(0)},${c(1)},${c(2)})`;
};

function createEngine(
  cv: HTMLCanvasElement,
  phrases: string[],
  pal: Palette,
  timing: { hold: number; field: number; travel: number },
  showBrandMark: boolean,
  brandMarkSize: number,
  onPhraseChange: (text: string) => void,
  onLayoutChange?: (layout: {
    textLeft: number;
    textWidth: number;
    markSize: number;
    markWidth: number;
    markGap: number;
  }) => void,
  autoStart = true,
): Engine | null {
  const ctx = cv.getContext('2d');
  if (!ctx || !phrases.length) return null;
  const textCv = document.createElement('canvas');
  const nextMode = createModeBag((Date.now() & 0xffff) ^ 0x5a5a);

  let W = 0;
  let H = 0;
  let dpr = 1;
  let field: Field = { cx: 0, cy: 0, rx: 0, ry: 0 };
  let box: Box = { x: 0, y: 0, w: 0, h: 0 };
  let parts: Cell[] = [];
  let phraseIndex = 0;
  let phase: Phase = 'gathering';
  let mode: Mode = nextMode();
  let phaseStart = 0;
  let raf = 0;
  let timer = 0;
  let intro = true;
  let active = true;
  let started = autoStart;
  let destroyed = false;

  const currentText = () => phrases[phraseIndex] || phrases[0];

  function reroll() {
    const r = createRng((Math.random() * 1e9) | 0);
    for (const p of parts) {
      const q = sampleFieldPoint(pal, r, field, box);
      p.fx = q.x;
      p.fy = q.y;
      p.fc = q.c;
    }
  }

  function build() {
    W = cv.clientWidth;
    H = cv.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    textCv.width = cv.width;
    textCv.height = cv.height;
    ctx!.setTransform(1, 0, 0, 1, 0, 0);

    let fs = W >= 720 ? 34 : Math.max(20, Math.min(30, Math.round(W * 0.056)));
    const computeMarkMetrics = (fontSize: number) => {
      if (!showBrandMark) return { size: 0, width: 0, gap: 0, reserve: 0 };
      const size = Math.min(brandMarkSize, Math.max(20, Math.round(fontSize * 0.92)));
      const width = Math.round(size * 1.48);
      const gap = fontSize < 26 ? 8 : 12;
      return { size, width, gap, reserve: width + gap };
    };
    const ty = H / 2;
    box = { x: 0, y: 0, w: W, h: H };

    const o = textCv.getContext('2d') as CanvasRenderingContext2D;
    o.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.clearRect(0, 0, W, H);
    o.font = `600 ${fs}px ${FONT_STACK}`;
    o.textAlign = 'center';
    o.textBaseline = 'middle';

    const label = currentText();
    let m = o.measureText(label);
    let mark = computeMarkMetrics(fs);
    const maxTextW = Math.max(120, W - 24 - mark.reserve);
    if (mark.reserve > 0 && m.width > maxTextW) {
      fs = Math.max(18, Math.floor((fs * maxTextW) / Math.max(1, m.width)));
      o.font = `600 ${fs}px ${FONT_STACK}`;
      m = o.measureText(label);
      mark = computeMarkMetrics(fs);
    }

    const tw = m.width;
    const totalW = mark.reserve + tw;
    const groupLeft = (W - totalW) / 2;
    const textLeft = groupLeft + mark.reserve;
    const textCenterX = textLeft + tw / 2;
    const tx = textCenterX - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
    o.fillStyle = rgba(pal.ink, 0.95);
    o.fillText(label, tx, ty);

    field = {
      cx: textCenterX,
      cy: H / 2,
      rx: Math.min(320, Math.max(tw * 0.58, W * 0.34)),
      ry: Math.min(64, H * 0.42),
    };

    onLayoutChange?.({
      textLeft,
      textWidth: tw,
      markSize: mark.size,
      markWidth: mark.width,
      markGap: mark.gap,
    });

    const X0 = Math.max(0, Math.floor((textLeft - 8) * dpr));
    const X1 = Math.min(cv.width, Math.ceil((textLeft + tw + 8) * dpr));
    const Y0 = Math.max(0, Math.floor((ty - fs) * dpr));
    const Y1 = Math.min(cv.height, Math.ceil((ty + fs) * dpr));
    const d = o.getImageData(0, 0, cv.width, cv.height).data;

    let cs = Math.max(2, Math.round(3 * dpr));
    let pts: number[][];
    for (;;) {
      pts = [];
      for (let y = Y0; y < Y1; y += cs) {
        for (let x = X0; x < X1; x += cs) {
          const w = Math.min(cs, cv.width - x);
          const h = Math.min(cs, cv.height - y);
          let hit = false;
          for (let yy = y; yy < y + h && !hit; yy++) {
            for (let xx = x; xx < x + w; xx++) {
              if (d[(yy * cv.width + xx) * 4 + 3] > 0) {
                hit = true;
                break;
              }
            }
          }
          if (hit) pts.push([x, y, w, h, 0, 0]);
        }
      }
      if (pts.length <= 2400) break;
      cs++;
    }

    let minX = 1e9;
    let maxX = -1e9;
    for (const p of pts) {
      p[4] = (p[0] + p[2] / 2) / dpr;
      p[5] = (p[1] + p[3] / 2) / dpr;
      if (p[4] < minX) minX = p[4];
      if (p[4] > maxX) maxX = p[4];
    }

    const r = createRng(7 + phraseIndex * 31);
    parts = pts.map((p) => {
      const u = r();
      const size = u < 0.62 ? 0.9 + r() * 0.8 : u < 0.9 ? 1.8 + r() * 1.4 : 3.2 + r() * 2.6;
      return {
        rx: p[0],
        ry: p[1],
        rw: p[2],
        rh: p[3],
        hx: p[4],
        hy: p[5],
        nx: (p[4] - minX) / Math.max(1, maxX - minX),
        ny: (p[5] - (ty - fs / 2)) / fs,
        r1: r(),
        r2: r(),
        r3: r(),
        size,
        fx: 0,
        fy: 0,
        fc: [0, 0, 0] as RGB,
        lt: 0,
        bend: 0,
        pa: 0,
      };
    });

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    reroll();
  }

  function drawRealText() {
    const c = ctx as CanvasRenderingContext2D;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.globalAlpha = 1;
    c.drawImage(textCv, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now: number) {
    raf = 0;
    const c = ctx as CanvasRenderingContext2D;
    const lead = intro && phase === 'gathering' ? INTRO_LEAD : 0;
    const prog = clamp((now - phaseStart) / timing.travel + lead);
    const out = phase === 'dissolving';

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);

    for (const p of parts) {
      const pl = plan(mode, p, W, H);
      const lt = clamp((prog - pl.delay * 0.55) / 0.45);
      p.lt = lt;
      p.bend = pl.bend;
      p.pa = out ? 1 - smooth(lt / 0.18) : smooth((lt - 0.82) / 0.18);
      if (p.pa <= 0.002) continue;
      c.globalAlpha = p.pa;
      c.drawImage(textCv, p.rx, p.ry, p.rw, p.rh, p.rx, p.ry, p.rw, p.rh);
    }

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of parts) {
      const lt = p.lt;
      if (lt <= 0 || lt >= 1) continue;
      const a: [number, number] = out ? [p.hx, p.hy] : [p.fx, p.fy];
      const b: [number, number] = out ? [p.fx, p.fy] : [p.hx, p.hy];
      const q = bowAt(a, b, out ? p.bend : -p.bend, lt);
      const e = out ? q[2] : 1 - q[2];
      let alpha = 0.12 + 0.88 * (1 - smooth((e - 0.45) / 0.55));
      alpha *= out ? 1 - smooth((lt - 0.9) / 0.1) : smooth(lt / 0.1) * (1 - p.pa);
      if (alpha <= 0.004) continue;
      c.globalAlpha = Math.min(1, alpha);
      c.fillStyle = rgbStr(pal.ink, p.fc, smooth(e / 0.55));
      c.beginPath();
      c.arc(q[0], q[1], (p.size * mix(1, 1.65, smooth(e))) / 2, 0, 6.2832);
      c.fill();
    }

    c.globalAlpha = 1;
    if (prog < 1) {
      raf = requestAnimationFrame(frame);
    } else {
      advance();
    }
  }

  function stopWork() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function enter(next: Phase) {
    phase = next;
    phaseStart = performance.now();
    stopWork();
    if (!active || destroyed) return;

    if (next === 'text') {
      intro = false;
      drawRealText();
      timer = window.setTimeout(advance, timing.hold);
    } else if (next === 'field') {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, cv.width, cv.height);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (phrases.length > 1) {
        phraseIndex = (phraseIndex + 1) % phrases.length;
        onPhraseChange(currentText());
        build();
      }
      timer = window.setTimeout(advance, timing.field);
    } else {
      if (next === 'dissolving') {
        mode = nextMode();
        reroll();
      }
      frame(performance.now());
    }
  }

  function advance() {
    enter(
      phase === 'text'
        ? 'dissolving'
        : phase === 'dissolving'
          ? 'field'
          : phase === 'field'
            ? 'gathering'
            : 'text',
    );
  }

  onPhraseChange(currentText());
  build();
  if (autoStart) {
    enter('gathering');
  }

  return {
    start() {
      if (destroyed || started) return;
      started = true;
      if (active) enter('gathering');
    },
    setActive(on) {
      if (on === active || destroyed) return;
      active = on;
      if (!started) return;
      if (on) enter(phase);
      else stopWork();
    },
    resize() {
      if (destroyed) return;
      stopWork();
      build();
      if (!started) return;
      if (active) enter(phase);
      else if (phase === 'text') drawRealText();
    },
    triggerNext() {
      if (destroyed || !active || !started) return;
      if (phase === 'text') {
        enter('dissolving');
      }
    },
    destroy() {
      destroyed = true;
      active = false;
      stopWork();
    },
  };
}

type IntroStage = 'entering' | 'centered' | 'docked';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const reduced = ref(false);
const activeText = ref(props.texts[0] || '');
const markLeftPx = ref<number | null>(null);
const renderedMarkSize = ref(props.brandMarkSize);
const renderedMarkWidth = ref(markWidth.value);
const introStage = ref<IntroStage>('docked');

const brandMarkStyle = computed(() => {
  const halfMark = Math.round(renderedMarkWidth.value / 2);
  if (introStage.value === 'entering') {
    return {
      left: `calc(50% - ${halfMark}px)`,
      opacity: 0,
      transform: 'translateY(-50%) scale(1.82)',
      transition: 'none',
    };
  }
  if (introStage.value === 'centered') {
    return {
      left: `calc(50% - ${halfMark}px)`,
      opacity: 1,
      transform: 'translateY(-50%) scale(1.58)',
      transition:
        'opacity 380ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  }
  return {
    left: `${markLeftPx.value ?? 0}px`,
    opacity: 1,
    transform: 'translateY(-50%) scale(1)',
    transition:
      'left 540ms cubic-bezier(0.22, 1, 0.36, 1), transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
  };
});

const normalizedTexts = computed(() =>
  props.texts.length > 0 ? props.texts : ['今天想一起创作什么？'],
);

let engine: Engine | null = null;
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;
let mq: MediaQueryList | null = null;
let rzTimer = 0;
let introRaf = 0;
let introDockTimer = 0;
let introTextTimer = 0;
let isVisible = true;
let lastSize = '';

const syncVisibility = () => {
  engine?.setActive(isVisible && !document.hidden);
};

const handleMotionChange = () => {
  reduced.value = Boolean(mq?.matches);
  if (reduced.value) {
    teardownEngine();
  } else {
    void nextTick(() => setupEngine());
  }
};

const teardownEngine = () => {
  clearTimeout(rzTimer);
  if (introRaf) {
    cancelAnimationFrame(introRaf);
    introRaf = 0;
  }
  clearTimeout(introDockTimer);
  clearTimeout(introTextTimer);
  introDockTimer = 0;
  introTextTimer = 0;
  io?.disconnect();
  io = null;
  ro?.disconnect();
  ro = null;
  engine?.destroy();
  engine = null;
};

const setupEngine = () => {
  teardownEngine();
  const cv = canvasRef.value;
  if (reduced.value || !cv) return;

  const shouldPlayHeroIntro = props.showBrandMark;
  introStage.value = shouldPlayHeroIntro ? 'entering' : 'docked';

  engine = createEngine(
    cv,
    normalizedTexts.value,
    PALETTE,
    { hold: props.holdMs, field: props.fieldMs, travel: props.travelMs },
    props.showBrandMark,
    props.brandMarkSize,
    (text) => {
      activeText.value = text;
    },
    (layout) => {
      if (props.showBrandMark) {
        renderedMarkSize.value = layout.markSize;
        renderedMarkWidth.value = layout.markWidth;
        markLeftPx.value = Math.max(8, layout.textLeft - layout.markGap - layout.markWidth);
      } else {
        markLeftPx.value = null;
      }
    },
    !shouldPlayHeroIntro,
  );
  if (!engine) return;

  if (shouldPlayHeroIntro) {
    introRaf = requestAnimationFrame(() => {
      introRaf = 0;
      introStage.value = 'centered';
    });
    introDockTimer = window.setTimeout(() => {
      introStage.value = 'docked';
    }, 580);
    introTextTimer = window.setTimeout(() => {
      engine?.start();
    }, 700);
  }

  lastSize = `${cv.clientWidth}x${cv.clientHeight}`;
  io = new IntersectionObserver((entries) => {
    isVisible = entries[entries.length - 1].isIntersecting;
    syncVisibility();
  });
  io.observe(cv);

  ro = new ResizeObserver(() => {
    const next = `${cv.clientWidth}x${cv.clientHeight}`;
    if (next === lastSize) return;
    lastSize = next;
    clearTimeout(rzTimer);
    rzTimer = window.setTimeout(() => engine?.resize(), 200);
  });
  ro.observe(cv);
  syncVisibility();
};

const handleClick = () => {
  if (!reduced.value) {
    engine?.triggerNext();
  }
};

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reduced.value = mq.matches;
  mq.addEventListener('change', handleMotionChange);
  document.addEventListener('visibilitychange', syncVisibility);
  activeText.value = normalizedTexts.value[0];
  if (!reduced.value) {
    setupEngine();
  }
});

watch(
  () => [props.texts.join('\0'), props.showBrandMark, props.brandMarkSize],
  () => {
    activeText.value = normalizedTexts.value[0];
    if (!reduced.value && canvasRef.value) {
      setupEngine();
    }
  },
);

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', syncVisibility);
  mq?.removeEventListener('change', handleMotionChange);
  teardownEngine();
});
</script>
