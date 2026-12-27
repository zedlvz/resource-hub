import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  defaultPalette,
  defaultSkin,
  mergeGeometries,
  springStep,
  type MotifScene,
  type SceneCtx,
} from "./kit";

const MAJOR_R = 2.42;
const BASE_MINOR_R = 0.74;

type LayerId = "primary" | "secondary" | "accent";

type StrandSpec = {
  phase: number;
  windings: number;
  minorOffset: number;
  direction: 1;
  tubeRadius: number;
};

type LayerSpec = {
  id: LayerId;
  strands: number;
  windings: number;
  minorOffset: number;
  tubeRadius: number;
  radialSegments: number;
  tubularSegments: number;
  baseOpacity: number;
  phaseStagger: number;
};

const LAYERS: LayerSpec[] = [
  // 主干：3 股等相位间隔粗管（r=0.030），小圆缠绕 3 圈，闭合 T(3,3) 螺旋族
  {
    id: "primary",
    strands: 3,
    windings: 3,
    minorOffset: 0,
    tubeRadius: 0.03,
    radialSegments: 12,
    tubularSegments: 540,
    baseOpacity: 0.96,
    phaseStagger: 0,
  },
  // 次干：6 股细管（r=0.024），位于 tubeR=0.85 外同心壳层，与主干径向净距 > 0.056，零交叉
  {
    id: "secondary",
    strands: 6,
    windings: 4,
    minorOffset: 0.11,
    tubeRadius: 0.024,
    radialSegments: 10,
    tubularSegments: 600,
    baseOpacity: 0.94,
    phaseStagger: Math.PI / 6,
  },
  // 细部次线：6 股（r=0.019），位于 tubeR=0.64 内同心壳层，缠绕 6 圈，仍与主干保持净距
  {
    id: "accent",
    strands: 6,
    windings: 6,
    minorOffset: -0.1,
    tubeRadius: 0.019,
    radialSegments: 8,
    tubularSegments: 660,
    baseOpacity: 0.92,
    phaseStagger: Math.PI / 12,
  },
];

function buildStrandSpecs(layer: LayerSpec): StrandSpec[] {
  const specs: StrandSpec[] = [];
  for (let k = 0; k < layer.strands; k += 1) {
    specs.push({
      phase: (k / layer.strands) * Math.PI * 2 + layer.phaseStagger,
      windings: layer.windings,
      minorOffset: layer.minorOffset,
      direction: 1,
      tubeRadius: layer.tubeRadius,
    });
  }
  return specs;
}

/** 标准规则环面螺旋：theta 沿大圆连续行进，phi 按整数圈数均匀缠绕，无随机相位抖动与高频波纹 */
function torusHelixPoint(spec: StrandSpec, u: number, target: THREE.Vector3): THREE.Vector3 {
  const theta = u * Math.PI * 2 * spec.direction;
  const phi = theta * spec.windings + spec.phase;
  const tubeR = BASE_MINOR_R + spec.minorOffset;
  const ringR = MAJOR_R + tubeR * Math.cos(phi);
  const x = ringR * Math.cos(theta);
  const y = tubeR * Math.sin(phi);
  const z = ringR * Math.sin(theta);
  return target.set(x, y, z);
}

/** 光珠巡游点：沿管外法向微偏移的平行螺旋，悬浮于釉面管表外侧而不被半埋 */
function beadOrbitPoint(spec: StrandSpec, u: number, target: THREE.Vector3): THREE.Vector3 {
  const theta = u * Math.PI * 2 * spec.direction;
  const phi = theta * spec.windings + spec.phase;
  const tubeR = BASE_MINOR_R + spec.minorOffset + spec.tubeRadius + 0.016;
  const ringR = MAJOR_R + tubeR * Math.cos(phi);
  const x = ringR * Math.cos(theta);
  const y = tubeR * Math.sin(phi);
  const z = ringR * Math.sin(theta);
  return target.set(x, y, z);
}

class TorusHelixCurve extends THREE.Curve<THREE.Vector3> {
  readonly spec: StrandSpec;

  constructor(spec: StrandSpec) {
    super();
    this.spec = spec;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    return torusHelixPoint(this.spec, t, optionalTarget);
  }
}

const WHITE = new THREE.Color("#ffffff");

