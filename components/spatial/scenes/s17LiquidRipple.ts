import * as THREE from "three";

import { applyMaterialSkin } from "../world/skins";
import type { SkinTemplate } from "../world/skins";
import type { Palette } from "../world/palettes";
import {
  applyGroupReveal,
  defaultPalette,
  defaultSkin,
  glowQuad,
  type MotifScene,
  type SceneCtx,
} from "./kit";

/** 圆盘半径（直径 7.2 世界单位） */
const RADIUS = 3.6;
/** 极坐标网格：径向 76 环 × 周向 144 段 + 1 圆心 = 10,945 顶点（< 13,000） */
const RINGS = 76;
const SEGMENTS = 144;
const VERTEX_COUNT = 1 + RINGS * SEGMENTS;
/** 基础倾角（rad，约 12.6°，向镜头微倾展示波纹纵深） */
const BASE_TILT_X = 0.22;
/** 液态金属盘面镜面反射参数（换肤后强制保持，避免深背景发黑） */
const DISC_ROUGHNESS = 0.09;
const DISC_METALNESS = 0.92;
const DISC_ENV_INTENSITY = 1.85;
/** 外圈细金属环主半径与管半径 */
const OUTER_RING_RADIUS = RADIUS + 0.03;
const RING_TUBE = 0.032;

/**
 * 构建干净的圆形极坐标水面网格（位于局部 XZ 平面，法线朝 +Y，外缘为标准圆无方形毛边）。
 * 返回共享环形顶点的索引几何与预计算常量表（避免每帧分配/三角反算）。
 */
