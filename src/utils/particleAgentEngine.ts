/*
 * Particle Agent WebGL Engine:
 * A faceless figure made of particles that shows what an AI agent is doing:
 * listening, thinking, reading, speaking and more.
 *
 * Plain WebGL, no 3D library. Zero external dependencies.
 */

/* ───────────────────────────── Shapes ───────────────────────────── */

interface Shape {
  pos: Float32Array;
  nor: Float32Array;
}

type Vec3 = [number, number, number];

/** Seeded, so every visit draws the same figure. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Smoothstep; works with the edges in either order. */
function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** A max() that rounds the crease where two profiles meet. */
function smoothMax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function collect(count: number, each: (i: number) => [Vec3, Vec3]): Shape {
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [p, n] = each(i);
    pos.set(p, i * 3);
    nor.set(n, i * 3);
  }
  return { pos, nor };
}

/* ───────────────────────────── Bust ───────────────────────────── */

export const BUST_TOP = 1;
export const BUST_BOTTOM = -1.1;
export const BUST_LIFT = 0.05;

const NECK = 0.16;
const SHOULDER = 1.0;
const COLLAR = -0.1;

function section(y: number) {
  const t = (y - 0.5) / 0.5;
  let hx = 0;
  let hz = 0;
  if (Math.abs(t) < 1) {
    const c = Math.sqrt(1 - t * t);
    hx = 0.37 * c * (1 + 0.3 * t);
    hz = 0.42 * c * (1 + 0.2 * t);
  }

  let bx = 0;
  let bz = 0;
  if (y < 0.3) {
    const slope = NECK + (COLLAR - y) * 1.9;
    bx = -smoothMax(-smoothMax(NECK, slope, 0.16), -SHOULDER, 0.3);
    bz = NECK + 0.14 * smooth(COLLAR, COLLAR - 0.5, y);
  }

  return {
    rx: smoothMax(hx, bx, 0.03),
    rz: smoothMax(hz, bz, 0.03),
    cz: -0.03 + 0.07 * smooth(-0.1, 0.25, y),
    n: 2 + 0.6 * smooth(COLLAR - 0.05, COLLAR - 0.55, y),
  };
}

function bustPoint(y: number, theta: number): Vec3 {
  const { rx, rz, cz, n } = section(y);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [
    rx * Math.sign(c) * Math.abs(c) ** e,
    y,
    cz + rz * Math.sign(s) * Math.abs(s) ** e,
  ];
}

export function buildBust(count: number): Shape {
  const rand = mulberry(7);

  const STEPS = 600;
  const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
  const cdf = new Float32Array(STEPS);
  let total = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = section(BUST_TOP - i * dy);
    const b = section(BUST_TOP - (i + 1) * dy);
    const girth = a.rx + a.rz + b.rx + b.rz;
    const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
    total += girth * slope;
    cdf[i] = total;
  }

  const EPS = 0.004;

  return collect(count, () => {
    const pick = rand() * total;
    let lo = 0;
    let hi = STEPS - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const y = BUST_TOP - (lo + rand()) * dy;

    const { rx, rz } = section(y);
    const big = Math.max(rx, rz) || 1;
    let theta = 0;
    for (let tries = 0; tries < 12; tries++) {
      theta = rand() * Math.PI * 2;
      const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
      if (rand() * big <= speed) break;
    }

    const p = bustPoint(y, theta);

    const a = bustPoint(y, theta + EPS);
    const b = bustPoint(y, theta - EPS);
    const c = bustPoint(y + EPS, theta);
    const d = bustPoint(y - EPS, theta);
    const tu: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const tv: Vec3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = normalize([
      tu[1] * tv[2] - tu[2] * tv[1],
      tu[2] * tv[0] - tu[0] * tv[2],
      tu[0] * tv[1] - tu[1] * tv[0],
    ]);
    const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - section(y).cz) * n[2];
    if (out < 0) n = [-n[0], -n[1], -n[2]];

    p[1] += BUST_LIFT;
    return [p, n];
  });
}

/* ───────────────────────────── Eyes ───────────────────────────── */

export const EYE = {
  x: 0.15,
  y: BUST_LIFT + 0.47,
  halfWidth: 0.066,
  halfHeight: 0.02,
};

export function buildEyes(count: number): Shape {
  const rand = mulberry(83);
  return collect(count, (i) => {
    const side = i % 2 === 0 ? 1 : -1;

    let u = 0;
    let v = 0;
    do {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
    } while (Math.abs(v) > (1 - u * u) ** 0.7);

    const x = side * (EYE.x + u * EYE.halfWidth);
    const y = EYE.y + v * EYE.halfHeight + 0.012 * u;

    const { rx, rz, cz, n } = section(y - BUST_LIFT);
    const fx = Math.min(0.999, Math.abs(x) / rx);
    const depth = (1 - fx ** n) ** (1 / n);
    const z = cz + rz * depth + 0.006;

    return [[x, y, z], normalize([x / (rx * rx), 0, (rz * depth) / (rz * rz)])];
  });
}

/* ───────────────────────────── Engine ───────────────────────────── */

export type FigureState =
  | "idle"
  | "listening"
  | "thinking"
  | "research"
  | "review"
  | "analyse"
  | "voice"
  | "reading"
  | "halo"
  | "speaking"
  | "error"
  | "asleep"
  | "streaming";

export type ParticleAgentState = Exclude<FigureState, "halo">;

export const UNITS_PER_SLOT = 2.25;

export const PARTICLE_AGENT_STATES: {
  id: ParticleAgentState;
  label: string;
  labelZh: string;
  note: string;
  noteZh: string;
}[] = [
  {
    id: "idle",
    label: "Idle",
    labelZh: "待机",
    note: "At rest. Looks at the cursor; particles part around it.",
    noteZh: "待机状态：头部随光标自然转视，粒子在指针周围柔顺避让并泛起微光。",
  },
  {
    id: "listening",
    label: "Listening",
    labelZh: "倾听",
    note: "Head dips forward and the face brightens, as if leaning in.",
    noteZh: "倾听状态：微微俯首靠近输入区，面部轮廓光晕点亮，准备接收指令。",
  },
  {
    id: "thinking",
    label: "Thinking",
    labelZh: "深度思考",
    note: "Looks up and away. Bands of light circle the head; waves climb the body.",
    noteZh: "深度思考：抬首凝思，多层思维光带绕颅流转，能量波自肩颈向上攀升。",
  },
  {
    id: "voice",
    label: "Voice",
    labelZh: "声纹交互",
    note: "Rings spread from both ears, pulsing with the voice.",
    noteZh: "声纹交互：声波同心环从双耳扩散并随语流律动起伏。",
  },
  {
    id: "research",
    label: "Research",
    labelZh: "检索扫描",
    note: "A turning grid of latitude and longitude.",
    noteZh: "检索扫描：经纬线全息网格沿体表缓速旋转，构建空间索引。",
  },
  {
    id: "review",
    label: "Review",
    labelZh: "文本审阅",
    note: "A beam sweeps down the face, leaving lines of text behind it.",
    noteZh: "文本审阅：扫描光束自头顶向下掠过，在体表留下逐行排布的文本纹理。",
  },
  {
    id: "analyse",
    label: "Analyse",
    labelZh: "量化分析",
    note: "Columns rise and fall through the chest.",
    noteZh: "量化分析：多维数据柱状光柱在胸廓间动态升降并伴随顶盖高亮。",
  },
  {
    id: "reading",
    label: "Reading",
    labelZh: "阅读聚焦",
    note: "Two eyes open, blink, and flick along a line of text.",
    noteZh: "阅读聚焦：双眸光隙开启并自然眨动，视线沿行间快速扫视。",
  },
  {
    id: "speaking",
    label: "Speaking",
    labelZh: "语音播报",
    note: "A voice line where a mouth would be, opening into a waveform as it talks.",
    noteZh: "语音播报：唇部微光波形随音节开合振动。",
  },
  {
    id: "streaming",
    label: "Streaming",
    labelZh: "流式输出",
    note: "Particles keep leaving both sides of the head and fading out.",
    noteZh: "流式输出：星尘粒子持续自头部两侧向外飘散并渐隐释放。",
  },
  {
    id: "error",
    label: "Error",
    labelZh: "异常扰动",
    note: "Slices of the figure slip sideways and flare.",
    noteZh: "异常扰动：人物切片发生高频横向错位并伴随警示脉冲闪烁。",
  },
  {
    id: "asleep",
    label: "Asleep",
    labelZh: "休眠待命",
    note: "Head dropped, light almost out, breathing slowly.",
    noteZh: "休眠待命：低垂头颅、亮度收敛，随慢速呼吸节律微弱起伏。",
  },
];

