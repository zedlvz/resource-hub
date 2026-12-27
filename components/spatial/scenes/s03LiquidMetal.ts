import * as THREE from "three";

import { applyMaterialSkin, SKINS } from "../world/skins";
import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, type MotifScene, type SceneCtx } from "./kit";

const NOISE = /* glsl */ `
float hash31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { float a = 0.5; float s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
`;

/**
 * S3 磁流液态金属：192×128 高细分球 + 顶点 FBM 液态波纹 + 指向鼠标的 12 瓣高斯尖刺，
 * 默认 K4 液态水银（可被 WorldMixer 换皮肤），外圈 40 颗镜面小液滴。
 */
export function createS03(): MotifScene {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(1.02, 192, 128);
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.06,
    metalness: 1,
    transparent: true,
  });
  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector3(0, 0, 1) },
    uAmp: { value: 1 },
  };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPointer = uniforms.uPointer;
    shader.uniforms.uAmp = uniforms.uAmp;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime; uniform vec3 uPointer; uniform float uAmp;\n${NOISE}`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        vec3 sp = normalize(position);
        float n = fbm3(sp * 1.9 + vec3(0.0, uTime * 0.32, uTime * 0.11));
        float n2 = fbm3(sp * 3.6 - vec3(uTime * 0.22, 0.0, 0.0));
        float d = ((n - 0.5) * 0.24 + (n2 - 0.5) * 0.08) * uAmp;
        float ang = acos(clamp(dot(sp, normalize(uPointer)), -1.0, 1.0));
        float spike = exp(-ang * ang * 9.0) * (0.26 + 0.2 * pow(max(cos(ang * 12.0), 0.0), 2.0));
        float ring = sin(ang * 26.0 - uTime * 3.4) * exp(-ang * 2.6) * 0.075;
        d += (spike + ring) * uAmp;
        vec3 transformed = position + normal * d;
        `,
      );
  };
  mat.customProgramCacheKey = () => "s03-ferrofluid";
  const blob = new THREE.Mesh(geo, mat);
  group.add(blob);

  const dropMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    metalness: 0.95,
    roughness: 0.07,
  });
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 2), dropMat, 40);
  const dr: { a: number; y: number; r: number; s: number; sp: number }[] = [];
  for (let i = 0; i < 40; i += 1) {
    dr.push({
      a: (i / 40) * Math.PI * 2,
      y: (Math.random() - 0.5) * 2.6,
      r: 1.35 + Math.random() * 0.55,
      s: 0.5 + Math.random(),
      sp: 0.4 + Math.random() * 0.7,
    });
  }
  group.add(drops);
  // 确定性修正随机项
  for (let i = 0; i < 40; i += 1) {
    const k = (i * 9301 + 49297) % 233280;
    dr[i].y = (k / 233280 - 0.5) * 2.6;
    dr[i].r = 1.35 + dr[i].s * 0.45;
  }

  const dummy = new THREE.Object3D();
  const look = new THREE.Vector3(0, 0, 1);
  return {
    idx: 2,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 1.2),
    setReveal(v) {
      applyGroupReveal(group, v);
      uniforms.uAmp.value = 0.25 + 0.75 * v;
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applyMaterialSkin(mat, skin, p);
      mat.transparent = true;
      dropMat.color.set(p.fillLight);
      dropMat.emissive.set(p.keyLight);
      dropMat.emissiveIntensity = 0.08;
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      uniforms.uTime.value = time;
      const target = new THREE.Vector3(
        ctx.pointerStage.x * 0.55,
        ctx.pointerStage.y * 0.55,
        1.1,
      ).normalize();
      look.lerp(target, 1 - Math.exp(-dt * 5));
      uniforms.uPointer.value.copy(look);
      blob.rotation.y = Math.sin(time * 0.2) * 0.25;
      for (let i = 0; i < 40; i += 1) {
        const d = dr[i];
        const a = d.a + time * d.sp * 0.35;
        dummy.position.set(
          Math.cos(a) * d.r,
          d.y + Math.sin(time * 0.8 + i) * 0.1,
          Math.sin(a) * d.r * 0.8,
        );
        dummy.scale.setScalar(d.s);
        dummy.rotation.set(time * d.sp, time * 0.5 + i, 0);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      drops.geometry.dispose();
      dropMat.dispose();
    },
  };
}

export const S03_DEFAULT_SKIN = SKINS[3];