/** 釉面玻璃材质：保留 applyMaterialSkin 特性开关（transmission 恒 >0 不重编译），按层注入色板颜色，避免白丝/黑管/过曝 */
function styleLayerMaterial(
  mat: THREE.MeshPhysicalMaterial,
  layer: LayerSpec,
  skin: SkinTemplate,
  p: Palette,
  revealK: number,
  outColor: THREE.Color,
): void {
  applyMaterialSkin(mat, skin, p);
  const key = new THREE.Color(p.keyLight);
  const fill = new THREE.Color(p.fillLight);
  const accent = new THREE.Color(p.accent);
  if (layer.id === "primary") {
    outColor.copy(key).lerp(fill, 0.12).lerp(WHITE, 0.16);
  } else if (layer.id === "secondary") {
    outColor.copy(fill).lerp(key, 0.15).lerp(WHITE, 0.1);
  } else {
    outColor.copy(accent).lerp(key, 0.3).lerp(WHITE, 0.12);
  }
  if (skin.id === "K4") {
    outColor.lerp(new THREE.Color("#d8dee6"), 0.35);
  }
  mat.color.copy(outColor);
  mat.transparent = true;
  mat.opacity = layer.baseOpacity * revealK;
  mat.depthWrite = true;
  mat.blending = THREE.NormalBlending;
  mat.toneMapped = true;
  // transmission 保持在 (0, 0.26] 区间：既有通透折射感，又不把细管折射成黑丝，且特性开关恒定
  mat.transmission = Math.min(Math.max(mat.transmission, 0.06), 0.26);
  mat.thickness = 0.12;
  mat.attenuationDistance = 1.6;
  mat.roughness = Math.max(mat.roughness, layer.id === "primary" ? 0.16 : 0.19);
  mat.metalness = Math.min(mat.metalness, skin.id === "K4" ? 0.72 : 0.28);
  mat.clearcoat = 0.9;
  mat.clearcoatRoughness = 0.1;
  mat.iridescence = Math.min(mat.iridescence, 0.28);
  mat.sheen = 0.06;
  mat.sheenColor.copy(outColor);
  mat.envMapIntensity = Math.min(Math.max(mat.envMapIntensity, 1.1), 1.75);
  mat.emissive.copy(outColor);
  mat.emissiveIntensity =
    (layer.id === "primary" ? 0.2 : layer.id === "secondary" ? 0.18 : 0.22) * revealK;
}

/**
 * S14 超环面螺旋流线空笼：3 层共轴、互不交叉的规则环面螺旋管族（3 主干 × r0.030 + 6 次干 × r0.024 + 6 细线 × r0.019），
 * 外径约 6.59、内腔直径约 3.09、局部中心严格在原点；配少量沿管表巡游的色板光珠，干净通透的釉面玻璃质感。
 */