const HUG_CUT = -0.72;
const HUG_GAIN = 1;

const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aSeed;
attribute float aKind;  // 0: the surface. 1: an eye. 2: a halo ring. 3: an arm. 4: a hand. 5: a multimodal orbit track.
attribute vec3 aArm;    // limbs only. x: how far along (0 shoulder..1 hand, or along a line/ring), y: around or across, z: which arm (0 right, 1 left)

uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uSize;
uniform float uTime;

uniform vec2 uBody;     // yaw, pitch of the whole figure
uniform vec2 uHead;     // extra yaw, pitch of the head, bending at the neck
uniform float uRoll;    // sideways tilt of the head, bending at the neck
uniform vec3 uPointer;  // xy: where it is, in shape units; z: presence 0..1
uniform vec2 uRipple;   // seconds since it started, strength

uniform float uListen;
uniform float uThink;
uniform float uGrid;
uniform float uRows;
uniform float uBars;
uniform float uVoice;
uniform float uEyes;
uniform float uHalo;
uniform float uHaloStyle;
uniform float uSpeak;
uniform float uGlitch;
uniform float uSleep;
uniform float uShed;
uniform float uLevel;
uniform vec2 uMouth;

// THE RIG, already in shape units (see Rig). 0 is the arm on the viewer's
// right, 1 the one on the left.
uniform vec4 uArmA0;
uniform vec4 uArmA1;
uniform vec4 uArmB0;
uniform vec4 uArmB1;
uniform vec4 uArmC0;
uniform vec4 uArmC1;
uniform vec4 uRect0;
uniform vec4 uRect1;
uniform vec4 uOcc;
uniform vec2 uOccOn;
uniform vec4 uHug;
uniform vec3 uHugOn;
uniform vec3 uHugFlow;
uniform float uPx;
uniform float uDpr;
uniform float uDensity;
uniform float uLightTheme;

varying float vAlpha;
varying vec3 vColor;
varying float vSpec;
varying vec3 vGlint;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};
const float HUG_CUT = ${HUG_CUT.toFixed(3)};
const float HUG_SINK = 0.3;
uniform float uHugGain;
const vec2 EYE = vec2(${EYE.x.toFixed(3)}, ${EYE.y.toFixed(3)});
const vec2 EYE_HALF = vec2(${EYE.halfWidth.toFixed(3)}, ${EYE.halfHeight.toFixed(3)});

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

// A point s (0..1) of the way round a rounded rectangle, starting at the
// middle of its left side and going up, over and round. r is the
// rectangle (left, top, right, bottom; y up), k the corner radius.
vec2 roundRect(float s, vec4 r, float k) {
  vec2 c = vec2(r.x + r.z, r.y + r.w) * 0.5;
  vec2 h = max(vec2(r.z - r.x, r.y - r.w) * 0.5, vec2(0.0001));
  k = min(k, min(h.x, h.y));
  float sx = h.x - k;
  float sy = h.y - k;
  float arc = 1.5708 * k;
  float total = 4.0 * sx + 4.0 * sy + 4.0 * arc;
  float d = fract(s) * total;
  float e1 = sy;
  float e2 = e1 + arc;
  float e3 = e2 + 2.0 * sx;
  float e4 = e3 + arc;
  float e5 = e4 + 2.0 * sy;
  float e6 = e5 + arc;
  float e7 = e6 + 2.0 * sx;
  float e8 = e7 + arc;
  vec2 q = vec2(-h.x, -sy + d - e8);
  if (d < e1) q = vec2(-h.x, d);
  else if (d < e2) q = vec2(-sx, sy) + k * vec2(cos(3.1416 - (d - e1) / k), sin(3.1416 - (d - e1) / k));
  else if (d < e3) q = vec2(-sx + d - e2, h.y);
  else if (d < e4) q = vec2(sx, sy) + k * vec2(cos(1.5708 - (d - e3) / k), sin(1.5708 - (d - e3) / k));
  else if (d < e5) q = vec2(h.x, sy - (d - e4));
  else if (d < e6) q = vec2(sx, -sy) + k * vec2(cos(-(d - e5) / k), sin(-(d - e5) / k));
  else if (d < e7) q = vec2(sx - (d - e6), -h.y);
  else if (d < e8) q = vec2(-sx, -sy) + k * vec2(cos(-1.5708 - (d - e7) / k), sin(-1.5708 - (d - e7) / k));
  return c + q;
}

// Yaw about y, then pitch about x.
vec3 turn(vec3 v, vec2 by) {
  float cy = cos(by.x);
  float sy = sin(by.x);
  float cp = cos(by.y);
  float sp = sin(by.y);
  vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
}