function buildPolarDisc() {
  const positions = new Float32Array(VERTEX_COUNT * 3);
  const normals = new Float32Array(VERTEX_COUNT * 3);
  const uvs = new Float32Array(VERTEX_COUNT * 2);

  const bx = new Float32Array(VERTEX_COUNT);
  const bz = new Float32Array(VERTEX_COUNT);
  const br = new Float32Array(VERTEX_COUNT);
  const ux = new Float32Array(VERTEX_COUNT); // x / r（圆心处为 0）
  const uz = new Float32Array(VERTEX_COUNT); // z / r（圆心处为 0）
  // 两组径向包络及其导数（消除 r=0 尖锥奇点）与盘缘收边包络（外缘平滑归零）
  const e1 = new Float32Array(VERTEX_COUNT);
  const e1d = new Float32Array(VERTEX_COUNT);
  const e2 = new Float32Array(VERTEX_COUNT);
  const e2d = new Float32Array(VERTEX_COUNT);
  const rimE = new Float32Array(VERTEX_COUNT);
  const rimEd = new Float32Array(VERTEX_COUNT);

  const writeVertex = (idx: number, x: number, z: number) => {
    bx[idx] = x;
    bz[idx] = z;
    const r = Math.sqrt(x * x + z * z);
    br[idx] = r;
    ux[idx] = r > 1e-5 ? x / r : 0;
    uz[idx] = r > 1e-5 ? z / r : 0;

    const c1 = Math.exp(-3.2 * r * r);
    e1[idx] = 1 - c1;
    e1d[idx] = 6.4 * r * c1;

    const c2 = Math.exp(-0.85 * r * r);
    e2[idx] = 1 - c2;
    e2d[idx] = 1.7 * r * c2;

    const t = Math.min(1, Math.max(0, (RADIUS - r) / (RADIUS * 0.28)));
    rimE[idx] = t * t * (3 - 2 * t);
    // d/dr [t²(3-2t)]，t = (R - r)/w → dt/dr = -1/w
    rimEd[idx] = r < RADIUS ? (-6 * t * (1 - t)) / (RADIUS * 0.28) : 0;

    positions[idx * 3] = x;
    positions[idx * 3 + 1] = 0;
    positions[idx * 3 + 2] = z;
    normals[idx * 3] = 0;
    normals[idx * 3 + 1] = 1;
    normals[idx * 3 + 2] = 0;
    uvs[idx * 2] = 0.5 + x / (2 * RADIUS);
    uvs[idx * 2 + 1] = 0.5 + z / (2 * RADIUS);
  };

  writeVertex(0, 0, 0);
  for (let i = 1; i <= RINGS; i += 1) {
    const r = (RADIUS * i) / RINGS;
    for (let j = 0; j < SEGMENTS; j += 1) {
      const a = (j / SEGMENTS) * Math.PI * 2;
      writeVertex(1 + (i - 1) * SEGMENTS + j, Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  const indices = new Uint16Array(SEGMENTS * 3 + (RINGS - 1) * SEGMENTS * 6);
  let p = 0;
  for (let j = 0; j < SEGMENTS; j += 1) {
    // 顺时针反向以保证三角形绕序正面朝 +Y
    indices[p++] = 0;
    indices[p++] = 1 + ((j + 1) % SEGMENTS);
    indices[p++] = 1 + j;
  }
  for (let i = 1; i < RINGS; i += 1) {
    const row0 = 1 + (i - 1) * SEGMENTS;
    const row1 = row0 + SEGMENTS;
    for (let j = 0; j < SEGMENTS; j += 1) {
      const jn = (j + 1) % SEGMENTS;
      const a = row0 + j;
      const b = row0 + jn;
      const c = row1 + j;
      const d = row1 + jn;
      indices[p++] = a;
      indices[p++] = b;
      indices[p++] = c;
      indices[p++] = b;
      indices[p++] = d;
      indices[p++] = c;
    }
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  normAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", posAttr);
  geo.setAttribute("normal", normAttr);
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 4.2);

  return {
    geo,
    posAttr,
    normAttr,
    positions,
    normals,
    bx,
    bz,
    br,
    ux,
    uz,
    e1,
    e1d,
    e2,
    e2d,
    rimE,
    rimEd,
  };
}

/**
 * S17 液态金属波浪涟漪盘：开阔圆形水银盘（直径 7.2），叠加向外扩散的同心径向涟漪、
 * 3 组低频方向正弦涌浪与指针局部增强涟漪；CPU 原位更新 y 与解析法线（零逐帧对象分配），
 * 材质走 MeshPhysicalMaterial + applyMaterialSkin（K4 液态水银呈现流动镜面高光）。
 */
export function createS17(): MotifScene {
  const group = new THREE.Group();
  const dish = new THREE.Group();
  dish.rotation.x = BASE_TILT_X;
  group.add(dish);

  const disc = buildPolarDisc();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#d8dee6",
    metalness: DISC_METALNESS,
    roughness: DISC_ROUGHNESS,
    envMapIntensity: DISC_ENV_INTENSITY,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const initialPalette = defaultPalette(2);
  const applyDiscSkin = (skin: SkinTemplate, p: Palette) => {
    applyMaterialSkin(mat, skin, p);
    // 换肤后锁定镜面液态金属参数，确保深背景高光强、不断黑（roughness 0.06–0.15）
    mat.roughness = DISC_ROUGHNESS;
    mat.metalness = DISC_METALNESS;
    mat.envMapIntensity = DISC_ENV_INTENSITY;
    mat.clearcoat = 1;
    mat.clearcoatRoughness = 0.05;
    mat.side = THREE.DoubleSide;
    mat.transparent = true;
  };
  applyDiscSkin(defaultSkin(3), initialPalette);

  const water = new THREE.Mesh(disc.geo, mat);
  water.frustumCulled = false;
  dish.add(water);

  // 外圈细金属环：高明度镜面金属 + 清漆层，提亮勾出圆盘轮廓（贴合 y=0 收平外缘）
  const rimGeo = new THREE.TorusGeometry(OUTER_RING_RADIUS, RING_TUBE, 12, 192);
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: "#eef3f8",
    metalness: 0.9,
    roughness: 0.12,
    envMapIntensity: 1.9,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    emissive: new THREE.Color(initialPalette.accent),
    emissiveIntensity: 0.22,
  });
  const applyRimSkin = (p: Palette) => {
    rimMat.color.set("#eef3f8").lerp(new THREE.Color(p.accent), 0.25);
    rimMat.emissive.set(p.accent);
  };
  applyRimSkin(initialPalette);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  dish.add(rim);

  // 底部柔光晕（平躺于液面下方，renderOrder=-10 且 depthWrite=false，不遮挡 Logo）
  const halo = glowQuad(initialPalette.keyLight, 7.0, 0.3);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.24;
  dish.add(halo);
  const haloMat = halo.material as THREE.ShaderMaterial;

  const invMat = new THREE.Matrix4();
  const localPtr = new THREE.Vector3();
  let ptrX = 0;
  let ptrZ = 0;
  let ptrStrength = 0;
  let revealAmp = 1;

  return {
    idx: 16,
    group,
    logoAnchor: new THREE.Vector3(0, 0.42, 0.15),

    setReveal(v: number) {
      // 仅控制显隐可见性，FOCUS 承托 Logo 时不会整组消失
      applyGroupReveal(group, v);
      const c = Math.min(1, Math.max(0, v));
      revealAmp = 0.65 + 0.35 * c;
    },

    setPalette(p: Palette, skin: SkinTemplate) {
      applyDiscSkin(skin, p);
      applyRimSkin(p);
      haloMat.uniforms.uColor.value.set(p.keyLight);
    },

    applySkin(skin: SkinTemplate, p: Palette) {
      applyDiscSkin(skin, p);
    },

    update(time: number, dt: number, ctx: SceneCtx) {
      if (!group.visible) return;
      const dtc = Math.min(Math.max(dt, 0.0001), 0.05);

      // 轻微呼吸倾角与侧摆（只改子组，不碰 WorldStage 管理的 group 变换）
      dish.rotation.x = BASE_TILT_X + Math.sin(time * 0.21) * 0.03;
      dish.rotation.z = Math.sin(time * 0.17) * 0.025;

      // 指针（z=-1 平面交点）投影到盘面局部坐标，平滑趋近、温和衰减
      dish.updateWorldMatrix(true, false);
      invMat.copy(dish.matrixWorld).invert();
      localPtr.copy(ctx.pointerStage).applyMatrix4(invMat);
      const pxTarget = localPtr.x;
      const pzTarget = localPtr.z;
      const follow = 1 - Math.exp(-dtc * 7);
      ptrX += (pxTarget - ptrX) * follow;
      ptrZ += (pzTarget - ptrZ) * follow;
      const pDist = Math.sqrt(ptrX * ptrX + ptrZ * ptrZ);
      const nearTarget = Math.max(0, 1 - Math.max(0, pDist - 1.5) / 4.2) * (0.7 + 0.3 * ctx.hover);
      ptrStrength += (nearTarget - ptrStrength) * (1 - Math.exp(-dtc * 3.5));

      const pos = disc.positions;
      const nrm = disc.normals;
      const { bx, bz, br, ux, uz, e1, e1d, e2, e2d, rimE, rimEd } = disc;

      const amp = revealAmp;
      const a1 = 0.22 * amp;
      const a2 = 0.08 * amp;
      const d1 = 0.065 * amp;
      const d2 = 0.045 * amp;
      const d3 = 0.035 * amp;
      const pAmp = 0.075 * ptrStrength * amp;

      // 相位（径向 r*k - t*w 随时间向外扩散）
      const w1t = time * 2.4;
      const w2t = time * 3.1;
      const wd1 = time * 1.05;
      const wd2 = time * 0.88;
      const wd3 = time * 1.32;
      const pwt = time * 4.6;

      const K1 = 5.2;
      const K2 = 8.1;

      for (let i = 0; i < VERTEX_COUNT; i += 1) {
        const x = bx[i];
        const z = bz[i];
        const uxi = ux[i];
        const uzi = uz[i];

        // 1) 主同心涟漪：a1 * e1(r) * sin(r*K1 - t*w1)
        const r = br[i];
        const ph1 = r * K1 - w1t;
        const s1 = Math.sin(ph1);
        const c1 = Math.cos(ph1);
        const h1 = a1 * e1[i];
        let S = h1 * s1;
        const dSdr1 = a1 * (e1d[i] * s1 + e1[i] * K1 * c1);
        let Sx = dSdr1 * uxi;
        let Sz = dSdr1 * uzi;

        // 2) 次级高频细涟漪（更宽的中心静区）
        const ph2 = r * K2 - w2t + 1.7;
        const s2 = Math.sin(ph2);
        const c2 = Math.cos(ph2);
        const h2 = a2 * e2[i];
        S += h2 * s2;
        const dSdr2 = a2 * (e2d[i] * s2 + e2[i] * K2 * c2);
        Sx += dSdr2 * uxi;
        Sz += dSdr2 * uzi;

        // 3) 三组低频方向正弦涌浪
        const pa = x * 0.82 + z * 0.58 - wd1;
        const sa = Math.sin(pa);
        const ca = Math.cos(pa);
        S += d1 * sa;
        Sx += d1 * 0.82 * ca;
        Sz += d1 * 0.58 * ca;

        const pb = -x * 0.55 + z * 1.12 - wd2 + 2.1;
        const sb = Math.sin(pb);
        const cb = Math.cos(pb);
        S += d2 * sb;
        Sx -= d2 * 0.55 * cb;
        Sz += d2 * 1.12 * cb;

        const pc = x * 1.25 - z * 0.75 - wd3 + 0.8;
        const sc = Math.sin(pc);
        const cc = Math.cos(pc);
        S += d3 * sc;
        Sx += d3 * 1.25 * cc;
        Sz -= d3 * 0.75 * cc;

        // 4) 指针局部增强涟漪（2.5~3.16 半径外 exp 已衰减到 1e-7，平滑无突变）
        if (pAmp > 0.0004) {
          const dx = x - ptrX;
          const dz = z - ptrZ;
          const dp2 = dx * dx + dz * dz;
          if (dp2 < 10.0) {
            const dp = Math.sqrt(dp2);
            const g = Math.exp(-1.6 * dp2);
            const ph = dp * 6.4 - pwt;
            const sp = Math.sin(ph);
            const cp = Math.cos(ph);
            S += pAmp * g * sp;
            const dhddp = pAmp * g * (6.4 * cp - 3.2 * dp * sp);
            const invDp = 1 / (dp > 1e-4 ? dp : 1e-4);
            Sx += dhddp * dx * invDp;
            Sz += dhddp * dz * invDp;
          }
        }

        // 乘盘缘收边包络，保证外缘干净平收于 y=0
        const re = rimE[i];
        const red = rimEd[i];
        const H = S * re;
        const Hx = Sx * re + S * red * uxi;
        const Hz = Sz * re + S * red * uzi;

        const i3 = i * 3;
        pos[i3 + 1] = H;

        // 解析法线 n = normalize(-Hx, 1, -Hz)
        const invLen = 1 / Math.sqrt(Hx * Hx + 1 + Hz * Hz);
        nrm[i3] = -Hx * invLen;
        nrm[i3 + 1] = invLen;
        nrm[i3 + 2] = -Hz * invLen;
      }

      disc.posAttr.needsUpdate = true;
      disc.normAttr.needsUpdate = true;
      rimMat.emissiveIntensity = 0.18 + 0.14 * (0.5 + 0.5 * Math.sin(time * 0.9));
    },

    dispose() {
      disc.geo.dispose();
      mat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      halo.geometry.dispose();
      haloMat.dispose();
    },
  };
}