export function createS14(): MotifScene {
  const group = new THREE.Group();
  let revealK = 1;

  const layerMats: Record<LayerId, THREE.MeshPhysicalMaterial> = {
    primary: new THREE.MeshPhysicalMaterial({ transparent: true }),
    secondary: new THREE.MeshPhysicalMaterial({ transparent: true }),
    accent: new THREE.MeshPhysicalMaterial({ transparent: true }),
  };
  const layerColors: Record<LayerId, THREE.Color> = {
    primary: new THREE.Color(),
    secondary: new THREE.Color(),
    accent: new THREE.Color(),
  };
  const mergedGeos: THREE.BufferGeometry[] = [];
  const allSpecs: StrandSpec[] = [];

  for (const layer of LAYERS) {
    const specs = buildStrandSpecs(layer);
    const geos = specs.map(
      (spec) =>
        new THREE.TubeGeometry(
          new TorusHelixCurve(spec),
          layer.tubularSegments,
          spec.tubeRadius,
          layer.radialSegments,
          true,
        ),
    );
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (merged) {
      mergedGeos.push(merged);
      const mat = layerMats[layer.id];
      styleLayerMaterial(
        mat,
        layer,
        defaultSkin(),
        defaultPalette(),
        revealK,
        layerColors[layer.id],
      );
      const mesh = new THREE.Mesh(merged, mat);
      group.add(mesh);
    }
    if (layer.id !== "accent") allSpecs.push(...specs);
  }

  // 沿主干与次干管表缓慢巡游的细光珠（NormalBlending + toneMapped，数量克制、随 16 色板换色）
  const CARRIERS = allSpecs.length; // 9 条载流螺旋
  const BEADS_PER_CARRIER = 10;
  const BEAD_COUNT = CARRIERS * BEADS_PER_CARRIER;
  const beadGeo = new THREE.SphereGeometry(1, 12, 8);
  const beadMat = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.9,
    depthWrite: true,
    toneMapped: true,
  });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  group.add(beads);

  const beadPhase = new Float32Array(BEAD_COUNT);
  const beadSpeed = new Float32Array(BEAD_COUNT);
  const beadScale = new Float32Array(BEAD_COUNT);
  const dummy = new THREE.Object3D();
  const pPos = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const forward = new THREE.Vector3(0, 0, 1);
  const tempColor = new THREE.Color();
  const keyColor = new THREE.Color();
  const fillColor = new THREE.Color();
  const accentColor = new THREE.Color();

  for (let i = 0; i < BEAD_COUNT; i += 1) {
    const carrier = i % CARRIERS;
    const lane = Math.floor(i / CARRIERS);
    // 均匀等距布点 + 固定微偏移（确定性无随机），避免局部扎堆成白团
    beadPhase[i] = (lane + carrier * 0.37) / BEADS_PER_CARRIER;
    beadSpeed[i] = 0.028 + (carrier % 3) * 0.004;
    beadScale[i] = 0.022 + (lane % 3) * 0.0025;
  }

  const refreshBeadColors = (p: Palette) => {
    keyColor.set(p.keyLight);
    fillColor.set(p.fillLight);
    accentColor.set(p.accent);
    for (let i = 0; i < BEAD_COUNT; i += 1) {
      const carrier = i % CARRIERS;
      if (carrier < 3) tempColor.copy(keyColor).lerp(WHITE, 0.2);
      else tempColor.copy(fillColor).lerp(accentColor, ((i * 7) % 10) * 0.03);
      beads.setColorAt(i, tempColor);
    }
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  };
  refreshBeadColors(defaultPalette());

  const placeBeads = (time: number, speedBoost: number) => {
    for (let i = 0; i < BEAD_COUNT; i += 1) {
      const spec = allSpecs[i % CARRIERS];
      const u = (((beadPhase[i] + time * beadSpeed[i] * speedBoost) % 1) + 1) % 1;
      beadOrbitPoint(spec, u, pPos);
      beadOrbitPoint(spec, (u + 0.0012) % 1, pNext);
      tangent.subVectors(pNext, pPos);
      if (tangent.lengthSq() < 1e-10) tangent.copy(upAxis);
      else tangent.normalize();
      const s = beadScale[i];
      dummy.position.copy(pPos);
      dummy.quaternion.setFromUnitVectors(forward, tangent);
      dummy.scale.set(s, s, s * 2.1);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
  };
  placeBeads(0, 1);

  const tiltX = { x: 0.34, v: 0, target: 0.34 };
  const tiltY = { x: 0, v: 0, target: 0 };

  return {
    idx: 13,
    group,
    logoAnchor: new THREE.Vector3(0, 0.04, 1.2),
    setReveal(v) {
      applyGroupReveal(group, v);
      revealK = Math.min(1, Math.max(0, v));
      for (const layer of LAYERS) {
        layerMats[layer.id].opacity = layer.baseOpacity * revealK;
        layerMats[layer.id].emissiveIntensity =
          (layer.id === "primary" ? 0.2 : layer.id === "secondary" ? 0.18 : 0.22) * revealK;
      }
      beadMat.opacity = 0.9 * revealK;
    },
    setPalette(p: Palette, skin: SkinTemplate, _instant?: boolean) {
      void _instant;
      for (const layer of LAYERS) {
        styleLayerMaterial(layerMats[layer.id], layer, skin, p, revealK, layerColors[layer.id]);
      }
      beadMat.opacity = 0.9 * revealK;
      refreshBeadColors(p);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      tiltX.target = 0.34 + ctx.pointerStage.y * 0.14;
      tiltY.target = ctx.pointerStage.x * 0.18;
      const rx = springStep(tiltX, dt, 65, 11);
      const ry = springStep(tiltY, dt, 65, 11);
      group.rotation.x = rx + Math.sin(time * 0.22) * 0.045;
      group.rotation.y = ry + time * 0.075;
      group.rotation.z = Math.sin(time * 0.17) * 0.03;
      placeBeads(time, 1 + ctx.hover * 0.75);
    },
    dispose() {
      for (const g of mergedGeos) g.dispose();
      for (const layer of LAYERS) layerMats[layer.id].dispose();
      beadGeo.dispose();
      beadMat.dispose();
      beads.dispose();
    },
  };
}