void main() {
  vec3 n0 = normalize(aNor + 0.0001);

  float surface = 1.0 - step(0.5, aKind);
  float isEye = step(0.5, aKind) * (1.0 - step(1.5, aKind));
  float isRing = step(1.5, aKind) * (1.0 - step(2.5, aKind));
  float isTube = step(2.5, aKind) * (1.0 - step(3.5, aKind));
  float isHand = step(3.5, aKind) * (1.0 - step(4.5, aKind));
  float isOrbit = step(4.5, aKind);
  float isLimb = isTube + isHand;

  float hy = aPos.y - CHIN;
  float head = smoothstep(0.08, 0.26, hy);
  float front = smoothstep(0.0, 0.6, n0.z);
  float around = atan(aPos.x, aPos.z);

  float glow = 0.0;
  float lift = 0.0;

  // LISTENING
  glow += uListen * head * front * 0.16;

  // RIPPLE
  float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
  float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
  glow += ring * 0.8;
  lift += ring * 0.05;

  // THINKING
  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.55, streak * 1.1, head);
  lift += uThink * head * streak * 0.035 * (0.5 + aSeed.z);

  // RESEARCH
  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.9;

  // REVIEW
  float row = floor(aPos.y * 14.0);
  float inked = step(fract(aPos.y * 14.0), 0.3) * step(0.12, hash(row + 3.0));
  float belowChin = CHIN - aPos.y;
  float pageHalf = max(
    0.4 * smoothstep(0.1, -0.05, belowChin),
    clamp(0.16 + (belowChin - 0.1) * 1.9, 0.2, 1.0)
  );
  float across = mix(aPos.x / (pageHalf * 1.8), around / 3.7, head) + 0.5;
  float text = inked * step(0.0, across) * step(across, 0.7 + 0.3 * hash(row));
  float page = mix(front, smoothstep(-0.45, 0.0, n0.z), head);
  float pass = min(fract(uTime * 0.28) / 0.6, 1.0);
  float beamY = 1.15 - pass * 2.4;
  float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
  float ink = mix(0.62, 0.34, head);
  glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * ink + beam * 0.5);

  // ANALYSE
  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);

  // VOICE
  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
  lift += uVoice * spread * uLevel * 0.08;

  // READING
  float blinkAt = fract(uTime * 0.23);
  float shut = smoothstep(0.0, 0.03, blinkAt) * (1.0 - smoothstep(0.03, 0.09, blinkAt));
  float open = uEyes * (1.0 - 0.93 * shut);
  float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
  float gaze = (stop - 0.5) * 0.05 * uEyes;
  vec3 home = aPos;
  if (isEye > 0.5) {
    home.y = EYE.y + (home.y - EYE.y) * open;
    home.x += gaze;
  }
  float eyeSide = sign(aPos.x - gaze + 0.0001);
  vec2 fromEye = vec2(abs(aPos.x - gaze) - EYE.x, aPos.y - EYE.y);
  vec2 eyeSq = EYE_HALF * EYE_HALF;
  float halo = exp(-(fromEye.x * fromEye.x / (3.2 * eyeSq.x) + fromEye.y * fromEye.y / (10.0 * eyeSq.y)));
  float drawn = open * exp(-(fromEye.x * fromEye.x / (2.0 * eyeSq.x) + fromEye.y * fromEye.y / (4.4 * eyeSq.y))) * front * head * surface;
  float lineX = clamp(fromEye.x, -EYE_HALF.x * 0.8, EYE_HALF.x * 0.8);
  float outer = smoothstep(EYE.x - 1.7 * EYE_HALF.x, EYE.x - 0.9 * EYE_HALF.x, abs(aPos.x - gaze));
  float bridge = exp(-(aPos.x * aPos.x / (0.5 * EYE.x * EYE.x) + fromEye.y * fromEye.y / (14.0 * eyeSq.y)));
  home.x += eyeSide * (lineX - fromEye.x) * drawn * 0.55 * outer;
  home.y -= fromEye.y * drawn * 0.55 * outer;
  glow += drawn * 0.7 + open * (halo * 0.45 + bridge * 0.22) * front * head * surface;
  lift -= open * halo * outer * front * head * 0.03;
  vec2 inEye = vec2(abs(aPos.x) - EYE.x, aPos.y - EYE.y) / EYE_HALF;
  float core = exp(-(inEye.x * inEye.x * 1.1 + inEye.y * inEye.y * 2.6));

  // SPEAKING
  float spoken = step(0.0, uMouth.x);
  float babble = abs(sin(uTime * 7.0) * sin(uTime * 2.3 + 1.0)) * (0.6 + 0.4 * sin(uTime * 13.0));
  float mouthHalf = mix(0.21, 0.085 * mix(1.0, uMouth.y, 0.35), spoken);
  float mouthX = aPos.x / mouthHalf;
  float lips = max(0.0, 1.0 - abs(mouthX));
  float waveform = (0.01 + 0.075 * babble * abs(sin(aPos.x * 46.0 + uTime * 9.0))) * lips;
  float slit = (0.005 + 0.024 * max(uMouth.x, 0.0)) * max(0.0, 1.0 - mouthX * mouthX);
  float wave = mix(waveform, slit, spoken);
  float mouthY = abs(aPos.y - (CHIN + 0.3));
  glow += uSpeak * step(mouthY, wave) * front * surface * mix(1.3, 0.6, spoken);

  // ERROR
  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  home.x += uGlitch * slip * 0.22 * surface;
  glow += uGlitch * abs(slip) * 0.9;

  // ASLEEP
  home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);

  // STREAMING
  float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  home += leaving * 0.9 * vec3(
    sign(aPos.x) * trip * (0.5 + aSeed.z),
    trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3,
    (aSeed.x - 0.16) * trip
  );
  glow += leaving * (1.0 - trip) * 0.6;
  float fade = 1.0 - leaving * trip;

  // HALO
  float isDisc = step(0.5, uHaloStyle) * step(uHaloStyle, 1.5);
  float isComet = step(1.5, uHaloStyle) * step(uHaloStyle, 2.5);
  float isCrown = step(2.5, uHaloStyle);
  float ringTip = 0.22 - 0.02 * isDisc - 0.14 * isCrown;
  float ringSwing = uTime * (0.45 - 0.15 * isDisc - 0.2 * isComet - 0.15 * isCrown);
  vec3 ringAxis = vec3(sin(ringTip) * cos(ringSwing), cos(ringTip), sin(ringTip) * sin(ringSwing));
  vec3 ringU = normalize(cross(vec3(0.0, 1.0, 0.0), ringAxis));
  vec3 ringV = cross(ringAxis, ringU);
  vec3 ringC = vec3(0.0, CHIN + 1.17 + 0.04 * isDisc + 0.03 * isCrown + 0.015 * sin(uTime * 0.9), 0.0);
  float ringR = uHalo * (0.42 + 0.08 * isDisc - 0.15 * isCrown);
  float ringHalf = 0.016 + 0.08 * isDisc - 0.004 * isCrown;
  float cometSpeed = 0.32;

  vec3 fromRing = aPos - ringC;
  float off = dot(fromRing, ringAxis);
  vec3 inPlane = fromRing - off * ringAxis;
  float gap = max(abs(length(inPlane) - ringR) - ringHalf, 0.0);
  float shine = exp(-(gap * gap + off * off) / 0.03);
  float castTail = pow(fract(atan(dot(inPlane, ringV), dot(inPlane, ringU)) / 6.283 - uTime * cometSpeed), 2.5);
  glow += uHalo * surface * shine * mix(0.45, 1.3 * castTail, isComet);

  float trail = 0.0;
  if (isRing > 0.5) {
    float angle = aSeed.x * 6.283;
    float across = aSeed.y * 2.0 - 1.0;
    float run = fract(aSeed.x - uTime * cometSpeed);
    float tail = pow(run, 2.5);
    float width = ringHalf * mix(1.0, (0.25 + 1.5 * tail) * sqrt(smoothstep(1.0, 0.965, run)), isComet);
    float radius = ringR + uHalo * across * width;
    home = ringC
      + radius * (cos(angle) * ringU + sin(angle) * ringV)
      + ringAxis * (aSeed.z - 0.5) * 0.008;

    float body = 1.0 - across * across;
    float band = body * (0.7 + 0.2 * sin(angle - uTime * 1.1));
    float groove = smoothstep(-0.2, 0.3, sin(across * 11.0 + 1.0));
    float disc = (0.05 + 0.17 * groove) * (1.0 - 0.45 * aSeed.y) * smoothstep(1.0, 0.8, abs(across));
    float comet = body * (0.04 + 1.5 * tail);
    float crown = body * (0.8 + 0.15 * sin(uTime * 1.6));
    trail = uHalo * mix(mix(mix(band, disc, isDisc), comet, isComet), crown, isCrown);

    vec2 inHead = vec2(home.x / 0.48, (home.y - CHIN - 0.52) / 0.56);
    float hidden = smoothstep(0.02, -0.06, home.z) * smoothstep(1.0, 0.86, dot(inHead, inHead));
    trail *= (1.0 - hidden) * mix(0.55, 1.0, smoothstep(-0.3, 0.2, home.z));
  }

  // LIMBS
  float side = aArm.z;
  float sx = 1.0 - 2.0 * side;
  vec4 armA = mix(uArmA0, uArmA1, side);
  vec4 armB = mix(uArmB0, uArmB1, side);
  vec4 armC = mix(uArmC0, uArmC1, side);
  vec4 armR = mix(uRect0, uRect1, side);
  vec2 shoulder = turn(vec3(sx * 0.8, CHIN - 0.66, 0.0), uBody).xy;
  vec2 restHand = shoulder + vec2(sx * 0.12, -1.1);
  vec2 hand = mix(restHand, armA.xy, armA.z);
  vec2 limb = hand - shoulder;
  float reachLen = max(length(limb), 0.0001);
  vec2 outward = vec2(-limb.y, limb.x) / reachLen * sx;
  vec2 elbow = (shoulder + hand) * 0.5 + outward * mix(0.06, armA.w, armA.z) * reachLen;
  float along = aArm.x;
  vec2 spine = mix(mix(shoulder, elbow, along), mix(elbow, hand, along), along);
  vec2 heading = normalize(mix(elbow - shoulder, hand - elbow, along) + 0.00001);
  vec2 sideways = vec2(-heading.y, heading.x);
  float phi = aArm.y * 6.283;
  float girth = mix(0.075, 0.05, along);
  vec3 tubeP = vec3(spine + sideways * cos(phi) * girth, 0.05 + sin(phi) * girth);
  vec3 tubeN = vec3(sideways * cos(phi), sin(phi));

  vec3 knotDir = normalize(aSeed - 0.5 + 0.0001);
  vec3 knot = knotDir * 0.05 * pow(aArm.y, 0.33);
  vec2 handP = hand + knot.xy;
  float dusty = step(0.45, aSeed.x) * armC.x;
  float lineW = smoothstep(along * 0.5, along * 0.5 + 0.5, armB.z) * (1.0 - dusty);
  vec2 run = armB.xy - hand;
  vec2 runN = vec2(-run.y, run.x) / max(length(run), 0.0001);
  float glowGrain = step(aSeed.z, 0.25);
  vec2 lineP = hand + run * along + runN * (aArm.y - 0.5) * uPx * mix(2.2, 16.0, glowGrain);
  float ringW = smoothstep(along * 0.6, along * 0.6 + 0.4, armB.w);
  vec2 ringP = roundRect(along + 0.01 * sin(uTime * 0.6), armR, 10.0 * uPx)
    + (vec2(aArm.y, aSeed.z) - 0.5) * uPx * 4.0;
  float age = fract(uTime * 1.3 + aSeed.y * 5.0);
  vec2 puff = (vec2(aSeed.z, aArm.y) - 0.5) * 2.0;
  vec2 dustP = hand + (puff * 14.0 + vec2(-22.0, 12.0) * age) * age * uPx;
  vec2 extP = mix(mix(handP, lineP, lineW), ringP, ringW);
  extP = mix(extP, dustP, dusty);

  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );
  vec3 p = home + (drift * 0.007 + n0 * lift) * surface;

  // POSE
  float bend = smoothstep(-0.05, 0.3, hy);
  vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);
  p = turn(p - pivot, uHead * bend);
  vec3 n = turn(n0, uHead * bend);
  float cr = cos(uRoll * bend);
  float sr = sin(uRoll * bend);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z) + pivot;
  n = vec3(cr * n.x - sr * n.y, sr * n.x + cr * n.y, n.z);
  p = turn(p, uBody);
  n = turn(n, uBody);

  // Limbs replace all of that with their own place. aPos is where the
  // springs have them, which is the origin once they have arrived.
  vec3 limbP = mix(tubeP + vec3(drift.xy * 0.004, 0.0), vec3(extP, knot.z * (1.0 - max(lineW, ringW))), isHand) + aPos;
  p = mix(p, limbP, isLimb);
  n = mix(n, mix(tubeN, knotDir, isHand), isLimb);

  // MULTIMODAL ORBIT TRACKS (3 tilted elliptical rings + carrier nodes)
  float orbitTrack = 0.0;
  float orbitAlpha = 0.0;
  float orbitNode = 0.0;
  if (isOrbit > 0.5) {
    orbitTrack = min(floor(aSeed.x * 3.0), 2.0);
    float isT1 = step(0.5, orbitTrack) * (1.0 - step(1.5, orbitTrack));
    float isT2 = step(1.5, orbitTrack);
    float isT0 = 1.0 - isT1 - isT2;

    float baseFrac = fract(aSeed.x * 3.0);
    float orbitSpeed = mix(0.24, 0.58, clamp(uThink + uShed + uGrid + uVoice + uBars, 0.0, 1.0));
    float trackSpeed = orbitSpeed * (isT0 * 1.0 + isT1 * -0.82 + isT2 * 0.66);
    float nodeAngle = uTime * trackSpeed + orbitTrack * 2.0944;

    orbitNode = step(0.78, aSeed.z);
    float dustAngle = baseFrac * 6.2832 + uTime * trackSpeed * 0.35;

    float rx = isT0 * 0.90 + isT1 * 0.98 + isT2 * 1.06;
    float rz = isT0 * 0.58 + isT1 * 0.66 + isT2 * 0.62;
    float tiltZ = isT0 * 0.34 + isT1 * -0.44 + isT2 * 0.14;
    float tiltX = isT0 * 0.26 + isT1 * 0.18 + isT2 * -0.32;
    float cyOrbit = CHIN + (isT0 * 0.24 + isT1 * 0.36 + isT2 * 0.12);

    // Smooth gossamer dust ring point
    vec3 dustP = vec3(cos(dustAngle) * rx, (aSeed.y - 0.5) * 0.012, sin(dustAngle) * rz);

    // Crisp spherical carrier node centered on the track
    float sPhi = fract(aSeed.x * 29.1) * 6.2832;
    float sCos = aSeed.y * 2.0 - 1.0;
    float sSin = sqrt(max(0.0, 1.0 - sCos * sCos));
    float sRad = 0.044 * pow(fract(aSeed.z * 17.3), 0.33);
    vec3 sphereOff = vec3(sSin * cos(sPhi), sCos, sSin * sin(sPhi)) * sRad;
    vec3 nodeP = vec3(cos(nodeAngle) * rx, 0.0, sin(nodeAngle) * rz) + sphereOff;

    vec3 op = mix(dustP, nodeP, orbitNode);
    float cxo = cos(tiltX);
    float sxo = sin(tiltX);
    op = vec3(op.x, cxo * op.y - sxo * op.z, sxo * op.y + cxo * op.z);
    float czo = cos(tiltZ);
    float szo = sin(tiltZ);
    op = vec3(czo * op.x - szo * op.y, szo * op.x + czo * op.y, op.z);
    op.y += cyOrbit + sin(uTime * 0.7 + orbitTrack * 1.7) * 0.025;
    op = turn(op, uBody * 0.65);

    p = op;
    n = normalize(mix(op, sphereOff + vec3(0.0, 0.001, 0.0), orbitNode) + vec3(0.0, 0.001, 0.0));

    // Occlude rear orbit particles passing behind the bust silhouette
    vec2 headMask = vec2(op.x / 0.44, (op.y - (CHIN + 0.5)) / 0.56);
    float behindHead = smoothstep(0.06, -0.14, op.z) * smoothstep(1.05, 0.78, dot(headMask, headMask));
    vec2 torsoMask = vec2(op.x / 0.82, (op.y - (CHIN - 0.38)) / 0.55);
    float behindTorso = smoothstep(0.06, -0.14, op.z) * smoothstep(1.05, 0.72, dot(torsoMask, torsoMask));
    float occBust = 1.0 - max(behindHead, behindTorso);

    float depthFade = mix(0.60, 1.0, smoothstep(-0.6, 0.5, op.z));
    float dustTrail = 0.28 + 0.16 * sin(dustAngle * 2.0 - nodeAngle * 2.0);
    float nodeGlow = 0.78 + 0.18 * sin(uTime * 2.4 + orbitTrack * 2.0);
    float densityFade = smoothstep(0.35, 0.72, uDensity);
    orbitAlpha = mix(dustTrail, nodeGlow, orbitNode) * occBust * depthFade * densityFade * (1.0 - 0.85 * uSleep) * (1.0 - uHugOn.x);
  }

  const float FILLET_X = 0.4;
  const float FILLET_Y = 0.26;
  const float BUST_HALF = 1.1;
  float filletU = clamp(1.0 - (p.y - HUG_CUT) / FILLET_Y, 0.0, 1.0);
  float flare = FILLET_X * (1.0 - sqrt(1.0 - filletU * filletU));
  p.x *= 1.0 + flare / BUST_HALF * surface * (1.0 - isLimb) * (1.0 - isOrbit) * uHugOn.x;

  float persp = CAMERA / (CAMERA - p.z);
  vec2 screen = p.xy * persp;

  // THE HUG
  float hugPick = fract(aSeed.x * 17.3 + aSeed.y * 5.1);
  float hugGrain = surface * max(step(aPos.y, HUG_CUT - HUG_SINK), step(hugPick, 0.26));
  vec2 hugMid = vec2(uHug.x + uHug.z, uHug.y + uHug.w) * 0.5;
  vec2 hugHalf = max(vec2(uHug.z - uHug.x, uHug.y - uHug.w) * 0.5, vec2(0.0001));
  float hugK = min(uHugFlow.z, min(hugHalf.x, hugHalf.y));
  float hugPer = 4.0 * (hugHalf.x - hugK) + 4.0 * (hugHalf.y - hugK) + 6.2832 * hugK;
  float hugTop = ((hugHalf.y - hugK) + 1.5708 * hugK + (hugHalf.x - hugK)) / hugPer;
  float hugTurn = fract(aSeed.y * 3.7 + aSeed.z);
  float hugGo = clamp(uHugOn.x * 1.6 - hugTurn * 0.6, 0.0, 1.0);
  float hugSide = mix(-1.0, 1.0, step(0.0, aPos.x));
  float hugFrom = clamp(abs(aPos.x) / (hugPer * 0.5), 0.0, 1.0);
  float hugTo = fract(abs(aSeed.x - 0.5) * 2.0 + uHugFlow.y * 0.016);
  float hugFar = mix(hugFrom, hugTo, smoothstep(0.25, 1.0, hugGo));
  float hugW = hugGrain * smoothstep(0.0, 0.3, hugGo);
  float hugSoft = step(aSeed.z, 0.4);
  vec2 hugJit = vec2(sin(aSeed.y * 91.7), cos(aSeed.y * 57.3)) * fract(aSeed.z * 7.31);
  vec2 hugP = roundRect(hugTop + hugSide * hugFar * 0.5, uHug, uHugFlow.z);
  vec2 hugQ = (hugP - hugMid) / hugHalf;
  float hugUpright = step(abs(hugQ.y), abs(hugQ.x));
  vec2 hugIn = -mix(vec2(0.0, sign(hugQ.y)), vec2(sign(hugQ.x), 0.0), hugUpright);
  hugIn *= mix(1.0, 0.0, (1.0 - hugUpright) * step(0.0, hugQ.y));
  float hugDeep = fract(aSeed.z * 23.7);
  hugDeep *= hugDeep;
  hugP += (hugJit * mix(1.4, mix(3.5, 7.0, uHugFlow.x), hugSoft) + drift.xy * 1.2 * uHugFlow.x
    + hugIn * hugSoft * hugDeep * mix(16.0, 24.0, uHugFlow.x)) * uPx;
  float scanW = uHugOn.y * step(0.84, aSeed.z);
  float scanWake = step(aSeed.y, 0.45) * fract(aSeed.y * 13.7);
  vec2 scanP = vec2(mix(uHug.x, uHug.z, fract(aSeed.x * 3.0 + aSeed.y)), uHugOn.z)
    + vec2(0.0, (hugJit.y * 1.2 + scanWake * 30.0) * uPx);
  hugP = mix(hugP, scanP, scanW);
  screen = mix(screen, hugP, hugW);

  // POINTER
  vec2 away = screen - uPointer.xy;
  float near = exp(-dot(away, away) * 14.0) * uPointer.z * (1.0 - isLimb) * (1.0 - isOrbit);
  screen += normalize(away + 0.0001) * near * 0.09;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  // LIGHTING
  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  float light = 0.07 + 0.45 * key * key + 1.1 * rim + 0.7 * pow(bounce, 3.0);
  light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyes))));
  light += glow + near * 0.45;
  light = mix(light, 0.8 * open * core, isEye);
  light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
  light *= fade;
  light *= mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing));

  float hemY = mix(aPos.y, mix(tubeP.y, hand.y, isHand), isLimb);
  float hem = smoothstep(-1.0, -0.3, hemY);
  hem = mix(hem, smoothstep(-0.92, -0.62, hemY), uRows);
  float heldDepth = (HUG_CUT - p.y) / HUG_SINK;
  float heldOval = length(vec2(p.x / (BUST_HALF + FILLET_X), max(heldDepth, 0.0)));
  float heldHem = mix(mix(0.6, 1.0, smoothstep(HUG_CUT, HUG_CUT + 0.3, hemY)),
    0.6 * (1.0 - smoothstep(0.15, 1.0, heldOval)), step(0.0, heldDepth));
  hem = mix(hem, max(hem * step(heldDepth, 0.0), heldHem), uHugOn.x * surface);
  float reaching = smoothstep(0.0, 0.25, armA.z);
  light *= mix(hem, mix(hem, 1.0, armA.z) * reaching, isLimb);
  light *= 0.85 + 0.15 * sin(uTime * 1.3 + aSeed.x * 40.0);
  light = mix(light, trail, isRing);
  light *= mix(uDensity, 1.0, isHand);
  float lineLight = mix(0.85, 0.16, glowGrain);
  float ringLight = 0.42 + 0.2 * sin(uTime * 2.2 + along * 18.0);
  float handLight = mix(light * 0.22, mix(lineLight, ringLight, ringW), max(lineW, ringW));
  handLight = mix(handLight, (1.0 - age) * 0.75, dusty);
  light = mix(light, handLight, isHand);

  float hugDense = clamp(hugPer / uPx / 2400.0, 0.3, 1.8) * uHugGain;
  float hugLight = (0.3 + 0.18 * uHugFlow.x * sin(hugFar * 16.0 - uHugFlow.y * 2.2)) * mix(1.0, 0.3 * (1.0 - hugDeep), hugSoft) * hugDense;
  hugLight *= mix(1.0, smoothstep(0.0, 0.05, hugTo) * smoothstep(1.0, 0.95, hugTo), uHugFlow.x);
  hugLight = mix(0.5, hugLight, smoothstep(0.5, 1.0, hugGo));
  hugLight = mix(hugLight, mix(0.5, 0.16 * (1.0 - scanWake), step(0.001, scanWake)), scanW);
  float hugUnder = (1.0 - hugUpright) * step(0.0, hugQ.y)
    * smoothstep(BUST_HALF + FILLET_X + 0.1, BUST_HALF - 0.1, abs(hugP.x)) * (1.0 - scanW);
  hugLight *= 1.0 - 0.85 * hugUnder;
  light = mix(light, hugLight, hugW);

  float inside = step(uOcc.x, screen.x) * step(screen.x, uOcc.z) * step(uOcc.w, screen.y) * step(screen.y, uOcc.y);
  vec4 core4 = uOcc + vec4(uOccOn.y, -uOccOn.y, -uOccOn.y, uOccOn.y);
  float deep = step(core4.x, screen.x) * step(screen.x, core4.z) * step(core4.w, screen.y) * step(screen.y, core4.y);
  light *= 1.0 - mix(inside * uOccOn.x * (1.0 - hugW), deep * armC.z, isLimb);

  // OPTICAL SAPPHIRE-GLASS MATERIAL SHADING
  float heightGrad = smoothstep(-0.75, 0.9, aPos.y);
  float energy = clamp(glow * 0.95 + near * 0.7, 0.0, 1.0);
  float rimFactor = pow(clamp(rim, 0.0, 1.0), 0.85);

  // Light theme (over ice-blue ShaderArt): deep sapphire-slate core -> royal cobalt -> Klein Blue / sky-cyan Fresnel rim
  vec3 lightCore = mix(vec3(0.08, 0.16, 0.36), vec3(0.14, 0.33, 0.76), clamp(heightGrad * 0.72 + key * 0.28, 0.0, 1.0));
  vec3 lightRimTint = mix(vec3(0.15, 0.44, 0.96), vec3(0.06, 0.67, 0.96), clamp(0.35 + 0.45 * heightGrad + 0.2 * aSeed.y, 0.0, 1.0));
  vec3 lightBody = mix(lightCore, lightRimTint, rimFactor * 0.78);
  vec3 lightEnergy = mix(vec3(0.05, 0.65, 0.95), vec3(0.39, 0.40, 0.96), 0.35 + 0.35 * sin(aPos.y * 4.0 + uTime * 1.4));
  lightBody = mix(lightBody, lightEnergy, energy * 0.78);
  lightBody = mix(lightBody, vec3(0.90, 0.22, 0.32), uGlitch * clamp(glow * 1.4, 0.0, 1.0));
  lightBody = mix(lightBody, vec3(0.75, 0.36, 0.08), armC.y * isHand);

  // Dark theme (over Klein Blue MainFooter): frost-white crystal core + ice-cyan Fresnel rim
  vec3 darkCore = vec3(0.95, 0.98, 1.0);
  vec3 darkRimTint = vec3(0.62, 0.90, 1.0);
  vec3 darkBody = mix(darkCore, darkRimTint, rimFactor * 0.58 + energy * 0.28);
  darkBody = mix(darkBody, vec3(1.0, 0.62, 0.66), uGlitch * clamp(glow * 1.2, 0.0, 1.0));
  darkBody = mix(darkBody, vec3(1.0, 0.72, 0.44), armC.y * isHand);

  // Orbit track colors: Klein Blue / Sky Cyan / Indigo Prism (light) or frost tints (dark)
  float isO1 = step(0.5, orbitTrack) * (1.0 - step(1.5, orbitTrack));
  float isO2 = step(1.5, orbitTrack);
  vec3 orbitLight = mix(mix(vec3(0.15, 0.39, 0.92), vec3(0.05, 0.65, 0.91), isO1), vec3(0.39, 0.40, 0.95), isO2);
  vec3 orbitDark = mix(mix(vec3(0.92, 0.97, 1.0), vec3(0.66, 0.92, 1.0), isO1), vec3(0.80, 0.84, 1.0), isO2);
  vec3 orbitCol = mix(orbitDark, orbitLight, uLightTheme);

  vec3 baseColor = mix(darkBody, lightBody, uLightTheme);
  vColor = mix(baseColor, orbitCol, isOrbit);
  vGlint = mix(vec3(1.0), vec3(0.78, 0.93, 1.0), uLightTheme);
  vSpec = clamp(rim * 0.7 + energy * 0.85 + isOrbit * 0.65, 0.0, 1.0) * (0.5 + 0.5 * aSeed.z);

  float bodySize = max(1.0, uSize * (0.82 + 0.72 * light) * persp * (0.75 + 0.5 * aSeed.y) * (1.0 + isRing * (1.0 + 3.0 * isDisc)));
  float fxSize = uDpr * (1.0 + 0.8 * aSeed.y);
  float orbitSize = max(1.2, uSize * mix(0.95, 1.85, orbitNode) * persp * (0.85 + 0.45 * aSeed.y));
  gl_PointSize = mix(bodySize, max(bodySize, fxSize), isHand * max(max(lineW, ringW), dusty));
  gl_PointSize = mix(gl_PointSize, fxSize, hugW);
  gl_PointSize = mix(gl_PointSize, orbitSize, isOrbit);

  float bodyAlpha = clamp(light * mix(1.0, 1.12, uLightTheme), 0.0, 1.0);
  vAlpha = mix(bodyAlpha, clamp(orbitAlpha * (1.0 - inside * uOccOn.x), 0.0, 1.0), isOrbit);
}
`;

const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
varying float vSpec;
varying vec3 vGlint;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float outer = smoothstep(0.5, 0.16, d);
  float inner = smoothstep(0.28, 0.04, d);
  vec3 col = mix(vColor, vGlint, inner * vSpec * 0.52);
  float a = outer * vAlpha;
  gl_FragColor = vec4(col * a, a);
}
`;

