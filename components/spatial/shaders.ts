/**
 * 空间玻璃世界着色器集合。
 * 算法参考（均已注明来源，见 THIRD_PARTY_ASSETS.md）：
 * - Paper Shaders (Apache-2.0) gem-smoke / liquid-metal / grain-gradient 的域扭曲烟雾与金属等高带思路
 * - Maxime Heckel《Refraction, dispersion, and other shader light effects》的 FBO 三通道 IOR 色散 + Fresnel 公式
 * - Codrops BreakingGlassTransitions / SeamTransitions 的环形透镜与 RGB 波前色散思路
 */

import { BG_EXTRA_GLSL } from "./world/bgStylesExtra";

export const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02 + vec2(11.7, 7.3);
    a *= 0.5;
  }
  return v;
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}
`;

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const WORLD_QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** 背景空间：12 种结构完全不同的风格 bg 0–11 + S4 专用静音底 style 12（由 uniform uBgStyle 切换；不改 shader define、不触发重编译） */
export const SMOKE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uMode;      // 0 HERO, 1 GALLERY, 2 FOCUS
uniform float uFocusSub;  // 0 = core A, 1 = slab B
uniform vec3 uAccent;
uniform float uAccentMix;
uniform float uIntensity;
uniform float uScroll;
uniform float uBgStyle;   // 0 极光 / 1 星云 / 2 丝绸 / 3 网格 / 4 日冕 / 5 星轨 / 6 深海光束 / 7 雾岭 / 8 轨道弧 / 9 液态地平线 / 10 冷暖雾 / 11 丝绸幕 / 12 S4静音底
uniform vec3 uBgA;
uniform vec3 uBgB;
uniform vec3 uBgC;

${NOISE_GLSL}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.06;
  vec3 col = vec3(0.0016, 0.0022, 0.0032);

  if (uBgStyle < 0.5) {
    // 0 极光天幕：流动垂落的极光光帘（青绿 → 紫粉），无碎星点
    float x = p.x * 2.4 + 0.2 * sin(p.y * 2.6 + t * 2.4);
    float n1 = fbm(vec2(x * 1.5 + t * 0.8, p.y * 0.55 - t * 1.1));
    float n2 = fbm(vec2(x * 3.4 - t * 0.5, p.y * 0.8 + 4.0));
    float rays = pow(0.5 + 0.5 * sin(x * 26.0 + n1 * 9.0 + t * 5.0), 3.0);
    float curtain = smoothstep(0.40, 0.80, n1 + n2 * 0.25);
    float fall = smoothstep(-0.62, 0.30, p.y) * (0.35 + 0.65 * smoothstep(0.56, -0.10, p.y));
    float m = curtain * (0.3 + 0.7 * rays) * fall;
    vec3 teal = mix(vec3(0.04, 0.52, 0.36), vec3(0.08, 0.50, 0.72), smoothstep(-0.3, 0.6, p.y));
    vec3 mag = mix(vec3(0.42, 0.10, 0.62), vec3(0.72, 0.22, 0.48), smoothstep(-0.5, 0.4, p.y + 0.25 * sin(p.x * 3.0 + t * 2.0)));
    vec3 grad = mix(teal, mag, smoothstep(0.55, 0.90, n2));
    grad = mix(grad, uBgA * 0.6, 0.28);
    col += grad * m * 0.62;
    col += uBgB * pow(m, 2.2) * 0.10;
  } else if (uBgStyle < 1.5) {
    // 1 体积星云深雾：大尺度柔和星云团块与明暗层次
    vec2 q = vec2(fbm(p * 1.15 + vec2(t * 0.5, -t * 0.4)), fbm(p * 1.15 + vec2(3.7 - t * 0.3, 1.9 + t * 0.5)));
    float n = fbm(p * 1.55 + 2.0 * q + vec2(t * 0.2, -t * 0.25));
    float cloud = smoothstep(0.34, 0.80, n);
    float core = smoothstep(0.58, 0.92, n);
    vec3 deep = mix(vec3(0.015, 0.020, 0.060), vec3(0.060, 0.018, 0.085), smoothstep(-0.4, 0.5, p.y + 0.3 * q.x));
    col = vec3(0.004, 0.005, 0.010);
    col += deep * cloud * 1.45;
    col += mix(uBgA, uBgB, 0.5) * core * cloud * 0.32;
    col += uBgC * smoothstep(0.72, 0.98, n + 0.12 * q.y) * 0.10;
    col *= 1.0 - 0.45 * smoothstep(0.55, 1.15, length(p * vec2(0.8, 1.05)));
  } else if (uBgStyle < 2.5) {
    // 2 丝绸流体光雾：纯净流体褶皱渐变与柔光波纹
    vec2 q = vec2(fbm(p * 1.3 + vec2(0.0, t * 0.9)), fbm(p * 1.3 + vec2(5.2, 1.3 - t * 0.8)));
    float s = fbm(p * 1.9 + 2.6 * q + vec2(t * 0.35, -t * 0.2));
    float fold = pow(0.5 + 0.5 * sin(s * 15.0 + p.x * 1.6 + t * 2.6), 2.4) * smoothstep(0.20, 0.80, s);
    float ridge = pow(0.5 + 0.5 * sin(s * 31.0 + p.y * 2.2 - t * 3.2), 8.0) * smoothstep(0.35, 0.85, s);
    col = vec3(0.004, 0.006, 0.010);
    col += (uBgA * 0.30 + uBgB * 0.22 + vec3(0.05, 0.05, 0.08)) * fold * 0.55;
    col += (uBgA * 0.45 + vec3(0.25)) * ridge * 0.22;
    col *= 1.0 - 0.40 * smoothstep(0.60, 1.25, length(p * vec2(0.85, 1.0)));
  } else if (uBgStyle < 3.5) {
    // 3 透视网格地平线：fwidth 抗摩尔纹线宽 + 远端柔和淡出 + 低亮度微光
    float y0 = -0.10;
    float sky = smoothstep(y0, y0 + 0.55, p.y);
    col += mix(vec3(0.008, 0.011, 0.026), vec3(0.002, 0.003, 0.008), sky);
    if (p.y < y0) {
      float d = max(y0 - p.y, 0.0);
      float z = 0.16 / (d + 0.028);
      float gx = p.x * z * 1.55;
      float gz = z * 0.52 - uTime * 0.28;
      float fwX = max(fwidth(gx), 0.004);
      float fwZ = max(fwidth(gz), 0.004);
      float lx = 1.0 - smoothstep(0.0, fwX * 1.5 + 0.008, abs(fract(gx + 0.5) - 0.5));
      float lz = 1.0 - smoothstep(0.0, fwZ * 1.5 + 0.008, abs(fract(gz + 0.5) - 0.5));
      float aliasGuard = 1.0 - smoothstep(0.18, 0.5, max(fwX, fwZ));
      float fade = exp(-d * 4.6) * smoothstep(0.012, 0.07, d) * aliasGuard;
      float lines = max(lx, lz) * fade;
      vec3 lc = mix(uBgA, vec3(0.26, 0.48, 0.92), 0.5);
      col += lc * lines * 0.24;
    }
    float hg = exp(-abs(p.y - y0) * 22.0);
    col += mix(uBgB, vec3(0.35, 0.55, 0.95), 0.5) * hg * 0.20;
    float hg2 = exp(-abs(p.y - y0) * 6.0);
    col += uBgA * hg2 * 0.08;
  } else if (uBgStyle < 4.5) {
    // 4 日冕柔晕：低亮度宽径向背光晕（峰值 ≤0.38），去刺眼白环与放射尖刺
    vec2 pc = p - vec2(0.0, 0.03);
    float r = length(pc);
    float haloWide = exp(-pow((r - 0.34) / 0.30, 2.0));
    float haloCore = exp(-pow((r - 0.34) / 0.085, 2.0));
    col = vec3(0.002, 0.0025, 0.004);
    col += uBgA * haloWide * 0.20;
    col += uBgB * haloCore * 0.14;
    col += uBgC * haloCore * 0.06;
    col += vec3(0.008, 0.007, 0.006) * exp(-r * 3.2);
  } else if (uBgStyle < 5.5) {
    // 5 流光弧线：4 条纤细低亮度舒展弧线，宽柔光笔刷不形成单像素刺点
    col = vec3(0.0018, 0.0022, 0.0042);
    vec2 pole = vec2(0.10 + 0.04 * sin(t * 1.2), 1.26);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 c = pole + vec2((fi - 1.5) * 0.16, fi * 0.03);
      float R = 1.06 + fi * 0.14;
      vec2 pc = p - c;
      float r = length(pc);
      float ang = atan(pc.y, pc.x);
      float lo = -1.5708 - 0.78 + fi * 0.05;
      float hi = -1.5708 + 0.68 - fi * 0.04;
      float seg = smoothstep(lo, lo + 0.30, ang) * smoothstep(hi, hi - 0.32, ang);
      float d = abs(r - R);
      float thin = exp(-d * 95.0);
      float soft = exp(-d * 22.0) * 0.32;
      float trail = (thin * 0.55 + soft) * seg;
      vec3 tc = mix(uBgA, mix(uBgB, uBgC, 0.5), fi / 3.0);
      col += tc * trail * 0.24;
    }
  }
  ${BG_EXTRA_GLSL} else {
    // 12 S4 专用静音底：柔和深灰/暖灰径向渐变，无网格、无刺环、无横纹
    float radial = exp(-length(p * vec2(0.78, 1.08)) * 1.35);
    col = mix(vec3(0.006, 0.0065, 0.008), vec3(0.024, 0.022, 0.020), radial);
  }

  // 焦点态略压暗背景，保证主体与 Logo 清晰
  col *= uMode > 1.5 && uBgStyle < 11.5 ? 0.92 : 1.0;
  // 所有背景统一柔和径向暗角
  float vig = 1.0 - 0.44 * smoothstep(0.32, 1.18, length(p * vec2(0.80, 1.04)));
  col *= vig;
  // 极轻远景暗雾（仅 0/1/2 叠加）
  if (uBgStyle < 2.5) {
    float farFog = fbm(p * 0.85 + vec2(t * 0.2, -t * 0.25));
    col += vec3(0.0025, 0.004, 0.005) * farFog * farFog;
  }
  // 鼠标附近极轻气氛（暗角外不再叠加光斑，避免鼠标位置形成孤立亮斑）
  vec2 mouse = (uPointer - 0.5) * vec2(aspect, 1.0);
  float mGlow = exp(-length(p - mouse) * 4.2) * 0.010 * (uBgStyle > 11.5 ? 0.0 : 1.0);
  col += mix(uBgA, uAccent, 0.35) * mGlow * vig;
  col *= uIntensity;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** 共享背景 FBO 拷贝 / 亮度提升 */
export const COPY_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform float uGain;
void main() {
  vec4 c = texture2D(uMap, vUv);
  gl_FragColor = vec4(c.rgb * uGain, 1.0);
}
`;

