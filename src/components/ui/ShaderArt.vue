<template>
  <div
    :class="className"
    :data-renderer="fallback ? 'css' : 'webgl'"
    data-slot="shader-art"
    :style="{ backgroundColor: resolvedBase, backgroundImage, contain: 'paint' }"
  >
    <canvas
      ref="canvasRef"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 h-full w-full"
      :hidden="fallback"
      tabindex="-1"
    />
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';

export interface ShaderArtColors {
  base?: string;
  accent?: string;
  ink?: string;
}

const props = withDefaults(
  defineProps<{
    /** How fast the field flows: 0 holds the shapes, 1 is calm, up to 4. */
    speed?: number;
    /** Strength of the accent glow, from 0 to 1. */
    intensity?: number;
    /** Size of the shapes: 2 makes them twice as large (0.25 to 4). */
    scale?: number;
    /** The field leans softly towards the pointer. */
    interactive?: boolean;
    /** Holds the current frame. */
    paused?: boolean;
    /** Listen on window pointer events (useful for fixed pointer-events-none backdrops). */
    globalPointer?: boolean;
    /** CSS colours: base, accent, ink. Defaults to Brand Klein Ice Blue. */
    colors?: ShaderArtColors;
    className?: string;
  }>(),
  {
    speed: 0.55,
    intensity: 0.44,
    scale: 1.35,
    interactive: true,
    paused: false,
    globalPointer: false,
    colors: () => ({
      base: '#f8fafc',
      accent: '#3b82f6',
      ink: '#cbd5e1',
    }),
    className: '',
  },
);

type Live = {
  base: string;
  accent: string;
  ink: string;
  speed: number;
  intensity: number;
  scale: number;
  interactive: boolean;
  paused: boolean;
  globalPointer: boolean;
};

type Gl = WebGLRenderingContext;
type Env = { canvas: HTMLCanvasElement; gl: Gl; lost: (on: boolean) => void };
type Scene = NonNullable<ReturnType<typeof buildScene>>;

const RANGE = { intensity: [0, 1, 0.44], scale: [0.25, 4, 1.35], speed: [0, 4, 0.55] } as const;
/** DPR cap, pixel budget (kept lean alongside Hero ParticleAgent), pull easing (per s), start offset, max step (s). */
const LIMITS = { dpr: 2, ease: 3, pixels: 1_200_000, start: 80, step: 0.1 };
const UNIFORMS = ['view', 'field', 'base', 'accent', 'ink'] as const;