const PATTERNS = {
  listening: "uListen",
  thinking: "uThink",
  research: "uGrid",
  review: "uRows",
  analyse: "uBars",
  voice: "uVoice",
  reading: "uEyes",
  halo: "uHalo",
  speaking: "uSpeak",
  error: "uGlitch",
  asleep: "uSleep",
  streaming: "uShed",
} as const;

type PatternState = keyof typeof PATTERNS;

const POSE: Partial<Record<FigureState, { yaw: number; pitch: number; roll: number; follow: number }>> = {
  listening: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.5 },
  thinking: { yaw: 0.34, pitch: -0.16, roll: 0, follow: 0.15 },
  voice: { yaw: 0, pitch: 0.05, roll: 0.12, follow: 0.2 },
  reading: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.45 },
  halo: { yaw: 0, pitch: -0.06, roll: 0, follow: 0.6 },
  error: { yaw: 0, pitch: 0.04, roll: -0.1, follow: 0.3 },
  asleep: { yaw: 0, pitch: 0.34, roll: 0.1, follow: 0 },
  streaming: { yaw: 0.25, pitch: -0.04, roll: 0, follow: 0.3 },
};
const REST = { yaw: 0, pitch: 0, roll: 0, follow: 1 };

export interface FigureEngine {
  setState(state: FigureState): void;
  setTheme(theme: "dark" | "light"): void;
  setPaused(paused: boolean): void;
  ripple(strength: number): void;
  wake(dxUnits: number, dyUnits: number, dScale?: number): void;
  setHaloStyle(index: number): void;
  pulse(): void;
  refresh(): void;
  setFrame(width: number, height: number, cx: number, cy: number, unit: number): void;
  destroy(): void;
}

