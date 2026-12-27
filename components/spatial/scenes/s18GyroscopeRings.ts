import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyMaterialSkin, type SkinTemplate } from "../world/skins";
import { applyGroupReveal, glowQuad, type MotifScene, type SceneCtx } from "./kit";

type PivotAxis = "x" | "y" | "z";

type RingSpec = {
  radius: number;
  tube: number;
  ticks: number;
  outerMaterial: boolean;
  mountRotation: [number, number, number];
  axis: PivotAxis;
  speed: number;
  phase: number;
  tickSpeed: number;
};

type RingAssembly = {
  pivot: THREE.Group;
  ticks: THREE.InstancedMesh;
  accentMix: Float32Array;
  axis: PivotAxis;
  speed: number;
  phase: number;
  tickSpeed: number;
};

const DEG = Math.PI / 180;

/**
 * 四个同心径向壳层（局部圆心全部重合于 group 原点）：
 * - 管径统一加粗约 30%：0.075→0.0975、0.056→0.0728、0.05→0.065、0.042→0.0546；
 * - 内环光珠外缘始终小于相邻外环内壁半径（最小间隙约 0.28），任意嵌套转轴姿态下无穿插；
 * - mountRotation 分别对应近赤道横带、近垂直经线面、大倾角斜交面与黄道斜环，
 *   正对镜头时投影为方向各异的大小椭圆交织成浑天仪立体球笼，而非叠成一个平面圆。
 */
const RING_SPECS: RingSpec[] = [
  {
    radius: 3.1,
    tube: 0.0975,
    ticks: 64,
    outerMaterial: true,
    mountRotation: [66 * DEG, 12 * DEG, -14 * DEG],
    axis: "z",
    speed: 0.16,
    phase: 0.12,
    tickSpeed: 0.22,
  },
  {
    radius: 2.62,
    tube: 0.0728,
    ticks: 56,
    outerMaterial: true,
    mountRotation: [12 * DEG, 72 * DEG, 22 * DEG],
    axis: "z",
    speed: -0.21,
    phase: 0.68,
    tickSpeed: -0.26,
  },
  {
    radius: 2.14,
    tube: 0.065,
    ticks: 48,
    outerMaterial: false,
    mountRotation: [52 * DEG, -46 * DEG, 38 * DEG],
    axis: "z",
    speed: 0.27,
    phase: -0.42,
    tickSpeed: 0.31,
  },
  {
    radius: 1.66,
    tube: 0.0546,
    ticks: 40,
    outerMaterial: false,
    mountRotation: [-38 * DEG, 34 * DEG, -56 * DEG],
    axis: "z",
    speed: -0.33,
    phase: 1.05,
    tickSpeed: -0.36,
  },
];

const HALO_INTENSITY = 0.4;
const CORE_OPACITY = 0.94;
const TICK_OPACITY = 0.92;

