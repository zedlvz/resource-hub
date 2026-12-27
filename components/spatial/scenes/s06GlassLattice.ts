import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { applyMaterialSkin } from "../world/skins";
import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, glowQuad, springStep, type MotifScene, type SceneCtx } from "./kit";

const N = 5;
const SPACING = 0.56;
const TOTAL = N * N * N;

/**
 * S6 悬浮玻璃晶格矩阵：5×5×5 圆角玻璃方块魔方（InstancedMesh + 透射/色散皮肤），
 * 内嵌暖琥珀/色板 accent 发光小芯；正弦波层叠起伏，鼠标靠近弹簧爆开 1.6×。
 */
export function createS06(): MotifScene {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.06,
    transparent: true,
  });
  const cubeGeo = new RoundedBoxGeometry(0.34, 0.34, 0.34, 4, 0.06);
  const cubes = new THREE.InstancedMesh(cubeGeo, mat, TOTAL);
  cubes.frustumCulled = false;
  group.add(cubes);

  const coreMat = new THREE.MeshBasicMaterial({
    color: "#ffb347",
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const cores = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), coreMat, TOTAL);
  cores.frustumCulled = false;
  group.add(cores);

  const base: THREE.Vector3[] = [];
  const state = Array.from({ length: TOTAL }, () => ({
    sx: { x: 0, v: 0, target: 0 },
    sy: { x: 0, v: 0, target: 0 },
    sz: { x: 0, v: 0, target: 0 },
  }));
  const half = (N - 1) / 2;
  for (let x = 0; x < N; x += 1)
    for (let y = 0; y < N; y += 1)
      for (let z = 0; z < N; z += 1)
        base.push(
          new THREE.Vector3((x - half) * SPACING, (y - half) * SPACING, (z - half) * SPACING),
        );

  const halo = glowQuad("#ffcf8a", 4.4, 0.4);
  halo.position.z = -1.1;
  group.add(halo);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const white = new THREE.Color("#ffffff");
  return {
    idx: 5,
    group,
    logoAnchor: new THREE.Vector3(0, 0.02, 1.45),
    setReveal(v) {
      applyGroupReveal(group, v);
      coreMat.opacity = 0.92 * v;
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applyMaterialSkin(mat, skin, p);
      mat.transparent = true;
      coreMat.color.set(p.accent);
      (halo.material as THREE.ShaderMaterial).uniforms.uColor.value.set(p.keyLight);
      const key = new THREE.Color(p.keyLight);
      const fill = new THREE.Color(p.fillLight);
      for (let i = 0; i < TOTAL; i += 1) {
        col
          .copy(key)
          .lerp(fill, ((i * 37) % 100) / 100)
          .lerp(white, 0.55);
        cubes.setColorAt(i, col);
      }
      if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      const px = ctx.pointerStage.x;
      const py = ctx.pointerStage.y;
      const strength = ctx.mobile ? 0.6 : 1;
      for (let i = 0; i < TOTAL; i += 1) {
        const b = base[i];
        const st = state[i];
        const wave = Math.sin(time * 1.3 + b.x * 1.7 + b.z * 1.3 + b.y * 0.6);
        const dx = b.x - px;
        const dy = b.y - py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const near = Math.max(0, 1 - dist / 1.15) * strength;
        st.sx.target = dx * near * 0.35;
        st.sy.target = dy * near * 0.35;
        st.sz.target = near * 0.42 + wave * 0.08;
        const ox = springStep(st.sx, dt);
        const oy = springStep(st.sy, dt);
        const oz = springStep(st.sz, dt);
        const sc = 1 + near * 0.6 + wave * 0.04;
        dummy.position.set(
          b.x + ox,
          b.y + oy + Math.sin(time * 1.15 + b.x * 1.4 + b.z * 1.1) * 0.03,
          b.z + oz,
        );
        dummy.rotation.set(wave * 0.22, time * 0.18 + b.x * 0.3, wave * 0.18);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        cubes.setMatrixAt(i, dummy.matrix);
        dummy.scale.setScalar(sc * (0.75 + near * 0.9));
        dummy.updateMatrix();
        cores.setMatrixAt(i, dummy.matrix);
      }
      cubes.instanceMatrix.needsUpdate = true;
      cores.instanceMatrix.needsUpdate = true;
      group.rotation.y = Math.sin(time * 0.22) * 0.32 + time * 0.05;
      group.rotation.x = 0.3 + Math.sin(time * 0.17) * 0.06;
      halo.rotation.z = time * 0.2;
    },
    dispose() {
      cubeGeo.dispose();
      mat.dispose();
      cores.geometry.dispose();
      coreMat.dispose();
      (halo.material as THREE.Material).dispose();
    },
  };
}
