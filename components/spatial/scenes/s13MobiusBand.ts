import * as THREE from "three";

import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import type { Palette } from "../world/palettes";
import {
  applyGroupReveal,
  defaultPalette,
  defaultSkin,
  mergeGeometries,
  rng,
  type MotifScene,
  type SceneCtx,
} from "./kit";

/** 中心圆半径、半带宽、半厚度：带宽 1.44、厚度 0.12、主体外径约 6.8（落在 6~8 区间） */
const R = 2.68;
const HALF_W = 0.72;
const HALF_H = 0.06;
const BEVEL_R = 0.044;
/** 双圈参数域 [0, 4π]：莫比乌斯带 (v, s) 在 u+2π 反号、u+4π 复原，双圈扫掠闭合可彻底消除接缝反折 */
const FULL_U = Math.PI * 4;
const SEG_U = 640; // 单圈等效 320 段，宽扁扭转面高光更丝滑
/** 粒子法向偏移上限：基础 |sOff| ≤ 0.188 + 呼吸 0.010 = 0.198，严格 < 0.25 */
const PT_S_BASE = HALF_H + 0.008;
const PT_S_SPAN = 0.12;
const PT_S_FLOAT = 0.01;
const SEG_FACE = 18;
const SEG_SIDE = 3;
const SEG_ARC = 5;
const FIL_SEGMENTS = 640;
const PARTICLE_COUNT = 6800;

/**
 * 莫比乌斯参数方程：P(u,v,s) = R*er + v*dw + s*dn。
 * dw 为带宽方向（随 u/2 扭转 180°），dn 为带面法向；满足 dw(u+2π)=-dw(u)、dn(u+2π)=-dn(u)。
 */
function mobiusPoint(u: number, v: number, s: number, out: THREE.Vector3): THREE.Vector3 {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const ch = Math.cos(u * 0.5);
  const sh = Math.sin(u * 0.5);
  const radial = R + v * ch - s * sh;
  return out.set(radial * cu, v * sh + s * ch, radial * su);
}

/** 圆角矩形截面（在 (v, s) 平面逆时针排列，不重复闭合点），保证宽扁带体与圆润倒角高光 */
function buildCrossSection(): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const line = (x0: number, y0: number, x1: number, y1: number, steps: number) => {
    for (let k = 0; k < steps; k += 1) {
      const t = k / steps;
      pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
  };
  const arc = (cx: number, cy: number, a0: number, a1: number, steps: number) => {
    for (let k = 0; k < steps; k += 1) {
      const a = a0 + ((a1 - a0) * k) / steps;
      pts.push([cx + Math.cos(a) * BEVEL_R, cy + Math.sin(a) * BEVEL_R]);
    }
  };
  const sx = HALF_W - BEVEL_R;
  const sy = HALF_H - BEVEL_R;
  line(-sx, -HALF_H, sx, -HALF_H, SEG_FACE);
  arc(sx, -sy, -Math.PI / 2, 0, SEG_ARC);
  line(HALF_W, -sy, HALF_W, sy, SEG_SIDE);
  arc(sx, sy, 0, Math.PI / 2, SEG_ARC);
  line(sx, HALF_H, -sx, HALF_H, SEG_FACE);
  arc(-sx, sy, Math.PI / 2, Math.PI, SEG_ARC);
  line(-HALF_W, sy, -HALF_W, -sy, SEG_SIDE);
  arc(-sx, -sy, Math.PI, Math.PI * 1.5, SEG_ARC);
  return pts;
}

