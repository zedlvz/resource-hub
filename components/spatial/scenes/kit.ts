import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { PALETTES, type Palette } from "../world/palettes";
import { SKINS, createSkinnedMaterial, type SkinTemplate } from "../world/skins";

export type SceneCtx = {
  pointerNorm: THREE.Vector2; // -1..1 (y up)
  pointerStage: THREE.Vector3; // 与 z=-1.0 平面交点
  camera: THREE.PerspectiveCamera; // 当前渲染相机（供精确指针射线求交）
  pointerVel: THREE.Vector2;
  hover: number; // 0..1
  mobile: boolean;
};

export type MotifScene = {
  idx: number;
  group: THREE.Group;
  logoAnchor: THREE.Vector3;
  setReveal(v: number): void;
  setPalette(p: Palette, skin: SkinTemplate, instant?: boolean): void;
  applySkin?(skin: SkinTemplate, p: Palette): void;
  update(time: number, dt: number, ctx: SceneCtx): void;
  dispose(): void;
};

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function materialFor(
  skin: number,
  palette: Palette,
  overrides: THREE.MeshPhysicalMaterialParameters = {},
): THREE.MeshPhysicalMaterial {
  return createSkinnedMaterial(skin, palette, { transparent: true, ...overrides });
}

export function defaultPalette(i = 0): Palette {
  return PALETTES[i % PALETTES.length];
}

export function defaultSkin(i = 0): SkinTemplate {
  return SKINS[i % SKINS.length];
}

const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vUv;
void main() {
  float d = length((vUv - 0.5) * 2.0);
  float core = exp(-d * d * 7.0);
  float halo = smoothstep(1.0, 0.0, d);
  float a = clamp(core * 0.85 + halo * halo * 0.4, 0.0, 1.0);
  gl_FragColor = vec4(uColor * a * uIntensity, a * uIntensity);
}
`;
const UV_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** 加性径向光晕面片（朝 +Z） */
export function glowQuad(color: string, size: number, intensity = 1): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    vertexShader: UV_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity } },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.renderOrder = -10;
  return mesh;
}

/** 点云材质：顶点颜色 + 尺寸衰减 + 圆形软点（支持拉长成短光迹） */
export function pointMaterial(opts: {
  stretch?: number;
  additive?: boolean;
  opacity?: number;
  vertexShader?: string;
  fragmentShader?: string;
  uniforms?: Record<string, THREE.IUniform>;
}): THREE.ShaderMaterial {
  const vert =
    opts.vertexShader ??
    /* glsl */ `
    attribute float aSize;
    attribute vec3 aColor;
    attribute float aSeed;
    uniform float uTime;
    uniform float uProjScale;
    uniform float uStretch;
    uniform vec3 uPointer;
    uniform float uHover;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec3 p = position;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = 0.7 + 0.3 * sin(uTime * 2.0 + aSeed * 31.0);
      gl_PointSize = clamp(aSize * uProjScale / max(-mv.z, 0.2), 1.0, 18.0) * (1.0 + uStretch);
      vColor = aColor;
      vAlpha = ${opts.opacity ?? 0.9} * tw;
    }
  `;
  const frag =
    opts.fragmentShader ??
    /* glsl */ `
    precision highp float;
    varying vec3 vColor;
    varying float vAlpha;
    uniform float uStretch;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      if (uStretch > 0.01) c.x *= 0.35;
      float d = length(c);
      float a = smoothstep(0.5, 0.05, d);
      gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
    }
  `;
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    blending: opts.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProjScale: { value: 1200 },
      uStretch: { value: opts.stretch ?? 0 },
      uPointer: { value: new THREE.Vector3() },
      uHover: { value: 0 },
      ...opts.uniforms,
    },
  });
}

export function makePoints(
  count: number,
  build: (
    i: number,
    r: () => number,
  ) => {
    pos: [number, number, number];
    size: number;
    color: [number, number, number];
    seed?: number;
  },
  material: THREE.ShaderMaterial,
): THREE.Points {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const seed = new Float32Array(count);
  const r = rng(0x51ed270b + count);
  for (let i = 0; i < count; i += 1) {
    const p = build(i, r);
    pos[i * 3] = p.pos[0];
    pos[i * 3 + 1] = p.pos[1];
    pos[i * 3 + 2] = p.pos[2];
    col[i * 3] = p.color[0];
    col[i * 3 + 1] = p.color[1];
    col[i * 3 + 2] = p.color[2];
    size[i] = p.size;
    seed[i] = p.seed ?? r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14);
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return points;
}

export { mergeGeometries };

/** 简单弹簧（stiffness 110 / damping 14 临界附近轻微过冲） */
export type Spring = { x: number; v: number; target: number };
export function springStep(s: Spring, dt: number, stiffness = 110, damping = 14): number {
  const a = (s.target - s.x) * stiffness - s.v * damping;
  s.v += a * dt;
  s.x += s.v * dt;
  return s.x;
}

/** 显影动画只管可见性；缩放比例由 WorldStage 按 reveal 进度统一乘到摆放尺度上 */
export function applyGroupReveal(group: THREE.Group, reveal: number, _baseScale = 1): void {
  group.visible = reveal > 0.002;
}

export function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

/** 线性插值一组颜色到目标（皮肤/色板切换用） */
export function lerpColor(target: THREE.Color, hex: string, k: number): void {
  target.lerp(new THREE.Color(hex), k);
}

export function setEnv(color: THREE.Color, hex: string): void {
  color.set(hex);
}