export interface PointerState {
  x: number;
  y: number;
  on: boolean;
}

export interface Rig {
  x: number;
  y: number;
  u: number;
  yaw: number;
  pitch: number;
  roll: number;
  occL: number;
  occT: number;
  occR: number;
  occB: number;
  occOn: number;
  occInset: number;
  hug: number;
  hugL: number;
  hugT: number;
  hugR: number;
  hugB: number;
  hugScan: number;
  hugScanY: number;
  hugFlow: number;
  hugRad: number;
  rReach: number;
  rHx: number;
  rHy: number;
  rBend: number;
  rEx: number;
  rEy: number;
  rLine: number;
  rRing: number;
  rRectL: number;
  rRectT: number;
  rRectR: number;
  rRectB: number;
  rDust: number;
  rWarm: number;
  rOcclude: number;
  lReach: number;
  lHx: number;
  lHy: number;
  lBend: number;
  lEx: number;
  lEy: number;
  lLine: number;
  lRing: number;
  lRectL: number;
  lRectT: number;
  lRectR: number;
  lRectB: number;
  lDust: number;
  lWarm: number;
  lOcclude: number;
}

export interface MouthShape {
  open: number;
  wide: number;
}

/**
 * Create a neutral Rig object with all numeric channels initialized to 0 so
 * WebGL uniforms never receive NaN/undefined when positioning via custom Rig.
 */