/** 扫掠真实厚度的闭合莫比乌斯带体：双圈扫掠 + i=0 / i=NU 环法线平均焊接，扭转处平滑无折角 */
function createMobiusSolidGeometry(): THREE.BufferGeometry {
  const section = buildCrossSection();
  const nv = section.length;
  const ringCount = SEG_U + 1;
  const positions = new Float32Array(ringCount * nv * 3);
  const uvs = new Float32Array(ringCount * nv * 2);
  const indices: number[] = [];

  for (let i = 0; i < ringCount; i += 1) {
    const u = (i / SEG_U) * FULL_U;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    const ch = Math.cos(u * 0.5);
    const sh = Math.sin(u * 0.5);
    const dwx = ch * cu;
    const dwy = sh;
    const dwz = ch * su;
    const dnx = -sh * cu;
    const dny = ch;
    const dnz = -sh * su;
    const baseR = R * cu;
    const baseZ = R * su;
    for (let j = 0; j < nv; j += 1) {
      const v = section[j][0];
      const s = section[j][1];
      const idx = i * nv + j;
      positions[idx * 3] = baseR + v * dwx + s * dnx;
      positions[idx * 3 + 1] = v * dwy + s * dny;
      positions[idx * 3 + 2] = baseZ + v * dwz + s * dnz;
      uvs[idx * 2] = i / SEG_U;
      uvs[idx * 2 + 1] = j / nv;
    }
  }

  for (let i = 0; i < SEG_U; i += 1) {
    for (let j = 0; j < nv; j += 1) {
      const j1 = (j + 1) % nv;
      const a = i * nv + j;
      const b = i * nv + j1;
      const c = (i + 1) * nv + j1;
      const d = (i + 1) * nv + j;
      // 截面逆时针 => (A,B,D)、(B,C,D) 外法线朝外
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // 首尾环物理重合：平均法线使闭合处高光完全连续
  const normals = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let j = 0; j < nv; j += 1) {
    const a = j;
    const b = SEG_U * nv + j;
    const nx = normals.getX(a) + normals.getX(b);
    const ny = normals.getY(a) + normals.getY(b);
    const nz = normals.getZ(a) + normals.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.setXYZ(a, nx / len, ny / len, nz / len);
    normals.setXYZ(b, nx / len, ny / len, nz / len);
  }
  normals.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** 三条拓扑闭合细光丝：1 条沿单一边界遍历两侧外缘，2 条穿面贴合流转光纹；合并为 1 个 draw call */
function createFilamentGeometry(): THREE.BufferGeometry {
  const defs: Array<{ v: number; s: number; radius: number }> = [
    { v: HALF_W + 0.012, s: 0, radius: 0.009 },
    { v: HALF_W * 0.34, s: HALF_H + 0.014, radius: 0.0062 },
    { v: -HALF_W * 0.42, s: HALF_H + 0.014, radius: 0.0055 },
  ];
  const sampleCount = 480;
  const geos: THREE.BufferGeometry[] = [];
  for (const def of defs) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < sampleCount; k += 1) {
      const u = (k / sampleCount) * FULL_U;
      pts.push(mobiusPoint(u, def.v, def.s, new THREE.Vector3()));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
    geos.push(new THREE.TubeGeometry(curve, FIL_SEGMENTS, def.radius, 8, true));
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (merged) {
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    return merged;
  }
  return new THREE.BufferGeometry();
}

const FIL_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FIL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
void main() {
  // 频率取整数周期，保证 vUv.x = 0 与 1（同一空间闭合点）亮度完全一致
  float t = vUv.x * 6.2831853;
  float slow = 0.5 + 0.5 * sin(t * 3.0 - uTime * 1.1);
  float pulse = pow(0.5 + 0.5 * sin(t * 11.0 - uTime * 2.6), 6.0);
  float pulse2 = pow(0.5 + 0.5 * sin(t * 5.0 + uTime * 1.7 + 1.3), 8.0);
  vec3 col = mix(uColorA, uColorB, slow);
  col = mix(col, uColorC, pulse2 * 0.65);
  float intensity = 0.55 + 1.15 * pulse + 0.5 * pulse2;
  float a = clamp(0.26 + 0.62 * pulse + 0.3 * pulse2, 0.0, 1.0) * uOpacity;
  gl_FragColor = vec4(col * intensity, a);
}
`;

const PT_VERT = /* glsl */ `
attribute vec4 aParam; // x: 初始 u ∈ [0,4π), y: 横向偏移 v, z: 法向悬浮偏移 s, w: 随机种子
uniform float uTime;
uniform float uProjScale;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uPointer; // rig 局部坐标系下的指针位置
uniform float uHover;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float seed = aParam.w;
  float speed = 0.09 + 0.08 * seed;
  float u = mod(aParam.x + uTime * speed, 12.5663706);
  float ch = cos(u * 0.5);
  float sh = sin(u * 0.5);
  vec3 er = vec3(cos(u), 0.0, sin(u));
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 dw = ch * er + sh * up;
  vec3 dn = -sh * er + ch * up;
  // 严格贴合莫比乌斯参数曲面：法向偏移仅 aParam.z + 小幅呼吸（|s| ≤ 0.198 < 0.25），不做径向/法向游离扩散
  float vDrift = sin(uTime * 0.45 + seed * 17.0 + u) * 0.045;
  float floatOff = aParam.z + sin(uTime * 1.3 + seed * 31.0) * 0.01;
  float vFinal = clamp(aParam.y + vDrift, -0.7056, 0.7056);

  // 指针轻推只沿带面宽度方向 dw 拨动（不叠加法向位移），带面法向距离始终 ≤ 0.198（R = 2.68 与常量同步）
  vec3 baseP = 2.68 * er + vFinal * dw + floatOff * dn;
  vec3 diff = baseP - uPointer;
  float push = smoothstep(1.1, 0.0, length(diff)) * uHover;
  float pushAlongW = dot(normalize(diff + vec3(0.0001)), dw) * push * 0.09;
  vFinal = clamp(vFinal + pushAlongW, -0.7056, 0.7056);
  vec3 p = 2.68 * er + vFinal * dw + floatOff * dn;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = 0.018 + seed * 0.016;
  gl_PointSize = clamp(size * uProjScale / max(-mv.z, 0.2), 1.2, 6.5);

  vec3 baseCol = mix(uColorA, uColorB, smoothstep(0.15, 0.85, fract(seed * 3.71)));
  vColor = mix(baseCol, uColorC, 0.28 * fract(seed * 11.3));
  float tw = 0.65 + 0.35 * sin(uTime * 1.7 + seed * 53.0);
  float headGlow = 0.62 + 0.38 * sin(u * 4.0 - uTime * 1.6);
  vAlpha = uOpacity * (0.28 + 0.32 * tw) * headGlow;
}
`;

const PT_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.06, d);
  if (a * vAlpha < 0.003) discard;
  gl_FragColor = vec4(vColor * a * vAlpha * 1.25, a * vAlpha);
}
`;

/** 皮肤应用后统一做玻璃通透度微调：避免暗场折射发灰发黑，同时完整保留 16 色板与皮肤色相/金属/虹彩特征 */
function applyBandMaterial(
  mat: THREE.MeshPhysicalMaterial,
  skin: SkinTemplate,
  p: Palette,
  reveal: number,
): void {
  applyMaterialSkin(mat, skin, p);
  mat.transparent = true;
  mat.opacity = reveal;
  mat.clearcoat = Math.max(mat.clearcoat, 0.95);
  mat.clearcoatRoughness = Math.min(mat.clearcoatRoughness, 0.08);
  mat.ior = Math.max(mat.ior, 1.46);
  if (skin.id !== "K5" && skin.id !== "K4") {
    mat.attenuationDistance = Math.max(mat.attenuationDistance, 2.4);
    mat.thickness = Math.max(mat.thickness, 0.35);
    mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.045);
  }
  mat.envMapIntensity = Math.max(mat.envMapIntensity, 1.35);
}

