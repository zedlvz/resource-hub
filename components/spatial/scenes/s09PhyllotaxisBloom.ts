import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  makePoints,
  pointMaterial,
  rng,
  springStep,
  type MotifScene,
  type SceneCtx,
} from "./kit";

const N = 84;
const GOLDEN = 2.39996323;

/** 单瓣半透明玻璃花瓣：尖端收窄、横向成弧、沿长度向镜头微翘（有厚度感的高光边） */
function petalGeometry(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, 5, 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getX(i);
    const v = p.getY(i) + 0.5; // 0..1
    const width = 0.3 * (0.34 + 0.92 * Math.sin(Math.PI * Math.pow(v, 0.78)));
    const x = u * width;
    const y = v * 0.72;
    const z = 0.34 * v * v + 0.09 * (1 - Math.cos(u * Math.PI * 2)) * (0.35 + v);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** S9 莲座玻璃花瓣光环：84 片弧面玻璃花瓣沿黄金角排成两层莲座，中心留干净圆洞，开口朝向镜头并位于 Logo 后方外侧 */
export function createS09(): MotifScene {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.08,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const geo = petalGeometry();
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.frustumCulled = false;
  group.add(mesh);

  const r = rng(0x9a11b100);
  const angles: number[] = [];
  const radii: number[] = [];
  const sizes: number[] = [];
  const rolls: number[] = [];
  const tilts = Array.from({ length: N }, () => ({ x: 0.42, v: 0, target: 0.42 }));
  const zeta = new THREE.Vector3(0, 0, 1);
  const radial = new THREE.Vector3();
  const qOut = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const qTilt = new THREE.Quaternion();
  const tangent = new THREE.Vector3();
  for (let i = 0; i < N; i += 1) {
    const t = i / (N - 1);
    const layer = i % 3 === 0 ? 0.0 : 1.0;
    const a = i * GOLDEN + (layer ? 0.5 : 0);
    const rad = 0.64 + 0.98 * Math.sqrt(t) + layer * 0.06;
    angles.push(a);
    radii.push(rad);
    sizes.push((0.72 + r() * 0.5 + layer * 0.18) * (1.08 - t * 0.22));
    rolls.push((r() - 0.5) * 0.5);
  }
  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();

  const dustMat = pointMaterial({ opacity: 0.55 });
  const dust = makePoints(
    900,
    (_i, rnd) => {
      const a = rnd() * Math.PI * 2;
      const rad = 0.72 + rnd() * 1.05;
      const c = new THREE.Color("#fff1c8").lerp(new THREE.Color("#ffb347"), rnd());
      return {
        pos: [Math.cos(a) * rad, Math.sin(a) * rad, -0.28 + rnd() * 0.24],
        size: 0.018 + rnd() * 0.026,
        color: [c.r, c.g, c.b],
      };
    },
    dustMat,
  );
  group.add(dust);

  return {
    idx: 8,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 1.0),
    setReveal(v) {
      applyGroupReveal(group, v);
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applyMaterialSkin(mat, skin, p);
      mat.transparent = true;
      mat.side = THREE.DoubleSide;
      mat.roughness = Math.min(0.18, Math.max(0.05, mat.roughness));
      mat.attenuationColor.set(p.absorption).lerp(new THREE.Color(p.accent), 0.55);
      mat.attenuationDistance = 1.6;
      mat.thickness = Math.min(mat.thickness, 0.9);
      mat.iridescence = Math.max(mat.iridescence, 0.6);
      mat.envMapIntensity = Math.max(2.1, mat.envMapIntensity);
      if (skin.id !== "K4" && skin.id !== "K5") {
        mat.color.set("#ffffff").lerp(new THREE.Color(p.fillLight), 0.22);
      }
      mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.04);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      const px = ctx.pointerStage.x * 0.14;
      const py = ctx.pointerStage.y * 0.14;
      const strength = ctx.mobile ? 0.5 : 1;
      for (let i = 0; i < N; i += 1) {
        const a = angles[i];
        const rad = radii[i];
        const st = tilts[i];
        radial.set(Math.cos(a), Math.sin(a), 0);
        tangent.set(-Math.sin(a), Math.cos(a), 0);
        const near = Math.max(0, radial.x * px + radial.y * py) * strength;
        st.target = 0.44 + Math.sin(time * 0.8 + i * 0.47) * 0.1 + near * 0.5;
        const tilt = springStep(st, dt, 86, 11);
        pos.copy(radial).multiplyScalar(rad);
        pos.z = -0.12 - rad * 0.22 + Math.sin(time * 0.7 + i * 0.3) * 0.03;
        // 花瓣长度轴指向外侧，再绕切向倾斜使开口朝 +Z（镜头）
        qOut.setFromUnitVectors(new THREE.Vector3(0, 1, 0), radial);
        qRoll.setFromAxisAngle(radial, rolls[i] + Math.sin(time * 0.5 + i) * 0.06);
        qTilt.setFromAxisAngle(tangent, -tilt);
        dummy.position.copy(pos);
        dummy.quaternion.copy(qOut).premultiply(qRoll).premultiply(qTilt);
        dummy.scale.setScalar(sizes[i]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      group.rotation.z = Math.sin(time * 0.12) * 0.08;
      dustMat.uniforms.uTime.value = time;
      dust.rotation.z = -time * 0.06;
      void zeta;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      dust.geometry.dispose();
      dustMat.dispose();
    },
  };
}
