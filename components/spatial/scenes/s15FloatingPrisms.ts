import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  defaultPalette,
  defaultSkin,
  glowQuad,
  springStep,
  type MotifScene,
  type SceneCtx,
  type Spring,
} from "./kit";

type PrismKind = "box" | "hex";

type PrismSpec = {
  kind: PrismKind;
  tier: number;
  stagger: boolean;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  yaw: number;
};

/**
 * 20 块 7 层紧密层叠的错位晶塔（下宽上窄金字塔收分 + 4 块中层交错探出体）：
 * 相邻层中心纵向节距 0.70–0.87（块半高之和约 0.78），层间仅留细微呼吸缝、紧凑咬合；
 * 尺寸分四级：大基底（sx 1.65–2.1）→ 中过渡（sx 1.4–1.6）→ 中层错位块（sx 1.1–1.32）→ 小块顶冠（sx 0.8–0.96）。
 * 整体包围约宽 6.1 × 高 5.9 × 深 3.55，中心贴近 group 原点（y ∈ [-2.89, 3.0]）。
 */
const SPECS: readonly PrismSpec[] = [
  // T1 底层大基座（宽展、稳重）
  {
    kind: "box",
    tier: 0,
    stagger: false,
    x: -1.25,
    y: -2.41,
    z: -0.05,
    sx: 2.1,
    sy: 0.96,
    sz: 1.85,
    yaw: 0.08,
  },
  {
    kind: "hex",
    tier: 0,
    stagger: false,
    x: 1.15,
    y: -2.39,
    z: -0.22,
    sx: 1.95,
    sy: 0.98,
    sz: 1.95,
    yaw: 0.52,
  },
  {
    kind: "box",
    tier: 0,
    stagger: false,
    x: 0.12,
    y: -2.43,
    z: 1.22,
    sx: 1.65,
    sy: 0.78,
    sz: 1.1,
    yaw: -0.12,
  },
  // T2 基座上层（左右外扩咬合）
  {
    kind: "box",
    tier: 1,
    stagger: false,
    x: -0.38,
    y: -1.54,
    z: -0.3,
    sx: 1.75,
    sy: 0.84,
    sz: 1.5,
    yaw: -0.26,
  },
  {
    kind: "box",
    tier: 1,
    stagger: false,
    x: 1.22,
    y: -1.51,
    z: 0.42,
    sx: 1.48,
    sy: 0.8,
    sz: 1.4,
    yaw: 0.24,
  },
  {
    kind: "hex",
    tier: 1,
    stagger: false,
    x: -2.0,
    y: -1.5,
    z: -0.42,
    sx: 1.3,
    sy: 0.82,
    sz: 1.3,
    yaw: 0.9,
  },
  // T3 中层核心 + 右侧错位探出 M1
  {
    kind: "box",
    tier: 2,
    stagger: false,
    x: 0.2,
    y: -0.67,
    z: 0.05,
    sx: 1.58,
    sy: 0.8,
    sz: 1.45,
    yaw: 0.38,
  },
  {
    kind: "hex",
    tier: 2,
    stagger: false,
    x: -1.2,
    y: -0.65,
    z: 0.38,
    sx: 1.36,
    sy: 0.76,
    sz: 1.36,
    yaw: 0.15,
  },
  {
    kind: "box",
    tier: 2,
    stagger: true,
    x: 2.26,
    y: -0.63,
    z: -0.32,
    sx: 1.32,
    sy: 0.62,
    sz: 1.08,
    yaw: -0.34,
  },
  // T4 中层核心 + 左侧错位探出 M2
  {
    kind: "box",
    tier: 3,
    stagger: false,
    x: -0.12,
    y: 0.17,
    z: -0.15,
    sx: 1.6,
    sy: 0.8,
    sz: 1.45,
    yaw: -0.3,
  },
  {
    kind: "hex",
    tier: 3,
    stagger: false,
    x: 1.18,
    y: 0.19,
    z: 0.35,
    sx: 1.28,
    sy: 0.74,
    sz: 1.28,
    yaw: 0.62,
  },
  {
    kind: "box",
    tier: 3,
    stagger: true,
    x: -2.26,
    y: 0.15,
    z: 0.3,
    sx: 1.32,
    sy: 0.62,
    sz: 1.08,
    yaw: 0.32,
  },
  // T5 中上层核心 + 右前/左后交错探出 M3、M4
  {
    kind: "box",
    tier: 4,
    stagger: false,
    x: 0.3,
    y: 1.01,
    z: 0.1,
    sx: 1.4,
    sy: 0.76,
    sz: 1.3,
    yaw: 0.26,
  },
  {
    kind: "hex",
    tier: 4,
    stagger: false,
    x: -0.95,
    y: 1.03,
    z: -0.28,
    sx: 1.2,
    sy: 0.74,
    sz: 1.2,
    yaw: -0.18,
  },
  {
    kind: "box",
    tier: 4,
    stagger: true,
    x: 1.95,
    y: 1.03,
    z: 0.48,
    sx: 1.18,
    sy: 0.58,
    sz: 1.02,
    yaw: 0.38,
  },
  {
    kind: "box",
    tier: 4,
    stagger: true,
    x: -1.85,
    y: 0.93,
    z: -0.72,
    sx: 1.1,
    sy: 0.56,
    sz: 1.0,
    yaw: -0.36,
  },
  // T6 上部收分过渡
  {
    kind: "box",
    tier: 5,
    stagger: false,
    x: -0.06,
    y: 1.81,
    z: -0.1,
    sx: 1.16,
    sy: 0.7,
    sz: 1.1,
    yaw: -0.24,
  },
  {
    kind: "hex",
    tier: 5,
    stagger: false,
    x: 0.86,
    y: 1.83,
    z: 0.2,
    sx: 0.96,
    sy: 0.68,
    sz: 0.96,
    yaw: 0.4,
  },
  // T7 小块顶冠
  {
    kind: "box",
    tier: 6,
    stagger: false,
    x: -0.24,
    y: 2.51,
    z: 0.04,
    sx: 0.84,
    sy: 0.62,
    sz: 0.78,
    yaw: 0.32,
  },
  {
    kind: "hex",
    tier: 6,
    stagger: false,
    x: 0.34,
    y: 2.57,
    z: -0.16,
    sx: 0.8,
    sy: 0.84,
    sz: 0.8,
    yaw: 0.14,
  },
];