/** CPU 侧与 PT_VERT 在 time=0、uHover=0 完全一致的初始坐标，供局部包围盒计算使用 */
function particleInitialPosition(
  u: number,
  vOff: number,
  sOff: number,
  seed: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const ch = Math.cos(u * 0.5);
  const sh = Math.sin(u * 0.5);
  const vDrift = Math.sin(seed * 17.0 + u) * 0.045;
  const vMax = HALF_W * 0.98;
  const vFinal = Math.max(-vMax, Math.min(vMax, vOff + vDrift));
  const floatOff = sOff + Math.sin(seed * 31.0) * PT_S_FLOAT;
  // 与 PT_VERT 在 uTime = 0 时逐项对应：p = R*er + v*dw + s*dn
  return out.set(
    (R + vFinal * ch - floatOff * sh) * Math.cos(u),
    vFinal * sh + floatOff * ch,
    (R + vFinal * ch - floatOff * sh) * Math.sin(u),
  );
}

/**
 * S13 莫比乌斯单面扭转环带：真实厚度闭合玻璃/金属扭转带体（双圈扫掠消接缝），
 * 单一边界细光丝 + 穿面流转光丝合并网格 + 紧贴带面流动的切向光粒。
 * 局部环面位于 XZ 平面、对称法线轴严格沿 +Y、中心在原点，由 GALLERY wrapper 统一施加展示倾角。
 */
