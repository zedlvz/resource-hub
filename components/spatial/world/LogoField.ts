import * as THREE from "three";
import { drawIconToCanvas, drawInitialToCanvas, sampleLogoImage } from "./LogoSampler";

const COUNT_CAP = 20000;

const VERT = /* glsl */ `
attribute vec3 aStart;
attribute vec3 aColor;
attribute float aSeed;
uniform float uTime;
uniform float uMix;
uniform float uProjScale;
uniform float uOpacity;
uniform float uSize;
uniform float uZScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float m = smoothstep(0.0, 1.0, uMix);
  vec3 scatter = aStart * (1.0 + 0.25 * sin(uTime * 0.8 + aSeed * 20.0));
  vec3 targetPos = vec3(position.xy, position.z * uZScale);
  vec3 p = mix(scatter, targetPos, m);
  float swirl = sin(m * 3.14159);
  p += vec3(sin(aSeed * 40.0 + uTime * 1.8), cos(aSeed * 31.0 + uTime * 1.5), 0.0) * swirl * 0.16;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = uSize * (0.98 + aSeed * 0.04) * uProjScale / max(-mv.z, 0.3);
  gl_PointSize = clamp(d, 1.4, 12.0);
  vColor = aColor;
  vAlpha = uOpacity * (0.4 + 0.6 * m);
}
`;
const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.44, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

const HALO_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const HALO_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vUv;
uniform float uAlpha;
uniform float uVeil;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float r2 = r * r;
  float a = uVeil > 0.5
    ? pow(max(0.0, 1.0 - r2 * r2 * r2 * r2), 1.2) * uAlpha
    : pow(max(0.0, 1.0 - r2), 2.2) * uAlpha;
  if (a < 0.001) discard;
  vec3 col = uVeil > 0.5 ? vec3(0.04, 0.045, 0.055) : vec3(0.62, 0.66, 0.72);
  gl_FragColor = vec4(col, a);
}
`;

// 衬底：uIce=0 为原有亮背景柔和暗角（颜色与幂次不变）；uIce=1 为深色主导 Logo 的冰白微光衬底
//（NormalBlending，中心 alpha=uAlpha，平顶柔核向边缘平滑衰减且在 r=1 严格为 0；uniform 分支不新增 shader 编译）
const BACKDROP_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vUv;
uniform float uAlpha;
uniform float uIce;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float r2 = r * r;
  float a = uIce > 0.5
    ? pow(max(0.0, 1.0 - r2 * r2 * r2 * r2), 1.15) * uAlpha
    : pow(max(0.0, 1.0 - r2), 1.8) * uAlpha;
  if (a < 0.001) discard;
  vec3 col = uIce > 0.5 ? vec3(0.78, 0.84, 0.92) : vec3(0.016, 0.02, 0.032);
  gl_FragColor = vec4(col, a);
}
`;

export type LogoData = {
  points: Float32Array;
  colors: Float32Array;
  count: number;
  dominant: THREE.Color;
  spacingLocal: number;
  meanLum: number;
  /** 采样点中 sRGB 亮度 <65 的深色点占比（0..1） */
  darkRatio: number;
  aspect: number;
  iconKey: string;
  isSeeds: Float32Array;
};

async function buildLogoData(id: string, name: string, fallbackTint: string): Promise<LogoData> {
  const tint = new THREE.Color(fallbackTint);
  return new Promise<LogoData>((resolve) => {
    const finish = (canvas: HTMLCanvasElement) => {
      const s = sampleLogoImage(canvas, tint, id);
      const n = Math.min(COUNT_CAP, s.count);
      const seeds = new Float32Array(n);
      for (let i = 0; i < n; i += 1) seeds[i] = ((i * 2654435761) >>> 0) / 4294967296;
      resolve({
        points: s.positions,
        colors: s.colors,
        count: n,
        dominant: s.dominant,
        spacingLocal: s.spacingLocal,
        meanLum: s.meanLum,
        darkRatio: s.darkRatio,
        aspect: s.aspect,
        iconKey: `icons-cache/${id}`,
        isSeeds: seeds,
      });
    };
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const c = drawIconToCanvas(img);
      const probe = sampleLogoImage(c, tint, id);
      finish(probe.count < 200 ? drawInitialToCanvas(name) : c);
    };
    img.onerror = () => finish(drawInitialToCanvas(name));
    img.src = `/icons-cache/${id}.webp`;
  });
}