export function createDefaultRig(x = 0, y = 0, u = 100): Rig {
  return {
    x,
    y,
    u,
    yaw: 0,
    pitch: 0,
    roll: 0,
    occL: 0,
    occT: 0,
    occR: 0,
    occB: 0,
    occOn: 0,
    occInset: 0,
    hug: 0,
    hugL: 0,
    hugT: 0,
    hugR: 0,
    hugB: 0,
    hugScan: 0,
    hugScanY: 0,
    hugFlow: 0,
    hugRad: 14,
    rReach: 0,
    rHx: 0,
    rHy: 0,
    rBend: 0,
    rEx: 0,
    rEy: 0,
    rLine: 0,
    rRing: 0,
    rRectL: 0,
    rRectT: 0,
    rRectR: 0,
    rRectB: 0,
    rDust: 0,
    rWarm: 0,
    rOcclude: 0,
    lReach: 0,
    lHx: 0,
    lHy: 0,
    lBend: 0,
    lEx: 0,
    lEy: 0,
    lLine: 0,
    lRing: 0,
    lRectL: 0,
    lRectT: 0,
    lRectR: 0,
    lRectB: 0,
    lDust: 0,
    lWarm: 0,
    lOcclude: 0,
  };
}

export interface FigureOptions {
  reduced: boolean;
  theme?: "dark" | "light";
  density?: "full" | "mini";
  pointer: { readonly current: PointerState };
  level: { readonly current: number };
  mouth?: { readonly current: MouthShape | null };
  rig?: { readonly current: Rig | null };
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("ParticleAgent shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function createFigure(
  canvas: HTMLCanvasElement,
  { reduced, theme = "dark", density = "full", pointer, level, rig, mouth }: FigureOptions,
): FigureEngine | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const vert = compile(gl, gl.VERTEX_SHADER, VERT);
  const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  if (!vert || !frag || !program) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    if (program) gl.deleteProgram(program);
    return null;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const isMini = density === "mini";
  const surface = isMini ? 2200 : (window.innerWidth < 640 ? 30000 : 70000);
  const eyes = isMini ? 160 : 2400;
  const rings = isMini ? 0 : 18000;
  const tube = isMini ? 0 : 3600;
  const handGrains = isMini ? 0 : 5000;
  const orbits = isMini ? 260 : 1800;
  const limbs = 2 * (tube + handGrains);
  const limbStart = surface + eyes + rings;
  const orbitStart = limbStart + limbs;
  const count = orbitStart + orbits;

