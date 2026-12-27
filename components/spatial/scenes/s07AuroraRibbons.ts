import * as THREE from "three";

import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, type MotifScene, type SceneCtx } from "./kit";

const RIBBONS = 18;
const PER = 6200;
const COUNT = RIBBONS * PER;

const VERT = /* glsl */ `
attribute float aRib;
attribute float aU;
attribute float aV;
attribute float aSeed;
uniform float uTime;
uniform float uProjScale;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uPointer;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float rid = aRib;
  float phase = rid * 0.73;
  float u = aU + uTime * 0.03 * (0.5 + aSeed * 0.8);
  float x = (u - 0.5) * 10.5;
  float baseY = sin(x * 0.72 + phase + uTime * 0.32) * 0.62 + sin(x * 1.65 - phase * 1.3 + uTime * 0.21) * 0.3 + sin(x * 0.33 + rid * 1.9) * 0.52;
  float baseZ = cos(x * 0.5 + phase * 0.6 + uTime * 0.16) * 0.85 + sin(rid * 2.1) * 0.5 - 0.9;
  float spread = 0.36 * (0.35 + 0.65 * sin(clamp(aU, 0.0, 1.0) * 3.14159));
  vec3 p = vec3(x, baseY + aV * spread * 1.25 + sin(rid * 3.1) * 0.9, baseZ + aV * spread * 0.6);
  // 鼠标拨开力场（半径约 2.0 世界单位）
  vec2 d = p.xy - uPointer.xy;
  float dist = length(d);
  float push = smoothstep(2.2, 0.0, dist) * 0.95;
  p.xy += normalize(d + vec2(0.0001)) * push;
  p.z += push * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = (0.014 + aSeed * 0.02) * (1.0 + smoothstep(0.2, 2.2, dist) * 0.0);
  gl_PointSize = clamp(size * uProjScale / max(-mv.z, 0.2), 0.8, 5.5);
  float grad = 0.5 + 0.5 * sin(x * 0.55 + rid * 1.7 + uTime * 0.3);
  vec3 c = mix(uColorA, uColorB, grad);
  c = mix(c, uColorC, smoothstep(0.35, 0.95, aV));
  vColor = c;
  float crest = exp(-aV * aV * 2.2);
  float tw = 0.75 + 0.25 * sin(uTime * 2.4 + aSeed * 60.0);
  vAlpha = uOpacity * tw * (0.28 + 0.72 * crest);
}
`;
const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.04, d);
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}
`;

/** S7 极光流光丝带：18 条丝绸光带（GPU 谐波 + 伪 curl 曲线）共 111,600 粒，`uPointer` 半径 2.0 拨开力场 */
export function createS07(): MotifScene {
  const group = new THREE.Group();
  let s = 0x7a11b0;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const aRib = new Float32Array(COUNT);
  const aU = new Float32Array(COUNT);
  const aV = new Float32Array(COUNT);
  const aSeed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i += 1) {
    const rib = Math.floor(i / PER);
    aRib[i] = rib;
    aU[i] = r();
    // 近似正态分布（横向聚拢成丝绸褶皱）
    aV[i] = (r() + r() + r() - 1.5) * 1.05;
    aSeed[i] = r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
  geo.setAttribute("aRib", new THREE.BufferAttribute(aRib, 1));
  geo.setAttribute("aU", new THREE.BufferAttribute(aU, 1));
  geo.setAttribute("aV", new THREE.BufferAttribute(aV, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProjScale: { value: 1200 },
      uOpacity: { value: 0.95 },
      uColorA: { value: new THREE.Color("#3dffd8") },
      uColorB: { value: new THREE.Color("#7a5cff") },
      uColorC: { value: new THREE.Color("#ff6ec7") },
      uPointer: { value: new THREE.Vector3(0, 0, 0) },
    },
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);
  return {
    idx: 6,
    group,
    logoAnchor: new THREE.Vector3(0, 0.05, 0.9),
    setReveal(v) {
      applyGroupReveal(group, v);
      mat.uniforms.uOpacity.value = 0.95 * v;
    },
    setPalette(p: Palette, _skin: SkinTemplate) {
      mat.uniforms.uColorA.value.set(p.keyLight);
      mat.uniforms.uColorB.value.set(p.fillLight).lerp(new THREE.Color(p.accent), 0.35);
      mat.uniforms.uColorC.value.set(p.fillLight).lerp(new THREE.Color(p.keyLight), 0.25);
    },
    update(time: number, _dt: number, ctx: SceneCtx) {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uPointer.value.set(ctx.pointerStage.x, ctx.pointerStage.y + 0.15, 0);
      group.rotation.y = Math.sin(time * 0.13) * 0.14;
      group.rotation.z = Math.sin(time * 0.11) * 0.03;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
