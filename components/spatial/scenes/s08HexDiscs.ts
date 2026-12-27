import * as THREE from "three";

import { applyMaterialSkin } from "../world/skins";
import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, glowQuad, type MotifScene, type SceneCtx } from "./kit";

const RADIUS = 13;

type Disc = { x: number; y: number; dist: number; ring: number; ang: number; size: number };

/** S8 六边形金属圆盘互动装置：547 片六边形拉丝金属圆片同心排布，径向同心波纹起伏 + 鼠标隆起 */
export function createS08(): MotifScene {
  const group = new THREE.Group();
  const discs: Disc[] = [];
  for (let q = -RADIUS; q <= RADIUS; q += 1) {
    for (let rr = -RADIUS; rr <= RADIUS; rr += 1) {
      if (Math.abs(q + rr) > RADIUS) continue;
      const x = 0.27 * (q + rr / 2);
      const y = 0.27 * (rr * 0.866);
      discs.push({
        x,
        y,
        dist: Math.hypot(x, y),
        ring: Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr)),
        ang: Math.atan2(y, x),
        size: 1,
      });
    }
  }
  const count = discs.length;
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: "#cfd3da",
    metalness: 0.85,
    roughness: 0.28,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.2,
    transparent: false,
  });
  const activeMat = new THREE.MeshStandardMaterial({
    color: "#d9c6a6",
    metalness: 0.9,
    roughness: 0.24,
  });
  let currentMat: THREE.MeshPhysicalMaterial = baseMat;
  const geo = new THREE.CylinderGeometry(0.132, 0.132, 0.045, 6);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, baseMat, count);
  mesh.frustumCulled = false;
  group.add(mesh);

  // 中心发光圆核 + 光晕
  const coreMat = new THREE.MeshBasicMaterial({ color: "#ffe9c0", toneMapped: false });
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.92, 48), coreMat);
  core.position.z = -0.24;
  group.add(core);
  const haloMat = new THREE.MeshBasicMaterial({
    color: "#ffcf8a",
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.5, 64), haloMat);
  haloRing.position.z = -0.26;
  group.add(haloRing);
  const glow = glowQuad("#ffe2b8", 4.6, 0.55);
  glow.position.z = -0.3;
  group.add(glow);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  return {
    idx: 7,
    group,
    logoAnchor: new THREE.Vector3(0, 0.85, 0.55),
    setReveal(v) {
      applyGroupReveal(group, v);
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      // 圆盘保持金属质感（metalness ≥ 0.8）：色板只改环境光色、高光色调与中心光核色
      activeMat.color.set(p.fillLight).lerp(new THREE.Color("#ffffff"), 0.35);
      activeMat.metalness = 0.9;
      coreMat.color.set(p.keyLight).lerp(new THREE.Color("#ffffff"), 0.6);
      haloMat.color.set(p.fillLight);
      (glow.material as THREE.ShaderMaterial).uniforms.uColor.value.set(p.keyLight);
      // 两张物理材质都走 applyMaterialSkin（特性开关恒非零 → 同一着色器程序），金属皮肤用 skinMat，玻璃皮肤用 baseMat 并强制金属参数
      const metallicSkin = skin.id === "K4" || skin.id === "K5";
      if (metallicSkin) {
        applyMaterialSkin(skinMat, skin, p);
        skinMat.metalness = Math.max(0.8, skinMat.metalness);
        skinMat.roughness = Math.min(0.24, Math.max(0.06, skinMat.roughness));
        skinMat.transparent = false;
        currentMat = skinMat;
      } else {
        applyMaterialSkin(baseMat, skin, p);
        baseMat.metalness = 0.85;
        baseMat.roughness = 0.28;
        baseMat.color.set("#b9bec8").lerp(new THREE.Color(p.keyLight), 0.3);
        baseMat.emissive.set("#000000");
        baseMat.transparent = false;
        currentMat = baseMat;
      }
      mesh.material = currentMat;
      for (let i = 0; i < count; i += 1) {
        const d = discs[i];
        const stripe = (d.ring + Math.floor(d.ang * 3 + 30)) % 7;
        col
          .set(stripe === 0 ? p.fillLight : p.keyLight)
          .lerp(new THREE.Color(stripe % 2 === 0 ? "#d7dbe2" : "#8f949e"), 0.62);
        mesh.setColorAt(i, col);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    update(time: number, _dt: number, ctx: SceneCtx) {
      const px = ctx.pointerStage.x * 0.82;
      const py = ctx.pointerStage.y * 0.82;
      for (let i = 0; i < count; i += 1) {
        const d = discs[i];
        const wave = Math.sin(d.dist * 4.5 - time * 2.2);
        const sink = d.dist < 1.2 ? -0.32 * (1 - d.dist / 1.2) - 0.12 : 0;
        const pd = Math.hypot(d.x - px, d.y - py);
        const bulge = Math.exp(-pd * pd * 2.2) * 0.34;
        dummy.position.set(d.x, d.y, wave * 0.17 + sink + bulge);
        dummy.rotation.set(0, 0, wave * 0.22 + Math.sin(d.ang * 2 + time * 0.6) * 0.08);
        const s = 0.94 + wave * 0.06 + bulge * 0.4;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      const tilt = ctx.mobile ? 0.16 : 0.26;
      group.rotation.set(
        tilt + Math.sin(time * 0.19) * 0.03,
        ctx.mobile ? 0 : -0.12 + Math.sin(time * 0.14) * 0.05,
        0.1,
      );
      core.scale.setScalar(0.92 + Math.sin(time * 1.8) * 0.06);
      haloRing.scale.setScalar(0.9 + Math.sin(time * 1.2) * 0.12);
      haloRing.rotation.z = time * 0.25;
    },
    dispose() {
      geo.dispose();
      baseMat.dispose();
      activeMat.dispose();
      skinMat.dispose();
      core.geometry.dispose();
      coreMat.dispose();
      haloRing.geometry.dispose();
      haloMat.dispose();
      (glow.material as THREE.Material).dispose();
    },
  };
}