const VERTEX = `attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

/** Gradient noise (fbm) warped through itself twice: slow silk whose crests glow with the accent. */
const FRAGMENT = `precision highp float;
uniform vec3 base, accent, ink;
uniform vec4 view, field; // view: size, pointer; field: time, scale, intensity, pull
vec2 hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), e = vec2(1, 0);
  return mix(mix(dot(hash(i), f), dot(hash(i + e), f - e), u.x),
    mix(dot(hash(i + e.yx), f - e.yx), dot(hash(i + 1.0), f - 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    sum += 0.5 * pow(0.45, float(i)) * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(3.1, 1.7);
  }
  return sum;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * view.xy) / min(view.x, view.y), d = uv - view.zw;
  float near = field.w * exp(-dot(d, d) * 5.0), t = field.x * 0.04;
  vec2 p = (uv - d * near * 0.5) * 0.85 / field.y;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + 0.6 * t), fbm(p + 3.0 * q + vec2(8.3, 2.8) - 0.5 * t));
  float v = clamp(0.5 + 1.8 * fbm(p + 2.4 * r), 0.0, 1.0), lift = v + 0.9 * (length(r) - 0.15);
  float light = smoothstep(0.35, 0.7, dot(base, vec3(0.2126, 0.7152, 0.0722)));
  vec3 shade = mix(base * 0.7, mix(base, ink, 0.08), light);
  vec3 color = mix(shade, mix(base, accent, mix(0.12, 0.08, light)), smoothstep(0.2, 0.8, v));
  float halo = pow(smoothstep(0.3, 1.0, lift), 2.0), core = pow(smoothstep(0.7, 1.05, lift), 2.0);
  float glow = (halo + core) * 0.75 * mix(1.0, 0.7, light) + near * 0.3;
  color = mix(color, accent, clamp(glow * field.z, 0.0, 1.0));
  float sheen = exp(-abs(q.x - q.y) * 18.0) * smoothstep(0.3, 0.8, v) * mix(0.1, 0.05, light);
  color = mix(color, ink, core * core * mix(0.4, 0.0, light) * field.z + sheen);
  color = mix(color, shade, smoothstep(0.35, 1.25, length(uv)) * 0.5);
  gl_FragColor = vec4(color + hash(gl_FragCoord.xy + fract(field.x) * 61.0).x / 170.0, 1.0);
}`;

function buildScene(gl: Gl) {
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const stages = { [gl.VERTEX_SHADER]: VERTEX, [gl.FRAGMENT_SHADER]: FRAGMENT };
  for (const [kind, source] of Object.entries(stages)) {
    const shader = gl.createShader(Number(kind));
    if (program && shader) {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.deleteShader(shader);
  }
  if (program) {
    gl.bindAttribLocation(program, 0, 'position');
    gl.linkProgram(program);
  }
  if (!(program && buffer && gl.getProgramParameter(program, gl.LINK_STATUS))) {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const triangle = new Float32Array([-1, -1, 3, -1, -1, 3]);
  gl.bufferData(gl.ARRAY_BUFFER, triangle, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)] as const);
  return { at: Object.fromEntries(at) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>, buffer, program };
}

const READBACK: CanvasRenderingContext2DSettings = { willReadFrequently: true };
let paint: CanvasRenderingContext2D | null | undefined;

function rgbaOf(element: HTMLElement, value: string): number[] {
  paint ??= document.createElement('canvas').getContext('2d', READBACK);
  element.style.backgroundColor = value;
  const fill = getComputedStyle(element).backgroundColor;
  element.style.backgroundColor = '';
  if (!paint) return [0, 0, 0, 0];
  paint.clearRect(0, 0, 1, 1);
  paint.fillStyle = 'transparent';
  paint.fillStyle = fill;
  paint.fillRect(0, 0, 1, 1);
  return [...paint.getImageData(0, 0, 1, 1).data].map((byte) => byte / 255);
}

function over(top: number[], ground: number[]): number[] {
  const alpha = top[3] ?? 0;
  return ground.map((value, i) => (top[i] ?? 0) * alpha + value * (1 - alpha));
}

function within(live: Live, key: keyof typeof RANGE): number {
  const [min, max, preset] = RANGE[key];
  const value = live[key];
  return Number.isFinite(value) ? Math.min(Math.max(value, min), max) : preset;
}

function pixelsFor({ height, width }: { height: number; width: number }): [number, number] {
  const ratio = Math.min(window.devicePixelRatio || 1, LIMITS.dpr);
  const area = Math.max(1, width * height * ratio ** 2);
  const fit = ratio * Math.min(1, Math.sqrt(LIMITS.pixels / area));
  return [
    Math.max(1, Math.floor(width * fit)),
    Math.max(1, Math.floor(height * fit)),
  ];
}

class Field {
  private readonly env: Env;
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly stops: (() => void)[] = [];
  private scene: Scene | null = null;
  private live: Live | null = null;
  private box: { height: number; width: number };
  private onScreen = true;
  private frame = 0;
  private last = 0;
  private time = LIMITS.start;
  private pointer = { over: false, pull: 0, x: 0, y: 0 };
  private useGlobalPointer = false;

  constructor(env: Env, scene: Scene | null, globalPointer: boolean) {
    this.env = env;
    this.useGlobalPointer = globalPointer;
    this.release(scene);
    this.box = env.canvas.getBoundingClientRect();
    this.watch();
  }

  update(live: Live | null) {
    this.live = live ?? this.live;
    if (!this.live || !this.scene) {
      this.wake();
      return;
    }
    const { base, accent, ink } = this.live;
    const read = (value: string) => rgbaOf(this.env.canvas, value);
    const ground = read(base);
    const colours = { accent: read(accent), base: ground, ink: read(ink) };
    for (const [name, rgba] of Object.entries(colours)) {
      const rgb = over(rgba, ground).slice(0, 3);
      this.env.gl.uniform3fv(this.scene.at[name as 'base' | 'accent' | 'ink'], rgb);
    }
    this.wake();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    for (const stop of this.stops) stop();
    this.release(null);
  }

  private release(next: Scene | null) {
    this.env.gl.useProgram(next?.program ?? null);
    this.env.gl.deleteProgram(this.scene?.program ?? null);
    this.env.gl.deleteBuffer(this.scene?.buffer ?? null);
    this.scene = next;
  }

  private watch() {
    const root = this.env.canvas.parentElement ?? this.env.canvas;
    const resize = new ResizeObserver(() => this.see());
    const screen = new IntersectionObserver((seen) => this.see(seen));
    const theme = new MutationObserver(() => this.update(null));
    const attributeFilter = ['class', 'style', 'data-theme'];
    theme.observe(document.documentElement, { attributeFilter });
    theme.observe(root, { attributeFilter });
    try {
      resize.observe(this.env.canvas, { box: 'device-pixel-content-box' });
    } catch {
      resize.observe(this.env.canvas);
    }
    screen.observe(this.env.canvas);

    const moveTarget: EventTarget = this.useGlobalPointer ? window : root;
    const leaveTarget: EventTarget = this.useGlobalPointer ? document.documentElement : root;
    const scheme = matchMedia('(prefers-color-scheme: dark)');

    const on: [EventTarget, string, (event: Event) => void][] = [
      [this.motion, 'change', () => this.wake()],
      [scheme, 'change', () => this.update(null)],
      [document, 'visibilitychange', () => this.wake()],
      [window, 'resize', () => this.see()],
      [moveTarget, 'pointermove', (event) => this.aim(event as PointerEvent)],
      [leaveTarget, 'pointerleave', () => this.aim(null)],
      [this.env.canvas, 'webglcontextlost', (event) => this.rebuild(event)],
      [this.env.canvas, 'webglcontextrestored', (event) => this.rebuild(event)],
    ];

    for (const [target, type, run] of on) {
      target.addEventListener(type, run, type === 'pointermove' ? { passive: true } : undefined);
      this.stops.push(() => target.removeEventListener(type, run));
    }
    this.stops.push(() => [resize, screen, theme].forEach((o) => o.disconnect()));
  }

  private see(seen?: IntersectionObserverEntry[]) {
    this.box = this.env.canvas.getBoundingClientRect();
    this.onScreen = seen && seen.length > 0 ? seen[seen.length - 1].isIntersecting : this.onScreen;
    this.wake();
  }

  private aim(event: PointerEvent | null) {
    const { canvas } = this.env;
    const { height, left, top, width } = canvas.getBoundingClientRect();
    const side = Math.max(1, Math.min(width, height));
    const centreX = left + width / 2;
    const centreY = top + height / 2;
    const x = event ? (event.clientX - centreX) / side : this.pointer.x;
    const y = event ? (centreY - event.clientY) / side : this.pointer.y;
    this.pointer = { ...this.pointer, over: event !== null, x, y };
  }

  private rebuild(event: Event) {
    event.preventDefault();
    const lost = event.type === 'webglcontextlost';
    this.release(lost ? null : buildScene(this.env.gl));
    this.env.lost(!this.scene);
    this.update(null);
  }

  private wake() {
    this.frame ||= requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const { live, motion, onScreen, scene } = this;
    const held = !(live && scene && onScreen) || live.paused || motion.matches;
    const running = !(held || document.hidden);
    const step = running && this.last ? (now - this.last) / 1000 : 0;
    this.last = running ? now : 0;
    this.frame = running ? requestAnimationFrame(this.tick) : 0;
    this.draw(Math.min(step, LIMITS.step));
  };

  private draw(step: number) {
    const { pointer, live, scene } = this;
    const { canvas, gl } = this.env;
    if (!(live && scene)) return;
    const goal = pointer.over && live.interactive ? 1 : 0;
    const ease = 1 - Math.exp(-step * LIMITS.ease);
    const pull = pointer.pull + (goal - pointer.pull) * ease;
    this.pointer = { ...pointer, pull };
    this.time += step * within(live, 'speed');
    const [width, height] = pixelsFor(this.box);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform4fv(scene.at.view, [width, height, pointer.x, pointer.y]);
    gl.uniform4fv(scene.at.field, [this.time, within(live, 'scale'), within(live, 'intensity'), pull]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

const canvasRef = ref<HTMLCanvasElement | null>(null);
const fallback = ref(false);
let fieldInstance: Field | null = null;

const resolvedBase = computed(() => props.colors?.base ?? '#f8fafc');
const resolvedAccent = computed(() => props.colors?.accent ?? '#3b82f6');
const resolvedInk = computed(() => props.colors?.ink ?? '#cbd5e1');

const backgroundImage = computed(() =>
  fallback.value
    ? `radial-gradient(120% 90% at 20% 0%, color-mix(in oklab, ${resolvedAccent.value} 22%, transparent), transparent 70%)`
    : 'none',
);

const buildLive = (): Live => ({
  base: resolvedBase.value,
  accent: resolvedAccent.value,
  ink: resolvedInk.value,
  speed: props.speed,
  intensity: props.intensity,
  scale: props.scale,
  interactive: props.interactive,
  paused: props.paused,
  globalPointer: props.globalPointer,
});

onMounted(() => {
  const canvas = canvasRef.value;
  const gl = canvas?.getContext('webgl', { antialias: false, depth: false }) ?? null;
  const env: Env | null =
    canvas && gl
      ? {
          canvas,
          gl,
          lost: (on) => {
            fallback.value = on;
          },
        }
      : null;
  const scene = gl ? buildScene(gl) : null;
  fieldInstance = env ? new Field(env, scene, props.globalPointer) : null;
  fallback.value = !scene;
  fieldInstance?.update(buildLive());
});

watch(
  () => [
    resolvedBase.value,
    resolvedAccent.value,
    resolvedInk.value,
    props.speed,
    props.intensity,
    props.scale,
    props.interactive,
    props.paused,
  ],
  () => {
    fieldInstance?.update(buildLive());
  },
);

onBeforeUnmount(() => {
  fieldInstance?.dispose();
  fieldInstance = null;
});
</script>