const cache = new Map<string, LogoData>();
const liftedColorCache = new WeakMap<LogoData, Float32Array>();

/**
 * 深色主导图标的极黑采样点（原 sRGB 亮度 lum<22）平滑抬升为炭黑蓝灰（lum 32..44，基准色 36,42,54）。
 * 采用 16..24 平滑过渡权重避免 22 阈值处出现亮度断层；data.colors 为线性空间，映射后再转回线性。
 * 原 data.colors 不被修改，抬升结果按 LogoData 缓存复用。
 */
function getLiftedColors(data: LogoData): Float32Array {
  const hit = liftedColorCache.get(data);
  if (hit) return hit;
  const n = Math.min(data.count, COUNT_CAP);
  const out = new Float32Array(data.colors.length);
  const invGamma = 1 / 2.2;
  for (let i = 0; i < n; i += 1) {
    const o = i * 3;
    const lr = Math.max(0, data.colors[o]),
      lg = Math.max(0, data.colors[o + 1]),
      lb = Math.max(0, data.colors[o + 2]);
    const sr = Math.pow(lr, invGamma),
      sg = Math.pow(lg, invGamma),
      sb = Math.pow(lb, invGamma);
    const L255 = (0.2126 * sr + 0.7152 * sg + 0.0722 * sb) * 255;
    if (L255 >= 24) {
      out[o] = data.colors[o];
      out[o + 1] = data.colors[o + 1];
      out[o + 2] = data.colors[o + 2];
      continue;
    }
    const t = L255 <= 16 ? 0 : (L255 - 16) / 8;
    const w = 1 - t * t * (3 - 2 * t);
    const targetLum = 32 + (Math.min(Math.max(L255, 0), 22) / 22) * 12;
    const k = targetLum / 41.5908; // (36,42,54) 的 Rec.709 亮度
    const tr = 36 * k,
      tg = 42 * k,
      tb = 54 * k;
    const rOut = Math.min(255, Math.max(0, sr * 255 * (1 - w) + tr * w));
    const gOut = Math.min(255, Math.max(0, sg * 255 * (1 - w) + tg * w));
    const bOut = Math.min(255, Math.max(0, sb * 255 * (1 - w) + tb * w));
    out[o] = Math.pow(rOut / 255, 2.2);
    out[o + 1] = Math.pow(gOut / 255, 2.2);
    out[o + 2] = Math.pow(bOut / 255, 2.2);
  }
  liftedColorCache.set(data, out);
  return out;
}

/** 读取本地同源图标缓存，紧致包围盒分层采样（~5,000–16,000 真实有效点，NormalBlending 原色） */
export async function loadLogoData(
  id: string,
  name: string,
  fallbackTint: string,
): Promise<LogoData> {
  const hit = cache.get(id);
  if (hit) return hit;
  const data = await buildLogoData(id, name, fallbackTint);
  cache.set(id, data);
  return data;
}

/** 详情页 Logo 粒子层：原色采样、点径 = 1.35×平均间距、深色图标柔和磨砂背光晕板 */
export class LogoField {
  readonly group = new THREE.Group();
  readonly material: THREE.ShaderMaterial;
  readonly halo: THREE.Mesh;
  readonly haloMat: THREE.ShaderMaterial;
  readonly backdrop: THREE.Mesh;
  readonly backdropMat: THREE.ShaderMaterial;
  backdropAlpha = 0;
  private mesh: THREE.Points;
  private geo: THREE.BufferGeometry;
  private targetMix = 0;
  private mixVal = 0;
  private hasLogo = false;
  private count = 0;
  private spacingLocal = 0.004;
  private aspect = 1;
  private localW = 1;
  private localH = 1;
  private needsHalo = false;
  private darkDominant = false;
  private targetPixelWidth = 385;

