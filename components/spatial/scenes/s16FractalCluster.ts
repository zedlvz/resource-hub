import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  defaultPalette,
  defaultSkin,
  makePoints,
  materialFor,
  pointMaterial,
  springStep,
  type MotifScene,
  type SceneCtx,
  type Spring,
} from "./kit";

const BRANCH_COUNT = 14; // 一级主枝数（斐波那契球面均匀分布）
const CROWN_COUNT = 5; // 每个主枝 1 轴向 + 5 冠瓣 = 6 个二级子单元
const TIER2_PER_BRANCH = CROWN_COUNT + 1;
const TIER2_COUNT = BRANCH_COUNT * TIER2_PER_BRANCH; // 84
const TIP_COUNT = TIER2_COUNT; // 每个二级单元 1 个亮色枝梢 = 84
const BODY_COUNT = 1 + BRANCH_COUNT + TIER2_COUNT; // 99（核心 + 一级 + 二级）
const SPARKLE_POINTS = TIP_COUNT * 2; // 168 个紧贴枝梢表面的微光点（<300）

const CORE_R = 1.14;
// 群落位置横向舒展、纵向收紧（仅拉伸布点向量，球体实例本身保持圆润不形变），避免正球投影在 16:10 视口宽占比不足
const OBLATE_XZ = 1.28;
const OBLATE_Y = 0.72;
const TIER1_DIST = 1.66;
const TIER1_R = 0.56;
const TIER2_DIST = 0.82;
const TIER2_R = 0.32;
const TIP_DIST = 0.47;
const TIP_R = 0.18;
const CROWN_ANGLE = (42 * Math.PI) / 180;

const Y_AXIS = new THREE.Vector3(0, 1, 0);

type Tier1Spec = {
  dir: THREE.Vector3;
  quat: THREE.Quaternion;
  phase: number;
  colorMix: number;
};

type Tier2Spec = {
  branch: number;
  rotatedOffset: THREE.Vector3; // 已在分支局部系预旋转好的相对一级母体偏移
  scale: number;
  phase: number;
  colorMix: number;
};

type TipSpec = {
  tier2Index: number;
  rotatedOffset: THREE.Vector3; // 相对二级母体的预旋转偏移
  scale: number;
  phase: number;
  colorMix: number;
};

function buildTier1Dirs(): THREE.Vector3[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.37, 0.51, 0.23));
  const dirs: THREE.Vector3[] = [];
  for (let b = 0; b < BRANCH_COUNT; b += 1) {
    const y = 1 - (2 * (b + 0.5)) / BRANCH_COUNT;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = b * goldenAngle;
    dirs.push(
      new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r)
        .applyQuaternion(tilt)
        .normalize(),
    );
  }
  return dirs;
}

/** 构建紧密嵌套的三层自相似分形珊瑚球：父子单元始终重叠衔接，不悬空、不散尘撑轮廓 */
function buildSpecs(): { tier1: Tier1Spec[]; tier2: Tier2Spec[]; tips: TipSpec[] } {
  const dirs = buildTier1Dirs();
  const tier1: Tier1Spec[] = [];
  const tier2: Tier2Spec[] = [];
  const tips: TipSpec[] = [];

  dirs.forEach((dir, b) => {
    const quat = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir);
    const phase = b * 0.73;
    const colorMix = (b * 0.6180339887) % 1;
    tier1.push({ dir, quat, phase, colorMix });

    for (let k = 0; k < TIER2_PER_BRANCH; k += 1) {
      const isAxial = k === 0;
      const alpha = isAxial ? 0 : CROWN_ANGLE;
      const az = isAxial ? 0 : (k - 1) * ((Math.PI * 2) / CROWN_COUNT) + b * 0.618;
      const localDir = new THREE.Vector3(
        Math.sin(alpha) * Math.cos(az),
        Math.cos(alpha),
        Math.sin(alpha) * Math.sin(az),
      ).normalize();
      const localOffset = localDir.clone().multiplyScalar(TIER2_DIST);
      const rotatedOffset = localOffset.applyQuaternion(quat);
      const scale = TIER2_R * (isAxial ? 1.04 : 0.95 + 0.1 * ((k % 3) / 2));
      const t2Index = tier2.length;
      tier2.push({
        branch: b,
        rotatedOffset,
        scale,
        phase: phase + k * 0.61,
        colorMix: (colorMix + k * 0.17) % 1,
      });

      // 枝梢沿二级单元外方向再略向枝轴收拢，保持嵌套重叠并朝外形成圆润珊瑚触头
      const tipLocalDir = localDir
        .clone()
        .multiplyScalar(0.76)
        .addScaledVector(Y_AXIS, 0.24)
        .normalize();
      const tipOffset = tipLocalDir.multiplyScalar(TIP_DIST).applyQuaternion(quat);
      tips.push({
        tier2Index: t2Index,
        rotatedOffset: tipOffset,
        scale: TIP_R * (isAxial ? 1.08 : 0.94 + 0.12 * (((k + b) % 3) / 2)),
        phase: phase + k * 0.61 + 0.4,
        colorMix: ((k + b * 0.37) % 5) / 5,
      });
    }
  });

  return { tier1, tier2, tips };
}