  const bust = buildBust(surface);
  const eyeShape = buildEyes(eyes);
  const target = { pos: new Float32Array(count * 3), nor: new Float32Array(count * 3) };
  target.pos.set(bust.pos);
  target.pos.set(eyeShape.pos, surface * 3);
  target.nor.set(bust.nor);
  target.nor.set(eyeShape.nor, surface * 3);
  for (let i = surface + eyes; i < limbStart; i++) {
    target.pos[i * 3 + 1] = BUST_LIFT + 0.86;
    target.nor[i * 3 + 1] = 1;
  }
  const kind = new Float32Array(count);
  kind.fill(1, surface, surface + eyes);
  if (rings > 0) kind.fill(2, surface + eyes, limbStart);
  if (orbits > 0) {
    kind.fill(5, orbitStart, count);
    for (let i = orbitStart; i < count; i++) {
      target.pos[i * 3 + 1] = BUST_LIFT + 0.15;
      target.nor[i * 3 + 1] = 1;
    }
  }

  const arm = new Float32Array(count * 3);
  if (tube + handGrains > 0) {
    for (let side = 0; side < 2; side++) {
      const base = limbStart + side * (tube + handGrains);
      for (let i = 0; i < tube + handGrains; i++) {
        const at = base + i;
        const isHand = i >= tube;
        kind[at] = isHand ? 4 : 3;
        arm[at * 3] = isHand ? (i - tube + Math.random()) / handGrains : Math.random();
        arm[at * 3 + 1] = Math.random();
        arm[at * 3 + 2] = side;
        const a = Math.random() * Math.PI * 2;
        target.nor[at * 3] = Math.cos(a);
        target.nor[at * 3 + 1] = Math.sin(a);
      }
    }
  }

  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const stiff = new Float32Array(count);
  const seed = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    stiff[i] = 14 + Math.random() * 26;
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
  }

  nor.set(target.nor);
  if (reduced) {
    pos.set(target.pos);
  } else {
    for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 6;
  }

  const buffers: (WebGLBuffer | null)[] = [];
  const attribute = (name: string, data: Float32Array, usage: number, size = 3) => {
    const buffer = gl.createBuffer();
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    if (location >= 0) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    }
    buffers.push(buffer);
    return buffer;
  };
  const posBuffer = attribute("aPos", pos, gl.DYNAMIC_DRAW);
  attribute("aNor", nor, gl.STATIC_DRAW);
  attribute("aSeed", seed, gl.STATIC_DRAW);
  attribute("aKind", kind, gl.STATIC_DRAW, 1);
  attribute("aArm", arm, gl.STATIC_DRAW);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uCenter = uniform("uCenter");
  const uScale = uniform("uScale");
  const uSize = uniform("uSize");
  const uTime = uniform("uTime");
  const uBody = uniform("uBody");
  const uHead = uniform("uHead");
  const uRoll = uniform("uRoll");
  const uPointer = uniform("uPointer");
  const uRipple = uniform("uRipple");
  const uLevel = uniform("uLevel");
  const uMouth = uniform("uMouth");
  const uHaloStyle = uniform("uHaloStyle");
  const uArm = ["uArmA0", "uArmA1", "uArmB0", "uArmB1", "uArmC0", "uArmC1", "uRect0", "uRect1"].map(uniform);
  const uOcc = uniform("uOcc");
  const uOccOn = uniform("uOccOn");
  const uHug = uniform("uHug");
  const uHugOn = uniform("uHugOn");
  const uHugFlow = uniform("uHugFlow");
  let hugPhase = 0;
  const uHugGain = uniform("uHugGain");
  const uPx = uniform("uPx");
  const uDpr = uniform("uDpr");
  const uDensity = uniform("uDensity");
  const uLightTheme = uniform("uLightTheme");
  const patternNames = Object.keys(PATTERNS) as PatternState[];
  const patternUniforms = patternNames.map((name) => uniform(PATTERNS[name]));
  const weights = patternNames.map(() => 0);

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let state: FigureState = "idle";
  let isLightTheme = theme === "light";
  let frame = { width: 0, height: 0, cx: 0, cy: 0, unit: 100 };
  let dpr = 1;
  let time = 0;

  let headYaw = 0;
  let headPitch = 0;
  let headRoll = 0;
  let follow = 1;
  let lookX = 0;
  let lookY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let presence = 0;
  let rippleAge = 100;
  let rippleStrength = 0;
  let loud = 0;

  const step = (dt: number) => {
    const damp = Math.exp(-dt * 7);
    const tp = target.pos;
    for (let i = 0; i < count; i++) {
      const k = stiff[i] * dt;
      for (let j = i * 3, end = j + 3; j < end; j++) {
        const v = (vel[j] + (tp[j] - pos[j]) * k) * damp;
        vel[j] = v;
        pos[j] += v * dt;
      }
    }

    const ease = Math.min(1, dt * 2.6);
    patternNames.forEach((name, i) => {
      weights[i] += ((state === name ? 1 : 0) - weights[i]) * ease;
    });
    const pose = POSE[state] ?? REST;
    headYaw += (pose.yaw - headYaw) * ease;
    headPitch += (pose.pitch - headPitch) * ease;
    headRoll += (pose.roll - headRoll) * ease;
    follow += (pose.follow - follow) * ease;

    const heard = state === "voice" ? clamp(level.current, 0, 1) : 0;
    loud += (heard - loud) * Math.min(1, dt * (heard > loud ? 20 : 6));

    const { x, y, on } = pointer.current;
    presence += ((on ? 1 : 0) - presence) * Math.min(1, dt * 5);
    let targetLookX = 0;
    let targetLookY = 0;
    if (on) {
      const rect = canvas.getBoundingClientRect();
      const ux = (x - rect.left - frame.cx) / frame.unit;
      const uy = -(y - rect.top - frame.cy) / frame.unit;
      const quick = Math.min(1, dt * 12);
      pointerX += (ux - pointerX) * quick;
      pointerY += (uy - pointerY) * quick;
      targetLookX = clamp(ux / 3.5, -1, 1);
      targetLookY = clamp(-uy / 3, -1, 1);
    }
    const lazy = Math.min(1, dt * 3);
    lookX += (targetLookX - lookX) * lazy;
    lookY += (targetLookY - lookY) * lazy;

    rippleAge += dt;
  };

  const place = () => {
    const r = rig?.current;
    if (r) {
      frame.cx = r.x;
      frame.cy = r.y;
      frame.unit = Math.max(1, r.u);
    }
    const { width, height, cx, cy, unit } = frame;
    gl.uniform2f(uCenter, (cx / width) * 2 - 1, 1 - (cy / height) * 2);
    gl.uniform2f(uScale, (unit * 2) / width, (unit * 2) / height);
    gl.uniform1f(uSize, (isMini ? Math.max(1.35, unit * 0.022) : Math.max(1, unit * 0.0056)) * dpr);
    gl.uniform1f(uPx, 1 / unit);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uDensity, isMini ? clamp((unit / 42) ** 0.85, 0.55, 1) : clamp((unit / 150) ** 0.9, 0.16, 1));

    const ux = (px: number) => (px - cx) / unit;
    const uy = (py: number) => -(py - cy) / unit;
    if (!r) {
      for (const location of uArm) gl.uniform4f(location, 0, 0, 0, 0);
      gl.uniform2f(uOccOn, 0, 0);
      gl.uniform3f(uHugOn, 0, 0, 0);
      gl.uniform3f(uHugFlow, 0, 0, 14 / unit);
      return;
    }
    (["r", "l"] as const).forEach((p, i) => {
      const v = (k: string) => (r as unknown as Record<string, number>)[p + k] ?? 0;
      gl.uniform4f(uArm[i], ux(v("Hx")), uy(v("Hy")), v("Reach"), v("Bend"));
      gl.uniform4f(uArm[2 + i], ux(v("Ex")), uy(v("Ey")), v("Line"), v("Ring"));
      gl.uniform4f(uArm[4 + i], v("Dust"), v("Warm"), v("Occlude"), 0);
      gl.uniform4f(uArm[6 + i], ux(v("RectL")), uy(v("RectT")), ux(v("RectR")), uy(v("RectB")));
    });
    gl.uniform4f(uOcc, ux(r.occL), uy(r.occT), ux(r.occR), uy(r.occB));
    gl.uniform2f(uOccOn, r.occOn, r.occInset / unit);
    gl.uniform4f(uHug, ux(r.hugL), uy(r.hugT), ux(r.hugR), uy(r.hugB));
    gl.uniform3f(uHugOn, r.hug, r.hugScan, uy(r.hugScanY));
    gl.uniform3f(uHugFlow, r.hugFlow ?? 0, hugPhase, (r.hugRad ?? 14) / unit);
    gl.uniform1f(uHugGain, HUG_GAIN);
  };

  const draw = () => {
    if (!frame.width) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    place();
    gl.uniform1f(uTime, time);
    const r = rig?.current;
    gl.uniform2f(
      uHead,
      headYaw + lookX * 0.5 * follow + (r?.yaw ?? 0),
      headPitch + lookY * 0.24 * follow + (r?.pitch ?? 0),
    );
    gl.uniform2f(
      uBody,
      lookX * 0.12 * follow + Math.sin(time * 0.4) * 0.05,
      lookY * 0.05 * follow + Math.sin(time * 0.31) * 0.02,
    );
    gl.uniform1f(uRoll, headRoll + (r?.roll ?? 0));
    gl.uniform1f(uLevel, loud);
    const lipsNow = mouth?.current;
    gl.uniform2f(uMouth, lipsNow ? clamp(lipsNow.open, 0, 1) : -1, lipsNow ? lipsNow.wide : 1);
    gl.uniform3f(uPointer, pointerX, pointerY, presence);
    gl.uniform2f(uRipple, rippleAge, rippleStrength);
    gl.uniform1f(uLightTheme, isLightTheme ? 1 : 0);
    patternUniforms.forEach((location, i) => gl.uniform1f(location, weights[i]));
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  let raf = 0;
  let last = 0;
  let inView = false;
  let isPaused = false;
  const tick = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    time += dt;
    hugPhase += dt * clamp(rig?.current?.hugFlow ?? 0, 0, 1);
    step(dt);
    draw();
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (raf || reduced) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const syncLoop = () => {
    if (inView && !isPaused) start();
    else stop();
  };
  const watcher = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncLoop();
  });
  watcher.observe(canvas);

  return {
    setState(next) {
      state = next;
      if (!reduced) return;
      patternNames.forEach((name, i) => (weights[i] = next === name ? 1 : 0));
      const pose = POSE[next] ?? REST;
      headYaw = pose.yaw;
      headPitch = pose.pitch;
      headRoll = pose.roll;
      draw();
    },

    setTheme(next) {
      isLightTheme = next === "light";
      if (reduced) draw();
    },

    setPaused(next) {
      isPaused = next;
      syncLoop();
    },

    setHaloStyle(index) {
      gl.uniform1f(uHaloStyle, index);
      if (reduced) draw();
    },

    ripple(strength) {
      if (reduced) return;
      rippleAge = 0;
      rippleStrength = strength;
    },

    refresh() {
      draw();
    },

    pulse() {
      if (reduced) return;
      const tn = target.nor;
      for (let i = 0; i < count; i++) {
        const kick = 0.5 + Math.random() * 1.1;
        for (let j = i * 3, end = j + 3; j < end; j++) vel[j] += tn[j] * kick;
      }
    },

    wake(dxUnits, dyUnits, dScale = 0) {
      if (reduced) return;
      const ix = clamp(-dxUnits, -0.55, 0.55);
      const iy = clamp(-dyUnits, -0.55, 0.55);
      const iz = clamp(dScale, -0.35, 0.35);
      const speed = Math.min(0.65, Math.hypot(ix, iy) + Math.abs(iz) * 0.6);
      if (speed < 0.002) return;
      const tn = target.nor;
      const end = surface + eyes;
      for (let i = 0; i < end; i++) {
        const j = i * 3;
        const s0 = seed[j];
        const s1 = seed[j + 1];
        const s2 = seed[j + 2];
        const lag = 0.45 + 0.9 * s0;
        vel[j] += ix * lag * 3.8 + (s1 - 0.5) * speed * 1.4;
        vel[j + 1] += iy * lag * 3.8 + (s2 - 0.5) * speed * 1.4;
        vel[j + 2] += (s0 - 0.5) * speed * 1.6 + tn[j + 2] * iz * 1.8;
      }
    },

    setFrame(width, height, cx, cy, unit) {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      frame = { width, height, cx, cy, unit };
      if (reduced) draw();
    },

    destroy() {
      stop();
      watcher.disconnect();
      for (const buf of buffers) {
        if (buf) gl.deleteBuffer(buf);
      }
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteProgram(program);
    },
  };
}