export function createS13(): MotifScene {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  // 绕法线 Y 预转 π/4 相位：使单扭转鼓包位于对角方向，局部 X/Z 包络对称（约 6.37×6.37），法线仍严格为 +Y
  rig.rotation.set(0, Math.PI / 4, 0);
  group.add(rig);

  // 1. 主体玻璃/金属带体
  const bandGeo = createMobiusSolidGeometry();
  const bandMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    side: THREE.FrontSide,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  const bandMesh = new THREE.Mesh(bandGeo, bandMat);
  bandMesh.renderOrder = 0;
  rig.add(bandMesh);

  // 2. 合并的闭合细光丝（1 draw call）
  const filGeo = createFilamentGeometry();
  const filMat = new THREE.ShaderMaterial({
    vertexShader: FIL_VERT,
    fragmentShader: FIL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.9 },
      uColorA: { value: new THREE.Color("#9ff5dc") },
      uColorB: { value: new THREE.Color("#e6c875") },
      uColorC: { value: new THREE.Color("#d4f7e8") },
    },
  });
  const filMesh = new THREE.Mesh(filGeo, filMat);
  filMesh.renderOrder = 2;
  filMesh.frustumCulled = false;
  rig.add(filMesh);

  // 3. 沿扭转面流动的切向光粒（position 初值写入真实壳层坐标，boundingBox 可直接用于居中）
  const r = rng(0x13a0b125);
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const params = new Float32Array(PARTICLE_COUNT * 4);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const u0 = r() * FULL_U;
    const vOff = (r() + r() - 1) * HALF_W * 0.92;
    const sign = r() < 0.5 ? 1 : -1;
    // 法向偏移基础幅值 ∈ [HALF_H+0.008, HALF_H+0.128] = [0.068, 0.188]，叠加 ±0.01 呼吸后 ≤ 0.198
    const sOff = sign * (PT_S_BASE + r() * r() * PT_S_SPAN);
    const seed = r();
    params[i * 4] = u0;
    params[i * 4 + 1] = vOff;
    params[i * 4 + 2] = sOff;
    params[i * 4 + 3] = seed;
    particleInitialPosition(u0, vOff, sOff, seed, tmp);
    positions[i * 3] = tmp.x;
    positions[i * 3 + 1] = tmp.y;
    positions[i * 3 + 2] = tmp.z;
  }
  const ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  ptGeo.setAttribute("aParam", new THREE.BufferAttribute(params, 4));
  ptGeo.computeBoundingBox();
  ptGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3.9);
  const ptMat = new THREE.ShaderMaterial({
    vertexShader: PT_VERT,
    fragmentShader: PT_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProjScale: { value: 1200 },
      uOpacity: { value: 1 },
      uColorA: { value: new THREE.Color("#9ff5dc") },
      uColorB: { value: new THREE.Color("#e6c875") },
      uColorC: { value: new THREE.Color("#d4f7e8") },
      uPointer: { value: new THREE.Vector3(0, 99, 0) },
      uHover: { value: 0 },
    },
  });
  const points = new THREE.Points(ptGeo, ptMat);
  points.renderOrder = 3;
  points.frustumCulled = false;
  rig.add(points);

  let reveal = 1;
  const pointerTarget = new THREE.Vector3(0, 99, 0);
  let hoverSmooth = 0;

  const scene: MotifScene = {
    idx: 12,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 1.05),
    setReveal(v: number) {
      reveal = Math.max(0, Math.min(1, v));
      applyGroupReveal(group, v);
      bandMat.opacity = reveal;
      filMat.uniforms.uOpacity.value = 0.9 * reveal;
      ptMat.uniforms.uOpacity.value = reveal;
    },
    setPalette(p: Palette, skin: SkinTemplate, _instant?: boolean) {
      void _instant;
      applyBandMaterial(bandMat, skin, p, reveal);
      filMat.uniforms.uColorA.value.set(p.keyLight);
      filMat.uniforms.uColorB.value.set(p.fillLight);
      filMat.uniforms.uColorC.value.set(p.accent);
      ptMat.uniforms.uColorA.value.set(p.particleA);
      ptMat.uniforms.uColorB.value.set(p.particleB);
      ptMat.uniforms.uColorC.value.set(p.accent);
    },
    applySkin(skin: SkinTemplate, p: Palette) {
      applyBandMaterial(bandMat, skin, p, reveal);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      filMat.uniforms.uTime.value = time;
      ptMat.uniforms.uTime.value = time;
      ptMat.uniforms.uProjScale.value = ctx.camera.projectionMatrix.elements[5] * 620;

      // 绕法线 Y 慢旋 + ≤0.04 rad 微幅呼吸（不与 GALLERY wrapper 的展示倾角叠加失衡）
      group.rotation.y = time * 0.08 + Math.sin(time * 0.19) * 0.1;
      group.rotation.x = Math.sin(time * 0.15) * 0.04;
      group.rotation.z = Math.sin(time * 0.11) * 0.04;
      rig.position.y = Math.sin(time * 0.55) * 0.03;

      // 指针位置转换到 rig 局部坐标（光粒与光丝所在坐标系），阻尼平滑
      group.updateMatrixWorld(true);
      pointerTarget.set(ctx.pointerStage.x, ctx.pointerStage.y, ctx.pointerStage.z);
      rig.worldToLocal(pointerTarget);
      const k = 1 - Math.exp(-Math.min(Math.max(dt, 0), 0.05) * 7);
      (ptMat.uniforms.uPointer.value as THREE.Vector3).lerp(pointerTarget, k);
      hoverSmooth += (ctx.hover - hoverSmooth) * k;
      ptMat.uniforms.uHover.value = hoverSmooth;
    },
    dispose() {
      bandGeo.dispose();
      bandMat.dispose();
      filGeo.dispose();
      filMat.dispose();
      ptGeo.dispose();
      ptMat.dispose();
      rig.clear();
      group.clear();
    },
  };

  // 初始化默认皮肤/色板与初始姿态，保证未调用 update/setPalette 前包围盒与材质即正确
  scene.setPalette(defaultPalette(0), defaultSkin(0), true);
  scene.setReveal(1);
  group.updateMatrixWorld(true);
  return scene;
}