  constructor() {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uMix: { value: 0 },
        uProjScale: { value: 1200 },
        uOpacity: { value: 0.98 },
        uSize: { value: 0.012 },
        uZScale: { value: 0.05 },
      },
    });
    this.mesh = new THREE.Points(this.geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 50;
    this.group.add(this.mesh);

    this.haloMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.NormalBlending,
      uniforms: { uAlpha: { value: 0 }, uVeil: { value: 0 } },
    });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), this.haloMat);
    this.halo.renderOrder = 49;
    // 常驻渲染（无需背光时 uAlpha=0），避免深色图标首次出现时触发 shader 编译导致 programs 增长
    this.halo.visible = true;
    this.group.add(this.halo);

    this.backdropMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERT,
      fragmentShader: BACKDROP_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.NormalBlending,
      uniforms: { uAlpha: { value: 0 }, uIce: { value: 0 } },
    });
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), this.backdropMat);
    this.backdrop.renderOrder = 48;
    // 常驻渲染且仅在 uAlpha>0 时产生有效片元，切换世界不触发新 shader 编译
    this.backdrop.visible = true;
    this.group.add(this.backdrop);
    this.group.visible = false;
  }

  setLogo(data: LogoData, instant = false) {
    const n = Math.min(data.count, COUNT_CAP);
    this.count = n;
    if (n <= 0) {
      this.hasLogo = false;
      this.targetMix = 0;
      return;
    }
    this.spacingLocal = data.spacingLocal;
    this.aspect = data.aspect;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i += 1) {
      const x = data.points[i * 3];
      const y = data.points[i * 3 + 1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    this.localW = Math.max(0.2, maxX - minX);
    this.localH = Math.max(0.2, maxY - minY);
    // data.meanLum 为 0..1 sRGB 均值，阈值 65 对应 *255 后 <65；或深色点占比 >50% 判定深色主导
    this.darkDominant = data.meanLum * 255 < 65 || data.darkRatio > 0.5;
    this.needsHalo = data.meanLum < 0.25;
    this.haloMat.uniforms.uAlpha.value = this.darkDominant ? 0.95 : this.needsHalo ? 0.1 : 0;
    this.haloMat.uniforms.uVeil.value = this.darkDominant ? 1 : 0;
    const colors = this.darkDominant ? getLiftedColors(data) : data.colors;

    const starts = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const a = data.isSeeds[i] * Math.PI * 2;
      const b = Math.acos(2 * (data.isSeeds[(i * 7) % n] || 0.5) - 1);
      const r = 0.5 + (data.isSeeds[(i * 13) % n] || 0.3) * 1.1;
      starts[i * 3] = Math.sin(b) * Math.cos(a) * r;
      starts[i * 3 + 1] = Math.cos(b) * r * 0.8;
      starts[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r * 0.8;
    }
    this.geo.setAttribute("position", new THREE.BufferAttribute(data.points.subarray(0, n * 3), 3));
    this.geo.setAttribute("aStart", new THREE.BufferAttribute(starts, 3));
    this.geo.setAttribute("aColor", new THREE.BufferAttribute(colors.subarray(0, n * 3), 3));
    this.geo.setAttribute("aSeed", new THREE.BufferAttribute(data.isSeeds.subarray(0, n), 1));
    this.geo.setDrawRange(0, n);
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    this.hasLogo = true;
    this.targetMix = 1;
    this.mixVal = instant ? 1 : 0;
    this.material.uniforms.uMix.value = this.mixVal;
  }

  reset() {
    this.targetMix = 0;
  }

  /** projScalePhysical 为物理像素投影系数；targetCssWidth 为期望 Logo 最大边 CSS 像素宽度 */
  update(
    time: number,
    dt: number,
    projScalePhysical: number,
    visible: boolean,
    opacity: number,
    targetCssWidth = this.targetPixelWidth,
    brightBackdrop = false,
  ) {
    const step = dt / 0.45;
    // 修复原 targetMix > mixVal 在到达 1 后落入衰减分支导致 uMix 永远 0.97~1.0 振荡的问题
    this.mixVal =
      this.targetMix > 0
        ? Math.min(this.targetMix, this.mixVal + step)
        : Math.max(0, this.mixVal - step * 2.4);
    this.group.visible = visible && this.hasLogo && this.mixVal > 0.01;
    if (!this.group.visible) return;
    this.targetPixelWidth = targetCssWidth;
    // 由期望 CSS 像素宽度反推世界缩放：local 最大跨度 1.0 -> world span = groupScale
    const cssProj = projScalePhysical / Math.max(window.devicePixelRatio || 1, 1);
    const cam = this.cameraRef;
    let groupScale = (targetCssWidth / cssProj) * 2.5;
    if (cam) {
      const wp = new THREE.Vector3();
      this.group.getWorldPosition(wp);
      const dist = Math.max(0.6, cam.position.distanceTo(wp));
      groupScale = (targetCssWidth * dist) / cssProj;
    }
    this.group.scale.setScalar(groupScale);
    // uSize 外径 = 1.88 × 最大格距（1.80–1.90 内）；全不透明实芯直径 = 0.88 × uSize（最小随机尺寸 0.98 → 1.62 × 格距，≥1.55）
    this.material.uniforms.uSize.value = 1.88 * this.spacingLocal;
    // 局部 position.z ∈ [-0.5,0.5]，世界 z 散布精确压到 ±0.018 以内（总厚度 0.036 世界单位）
    this.material.uniforms.uZScale.value = 0.036 / Math.max(groupScale, 0.05);
    if (this.darkDominant) {
      // 深色主导图标：冰白柔光衬底紧贴 Logo 后方 0.12 世界单位（1.40× 外接跨度，中心 alpha 0.40）；
      // 既有 halo 平面复用作衬底外侧柔光预衰减层（-0.14 世界单位、renderOrder 47 先画，压平远处 HDR 螺旋亮管对比度），
      // 使眼洞透出均匀柔光而非远处亮条；全部用 uniform 分支，不新增 shader program。
      this.halo.renderOrder = 47;
      this.halo.position.set(0, 0, -0.14 / Math.max(groupScale, 0.05));
      this.halo.scale.setScalar((Math.max(this.localW, this.localH) * 1.34) / 1.18);
      this.haloMat.uniforms.uAlpha.value = 0.95;
      this.haloMat.uniforms.uVeil.value = 1;
      this.backdrop.position.set(0, 0, -0.12 / Math.max(groupScale, 0.05));
      this.backdrop.scale.setScalar((Math.max(this.localW, this.localH) * 1.4) / 1.48);
      this.backdropAlpha = 0.4;
      this.backdropMat.uniforms.uAlpha.value = this.backdropAlpha;
      this.backdropMat.uniforms.uIce.value = 1;
    } else {
      // 彩色与原白标：完全沿用原有 backdrop 逻辑（位置 -0.35、尺寸 1.48、亮背景 alpha 0.58）与 halo 逻辑
      this.halo.renderOrder = 49;
      this.halo.position.set(0, 0, -0.35 / Math.max(groupScale, 0.05));
      this.halo.scale.setScalar(1);
      this.backdrop.position.set(0, 0, -0.35 / Math.max(groupScale, 0.05));
      this.backdrop.scale.setScalar(1);
      this.backdropAlpha = brightBackdrop ? 0.58 : 0;
      this.backdropMat.uniforms.uAlpha.value = this.backdropAlpha;
      this.backdropMat.uniforms.uIce.value = 0;
      this.haloMat.uniforms.uAlpha.value = !brightBackdrop && this.needsHalo ? 0.1 : 0;
      this.haloMat.uniforms.uVeil.value = 0;
    }

    const u = this.material.uniforms;
    u.uTime.value = time;
    u.uMix.value = this.mixVal;
    u.uProjScale.value = projScalePhysical * groupScale;
    u.uOpacity.value = opacity;
  }

  setCameraRef(cam: THREE.PerspectiveCamera) {
    this.cameraRef = cam;
  }
  private cameraRef: THREE.PerspectiveCamera | null = null;

  /** 当前 Logo 紧致最大边的投影 CSS 像素宽度 */
  pixelWidthCss(camera: THREE.PerspectiveCamera): number {
    const center = new THREE.Vector3();
    this.group.getWorldPosition(center);
    const right = new THREE.Vector3(this.localW, 0, 0).applyMatrix4(this.group.matrixWorld);
    const top = new THREE.Vector3(0, this.localH, 0).applyMatrix4(this.group.matrixWorld);
    const cProj = center.project(camera);
    const rProj = right.project(camera);
    const tProj = top.project(camera);
    const wPx = Math.hypot(
      (rProj.x - cProj.x) * 0.5 * window.innerWidth,
      (rProj.y - cProj.y) * 0.5 * window.innerHeight,
    );
    const hPx = Math.hypot(
      (tProj.x - cProj.x) * 0.5 * window.innerWidth,
      (tProj.y - cProj.y) * 0.5 * window.innerHeight,
    );
    return Math.max(wPx, hPx);
  }

  getMix() {
    return this.mixVal;
  }

  getCount() {
    return this.count;
  }

  getBackdropAlpha() {
    return this.backdropAlpha;
  }

  dispose() {
    this.geo.dispose();
    this.material.dispose();
    this.halo.geometry.dispose();
    this.haloMat.dispose();
    this.backdrop.geometry.dispose();
    this.backdropMat.dispose();
  }
}