/** 玻璃卡 / 光学雕塑：先隐藏玻璃层渲背景 FBO，按折射向量 RGB 分通道采样 + Fresnel + 指针边缘游走光 */
export const GLASS_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const GLASS_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

uniform sampler2D uBackground;
uniform sampler2D uArt;
uniform vec4 uArtRect;       // xy offset, zw scale
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uHover;
uniform float uActive;       // 按压缩放/边缘反馈（材质初始化一次建好，切世界只改 value）
uniform float uDepth;        // 0 最近主卡, 1 两侧退景
uniform float uOpacity;
uniform float uDispersion;
uniform float uArtMix;
uniform vec3 uTint;
uniform float uRadius;       // 圆角 SDF
uniform float uRimStrength;
uniform float uSculpture;    // 1 = 立体雕塑（无圆角 SDF 裁切）
uniform float uCream;        // 1 = 奶白磨砂玻璃卡面（清晰直出卡面纹理 + 细腻倒角高光）
uniform sampler2D uNormTex;  // 卡面法线细纹（复用本地法线贴图）
uniform sampler2D uRoughTex; // 卡面粗糙度/磨砂分布图

${NOISE_GLSL}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / uResolution;
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);

  float alpha = uOpacity;
  vec2 bevel = vec2(0.0);
  float rimGlow = 0.0;

  if (uSculpture < 0.5) {
    vec2 p = vUv - 0.5;
    float d = sdRoundBox(p, vec2(0.5), uRadius);
    float aa = 1.4 / max(uResolution.y * 0.28, 1.0);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    alpha *= mask;
    if (alpha < 0.004) discard;
    // 边缘倒角法线：越靠近轮廓折射越强
    float edgeProx = smoothstep(-0.042, -0.001, d);
    bevel = normalize(p + vec2(1e-5)) * edgeProx;
    rimGlow = pow(edgeProx, 2.4);
  } else {
    rimGlow = pow(1.0 - abs(dot(V, N)), 2.2);
  }

  // 细微液态波纹（lrt-src Simplex 思路的轻量 GLSL 等价）
  float rip = sin(vUv.x * 11.0 + uTime * 0.55) * cos(vUv.y * 9.0 - uTime * 0.42) * 0.012;
  vec3 rippleN = normalize(N + vec3(bevel.x * 0.55 + rip, bevel.y * 0.55 - rip, 0.0));
  vec3 incident = -V;

  // Maxime Heckel 式 RGB 三通道不同 IOR 分别折射采样背景 FBO
  float disp = uDispersion * (1.0 - uDepth * 0.35);
  float iorR = 1.07 + disp * 0.020;
  float iorG = 1.11 + disp * 0.026;
  float iorB = 1.15 + disp * 0.034;
  vec3 refrR = refract(incident, rippleN, 1.0 / iorR);
  vec3 refrG = refract(incident, rippleN, 1.0 / iorG);
  vec3 refrB = refract(incident, rippleN, 1.0 / iorB);
  float strength = (uSculpture > 0.5 ? 0.065 : 0.048) * (1.0 - uDepth * 0.30) * (1.0 + uHover * 0.35);
  vec2 uvR = clamp(screenUv + refrR.xy * strength + bevel * 0.014, 0.001, 0.999);
  vec2 uvG = clamp(screenUv + refrG.xy * strength + bevel * 0.011, 0.001, 0.999);
  vec2 uvB = clamp(screenUv + refrB.xy * strength + bevel * 0.008, 0.001, 0.999);

  vec3 refracted = vec3(
    texture2D(uBackground, uvR).r,
    texture2D(uBackground, uvG).g,
    texture2D(uBackground, uvB).b
  );
  // 折射背景只做极轻微提亮，保持深黑玻璃质感
  refracted = refracted * 1.08 + vec3(0.004, 0.005, 0.008);

  // 程序化光学艺术纹理（图集槽位）：RGB 三通道按折射偏移错位采样，厚玻璃下呈现色散错位
  vec2 artBase = clamp(vUv, 0.001, 0.999);
  vec2 artShift = bevel * 0.03 + vec2(rip * 0.5, -rip * 0.5) * disp * 0.02;
  vec3 art = vec3(
    texture2D(uArt, uArtRect.xy + clamp(artBase + artShift * 1.7, 0.001, 0.999) * uArtRect.zw).r,
    texture2D(uArt, uArtRect.xy + clamp(artBase + artShift, 0.001, 0.999) * uArtRect.zw).g,
    texture2D(uArt, uArtRect.xy + clamp(artBase + artShift * 0.5, 0.001, 0.999) * uArtRect.zw).b
  );
  float vig = 1.0 - 0.78 * smoothstep(0.26, 0.64, length((vUv - 0.5) * vec2(0.94, 1.06)));
  art *= 0.98 * vig;
  float artW = clamp(uArtMix, 0.0, 1.0);
  vec3 color = mix(refracted, art, artW * (1.0 - uDepth * 0.12));

  float fres = pow(1.0 - abs(dot(V, rippleN)), 3.2);
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 0.9 + vUv.x * 0.15));
  color += mix(vec3(0.62, 0.72, 0.82), irid, 0.26) * fres * 0.05;

  float angle = atan(uPointer.y - 0.5, uPointer.x - 0.5);
  vec2 lightDir = vec2(cos(angle), sin(angle));
  float edgeAlign = uSculpture > 0.5
    ? pow(max(0.0, dot(normalize(vWorldNormal.xy + vec2(1e-5)), lightDir)), 2.0)
    : pow(max(0.0, dot(normalize(vUv - 0.5 + vec2(1e-5)), lightDir)), 2.0);
  float streak = rimGlow * (0.06 + edgeAlign * 0.6) * uRimStrength;
  // uHover 仅提亮边缘 rimGlow（增幅 ≤0.12，不泛白到卡面内部）
  color += vec3(0.80, 0.88, 1.0) * streak * (0.55 + uHover * 0.5);
  color += uTint * rimGlow * (0.035 + uHover * 0.07);

  if (uSculpture > 0.5) {
    color += vec3(0.085, 0.105, 0.115) * (0.45 + fres * 0.9) * (1.0 - uDepth * 0.2);
  }

  // 退景卡片略暗形成景深
  color *= 1.0 - uDepth * 0.34;

  if (uCream > 0.5) {
    // 奶白卡面：内部严格零偏移、零颗粒、alpha ≥0.99 不透背景网格；倒角折射与法线仅在距边 <0.035 窄边生效
    float edgeBand = smoothstep(0.465, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
    vec3 nS = texture2D(uNormTex, vUv * vec2(9.0, 6.0)).xyz * 2.0 - 1.0;
    float roughMap = texture2D(uRoughTex, vUv * vec2(5.0, 3.5)).g;
    vec2 cardUv = clamp(vUv + (bevel * (0.002 + 0.003 * roughMap) + nS.xy * 0.0008) * edgeBand, 0.001, 0.999);
    vec3 card = texture2D(uArt, cardUv).rgb * 0.95;
    card = mix(card, refracted * 1.02 + card * 0.55, rimGlow * 0.12 * edgeBand);
    card += vec3(1.0, 0.94, 0.82) * rimGlow * (0.04 + uHover * 0.05);
    card += vec3(0.7, 0.88, 1.0) * rimGlow * uActive * 0.05;
    card *= 1.0 - uDepth * 0.10;
    color = card;
    float innerMask = 1.0 - smoothstep(0.47, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
    alpha = max(alpha, innerMask * 0.995);
  } else {
    float frost = vnoise(vUv * vec2(240.0, 150.0));
    color *= 0.996 + 0.008 * frost;
  }
  gl_FragColor = vec4(color, alpha);
}
`;

/** 中央虹彩水晶主柱（GALLERY）与 HERO 玻璃雕塑共用 */
export const CRYSTAL_VERT = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vUv;
uniform float uTime;
uniform float uTwist;
void main() {
  vUv = uv;
  vec3 p = position;
  float a = p.y * uTwist + uTime * 0.16;
  float c = cos(a);
  float s = sin(a);
  mat2 rot = mat2(c, -s, s, c);
  p.xz = rot * p.xz;
  vec3 n = normal;
  n.xz = rot * n.xz;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const CRYSTAL_FRAG = /* glsl */ `
precision highp float;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vUv;
uniform float uTime;
uniform vec3 uAccent;
uniform float uOpacity;
void main() {
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  float fres = pow(1.0 - abs(dot(V, N)), 2.0);
  float bands = sin(vUv.y * 24.0 + uTime * 0.6 + vUv.x * 8.0) * 0.5 + 0.5;
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.28, 0.62) + fres * 0.7 + bands * 0.25));
  vec3 base = mix(vec3(0.08, 0.04, 0.14), vec3(0.22, 0.08, 0.26), bands);
  vec3 col = base * 0.55 + irid * fres * 1.25 + uAccent * fres * 0.45;
  col += vec3(0.65, 0.82, 1.0) * pow(fres, 3.0) * 0.85;
  gl_FragColor = vec4(col, uOpacity);
}
`;

/** 微粒：世界单位尺寸 + GPU 解析漂移/扰动（JS 不逐帧改 position），三态共用 */
export const PARTICLE_VERT = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;
varying vec3 vColor;
varying float vAlpha;
uniform float uTime;
uniform vec2 uPointerWorld;
uniform float uRepel;      // >0 鼠标推开, <0 鼠标吸引
uniform float uProjScale;  // 视口高度像素 / (2 tan(fov/2))
uniform float uMode;
uniform float uScroll;
uniform float uSpin;
uniform float uMaxPoint;

void main() {
  vec3 p = position;
  float seed = aSeed * 6.28318;

  // 解析 curl 风格漂移：多频不同步三角函数叠加，形成有机流动
  float ph = uTime * (0.16 + aSeed * 0.22);
  p.x += sin(ph + seed) * 0.085 + sin(uTime * 0.07 + p.y * 1.4 + seed * 2.1) * 0.05;
  p.y += cos(ph * 0.9 + seed * 1.7) * 0.07 + sin(uTime * 0.05 + p.x * 1.1) * 0.035;
  p.z += sin(ph * 0.8 + seed * 2.6) * 0.085;

  float ang = uTime * (0.05 + aSeed * 0.11) * uSpin;
  float c = cos(ang);
  float s = sin(ang);
  p.xz = mat2(c, -s, s, c) * p.xz;

  // 详情 A：核心整体轻微呼吸 / 漂浮；台面 B 由 uMode 区分
  if (uMode > 1.5) {
    float breath = 1.0 + 0.03 * sin(uTime * 0.9) + 0.018 * sin(uTime * 2.3 + seed);
    p.xy *= breath;
    p.y += sin(uTime * 0.55 + seed * 0.6) * 0.012;
  }

  vec2 d = p.xy - uPointerWorld;
  float dist2 = dot(d, d);
  // 详情态粒子体积致密，鼠标斥力大幅衰减，避免在光核上挖出圆形空洞
  float focusDamp = uMode > 1.5 ? 0.2 : 1.0;
  float force = exp(-dist2 * 5.6) * uRepel * focusDamp;
  p.xy += normalize(d + vec2(1e-4)) * force * 0.34;
  p.z += force * 0.2;
  p.y += uScroll * (0.03 + aSeed * 0.08);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aSize * uProjScale / max(-mv.z, 0.35);
  gl_PointSize = clamp(px, 1.0, uMaxPoint);
  vColor = aColor;
  // 微闪：每颗按相位缓慢呼吸，4% 高光闪点
  float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.2) + seed * 7.0);
  vAlpha = (0.3 + 0.7 * twinkle) * (aSeed > 0.955 ? 1.35 : 0.85);
}
`;

