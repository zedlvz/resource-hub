import * as THREE from "three";

import type { Palette } from "../world/palettes";
import { applyGroupReveal, mergeGeometries, rng, type MotifScene, type SceneCtx } from "./kit";

const RING_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const RING_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uSpeed;
uniform float uSeed;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
void main() {
  float s1 = 0.5 + 0.5 * sin(vUv.x * 6.28318 * 7.0 - uTime * uSpeed * 3.0 + uSeed);
  float s2 = pow(0.5 + 0.5 * sin(vUv.x * 6.28318 * 15.0 + uTime * uSpeed * 2.2 + uSeed * 2.0), 4.0);
  vec3 c = mix(uColorA, uColorB, s1);
  float edge = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.68, vUv.y);
  float a = (0.14 + 0.5 * s1 * s1 + 0.55 * s2) * edge * uOpacity;
  gl_FragColor = vec4(c * (0.75 + 0.6 * a), a);
}
`;

const FIL_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const FIL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uSeed;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
void main() {
  float head = fract(uTime * 0.16 + uSeed);
  float pulse = exp(-pow((vUv.x - head) * 4.5, 2.0));
  float flow = pow(0.5 + 0.5 * sin(vUv.x * 40.0 - uTime * 2.2 + uSeed * 9.0), 2.0);
  float fade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
  vec3 c = mix(uColorA, uColorB, vUv.x);
  float a = (0.22 + 0.55 * flow + 0.75 * pulse) * fade * uOpacity;
  gl_FragColor = vec4(c * a * 1.25, a);
}
`;

/**
 * S12 引力吸积星门：多层纤细发光吸积环 + 顺滑流线光丝，倾斜置于画面中心后下方作底座/背环，
 * Logo 在环心正上方清晰悬浮；不再使用满盘噪点粒子或黑色实心球。
 */
export function createS12(): MotifScene {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.position.set(0, -0.36, -0.2);
  rig.rotation.set(1.08, 0.0, 0.16);
  group.add(rig);

  const colA = new THREE.Color("#ff7a2a");
  const colB = new THREE.Color("#ffd9a0");
  const colC = new THREE.Color("#7a2a14");

  const ringDefs: { r: number; t: number; sp: number; seed: number }[] = [
    { r: 0.58, t: 0.011, sp: 1.5, seed: 0.4 },
    { r: 0.74, t: 0.016, sp: 1.15, seed: 1.7 },
    { r: 0.92, t: 0.022, sp: 0.92, seed: 2.9 },
    { r: 1.12, t: 0.026, sp: 0.72, seed: 4.1 },
    { r: 1.36, t: 0.03, sp: 0.56, seed: 5.3 },
    { r: 0.66, t: 0.008, sp: -1.3, seed: 6.4 },
  ];
  const ringMats: THREE.ShaderMaterial[] = [];
  const rings: THREE.Mesh[] = [];
  for (const def of ringDefs) {
    const geo = new THREE.TorusGeometry(def.r, def.t, 8, 200);
    const mat = new THREE.ShaderMaterial({
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: def.sp },
        uSeed: { value: def.seed },
        uOpacity: { value: 0.95 },
        uColorA: { value: colA.clone() },
        uColorB: { value: colB.clone() },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    rig.add(mesh);
    rings.push(mesh);
    ringMats.push(mat);
  }

  // 顺滑流线光丝：14 条绕环心展开的细螺旋管
  const r = rng(0x12a0b0ff);
  const filGeos: THREE.BufferGeometry[] = [];
  const FILLS = 14;
  for (let i = 0; i < FILLS; i += 1) {
    const startR = 0.42 + r() * 0.35;
    const endR = 1.05 + r() * 0.55;
    const a0 = r() * Math.PI * 2;
    const sweep = 1.1 + r() * 1.3;
    const lift = (r() - 0.5) * 0.1;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 24; s += 1) {
      const t = s / 24;
      const ang = a0 + sweep * t;
      const rad = startR + (endR - startR) * Math.pow(t, 1.3);
      pts.push(
        new THREE.Vector3(Math.cos(ang) * rad, lift * Math.sin(Math.PI * t), Math.sin(ang) * rad),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    filGeos.push(new THREE.TubeGeometry(curve, 64, 0.0055 + r() * 0.004, 4, false));
  }
  const filMerged = mergeGeometries(filGeos, false);
  for (const g of filGeos) g.dispose();
  const filMat = new THREE.ShaderMaterial({
    vertexShader: FIL_VERT,
    fragmentShader: FIL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: 0.23 },
      uOpacity: { value: 0.85 },
      uColorA: { value: colC.clone() },
      uColorB: { value: colB.clone() },
    },
  });
  const filMats: THREE.ShaderMaterial[] = [filMat];
  const filGroup = new THREE.Group();
  const filMesh = new THREE.Mesh(filMerged ?? new THREE.BufferGeometry(), filMat);
  filMesh.renderOrder = 6;
  filGroup.add(filMesh);
  rig.add(filGroup);

  return {
    idx: 11,
    group,
    logoAnchor: new THREE.Vector3(0, 0.02, 1.05),
    setReveal(v) {
      applyGroupReveal(group, v);
      for (const m of ringMats) m.uniforms.uOpacity.value = 0.95 * v;
      for (const m of filMats) m.uniforms.uOpacity.value = 0.85 * v;
    },
    setPalette(p: Palette, _skin) {
      for (const m of ringMats) {
        m.uniforms.uColorA.value.set(p.keyLight);
        m.uniforms.uColorB.value.set(p.fillLight);
      }
      // 流线：取色板辅色 → 主亮色
      for (const m of filMats) {
        m.uniforms.uColorA.value.set(p.accent).lerp(new THREE.Color(p.keyLight), 0.4);
        m.uniforms.uColorB.value.set(p.fillLight);
      }
    },
    update(time: number, _dt: number, ctx: SceneCtx) {
      for (const m of ringMats) m.uniforms.uTime.value = time;
      for (const m of filMats) m.uniforms.uTime.value = time;
      rig.rotation.z = 0.16 + Math.sin(time * 0.2) * 0.04;
      rig.rotation.x = 1.08 + Math.sin(time * 0.16) * 0.035 + ctx.pointerStage.y * 0.05;
      group.rotation.y = -0.18 + ctx.pointerStage.x * 0.16 + Math.sin(time * 0.12) * 0.08;
    },
    dispose() {
      for (const ring of rings) ring.geometry.dispose();
      for (const m of ringMats) m.dispose();
      filMerged?.dispose();
      for (const m of filMats) m.dispose();
    },
  };
}
