import{v as Ht,c as Ve,r as be,j as ne,h as Et,D as kt,x as Re,I as ze,B as we,y as Le}from"./vue-j-2UQwdn.js";function Je(o){let i=o;return()=>{i=i+1831565813|0;let a=Math.imul(i^i>>>15,1|i);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296}}const Rt=o=>Math.min(1,Math.max(0,o));function Ce(o,i,a){const l=Rt((a-o)/(i-o));return l*l*(3-2*l)}function Se(o,i,a){const l=Math.max(a-Math.abs(o-i),0)/a;return Math.max(o,i)+l*l*a*.25}function et(o){const i=Math.hypot(o[0],o[1],o[2])||1;return[o[0]/i,o[1]/i,o[2]/i]}function tt(o,i){const a=new Float32Array(o*3),l=new Float32Array(o*3);for(let p=0;p<o;p++){const[S,m]=i(p);a.set(S,p*3),l.set(m,p*3)}return{pos:a,nor:l}}const Te=1,zt=-1.1,J=.05,Me=.16,se=-.1;function j(o){const i=(o-.5)/.5;let a=0,l=0;if(Math.abs(i)<1){const m=Math.sqrt(1-i*i);a=.37*m*(1+.3*i),l=.42*m*(1+.2*i)}let p=0,S=0;if(o<.3){const m=Me+(se-o)*1.9;p=-Se(-Se(Me,m,.16),-1,.3),S=Me+.14*Ce(se,se-.5,o)}return{rx:Se(a,p,.03),rz:Se(l,S,.03),cz:-.03+.07*Ce(-.1,.25,o),n:2+.6*Ce(se-.05,se-.55,o)}}function re(o,i){const{rx:a,rz:l,cz:p,n:S}=j(o),m=Math.cos(i),y=Math.sin(i),e=2/S;return[a*Math.sign(m)*Math.abs(m)**e,o,p+l*Math.sign(y)*Math.abs(y)**e]}function Lt(o){const i=Je(7),a=600,l=(Te-zt)/a,p=new Float32Array(a);let S=0;for(let y=0;y<a;y++){const e=j(Te-y*l),n=j(Te-(y+1)*l),f=e.rx+e.rz+n.rx+n.rz,d=Math.hypot(l,(n.rx+n.rz-e.rx-e.rz)/2);S+=f*d,p[y]=S}const m=.004;return tt(o,()=>{const y=i()*S;let e=0,n=a-1;for(;e<n;){const B=e+n>>1;p[B]<y?e=B+1:n=B}const f=Te-(e+i())*l,{rx:d,rz:H}=j(f),E=Math.max(d,H)||1;let T=0;for(let B=0;B<12;B++){T=i()*Math.PI*2;const A=Math.hypot(d*Math.sin(T),H*Math.cos(T));if(i()*E<=A)break}const G=re(f,T),O=re(f,T+m),N=re(f,T-m),Z=re(f+m,T),q=re(f-m,T),z=[O[0]-N[0],O[1]-N[1],O[2]-N[2]],L=[Z[0]-q[0],Z[1]-q[1],Z[2]-q[2]];let h=et([z[1]*L[2]-z[2]*L[1],z[2]*L[0]-z[0]*L[2],z[0]*L[1]-z[1]*L[0]]);return G[0]*h[0]+(Math.max(0,f-.5)+.05)*h[1]+(G[2]-j(f).cz)*h[2]<0&&(h=[-h[0],-h[1],-h[2]]),G[1]+=J,[G,h]})}const K={x:.15,y:J+.47,halfWidth:.066,halfHeight:.02};function Ct(o){const i=Je(83);return tt(o,a=>{const l=a%2===0?1:-1;let p=0,S=0;do p=i()*2-1,S=i()*2-1;while(Math.abs(S)>(1-p*p)**.7);const m=l*(K.x+p*K.halfWidth),y=K.y+S*K.halfHeight+.012*p,{rx:e,rz:n,cz:f,n:d}=j(y-J),E=(1-Math.min(.999,Math.abs(m)/e)**d)**(1/d),T=f+n*E+.006;return[[m,y,T],et([m/(e*e),0,n*E/(n*n)])]})}const Mt=2.25,Yt=[{id:"idle",label:"Idle",labelZh:"待机",note:"At rest. Looks at the cursor; particles part around it.",noteZh:"待机状态：头部随光标自然转视，粒子在指针周围柔顺避让并泛起微光。"},{id:"listening",label:"Listening",labelZh:"倾听",note:"Head dips forward and the face brightens, as if leaning in.",noteZh:"倾听状态：微微俯首靠近输入区，面部轮廓光晕点亮，准备接收指令。"},{id:"thinking",label:"Thinking",labelZh:"深度思考",note:"Looks up and away. Bands of light circle the head; waves climb the body.",noteZh:"深度思考：抬首凝思，多层思维光带绕颅流转，能量波自肩颈向上攀升。"},{id:"voice",label:"Voice",labelZh:"声纹交互",note:"Rings spread from both ears, pulsing with the voice.",noteZh:"声纹交互：声波同心环从双耳扩散并随语流律动起伏。"},{id:"research",label:"Research",labelZh:"检索扫描",note:"A turning grid of latitude and longitude.",noteZh:"检索扫描：经纬线全息网格沿体表缓速旋转，构建空间索引。"},{id:"review",label:"Review",labelZh:"文本审阅",note:"A beam sweeps down the face, leaving lines of text behind it.",noteZh:"文本审阅：扫描光束自头顶向下掠过，在体表留下逐行排布的文本纹理。"},{id:"analyse",label:"Analyse",labelZh:"量化分析",note:"Columns rise and fall through the chest.",noteZh:"量化分析：多维数据柱状光柱在胸廓间动态升降并伴随顶盖高亮。"},{id:"reading",label:"Reading",labelZh:"阅读聚焦",note:"Two eyes open, blink, and flick along a line of text.",noteZh:"阅读聚焦：双眸光隙开启并自然眨动，视线沿行间快速扫视。"},{id:"speaking",label:"Speaking",labelZh:"语音播报",note:"A voice line where a mouth would be, opening into a waveform as it talks.",noteZh:"语音播报：唇部微光波形随音节开合振动。"},{id:"streaming",label:"Streaming",labelZh:"流式输出",note:"Particles keep leaving both sides of the head and fading out.",noteZh:"流式输出：星尘粒子持续自头部两侧向外飘散并渐隐释放。"},{id:"error",label:"Error",labelZh:"异常扰动",note:"Slices of the figure slip sideways and flare.",noteZh:"异常扰动：人物切片发生高频横向错位并伴随警示脉冲闪烁。"},{id:"asleep",label:"Asleep",labelZh:"休眠待命",note:"Head dropped, light almost out, breathing slowly.",noteZh:"休眠待命：低垂头颅、亮度收敛，随慢速呼吸节律微弱起伏。"}],Ft=-.72,Ot=1,Bt=`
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
const float CHIN = ${J.toFixed(3)};
const float HUG_CUT = ${Ft.toFixed(3)};
const float HUG_SINK = 0.3;
uniform float uHugGain;
const vec2 EYE = vec2(${K.x.toFixed(3)}, ${K.y.toFixed(3)});
const vec2 EYE_HALF = vec2(${K.halfWidth.toFixed(3)}, ${K.halfHeight.toFixed(3)});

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
`,_t=`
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
`,Xe={listening:"uListen",thinking:"uThink",research:"uGrid",review:"uRows",analyse:"uBars",voice:"uVoice",reading:"uEyes",halo:"uHalo",speaking:"uSpeak",error:"uGlitch",asleep:"uSleep",streaming:"uShed"},Qe={listening:{yaw:0,pitch:.16,roll:0,follow:.5},thinking:{yaw:.34,pitch:-.16,roll:0,follow:.15},voice:{yaw:0,pitch:.05,roll:.12,follow:.2},reading:{yaw:0,pitch:.1,roll:0,follow:.45},halo:{yaw:0,pitch:-.06,roll:0,follow:.6},error:{yaw:0,pitch:.04,roll:-.1,follow:.3},asleep:{yaw:0,pitch:.34,roll:.1,follow:0},streaming:{yaw:.25,pitch:-.04,roll:0,follow:.3}},$e={yaw:0,pitch:0,roll:0,follow:1};function Wt(o=0,i=0,a=100){return{x:o,y:i,u:a,yaw:0,pitch:0,roll:0,occL:0,occT:0,occR:0,occB:0,occOn:0,occInset:0,hug:0,hugL:0,hugT:0,hugR:0,hugB:0,hugScan:0,hugScanY:0,hugFlow:0,hugRad:14,rReach:0,rHx:0,rHy:0,rBend:0,rEx:0,rEy:0,rLine:0,rRing:0,rRectL:0,rRectT:0,rRectR:0,rRectB:0,rDust:0,rWarm:0,rOcclude:0,lReach:0,lHx:0,lHy:0,lBend:0,lEx:0,lEy:0,lLine:0,lRing:0,lRectL:0,lRectT:0,lRectR:0,lRectB:0,lDust:0,lWarm:0,lOcclude:0}}function je(o,i,a){const l=o.createShader(i);return l?(o.shaderSource(l,a),o.compileShader(l),o.getShaderParameter(l,o.COMPILE_STATUS)?l:(console.warn("ParticleAgent shader compile error:",o.getShaderInfoLog(l)),o.deleteShader(l),null)):null}const D=(o,i,a)=>Math.min(a,Math.max(i,o));function It(o,{reduced:i,theme:a="dark",density:l="full",pointer:p,level:S,rig:m,mouth:y}){const e=o.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0});if(!e)return null;const n=je(e,e.VERTEX_SHADER,Bt),f=je(e,e.FRAGMENT_SHADER,_t),d=e.createProgram();if(!n||!f||!d)return n&&e.deleteShader(n),f&&e.deleteShader(f),d&&e.deleteProgram(d),null;if(e.attachShader(d,n),e.attachShader(d,f),e.linkProgram(d),!e.getProgramParameter(d,e.LINK_STATUS))return e.deleteShader(n),e.deleteShader(f),e.deleteProgram(d),null;e.useProgram(d);const H=l==="mini",E=H?2200:window.innerWidth<640?3e4:7e4,T=H?160:2400,G=H?0:18e3,O=H?0:3600,N=H?0:5e3,Z=H?260:1800,q=2*(O+N),z=E+T+G,L=z+q,h=L+Z,X=Lt(E),B=Ct(T),A={pos:new Float32Array(h*3),nor:new Float32Array(h*3)};A.pos.set(X.pos),A.pos.set(B.pos,E*3),A.nor.set(X.nor),A.nor.set(B.nor,E*3);for(let t=E+T;t<z;t++)A.pos[t*3+1]=J+.86,A.nor[t*3+1]=1;const s=new Float32Array(h);if(s.fill(1,E,E+T),G>0&&s.fill(2,E+T,z),Z>0){s.fill(5,L,h);for(let t=L;t<h;t++)A.pos[t*3+1]=J+.15,A.nor[t*3+1]=1}const k=new Float32Array(h*3);if(O+N>0)for(let t=0;t<2;t++){const r=z+t*(O+N);for(let b=0;b<O+N;b++){const c=r+b,w=b>=O;s[c]=w?4:3,k[c*3]=w?(b-O+Math.random())/N:Math.random(),k[c*3+1]=Math.random(),k[c*3+2]=t;const u=Math.random()*Math.PI*2;A.nor[c*3]=Math.cos(u),A.nor[c*3+1]=Math.sin(u)}}const v=new Float32Array(h*3),M=new Float32Array(h*3),W=new Float32Array(h*3),le=new Float32Array(h),ee=new Float32Array(h*3);for(let t=0;t<h;t++){le[t]=14+Math.random()*26;for(let r=0;r<3;r++)ee[t*3+r]=Math.random()}if(M.set(A.nor),i)v.set(A.pos);else for(let t=0;t<h*3;t++)v[t]=(Math.random()-.5)*6;const Fe=[],te=(t,r,b,c=3)=>{const w=e.createBuffer(),u=e.getAttribLocation(d,t);return e.bindBuffer(e.ARRAY_BUFFER,w),e.bufferData(e.ARRAY_BUFFER,r,b),u>=0&&(e.enableVertexAttribArray(u),e.vertexAttribPointer(u,c,e.FLOAT,!1,0,0)),Fe.push(w),w},ot=te("aPos",v,e.DYNAMIC_DRAW);te("aNor",M,e.STATIC_DRAW),te("aSeed",ee,e.STATIC_DRAW),te("aKind",s,e.STATIC_DRAW,1),te("aArm",k,e.STATIC_DRAW);const x=t=>e.getUniformLocation(d,t),at=x("uCenter"),it=x("uScale"),nt=x("uSize"),st=x("uTime"),rt=x("uBody"),lt=x("uHead"),ct=x("uRoll"),ut=x("uPointer"),ht=x("uRipple"),ft=x("uLevel"),mt=x("uMouth"),dt=x("uHaloStyle"),oe=["uArmA0","uArmA1","uArmB0","uArmB1","uArmC0","uArmC1","uRect0","uRect1"].map(x),gt=x("uOcc"),Oe=x("uOccOn"),pt=x("uHug"),Be=x("uHugOn"),_e=x("uHugFlow");let Ie=0;const xt=x("uHugGain"),yt=x("uPx"),vt=x("uDpr"),bt=x("uDensity"),wt=x("uLightTheme"),ce=Object.keys(Xe),St=ce.map(t=>x(Xe[t])),ue=ce.map(()=>0);e.disable(e.DEPTH_TEST),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.clearColor(0,0,0,0);let he="idle",Ge=a==="light",U={width:0,height:0,cx:0,cy:0,unit:100},ae=1,fe=0,me=0,de=0,ge=0,Q=1,pe=0,xe=0,Ae=0,Pe=0,He=0,Ee=100,Ne=0,ye=0;const Tt=t=>{const r=Math.exp(-t*7),b=A.pos;for(let I=0;I<h;I++){const Y=le[I]*t;for(let R=I*3,ve=R+3;R<ve;R++){const qe=(W[R]+(b[R]-v[R])*Y)*r;W[R]=qe,v[R]+=qe*t}}const c=Math.min(1,t*2.6);ce.forEach((I,Y)=>{ue[Y]+=((he===I?1:0)-ue[Y])*c});const w=Qe[he]??$e;me+=(w.yaw-me)*c,de+=(w.pitch-de)*c,ge+=(w.roll-ge)*c,Q+=(w.follow-Q)*c;const u=he==="voice"?D(S.current,0,1):0;ye+=(u-ye)*Math.min(1,t*(u>ye?20:6));const{x:P,y:C,on:F}=p.current;He+=((F?1:0)-He)*Math.min(1,t*5);let _=0,g=0;if(F){const I=o.getBoundingClientRect(),Y=(P-I.left-U.cx)/U.unit,R=-(C-I.top-U.cy)/U.unit,ve=Math.min(1,t*12);Ae+=(Y-Ae)*ve,Pe+=(R-Pe)*ve,_=D(Y/3.5,-1,1),g=D(-R/3,-1,1)}const V=Math.min(1,t*3);pe+=(_-pe)*V,xe+=(g-xe)*V,Ee+=t},At=()=>{const t=m?.current;t&&(U.cx=t.x,U.cy=t.y,U.unit=Math.max(1,t.u));const{width:r,height:b,cx:c,cy:w,unit:u}=U;e.uniform2f(at,c/r*2-1,1-w/b*2),e.uniform2f(it,u*2/r,u*2/b),e.uniform1f(nt,(H?Math.max(1.35,u*.022):Math.max(1,u*.0056))*ae),e.uniform1f(yt,1/u),e.uniform1f(vt,ae),e.uniform1f(bt,H?D((u/42)**.85,.55,1):D((u/150)**.9,.16,1));const P=F=>(F-c)/u,C=F=>-(F-w)/u;if(!t){for(const F of oe)e.uniform4f(F,0,0,0,0);e.uniform2f(Oe,0,0),e.uniform3f(Be,0,0,0),e.uniform3f(_e,0,0,14/u);return}["r","l"].forEach((F,_)=>{const g=V=>t[F+V]??0;e.uniform4f(oe[_],P(g("Hx")),C(g("Hy")),g("Reach"),g("Bend")),e.uniform4f(oe[2+_],P(g("Ex")),C(g("Ey")),g("Line"),g("Ring")),e.uniform4f(oe[4+_],g("Dust"),g("Warm"),g("Occlude"),0),e.uniform4f(oe[6+_],P(g("RectL")),C(g("RectT")),P(g("RectR")),C(g("RectB")))}),e.uniform4f(gt,P(t.occL),C(t.occT),P(t.occR),C(t.occB)),e.uniform2f(Oe,t.occOn,t.occInset/u),e.uniform4f(pt,P(t.hugL),C(t.hugT),P(t.hugR),C(t.hugB)),e.uniform3f(Be,t.hug,t.hugScan,C(t.hugScanY)),e.uniform3f(_e,t.hugFlow??0,Ie,(t.hugRad??14)/u),e.uniform1f(xt,Ot)},$=()=>{if(!U.width)return;e.clear(e.COLOR_BUFFER_BIT),At(),e.uniform1f(st,fe);const t=m?.current;e.uniform2f(lt,me+pe*.5*Q+(t?.yaw??0),de+xe*.24*Q+(t?.pitch??0)),e.uniform2f(rt,pe*.12*Q+Math.sin(fe*.4)*.05,xe*.05*Q+Math.sin(fe*.31)*.02),e.uniform1f(ct,ge+(t?.roll??0)),e.uniform1f(ft,ye);const r=y?.current;e.uniform2f(mt,r?D(r.open,0,1):-1,r?r.wide:1),e.uniform3f(ut,Ae,Pe,He),e.uniform2f(ht,Ee,Ne),e.uniform1f(wt,Ge?1:0),St.forEach((b,c)=>e.uniform1f(b,ue[c])),e.bindBuffer(e.ARRAY_BUFFER,ot),e.bufferSubData(e.ARRAY_BUFFER,0,v),e.drawArrays(e.POINTS,0,h)};let ie=0,ke=0,Ue=!1,De=!1;const Ye=t=>{const r=Math.min(.033,(t-ke)/1e3);ke=t,fe+=r,Ie+=r*D(m?.current?.hugFlow??0,0,1),Tt(r),$(),ie=requestAnimationFrame(Ye)},Pt=()=>{ie||i||(ke=performance.now(),ie=requestAnimationFrame(Ye))},We=()=>{cancelAnimationFrame(ie),ie=0},Ke=()=>{Ue&&!De?Pt():We()},Ze=new IntersectionObserver(([t])=>{Ue=t.isIntersecting,Ke()});return Ze.observe(o),{setState(t){if(he=t,!i)return;ce.forEach((b,c)=>ue[c]=t===b?1:0);const r=Qe[t]??$e;me=r.yaw,de=r.pitch,ge=r.roll,$()},setTheme(t){Ge=t==="light",i&&$()},setPaused(t){De=t,Ke()},setHaloStyle(t){e.uniform1f(dt,t),i&&$()},ripple(t){i||(Ee=0,Ne=t)},refresh(){$()},pulse(){if(i)return;const t=A.nor;for(let r=0;r<h;r++){const b=.5+Math.random()*1.1;for(let c=r*3,w=c+3;c<w;c++)W[c]+=t[c]*b}},wake(t,r,b=0){if(i)return;const c=D(-t,-.55,.55),w=D(-r,-.55,.55),u=D(b,-.35,.35),P=Math.min(.65,Math.hypot(c,w)+Math.abs(u)*.6);if(P<.002)return;const C=A.nor,F=E+T;for(let _=0;_<F;_++){const g=_*3,V=ee[g],I=ee[g+1],Y=ee[g+2],R=.45+.9*V;W[g]+=c*R*3.8+(I-.5)*P*1.4,W[g+1]+=w*R*3.8+(Y-.5)*P*1.4,W[g+2]+=(V-.5)*P*1.6+C[g+2]*u*1.8}},setFrame(t,r,b,c,w){ae=Math.min(window.devicePixelRatio||1,2);const u=Math.max(1,Math.round(t*ae)),P=Math.max(1,Math.round(r*ae));(o.width!==u||o.height!==P)&&(o.width=u,o.height=P,e.viewport(0,0,u,P)),U={width:t,height:r,cx:b,cy:c,unit:w},i&&$()},destroy(){We(),Ze.disconnect();for(const t of Fe)t&&e.deleteBuffer(t);e.deleteShader(n),e.deleteShader(f),e.deleteProgram(d)}}}const Gt={class:"relative h-full w-full"},Nt={key:1,"aria-hidden":"true",class:"pointer-events-none absolute inset-0 flex items-center justify-center"},Ut={class:"absolute inset-0 grid place-items-center pointer-events-none"},Kt=Ht({inheritAttrs:!1,__name:"ParticleAgent",props:{state:{default:"idle"},theme:{default:"dark"},density:{default:"full"},level:{default:void 0},followCursor:{type:Boolean,default:!0},paused:{type:Boolean,default:!1},rig:{default:void 0},bgClass:{default:void 0}},setup(o,{expose:i}){const a=o,l=Ve(()=>a.bgClass?a.bgClass:a.theme==="light"?"bg-white":"bg-black"),p=be(null),S=be(null),m=be(!1),y={current:{x:0,y:0,on:!1}},e={current:0};let n=null,f=null,d=0,H=null;const E=be(!1),T=Ve(()=>a.followCursor&&a.state==="idle"),G=(s,k,v)=>{y.current={x:s,y:k,on:v&&T.value}};i({setPointer:G,ripple:(s=1)=>{n?.ripple(s)},pulse:()=>{n?.pulse()},wake:(s,k,v=0)=>{n?.wake(s,k,v)}});const q=s=>{s.pointerType!=="touch"&&G(s.clientX,s.clientY,!0)},z=()=>{y.current={...y.current,on:!1}},L=()=>{const s=p.value,k=S.value;if(!s||!k||!n)return;const v=s.getBoundingClientRect(),M=k.getBoundingClientRect();!v.width||!v.height||n.setFrame(v.width,v.height,M.left-v.left+M.width/2,M.top-v.top+M.height/2,M.height/Mt)},h=()=>{f?.disconnect(),f=null,n?.destroy(),n=null;const s=p.value,k=S.value;if(!s||!k)return;const v=It(s,{reduced:E.value,theme:a.theme,density:a.density,pointer:y,level:e,rig:a.rig});if(!v){m.value=!0;return}m.value=!1,n=v,n.setState(a.state),n.setPaused(a.paused),f=new ResizeObserver(L),f.observe(s),f.observe(k),L()},X=()=>{d&&(cancelAnimationFrame(d),d=0)},B=()=>{if(X(),a.state!=="voice"){e.current=0;return}if(a.level!==void 0){e.current=a.level;return}const s=performance.now(),k=v=>{const M=(v-s)/1e3,W=Math.max(0,Math.sin(M*1.3))**.4,le=.5+.5*Math.sin(M*17+Math.sin(M*5.3)*2);e.current=.12+.55*W*le,d=requestAnimationFrame(k)};d=requestAnimationFrame(k)};ne(()=>a.state,s=>{n?.setState(s)}),ne(()=>a.theme,s=>{n?.setTheme(s)}),ne(()=>a.paused,s=>{n?.setPaused(s)}),ne(T,s=>{s||(y.current={...y.current,on:!1})}),ne([()=>a.state,()=>a.level],()=>{B()},{immediate:!0});const A=s=>{E.value=s.matches,h()};return Et(()=>{H=window.matchMedia("(prefers-reduced-motion: reduce)"),E.value=H.matches,H.addEventListener("change",A),h()}),kt(()=>{X(),f?.disconnect(),f=null,n?.destroy(),n=null,H?.removeEventListener("change",A),H=null}),(s,k)=>(Le(),Re("div",{class:ze(["overflow-hidden",l.value,s.$attrs.class]),onPointermove:q,onPointerleave:z},[we("div",Gt,[m.value?(Le(),Re("div",Nt,[we("div",{class:ze(["h-64 w-64 rounded-full blur-3xl animate-pulse",o.theme==="light"?"bg-gradient-to-tr from-blue-200/50 via-sky-100/40 to-indigo-100/40":"bg-gradient-to-tr from-blue-600/25 via-sky-500/15 to-indigo-500/25"])},null,2)])):(Le(),Re("canvas",{key:0,ref_key:"canvasRef",ref:p,"aria-hidden":"true",class:"pointer-events-none absolute inset-0 h-full w-full"},null,512)),we("div",Ut,[we("div",{ref_key:"slotRef",ref:S,class:ze(o.density==="mini"?"h-[94%] w-full":"h-[80%] w-full")},null,2)])])],34))}});export{Yt as P,Mt as U,Kt as _,Wt as c};