export const PARTICLE_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
uniform float uOpacity;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float glow = pow(max(1.0 - r * 2.0, 0.0), 2.8);
  gl_FragColor = vec4(vColor * (0.85 + glow * 0.8), glow * vAlpha * uOpacity);
}
`;

/** 详情模式 B：光学台面（暖白亚光 + 由棱镜投射的实时色散光谱带 / 焦散亮线 / 次生蓝红倒影） */
export const SLAB_VERT = /* glsl */ `
varying vec2 vUv;
uniform vec2 uSize;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SLAB_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uPointerUv;
uniform float uPointerGlow;
uniform vec2 uPrismUv;
uniform float uPrismAngle;
uniform float uDispersion;
uniform float uFade;

${NOISE_GLSL}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 p = vUv - 0.5;
  float d = sdRoundBox(p, vec2(0.5), 0.085);
  if (d > 0.0) discard;
  float bevel = smoothstep(-0.05, -0.002, -d);

  // 暖白亚光台面：中心亮、边缘倒角略沉
  vec3 warm = mix(vec3(0.62, 0.57, 0.50), vec3(0.42, 0.385, 0.345), smoothstep(0.04, 0.62, length(p)));
  warm *= 1.0 - 0.26 * bevel;
  warm += vec3(0.022) * (vnoise(vec2(vUv.x * 220.0, vUv.y * 10.0)) - 0.5);
  warm += vec3(0.016) * (vnoise(vec2(vUv.x * 9.0, vUv.y * 260.0)) - 0.5);
  vec3 col = warm;

  // 以台面实际长宽比换算局部坐标（3.0 x 1.96）
  vec2 aspect = vec2(1.53, 1.0);
  vec2 pL = p * aspect;
  vec2 pc = (uPrismUv - 0.5) * aspect;
  vec2 dv = pL - pc;

  // 主折射光谱：从棱镜底部向台面左下投射，随棱镜角度旋转、随指针偏移
  float ang = 3.62 + uPrismAngle;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 nrm = vec2(-dir.y, dir.x);
  float along = dot(dv, dir);
  float across = dot(dv, nrm);
  float fan = 0.07 + max(along, 0.0) * 0.86;
  float b1 = exp(-pow((across + fan * 0.80) / (fan * 0.36), 2.0));
  float v1 = exp(-pow((across - fan * 0.02) / (fan * 0.28), 2.0));
  float r1 = exp(-pow((across - fan * 0.84) / (fan * 0.36), 2.0));
  float mask = smoothstep(0.0, 0.1, along) * exp(-max(along, 0.0) * 0.38);
  float wsum = b1 + v1 + r1;
  vec3 hue = (vec3(0.03, 0.16, 1.0) * b1 + vec3(0.5, 0.1, 1.0) * v1 + vec3(1.0, 0.08, 0.04) * r1) / max(wsum, 0.001);
  // 彩色“染色”叠在白台面上（减色混合，色彩饱和不发白）
  float wBand = clamp(wsum * 1.02, 0.0, 1.0) * mask * uDispersion;
  float n = 0.72 + 0.28 * vnoise(vec2(pL.x * 8.0 + uTime * 0.22, pL.y * 8.0 - uTime * 0.18));
  wBand *= n;
  col = mix(col, hue * 0.94, clamp(wBand, 0.0, 0.94));
  // 光谱带内更深的彩色阴影核，增强层次
  col *= 1.0 - 0.18 * clamp(wBand, 0.0, 1.0);

  // 锐利焦散亮线：光谱带内缘 + 外缘（白热细线）
  float edgeIn = exp(-pow((abs(across) - fan * 0.18) / (fan * 0.035), 2.0));
  float edgeOut = exp(-pow((abs(across) - fan * 1.0) / (fan * 0.05), 2.0));
  col += vec3(1.0, 0.9, 0.8) * (edgeIn * 0.15 + edgeOut * 0.08) * mask * uDispersion;

  // 次生反射色斑（棱镜另一侧：蓝 / 红分离色块 + 中间紫，像原片 08 的台面色斑）
  float a2 = ang - 1.44;
  vec2 d2 = vec2(cos(a2), sin(a2));
  vec2 n2 = vec2(-d2.y, d2.x);
  float along2 = dot(dv, d2);
  float across2 = dot(dv, n2);
  float m2 = smoothstep(0.0, 0.1, along2) * exp(-max(along2, 0.0) * 2.3);
  float r2 = exp(-pow((across2 - 0.15) / 0.17, 2.0));
  float b2 = exp(-pow((across2 + 0.19) / 0.16, 2.0));
  float v2 = exp(-pow((across2 + 0.02) / 0.1, 2.0));
  float w2 = clamp((r2 + b2 + v2) * m2 * 0.9, 0.0, 0.85) * uDispersion;
  vec3 hue2 = (vec3(1.0, 0.14, 0.08) * r2 + vec3(0.06, 0.22, 1.0) * b2 + vec3(0.5, 0.14, 1.0) * v2) / max(r2 + b2 + v2, 0.001);
  col = mix(col, hue2 * 0.9, w2);

  // 棱镜底部接触阴影
  float sh = exp(-length(dv / vec2(0.68, 0.46)) * 2.3);
  col *= 1.0 - 0.32 * sh;

  // 指针柔光
  float m = exp(-length((vUv - uPointerUv) * aspect * 3.2) * 3.6) * uPointerGlow;
  col += vec3(0.05, 0.042, 0.034) * m;

  col *= uFade;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** 详情模式 A：核心下方横向柔光地面倒影（椭圆压扁光带 + 水平镜面拖尾） */
