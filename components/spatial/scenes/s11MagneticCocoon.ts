import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  mergeGeometries,
  springStep,
  type MotifScene,
  type SceneCtx,
} from "./kit";

const LINES = 36;
const SEG = 44;

/**
 * S11 磁力线流光茧：左右对称的两个机加工金属圆环磁极，
 * 中间 36 束纤细虹彩磁力线弧从一极拱向另一极，绕过中心上下两侧，Logo 居中干净不被遮挡。
 */
export function createS11(): MotifScene {
  const group = new THREE.Group();

  // 金属磁极圆环（环面轴沿 X 轴，左右对置）
  const poleMat = new THREE.MeshPhysicalMaterial({
    color: "#b9c6d6",
    metalness: 1,
    roughness: 0.08,
    transparent: true,
  });
  const ringGeo = new THREE.TorusGeometry(0.46, 0.1, 16, 64);
  ringGeo.rotateY(Math.PI / 2);
  const hubGeo = new THREE.TorusGeometry(0.26, 0.055, 12, 48);
  hubGeo.rotateY(Math.PI / 2);
  const plateGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.1, 24);
  plateGeo.rotateZ(Math.PI / 2);
  const poles: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const ring = new THREE.Mesh(ringGeo, poleMat);
    ring.position.set(sx * 1.2, 0, 0);
    const hub = new THREE.Mesh(hubGeo, poleMat);
    hub.position.set(sx * 1.2, 0, 0);
    const plate = new THREE.Mesh(plateGeo, poleMat);
    plate.position.set(sx * 1.2, 0, 0);
    group.add(ring, hub, plate);
    poles.push(ring, hub, plate);
  }

  // 磁力线：每束一条 Catmull-Rom 空间弧（从 -x 极到 +x 极，绕中心外圈）
  const geos: THREE.BufferGeometry[] = [];
  let seed = 0x11c0c0de;
  const rnd = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const colA = new THREE.Color("#59e3ff");
  const colB = new THREE.Color("#ffb347");
  const colC = new THREE.Color("#c06bff");
  for (let i = 0; i < LINES; i += 1) {
    const layer = i / (LINES - 1);
    const tilt = (rnd() - 0.5) * 2.7; // 绕 X 轴的空间朝向
    const amp = 0.64 + layer * 0.92 + rnd() * 0.12;
    const bend = (rnd() - 0.5) * 0.28;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s += 1) {
      const u = s / 10;
      const ang = Math.PI * u;
      const r = amp * Math.sin(ang) * (1 + bend * Math.sin(ang));
      const x = -1.2 * Math.cos(ang);
      const y = r * Math.cos(tilt);
      const z = r * Math.sin(tilt) * 0.82;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, SEG, 0.0055 + rnd() * 0.0045, 5, false);
    const pos = tube.attributes.position as THREE.BufferAttribute;
    const uv = tube.attributes.uv as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const mixBase = colA
      .clone()
      .lerp(colB, layer * 0.8)
      .lerp(colC, 0.18 + rnd() * 0.22);
    const mixTip = colA.clone().lerp(colC, 0.45 + rnd() * 0.3);
    const tmp = new THREE.Color();
    for (let v = 0; v < pos.count; v += 1) {
      const t = uv.getX(v);
      tmp.copy(mixTip).lerp(mixBase, Math.sin(Math.PI * t));
      colors[v * 3] = tmp.r;
      colors[v * 3 + 1] = tmp.g;
      colors[v * 3 + 2] = tmp.b;
    }
    tube.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geos.push(tube);
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const lineMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lines = new THREE.Mesh(merged ?? new THREE.BufferGeometry(), lineMat);
  group.add(lines);

  // 极环上的柔光晕圈（仅贴环，不铺满中心）
  const glowMat = new THREE.MeshBasicMaterial({
    color: "#ffd08a",
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const glowGeo = new THREE.TorusGeometry(0.47, 0.18, 8, 48);
  glowGeo.rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(sx * 1.2, 0, 0);
    group.add(glow);
  }

  let revealK = 1;
  const tiltX = { x: 0, v: 0, target: 0 };
  const tiltZ = { x: 0, v: 0, target: 0 };
  return {
    idx: 10,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 0.9),
    setReveal(v) {
      applyGroupReveal(group, v);
      revealK = Math.min(1, Math.max(0, v));
      lineMat.opacity = 0.72 * revealK;
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applyMaterialSkin(poleMat, skin, p);
      poleMat.metalness = 1;
      poleMat.roughness = Math.min(0.14, Math.max(0.05, poleMat.roughness));
      poleMat.envMapIntensity = 1.6;
      if (skin.id !== "K4" && skin.id !== "K5") {
        poleMat.color.set("#b9c6d6").lerp(new THREE.Color(p.keyLight), 0.22);
      }
      glowMat.color.set(p.fillLight);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      tiltX.target = ctx.pointerStage.y * 0.36;
      tiltZ.target = -ctx.pointerStage.x * 0.36;
      const rx = springStep(tiltX, dt, 80, 10);
      const rz = springStep(tiltZ, dt, 80, 10);
      group.rotation.x = rx + Math.sin(time * 0.3) * 0.035;
      group.rotation.z = rz;
      group.rotation.y = Math.sin(time * 0.2) * 0.16;
      lineMat.opacity = (0.62 + 0.12 * Math.sin(time * 1.3)) * revealK;
    },
    dispose() {
      ringGeo.dispose();
      hubGeo.dispose();
      plateGeo.dispose();
      poleMat.dispose();
      merged?.dispose();
      lineMat.dispose();
      glowGeo.dispose();
      glowMat.dispose();
      void poles;
    },
  };
}
