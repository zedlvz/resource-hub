import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import {
  applyGroupReveal,
  glowQuad,
  makePoints,
  mergeGeometries,
  pointMaterial,
  rng,
  type MotifScene,
  type SceneCtx,
} from "./kit";

/** 六方石英晶柱单元：六棱柱身（上窄下宽）+ 六棱锥顶，带厚度与棱面 */
function quartzUnit(): THREE.BufferGeometry {
  const shaft = new THREE.CylinderGeometry(0.82, 1.0, 1.0, 6, 1, false);
  shaft.translate(0, 0.5, 0);
  const tip = new THREE.ConeGeometry(0.82, 0.46, 6, 1, false);
  tip.translate(0, 1.23, 0);
  const merged = mergeGeometries([shaft.toNonIndexed(), tip.toNonIndexed()], false);
  shaft.dispose();
  tip.dispose();
  return merged ?? new THREE.BufferGeometry();
}

/**
 * S2 虹彩水晶塔：58 根带六棱锥顶的六方石英晶柱错落簇拥成晶簇柱，16 颗小晶柱外围漂浮；
 * 材质严格走皮肤系统（抽中哪套皮肤就真实生效，不再偷偷替换皮肤）。
 */
export function createS02(): MotifScene {
  const group = new THREE.Group();
  const r = rng(0x52a1c0de);
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.08,
    transparent: true,
    side: THREE.FrontSide,
  });

  const unit = quartzUnit();
  const crystalGeos: THREE.BufferGeometry[] = [];
  const base = new THREE.Matrix4();
  const tilt = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();

  // 中央主晶簇：高柱居中，向外逐级降低、半径变小
  const COLUMNS = 58;
  for (let i = 0; i < COLUMNS; i += 1) {
    const layer = i / COLUMNS;
    const ang = i * 2.39996 + r() * 0.5;
    const ring = i < 7 ? 0.0 : Math.pow((i - 6) / (COLUMNS - 6), 0.72);
    const radius = 0.12 + ring * 0.56 * (0.7 + r() * 0.5);
    const height = (i < 7 ? 2.55 + r() * 0.95 : 1.9 - ring * 1.15 + r() * 0.55) * (1 - layer * 0.1);
    const thick = (i < 7 ? 0.15 + r() * 0.08 : 0.085 + r() * 0.075) * (1 - ring * 0.2);
    pos.set(Math.cos(ang) * radius, -1.78 + r() * 0.32 + ring * 0.1, Math.sin(ang) * radius);
    euler.set(
      (r() - 0.5) * 0.26 + Math.cos(ang) * ring * 0.22,
      r() * Math.PI * 2,
      (r() - 0.5) * 0.26 + Math.sin(ang) * ring * 0.22,
    );
    tilt.setFromEuler(euler);
    scale.set(thick, height, thick);
    base.compose(pos, tilt, scale);
    const g = unit.clone();
    g.applyMatrix4(base);
    crystalGeos.push(g);
  }
  const merged = mergeGeometries(crystalGeos, false);
  for (const g of crystalGeos) g.dispose();
  unit.dispose();
  const tower = new THREE.Mesh(merged ?? new THREE.BufferGeometry(), mat);
  group.add(tower);

  // 漂浮小晶柱 16 颗（InstancedMesh 共用材质，六棱双锥外形）
  const floatGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.62, 6, 1);
  floatGeo.translate(0, 0.31, 0);
  const tipA = new THREE.ConeGeometry(0.1, 0.24, 6, 1);
  tipA.translate(0, 0.74, 0);
  const tipB = new THREE.ConeGeometry(0.1, 0.24, 6, 1);
  tipB.rotateX(Math.PI);
  tipB.translate(0, -0.12, 0);
  const floatMerged = mergeGeometries(
    [floatGeo.toNonIndexed(), tipA.toNonIndexed(), tipB.toNonIndexed()],
    false,
  );
  floatGeo.dispose();
  tipA.dispose();
  tipB.dispose();
  const FLOATERS = 16;
  const floaters = new THREE.InstancedMesh(
    floatMerged ?? new THREE.BufferGeometry(),
    mat,
    FLOATERS,
  );
  const fl: { a: number; y: number; rad: number; sp: number; tilt: number }[] = [];
  for (let i = 0; i < FLOATERS; i += 1) {
    fl.push({
      a: r() * Math.PI * 2,
      y: -1.25 + r() * 2.9,
      rad: 1.1 + r() * 0.7,
      sp: 0.12 + r() * 0.25,
      tilt: r() * 6,
    });
  }
  group.add(floaters);

  const coreMat = pointMaterial({ opacity: 0.75 });
  const core = makePoints(
    1500,
    (_i, rnd) => {
      const y = -1.4 + rnd() * 3.0;
      const a = rnd() * Math.PI * 2;
      const rad = 0.05 + rnd() * 0.2 * (1 - Math.abs(y) / 2.4);
      const c = new THREE.Color("#ffffff").lerp(new THREE.Color("#ffe3b0"), rnd());
      return {
        pos: [Math.cos(a) * rad, y, Math.sin(a) * rad],
        size: 0.03 + rnd() * 0.04,
        color: [c.r, c.g, c.b],
      };
    },
    coreMat,
  );
  group.add(core);

  const halo = glowQuad("#ffe7c2", 3.2, 0.22);
  halo.position.set(0, 0.15, 0.05);
  group.add(halo);

  const dummy = new THREE.Object3D();
  return {
    idx: 1,
    group,
    logoAnchor: new THREE.Vector3(0.02, 0.9, 0.75),
    setReveal(v) {
      applyGroupReveal(group, v);
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      // 真实皮肤生效（K4 水银镜面 / K5 黑金曜石 / K3 彩虹欧泊 / K8 极光色散等）
      applyMaterialSkin(mat, skin, p);
      mat.envMapIntensity = Math.max(1.9, mat.envMapIntensity);
      mat.transparent = true;
      mat.attenuationColor.set(p.absorption);
      mat.attenuationDistance = Math.max(0.75, mat.attenuationDistance * 0.9);
      mat.ior = Math.max(mat.ior, skin.id === "K4" || skin.id === "K5" ? mat.ior : 1.52);
      (halo.material as THREE.ShaderMaterial).uniforms.uColor.value.set(p.fillLight);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      group.rotation.y = Math.sin(time * 0.16) * 0.22 + time * 0.04;
      coreMat.uniforms.uTime.value = time;
      for (let i = 0; i < FLOATERS; i += 1) {
        const f = fl[i];
        f.a += dt * f.sp;
        dummy.position.set(
          Math.cos(f.a) * f.rad,
          f.y + Math.sin(time * 0.7 + i) * 0.12,
          Math.sin(f.a) * f.rad,
        );
        dummy.rotation.set(time * 0.4 + f.tilt, f.tilt * 0.7 + time * 0.3, f.tilt);
        dummy.scale.setScalar(0.85 + ctx.hover * 0.2);
        dummy.updateMatrix();
        floaters.setMatrixAt(i, dummy.matrix);
      }
      floaters.instanceMatrix.needsUpdate = true;
      halo.scale.setScalar(1 + Math.sin(time * 1.4) * 0.05);
    },
    dispose() {
      tower.geometry.dispose();
      floatMerged?.dispose();
      mat.dispose();
      core.geometry.dispose();
      coreMat.dispose();
      (halo.material as THREE.Material).dispose();
    },
  };
}