export const FLOOR_GLOW_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
void main() {
  vec2 p = vUv - 0.5;
  // 横向拉长、垂直压扁的倒影主带
  float core = exp(-length(p * vec2(1.55, 5.2)) * 4.6);
  float wide = exp(-length(p * vec2(0.82, 2.4)) * 3.4);
  // 水面细横纹（镜面反射被轻微打散的涟漪）
  float ripple = 0.72 + 0.28 * sin(p.y * 90.0 + sin(p.x * 26.0 + uTime * 0.9) * 2.2);
  float grad = smoothstep(0.5, -0.2, p.y) * 0.75;
  float glow = core * 1.1 + wide * grad * 0.5;
  vec3 col = mix(vec3(0.92, 0.46, 0.14), vec3(1.0, 0.82, 0.52), core);
  gl_FragColor = vec4(col * glow * ripple, glow * 0.44);
}
`;

/** 六边形圆片阵列同心波纹转场（参考 06-hex-portal.jpg） */
export const HEX_PORTAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform sampler2D uCurrent;
uniform float uProgress;   // 0..1
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uActive;
uniform float uKind;

${NOISE_GLSL}

vec2 hexCenter(vec2 uv) {
  vec2 r = vec2(1.0, 1.73205);
  vec2 h = r * 0.5;
  vec2 a = mod(uv, r) - h;
  vec2 b = mod(uv - h, r) - h;
  return dot(a, a) < dot(b, b) ? a : b;
}

void main() {
  vec2 uv = vUv;
  if (uActive < 0.001) {
    vec3 c = texture2D(uCurrent, uv).rgb;
    float grain = (hash21(floor(uv * uResolution * 0.6)) - 0.5) * 0.006;
    gl_FragColor = vec4(c + grain, 1.0);
    return;
  }

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float grain = (hash21(floor(uv * uResolution * 0.6)) - 0.5) * 0.006;

  // 转场②：玻璃色散错位撕裂（斜向玻璃片逐层撕开 + RGB 分离）
  if (uKind > 0.5 && uKind < 1.5) {
    float ang = 0.62;
    vec2 rp = vec2(uv.x * cos(ang) + uv.y * sin(ang), -uv.x * sin(ang) + uv.y * cos(ang));
    float band = floor(rp.y * 15.0);
    float shift = (hash21(vec2(band, 3.7)) - 0.5) * 0.4;
    float edge = uProgress * 1.7 - 0.35;
    float tear = smoothstep(0.32, 0.0, abs(rp.x - edge + shift * 0.35));
    vec2 uvP = uv + vec2(shift * tear * 0.35, 0.0);
    vec3 pr = texture2D(uPrev, clamp(uvP, 0.0, 1.0)).rgb;
    float mixk = smoothstep(-0.07, 0.07, rp.x - edge + shift * 0.2);
    float sep = tear * 0.03;
    vec3 cur = vec3(
      texture2D(uCurrent, clamp(uv + vec2(sep, 0.0), 0.0, 1.0)).r,
      texture2D(uCurrent, clamp(uv + vec2(shift * 0.04, 0.0), 0.0, 1.0)).g,
      texture2D(uCurrent, clamp(uv - vec2(sep, 0.0), 0.0, 1.0)).b
    );
    vec3 col = mix(pr, cur, mixk);
    col += vec3(0.68, 0.84, 1.0) * tear * 0.3 * (1.0 - uProgress * 0.5);
    gl_FragColor = vec4(col + grain, 1.0);
    return;
  }

  // 转场③：星尘坍缩炸开（噪声溶解 + 从中心扩散的星尘环）
  if (uKind > 1.5) {
    vec2 pc = (uv - uCenter) * vec2(aspect, 1.0);
    float d = length(pc);
    float n = fbm(uv * vec2(aspect, 1.0) * 5.0 + uTime * 0.35);
    float thresh = n * 0.5 + 0.12;
    float curMix = smoothstep(thresh - 0.1, thresh + 0.1, uProgress * 1.6 + (0.78 - d * 0.55));
    vec3 pra = texture2D(uPrev, uv).rgb;
    vec3 cua = texture2D(uCurrent, uv).rgb;
    float ring = exp(-pow((d - uProgress * 0.95) * 7.0, 2.0));
    vec3 col = mix(pra, cua, curMix);
    col += mix(vec3(1.0, 0.82, 0.55), vec3(0.45, 0.75, 1.0), n) * ring * (1.0 - uProgress * 0.7) * 0.55;
    float sp = hash21(floor(pc * 90.0) + floor(uProgress * 9.0));
    col += vec3(1.0, 0.9, 0.75) * step(0.996, sp) * ring * 0.85;
    gl_FragColor = vec4(col + grain, 1.0);
    return;
  }

  vec2 p = (uv - uCenter) * vec2(aspect, 1.0);
  float dist = length(p);
  float wave = sin(dist * 26.0 - uProgress * 12.0 + uTime * 0.6);

  // 六边形圆片阵列：限定在中央椭圆圆盘内，四周边缘平滑淡出（参考 06）
  vec2 hc = hexCenter(uv * vec2(aspect, 1.0) * 22.0 + vec2(0.0, uTime * 0.06));
  float coin = 1.0 - smoothstep(0.30, 0.39, length(hc.xy));
  float disc = 1.0 - smoothstep(0.42, 0.66, length(p * vec2(0.82, 1.0)));
  coin *= disc;
  float ripple = 0.5 + 0.5 * wave;
  float reveal = 1.0 - smoothstep(0.0, 0.12, abs(dist - uProgress * 0.75));

  // 波前环形透镜 + RGB 色散
  vec2 dir = normalize(p + vec2(1e-5));
  float lens = exp(-pow((dist - uProgress * 1.05) * 9.0, 2.0)) * 0.045;
  vec2 off = dir * lens / vec2(aspect, 1.0);
  vec3 cur = vec3(
    texture2D(uCurrent, clamp(uv + off * 1.25, 0.0, 1.0)).r,
    texture2D(uCurrent, clamp(uv + off, 0.0, 1.0)).g,
    texture2D(uCurrent, clamp(uv + off * 0.75, 0.0, 1.0)).b
  );
  vec3 prv = texture2D(uPrev, uv).rgb;

  // 金属圆片随同心波纹起伏，中心窗口透出下一幕
  float metal = 0.14 + 0.62 * ripple * ripple;
  vec3 coinCol = vec3(0.80, 0.74, 0.62) * metal;
  vec3 portal = mix(prv * 0.6, coinCol, coin * (0.65 + 0.3 * ripple) * (1.0 - uProgress * 0.35));
  portal = mix(portal, cur, smoothstep(0.04, 0.0, dist - (1.0 - uProgress) * 0.42) * 0.9);
  portal = mix(portal, cur, reveal * 0.6);
  vec3 col = mix(portal, cur, smoothstep(0.55, 1.0, uProgress));
  col += vec3(0.32, 0.26, 0.18) * coin * reveal * 0.35;

  gl_FragColor = vec4(col + grain, 1.0);
}
`;
