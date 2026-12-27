import * as THREE from "three";

import type { Palette } from "../world/palettes";
import type { ModeB } from "../world/s04OpticalSlab";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, type MotifScene, type SceneCtx } from "./kit";

/**
 * S4 色散棱镜光学台：包裹模式 B（暖白光学台 + 三角高透三棱镜 + 台面实时色散光谱 + 60,000 颗金属砂砾）。
 * 色板联动光谱色相与棱镜吸收色；台面保持暖白基底不过曝。
 */
export function createS04(modeB: ModeB): MotifScene {
  const group = new THREE.Group();
  group.add(modeB.group);
  const anchor = new THREE.Vector3(0.05, 0.95, 0.2);
  return {
    idx: 3,
    group,
    logoAnchor: anchor,
    setReveal(v) {
      applyGroupReveal(group, v, 1);
    },
    setPalette(p: Palette, _skin: SkinTemplate) {
      modeB.setPalette(p);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      const pointer = new THREE.Vector2(
        (ctx.pointerNorm.x + 1) * 0.5,
        (ctx.pointerNorm.y + 1) * 0.5,
      );
      // 用渲染相机 Raycaster 与台面平面（局部 y = TABLE_TOP）求交，得到砂砾推挤用的精确台面局部坐标
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(ctx.pointerNorm.x, ctx.pointerNorm.y), ctx.camera);
      group.updateWorldMatrix(true, false);
      const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
      const o = rc.ray.origin.clone().applyMatrix4(inv);
      const tip = rc.ray.origin.clone().add(rc.ray.direction).applyMatrix4(inv);
      const dir = tip.sub(o);
      const local: { x: number; z: number } | undefined =
        Math.abs(dir.y) > 1e-5
          ? (() => {
              const t = (-0.44 - o.y) / dir.y;
              return t > 0 ? { x: o.x + dir.x * t, z: o.z + dir.z * t } : undefined;
            })()
          : undefined;
      modeB.update(pointer, time, ctx.mobile, dt, local);
    },
    dispose() {
      modeB.dispose();
    },
  };
}
