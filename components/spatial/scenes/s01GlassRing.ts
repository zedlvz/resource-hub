import * as THREE from "three";

import { createHeroSculpture } from "../sculpture";
import { applyGroupReveal, type MotifScene, type SceneCtx } from "./kit";
import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";

/** S1 液态玻璃环：沿用首页招牌玻璃雕塑（大开口环 + 莫比乌斯环带 + 小环），色板微调吸收色与点光 */
export function createS01(): MotifScene {
  const group = new THREE.Group();
  const hero = createHeroSculpture();
  group.add(hero.group);
  const mats = hero.materials as THREE.MeshPhysicalMaterial[];
  const meshes = hero.group.children as THREE.Mesh[];
  const baseRot = meshes.map((m) => [m.rotation.x, m.rotation.y, m.rotation.z]);
  const anchor = new THREE.Vector3(0.02, 0.1, 0.5);

  return {
    idx: 0,
    group,
    logoAnchor: anchor,
    setReveal(v) {
      applyGroupReveal(group, v);
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      for (const m of mats) {
        m.attenuationColor.set(p.absorption);
        m.emissive.set(p.keyLight);
        m.emissiveIntensity = skin.emissive * 0.6;
      }
    },
    update(time: number, _dt: number, _ctx: SceneCtx) {
      for (let i = 0; i < meshes.length; i += 1) {
        const mesh = meshes[i];
        const b = baseRot[i];
        mesh.rotation.y = b[1] + time * [0.1, -0.085, 0.13][i % 3];
        mesh.rotation.z = b[2] + Math.sin(time * 0.22 + i) * 0.05;
        mesh.rotation.x = b[0] + Math.sin(time * 0.17 + i * 1.3) * 0.035;
      }
      for (let i = 0; i < hero.rippleTextures.length; i += 1) {
        const tex = hero.rippleTextures[i];
        tex.offset.x = Math.sin(time * 0.14 + i * 1.7) * 0.08;
        tex.offset.y = time * (0.016 + i * 0.004);
      }
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) (m.material as THREE.Material).dispose();
      });
    },
  };
}