/** S18 天文陀螺仪：四重多轴嵌套金属玻璃转环、精密刻度与冰亮核心。 */
export function createS18(): MotifScene {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const outerMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.08,
    metalness: 0.3,
    transparent: true,
    opacity: 1,
  });
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.08,
    metalness: 0.14,
    transparent: true,
    opacity: 1,
  });

  // 单位圆球实例：均匀镶嵌的柔和小光珠取代细长方条锯齿，消除远视角毛刺。
  const tickGeo = new THREE.SphereGeometry(1, 12, 10);
  tickGeo.computeBoundingBox();
  const tickMat = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: TICK_OPACITY,
    toneMapped: false,
  });

  const ringGeos: THREE.TorusGeometry[] = [];
  const rings: RingAssembly[] = [];
  const dummy = new THREE.Object3D();
  const initialColor = new THREE.Color("#bfefff");
  let parent: THREE.Group = rig;

  for (const spec of RING_SPECS) {
    // 固定倾角层 + 单轴动态转轴层，层层嵌套保证轴向清晰且圆心重合。
    const mount = new THREE.Group();
    mount.rotation.set(spec.mountRotation[0], spec.mountRotation[1], spec.mountRotation[2]);
    parent.add(mount);

    const pivot = new THREE.Group();
    mount.add(pivot);

    const ringGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 24, 192);
    ringGeos.push(ringGeo);
    const ringMesh = new THREE.Mesh(ringGeo, spec.outerMaterial ? outerMat : innerMat);
    pivot.add(ringMesh);

    // 所有刻度合入当前环的一只 InstancedMesh，随环所在转轴一起运动。
    const tickMesh = new THREE.InstancedMesh(tickGeo, tickMat, spec.ticks);
    tickMesh.frustumCulled = false;
    const accentMix = new Float32Array(spec.ticks);
    for (let i = 0; i < spec.ticks; i += 1) {
      const angle = (i / spec.ticks) * Math.PI * 2;
      const major = i % 8 === 0;
      const beadRadius = major ? 0.034 : 0.024;
      // 半嵌于加厚环管外表面，像圆润的珠钉/光点，不外伸尖刺。
      const centerRadius = spec.radius + spec.tube * 0.58;

      dummy.position.set(Math.cos(angle) * centerRadius, Math.sin(angle) * centerRadius, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(beadRadius);
      dummy.updateMatrix();
      tickMesh.setMatrixAt(i, dummy.matrix);
      tickMesh.setColorAt(i, initialColor);
      accentMix[i] = major ? 0.62 : 0.16;
    }
    tickMesh.instanceMatrix.needsUpdate = true;
    if (tickMesh.instanceColor) tickMesh.instanceColor.needsUpdate = true;
    tickMesh.computeBoundingBox();
    tickMesh.computeBoundingSphere();
    pivot.add(tickMesh);

    rings.push({
      pivot,
      ticks: tickMesh,
      accentMix,
      axis: spec.axis,
      speed: spec.speed,
      phase: spec.phase,
      tickSpeed: spec.tickSpeed,
    });
    // 下一层挂进上一层 pivot，形成真正的多自由度嵌套框架。
    parent = pivot;
  }

  const coreGeo = new THREE.SphereGeometry(0.23, 40, 28);
  const coreMat = new THREE.MeshBasicMaterial({
    color: "#d8f7ff",
    transparent: true,
    opacity: CORE_OPACITY,
    toneMapped: false,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  const halo = glowQuad("#9ff5dc", 2.65, HALO_INTENSITY);
  const haloMat = halo.material as THREE.ShaderMaterial;
  halo.position.set(0, 0, -0.08);
  group.add(halo);

  const keyColor = new THREE.Color("#9ff5dc");
  const accentColor = new THREE.Color("#d4f7e8");
  const fillColor = new THREE.Color("#e6c875");
  const tickColor = new THREE.Color();
  const white = new THREE.Color("#ffffff");

  const applyTickColors = () => {
    for (const ring of rings) {
      for (let i = 0; i < ring.accentMix.length; i += 1) {
        tickColor
          .copy(keyColor)
          .lerp(accentColor, ring.accentMix[i])
          .lerp(fillColor, i % 8 === 0 ? 0.18 : 0)
          .lerp(white, 0.22);
        ring.ticks.setColorAt(i, tickColor);
      }
      if (ring.ticks.instanceColor) ring.ticks.instanceColor.needsUpdate = true;
    }
  };

  let reveal = 1;

  return {
    idx: 17,
    group,
    logoAnchor: new THREE.Vector3(0, 0.08, 1.85),

    setReveal(v: number) {
      reveal = THREE.MathUtils.clamp(v, 0, 1);
      applyGroupReveal(group, reveal);
      coreMat.opacity = CORE_OPACITY * reveal;
      tickMat.opacity = TICK_OPACITY * reveal;
      outerMat.opacity = reveal;
      innerMat.opacity = reveal;
      haloMat.uniforms.uIntensity.value = HALO_INTENSITY * reveal;
    },

    setPalette(p: Palette, skin: SkinTemplate, _instant?: boolean) {
      void _instant;
      applyMaterialSkin(outerMat, skin, p);
      applyMaterialSkin(innerMat, skin, p);

      // 外环偏机械金属玻璃，内环保留更多通透晶体感；两者均随色板吸收色/主光响应。
      outerMat.metalness = skin.id === "K4" ? 1 : Math.max(0.32, outerMat.metalness);
      outerMat.roughness = THREE.MathUtils.clamp(outerMat.roughness, 0.04, 0.24);
      outerMat.clearcoat = Math.max(0.72, outerMat.clearcoat);
      outerMat.clearcoatRoughness = Math.min(0.12, outerMat.clearcoatRoughness);
      outerMat.envMapIntensity = Math.max(2.2, outerMat.envMapIntensity);
      // 深色皮肤（如 K5 黑曜石）在深背景上叠加柔光自发光底色，避免环体死黑。
      outerMat.emissiveIntensity = Math.max(
        outerMat.emissiveIntensity,
        skin.id === "K5" ? 0.2 : 0.12,
      );

      innerMat.metalness = skin.id === "K4" ? 1 : Math.max(0.16, innerMat.metalness);
      innerMat.roughness = THREE.MathUtils.clamp(innerMat.roughness, 0.05, 0.24);
      innerMat.clearcoat = Math.max(0.82, innerMat.clearcoat);
      innerMat.clearcoatRoughness = Math.min(0.1, innerMat.clearcoatRoughness);
      innerMat.envMapIntensity = Math.max(2.0, innerMat.envMapIntensity);
      innerMat.emissiveIntensity = Math.max(
        innerMat.emissiveIntensity,
        skin.id === "K5" ? 0.22 : 0.14,
      );

      outerMat.transparent = true;
      innerMat.transparent = true;
      outerMat.opacity = reveal;
      innerMat.opacity = reveal;

      keyColor.set(p.keyLight);
      accentColor.set(p.accent);
      fillColor.set(p.fillLight);
      coreMat.color.copy(keyColor).lerp(white, 0.5);
      haloMat.uniforms.uColor.value.copy(keyColor).lerp(accentColor, 0.2);
      applyTickColors();
    },

    update(time: number, dt: number, ctx: SceneCtx) {
      const safeDt = Math.min(Math.max(dt, 0), 0.05);
      const parallax = ctx.mobile ? 0.55 : 1;
      rig.rotation.x = THREE.MathUtils.lerp(
        rig.rotation.x,
        Math.sin(time * 0.16) * 0.045 + ctx.pointerStage.y * 0.04 * parallax,
        1 - Math.exp(-safeDt * 3.2),
      );
      rig.rotation.y = THREE.MathUtils.lerp(
        rig.rotation.y,
        Math.sin(time * 0.12) * 0.055 + ctx.pointerStage.x * 0.055 * parallax,
        1 - Math.exp(-safeDt * 3.2),
      );

      for (const ring of rings) {
        ring.pivot.rotation[ring.axis] = ring.phase + time * ring.speed;
        ring.ticks.rotation.z = time * ring.tickSpeed;
      }

      const pulse = 1 + Math.sin(time * 1.35) * 0.035;
      core.scale.setScalar(pulse);
      halo.quaternion.copy(ctx.camera.quaternion);
      haloMat.uniforms.uIntensity.value =
        HALO_INTENSITY * reveal * (0.94 + 0.06 * Math.sin(time * 1.1));
    },

    dispose() {
      for (const geo of ringGeos) geo.dispose();
      for (const ring of rings) ring.ticks.dispose();
      tickGeo.dispose();
      tickMat.dispose();
      outerMat.dispose();
      innerMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      (halo.geometry as THREE.BufferGeometry).dispose();
      haloMat.dispose();
    },
  };
}