/**
 * S16 自相似分形珊瑚簇：圆润 Icosahedron(detail 1) 实例化单元组成的饱满近球形珊瑚球，
 * 亮色珊瑚触头点缀枝梢，表面贴合微光点，支持色板与 8 种材质皮肤切换。
 */
export function createS16(): MotifScene {
  const group = new THREE.Group();
  const cluster = new THREE.Group(); // 内部自转子组：不污染 WorldStage 控制的 group 变换
  group.add(cluster);

  const bodyGeo = new THREE.IcosahedronGeometry(1, 1); // detail 1：平滑顶点法线、圆润低多边形高光
  const tipGeo = new THREE.IcosahedronGeometry(1, 1);
  bodyGeo.computeBoundingBox();
  bodyGeo.computeBoundingSphere();
  tipGeo.computeBoundingBox();
  tipGeo.computeBoundingSphere();

  const p0 = defaultPalette(0);
  const bodyMat: THREE.MeshPhysicalMaterial = materialFor(0, p0, {
    roughness: 0.18,
    metalness: 0.28,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    transparent: true,
  });
  const tipMat: THREE.MeshPhysicalMaterial = materialFor(2, p0, {
    roughness: 0.14,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
  });

  const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, BODY_COUNT);
  const tipMesh = new THREE.InstancedMesh(tipGeo, tipMat, TIP_COUNT);
  bodyMesh.frustumCulled = false;
  tipMesh.frustumCulled = false;
  bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tipMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cluster.add(bodyMesh, tipMesh);

  const { tier1, tier2, tips } = buildSpecs();

  // 紧贴枝梢实体表面的微光点（严格位于实体外轮廓内，绝不撑大外轮廓）
  const dustMat = pointMaterial({
    opacity: 0.85,
    additive: true,
    uniforms: { uReveal: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aSeed;
      uniform float uTime;
      uniform float uProjScale;
      uniform float uReveal;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.72 + 0.28 * sin(uTime * 2.2 + aSeed * 31.0);
        gl_PointSize = clamp(aSize * uProjScale / max(-mv.z, 0.2), 1.0, 12.0);
        vColor = aColor;
        vAlpha = 0.85 * tw * uReveal;
      }
    `,
  });
  const dust = makePoints(
    SPARKLE_POINTS,
    (i, rnd) => ({
      pos: [0, 0, 0],
      size: 0.016 + rnd() * 0.018,
      color: [1, 1, 1],
      seed: ((i * 0.6180339887) % 1) + rnd() * 0.05,
    }),
    dustMat,
  );
  cluster.add(dust);

  // 微光点相对枝梢球心的单位方向（均匀球面分布）
  const pointDirs = new Float32Array(SPARKLE_POINTS * 3);
  for (let i = 0; i < SPARKLE_POINTS; i += 1) {
    const u = 1 - (2 * (i + 0.5)) / SPARKLE_POINTS;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const th = i * Math.PI * (3 - Math.sqrt(5));
    pointDirs[i * 3] = Math.cos(th) * r;
    pointDirs[i * 3 + 1] = u;
    pointDirs[i * 3 + 2] = Math.sin(th) * r;
  }

  // 复用临时对象（update 零分配）
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();
  const white = new THREE.Color("#ffffff");
  const branchPos: THREE.Vector3[] = tier1.map(() => new THREE.Vector3());
  const gen2Pos: THREE.Vector3[] = tier2.map(() => new THREE.Vector3());
  const tipPos: THREE.Vector3[] = tips.map(() => new THREE.Vector3());
  const tipScales = new Float32Array(TIP_COUNT);

  const openSpring: Spring = { x: 0, v: 0, target: 0 };
  let revealValue = 1;

  function applySkinMaterials(skin: SkinTemplate, p: Palette): void {
    applyMaterialSkin(bodyMat, skin, p);
    // 亮色珊瑚珠体：防止 K5 黑曜材质把 instanceColor 乘黑，并避免高透折射暗背景发黑
    bodyMat.color.set("#ffffff");
    bodyMat.metalness = THREE.MathUtils.clamp(skin.id === "K4" ? 0.35 : skin.metalness, 0.15, 0.4);
    bodyMat.roughness = THREE.MathUtils.clamp(skin.roughness, 0.13, 0.24);
    bodyMat.clearcoat = Math.max(0.88, bodyMat.clearcoat);
    bodyMat.clearcoatRoughness = 0.08;
    bodyMat.transmission = THREE.MathUtils.clamp(skin.transmission, 0.04, 0.22);
    bodyMat.ior = Math.max(1.4, bodyMat.ior);
    bodyMat.envMapIntensity = Math.min(1.5, Math.max(1.2, bodyMat.envMapIntensity));
    bodyMat.attenuationColor.set(p.fillLight);
    bodyMat.attenuationDistance = 2.8;
    bodyMat.emissive.set(p.keyLight);
    bodyMat.emissiveIntensity = Math.max(0.055, skin.emissive);
    bodyMat.transparent = true;
    bodyMat.opacity = 1;

    applyMaterialSkin(tipMat, skin, p);
    tipMat.color.set("#ffffff");
    tipMat.metalness = THREE.MathUtils.clamp(skin.id === "K4" ? 0.3 : skin.metalness, 0.15, 0.32);
    tipMat.roughness = THREE.MathUtils.clamp(skin.roughness, 0.12, 0.2);
    tipMat.clearcoat = 1;
    tipMat.clearcoatRoughness = 0.05;
    tipMat.transmission = THREE.MathUtils.clamp(skin.transmission, 0.04, 0.18);
    tipMat.envMapIntensity = Math.max(2.6, tipMat.envMapIntensity);
    tipMat.attenuationColor.set(p.accent);
    tipMat.attenuationDistance = 2.4;
    tipMat.emissive.set(p.accent);
    tipMat.emissiveIntensity = Math.max(0.3, skin.emissive * 1.4);
    tipMat.transparent = true;
    tipMat.opacity = 1;
  }

  function applyColors(p: Palette): void {
    const key = new THREE.Color(p.keyLight);
    const fill = new THREE.Color(p.fillLight);
    const accent = new THREE.Color(p.accent);
    const pa = new THREE.Color(p.particleA);

    // bodyMesh 实例顺序：0 核心，1..14 一级母体，15..98 二级子单元
    col.copy(key).lerp(fill, 0.25).lerp(white, 0.2);
    bodyMesh.setColorAt(0, col);
    for (let b = 0; b < BRANCH_COUNT; b += 1) {
      col
        .copy(key)
        .lerp(fill, 0.2 + tier1[b].colorMix * 0.35)
        .lerp(white, 0.16);
      bodyMesh.setColorAt(1 + b, col);
    }
    for (let i = 0; i < TIER2_COUNT; i += 1) {
      col
        .copy(fill)
        .lerp(key, 0.25 + tier2[i].colorMix * 0.3)
        .lerp(white, 0.12);
      bodyMesh.setColorAt(1 + BRANCH_COUNT + i, col);
    }
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;

    // tipMesh：色板 accent 亮色系高光点缀枝梢
    for (let i = 0; i < TIP_COUNT; i += 1) {
      col
        .copy(accent)
        .lerp(tips[i].colorMix > 0.5 ? pa : fill, 0.24)
        .lerp(white, 0.24);
      tipMesh.setColorAt(i, col);
    }
    if (tipMesh.instanceColor) tipMesh.instanceColor.needsUpdate = true;

    // 微光点颜色取色板亮色并掺白，控制加性叠亮不过曝
    const attr = dust.geometry.getAttribute("aColor") as THREE.BufferAttribute;
    for (let i = 0; i < SPARKLE_POINTS; i += 1) {
      tmpA.set(p.particleA);
      tmpB.set(p.accent);
      col
        .copy(tmpA)
        .lerp(tmpB, (i % 4) / 4)
        .lerp(white, 0.35)
        .multiplyScalar(0.78);
      attr.setXYZ(i, col.r, col.g, col.b);
    }
    attr.needsUpdate = true;
  }

  function step(time: number, dt: number, ctx: SceneCtx | null): void {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    let prox = 0;
    if (ctx && !ctx.mobile) {
      // 指针靠近球簇时轻微舒张（幅度极小，父子重叠绝不脱开）
      const planar = Math.hypot(ctx.pointerStage.x, ctx.pointerStage.y);
      prox = Math.max(0, 1 - planar / 5.2) * (0.35 + 0.65 * ctx.hover) * 0.06;
    }
    openSpring.target = prox;
    springStep(openSpring, safeDt, 70, 14);
    const open = openSpring.x;

    const coreBreath = 1 + Math.sin(time * 0.95) * 0.012;
    const coreSc = CORE_R * coreBreath;
    dummy.position.set(0, 0, 0);
    dummy.quaternion.set(0, 0, 0, 1);
    dummy.scale.set(coreSc, coreSc, coreSc);
    dummy.updateMatrix();
    bodyMesh.setMatrixAt(0, dummy.matrix);

    for (let b = 0; b < BRANCH_COUNT; b += 1) {
      const s1 = tier1[b];
      const breathe = 1 + Math.sin(time * 1.02 - s1.phase) * 0.011;
      const radial = TIER1_DIST * breathe * (1 + open);
      branchPos[b]
        .set(s1.dir.x * OBLATE_XZ, s1.dir.y * OBLATE_Y, s1.dir.z * OBLATE_XZ)
        .multiplyScalar(radial);
      const sc = TIER1_R * (1 + (breathe - 1) * 1.2 + open * 0.3);
      dummy.position.copy(branchPos[b]);
      dummy.quaternion.copy(s1.quat);
      dummy.scale.set(sc * 0.98, sc * 1.04, sc * 0.98);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(1 + b, dummy.matrix);
    }

    for (let i = 0; i < TIER2_COUNT; i += 1) {
      const t2 = tier2[i];
      const localBreath = 1 + Math.sin(time * 1.1 - t2.phase) * 0.01 + open * 0.2;
      gen2Pos[i]
        .set(
          t2.rotatedOffset.x * OBLATE_XZ,
          t2.rotatedOffset.y * OBLATE_Y,
          t2.rotatedOffset.z * OBLATE_XZ,
        )
        .multiplyScalar(localBreath)
        .add(branchPos[t2.branch]);
      const pulse = 1 + Math.sin(time * 1.25 - t2.phase) * 0.014;
      const sc = t2.scale * pulse;
      dummy.position.copy(gen2Pos[i]);
      dummy.quaternion.set(0, 0, 0, 1);
      dummy.scale.set(sc * 0.98, sc * 1.03, sc * 0.98);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(1 + BRANCH_COUNT + i, dummy.matrix);
    }
    bodyMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < TIP_COUNT; i += 1) {
      const tp = tips[i];
      const offsetScale = 1 + Math.sin(time * 1.15 - tp.phase) * 0.004 + open * 0.02;
      tipPos[i]
        .set(
          tp.rotatedOffset.x * OBLATE_XZ,
          tp.rotatedOffset.y * OBLATE_Y,
          tp.rotatedOffset.z * OBLATE_XZ,
        )
        .multiplyScalar(offsetScale)
        .add(gen2Pos[tp.tier2Index]);
      const pulse = 1 + Math.sin(time * 1.4 + tp.phase) * 0.02;
      const sc = tp.scale * pulse;
      tipScales[i] = sc;
      dummy.position.copy(tipPos[i]);
      dummy.quaternion.set(0, 0, 0, 1);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tipMesh.setMatrixAt(i, dummy.matrix);
    }
    tipMesh.instanceMatrix.needsUpdate = true;

    // 微光点紧贴枝梢球面（1.005 倍当前球半径），随枝梢位置同步移动
    const posAttr = dust.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < SPARKLE_POINTS; i += 1) {
      const owner = i >> 1;
      const surfaceR = tipScales[owner] * 1.005;
      arr[i * 3] = tipPos[owner].x + pointDirs[i * 3] * surfaceR;
      arr[i * 3 + 1] = tipPos[owner].y + pointDirs[i * 3 + 1] * surfaceR;
      arr[i * 3 + 2] = tipPos[owner].z + pointDirs[i * 3 + 2] * surfaceR;
    }
    posAttr.needsUpdate = true;

    // 内部子组整体缓慢自转 + 轻微倾角摆动，幅度稳定不散架
    cluster.rotation.y = time * 0.11;
    cluster.rotation.x = 0.16 + Math.sin(time * 0.17) * 0.08;
    cluster.rotation.z = Math.cos(time * 0.13) * 0.05;

    dustMat.uniforms.uTime.value = time;
    dustMat.uniforms.uReveal.value = revealValue;
  }

  applySkinMaterials(defaultSkin(0), p0);
  applyColors(p0);
  step(0, 0.016, null);
  bodyMesh.computeBoundingBox();
  bodyMesh.computeBoundingSphere();
  tipMesh.computeBoundingBox();
  tipMesh.computeBoundingSphere();
  dust.geometry.computeBoundingBox();
  dust.geometry.computeBoundingSphere();

  return {
    idx: 15,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 2.6),
    setReveal(v) {
      revealValue = v;
      applyGroupReveal(group, v);
      dust.visible = v > 0.08;
      dustMat.opacity = 0.85 * v;
      dustMat.uniforms.uReveal.value = v;
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applySkinMaterials(skin, p);
      applyColors(p);
    },
    applySkin(skin: SkinTemplate, p: Palette) {
      applySkinMaterials(skin, p);
      applyColors(p);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      if (!group.visible) return;
      step(time, dt, ctx);
    },
    dispose() {
      bodyMesh.dispose();
      tipMesh.dispose();
      bodyGeo.dispose();
      tipGeo.dispose();
      bodyMat.dispose();
      tipMat.dispose();
      dust.geometry.dispose();
      dustMat.dispose();
      group.clear();
    },
  };
}