const TOTAL = SPECS.length;

/**
 * S15 错位悬浮玻璃棱镜 → 层叠晶塔：13 枚切角方体 + 7 枚六方棱柱（共享同一皮肤 MeshPhysicalMaterial，
 * 2 个 InstancedMesh 独立矩阵微旋/呼吸），7 层金字塔式紧密收分 + 4 块中层左右交错探出体，
 * 叠加合并为 1 个 LineSegments 的折射高光细框与 1 片柔和背光晕，共 4 个 draw call。与 S2 单根实心石英尖塔明确区分。
 */
export function createS15(): MotifScene {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.05,
    transparent: true,
    side: THREE.FrontSide,
  });

  // 单位几何（实例矩阵按尺寸缩放）：圆角切角方体 + 正六棱柱
  const boxGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.075);
  const hexGeo = new THREE.CylinderGeometry(0.58, 0.58, 1, 6, 1, false);
  boxGeo.computeBoundingBox();
  boxGeo.computeBoundingSphere();
  hexGeo.computeBoundingBox();
  hexGeo.computeBoundingSphere();

  let boxCount = 0;
  let hexCount = 0;
  for (const s of SPECS) {
    if (s.kind === "box") boxCount += 1;
    else hexCount += 1;
  }

  const boxMesh = new THREE.InstancedMesh(boxGeo, mat, boxCount);
  const hexMesh = new THREE.InstancedMesh(hexGeo, mat, hexCount);
  for (const mesh of [boxMesh, hexMesh]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
  }

  // 预提取单位轮廓边（只保留外棱/倒角边界，不含三角剖分内部线）
  const boxEdgesTmp = new THREE.EdgesGeometry(boxGeo, 22);
  const hexEdgesTmp = new THREE.EdgesGeometry(hexGeo, 22);
  const boxEdgeVerts = boxEdgesTmp.getAttribute("position").array as Float32Array;
  const hexEdgeVerts = hexEdgesTmp.getAttribute("position").array as Float32Array;
  boxEdgesTmp.dispose();
  hexEdgesTmp.dispose();

  let bCursor = 0;
  let hCursor = 0;
  const state = SPECS.map((s, i) => {
    const slot = s.kind === "box" ? bCursor++ : hCursor++;
    const localEdges = s.kind === "box" ? boxEdgeVerts : hexEdgeVerts;
    return {
      spec: s,
      slot,
      edges: localEdges,
      edgeStart: 0, // 下面统一回填
      sx: { x: 0, v: 0, target: 0 } as Spring,
      sy: { x: 0, v: 0, target: 0 } as Spring,
      sz: { x: 0, v: 0, target: 0 } as Spring,
      phase: i * 1.7,
    };
  });

  let totalEdgeFloats = 0;
  for (const st of state) {
    st.edgeStart = totalEdgeFloats;
    totalEdgeFloats += st.edges.length;
  }
  const edgePositions = new Float32Array(totalEdgeFloats);
  const edgesGeo = new THREE.BufferGeometry();
  const edgePosAttr = new THREE.BufferAttribute(edgePositions, 3);
  edgePosAttr.setUsage(THREE.DynamicDrawUsage);
  edgesGeo.setAttribute("position", edgePosAttr);
  edgesGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);

  const edgeMat = new THREE.LineBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
  edgeLines.frustumCulled = false;
  edgeLines.renderOrder = 2;
  group.add(edgeLines);

  const halo = glowQuad("#9ff5dc", 7.2, 0.2);
  halo.position.set(0, 0, -1.7);
  group.add(halo);
  const haloMat = halo.material as THREE.ShaderMaterial;

  const dummy = new THREE.Object3D();
  const invWorld = new THREE.Matrix4();
  const ptrLocal = new THREE.Vector3();
  const colKey = new THREE.Color();
  const colFill = new THREE.Color();
  const colEdge = new THREE.Color();
  const colTmp = new THREE.Color();
  const white = new THREE.Color("#ffffff");

  let revealValue = 1;
  let edgeBaseOpacity = 0.46;

  function writePose(time: number, dt: number, ctx?: SceneCtx): void {
    if (ctx) {
      group.updateWorldMatrix(true, false);
      invWorld.copy(group.matrixWorld).invert();
      ptrLocal.copy(ctx.pointerStage).applyMatrix4(invWorld);
    } else {
      ptrLocal.set(999, 999, 999);
    }
    const strength = ctx?.mobile ? 0.65 : 1;

    for (let i = 0; i < TOTAL; i += 1) {
      const st = state[i];
      const b = st.spec;
      const ph = st.phase;

      // 同层共享相近呼吸相位，层间仅有轻微起伏差，保持紧凑层叠轮廓不被吹散
      const dy =
        Math.sin(time * 1.15 + b.tier * 0.85) * 0.032 +
        (b.stagger ? Math.sin(time * 1.4 + ph) * 0.018 : 0);
      if (ctx) {
        const dx = b.x - ptrLocal.x;
        const dyy = b.y - ptrLocal.y;
        const dz = b.z - ptrLocal.z;
        const dist = Math.sqrt(dx * dx + dyy * dyy + dz * dz * 0.4);
        const nearRaw = Math.max(0, 1 - dist / 2.2);
        const near = nearRaw * nearRaw * strength;
        const inv = 1 / Math.max(dist, 0.001);
        st.sx.target = dx * inv * near * 0.13;
        st.sy.target = dyy * inv * near * 0.1;
        st.sz.target = dz * inv * near * 0.12;
      } else {
        st.sx.target = 0;
        st.sy.target = 0;
        st.sz.target = 0;
      }
      const ox = springStep(st.sx, dt);
      const oy = springStep(st.sy, dt);
      const oz = springStep(st.sz, dt);

      dummy.position.set(b.x + ox, b.y + dy + oy, b.z + oz);
      dummy.rotation.set(
        Math.sin(time * (0.5 + b.tier * 0.06) + ph) * 0.055,
        b.yaw + Math.sin(time * (0.4 + b.tier * 0.04) + i * 1.3) * 0.085,
        Math.cos(time * (0.45 + b.tier * 0.05) + i * 0.9) * 0.055,
      );
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();

      const targetMesh = b.kind === "box" ? boxMesh : hexMesh;
      targetMesh.setMatrixAt(st.slot, dummy.matrix);

      // 将单位轮廓边顶点变换到当前实例矩阵下（CPU 极轻量，全部合并进 1 个 LineSegments）
      const m = dummy.matrix.elements;
      const ev = st.edges;
      const arr = edgePositions;
      let o = st.edgeStart;
      for (let k = 0; k < ev.length; k += 3) {
        const lx = ev[k];
        const ly = ev[k + 1];
        const lz = ev[k + 2];
        arr[o] = m[0] * lx + m[4] * ly + m[8] * lz + m[12];
        arr[o + 1] = m[1] * lx + m[5] * ly + m[9] * lz + m[13];
        arr[o + 2] = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
        o += 3;
      }
    }
    boxMesh.instanceMatrix.needsUpdate = true;
    hexMesh.instanceMatrix.needsUpdate = true;
    edgePosAttr.needsUpdate = true;
  }

  function applyPalette(p: Palette, skin: SkinTemplate): void {
    applyMaterialSkin(mat, skin, p);
    mat.transparent = true;

    const obsidian = skin.id === "K5";
    colKey.set(p.keyLight);
    colFill.set(p.accent);
    colEdge.copy(colKey).lerp(colFill, 0.42);
    if (obsidian) {
      // 黑曜石皮肤提亮折射金边并增强边缘线对比，避免纯黑发暗
      colEdge.lerp(white, 0.28);
      edgeBaseOpacity = 0.62;
      mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.09);
    } else {
      edgeBaseOpacity = 0.46;
    }
    edgeMat.opacity = edgeBaseOpacity * revealValue;
    edgeMat.color.copy(colEdge);

    for (let i = 0; i < TOTAL; i += 1) {
      const st = state[i];
      const b = st.spec;
      const tint = b.stagger ? colFill : b.kind === "box" ? colKey : colFill;
      // 轻混色板色相保持玻璃晶莹通透（避免死粉），黑曜下用高明度实例色叠加金边
      const mixAmt = obsidian ? 0.85 : 0.14 + (b.tier % 3) * 0.04 + (b.stagger ? 0.05 : 0);
      colTmp.copy(white).lerp(obsidian ? colKey : tint, mixAmt);
      const mesh = b.kind === "box" ? boxMesh : hexMesh;
      mesh.setColorAt(st.slot, colTmp);
    }
    if (boxMesh.instanceColor) boxMesh.instanceColor.needsUpdate = true;
    if (hexMesh.instanceColor) hexMesh.instanceColor.needsUpdate = true;

    haloMat.uniforms.uColor.value.set(p.fillLight).lerp(colKey, 0.5);
  }

  applyPalette(defaultPalette(0), defaultSkin(0));
  writePose(0, 1 / 60);
  boxMesh.computeBoundingBox();
  boxMesh.computeBoundingSphere();
  hexMesh.computeBoundingBox();
  hexMesh.computeBoundingSphere();

  return {
    idx: 14,
    group,
    logoAnchor: new THREE.Vector3(0, 0.6, 0),
    setReveal(v: number) {
      revealValue = v;
      applyGroupReveal(group, v);
      edgeMat.opacity = edgeBaseOpacity * v;
      haloMat.uniforms.uIntensity.value = 0.2 * v;
    },
    setPalette(p: Palette, skin: SkinTemplate, _instant?: boolean) {
      void _instant;
      applyPalette(p, skin);
    },
    applySkin(skin: SkinTemplate, p: Palette) {
      applyPalette(p, skin);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      group.rotation.set(
        Math.sin(time * 0.19) * 0.03,
        Math.sin(time * 0.13) * 0.28,
        Math.sin(time * 0.23) * 0.025,
      );
      writePose(time, Math.min(dt, 0.05), ctx);
      const breath = 1 + Math.sin(time * 1.2) * 0.04;
      halo.scale.setScalar(breath);
      haloMat.uniforms.uIntensity.value = (0.18 + Math.sin(time * 1.2) * 0.025) * revealValue;
    },
    dispose() {
      group.remove(boxMesh, hexMesh, edgeLines, halo);
      boxGeo.dispose();
      hexGeo.dispose();
      mat.dispose();
      edgesGeo.dispose();
      edgeMat.dispose();
      halo.geometry.dispose();
      haloMat.dispose();
    },
  };
}
