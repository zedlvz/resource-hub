import * as THREE from "three";

import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, glowQuad, type MotifScene, type SceneCtx } from "./kit";

const DISC_COUNT = 52000;

const DISC_VERT = /* glsl */ `
attribute float aR;
attribute float aA;
attribute float aY;
attribute float aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform float uProjScale;
uniform float uShock;
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = aR + uShock * 1.15 * sin(clamp((aR - 1.5) / 2.3, 0.0, 1.0) * 3.14159);
  float a = aA + uTime * (0.62 / pow(max(r, 0.3), 1.35));
  vec3 p = vec3(cos(a) * r, aY + sin(a * 3.0 + uTime * 0.8) * 0.025, sin(a) * r);
  float tilt = 0.314;
  p.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p.yz;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = (0.016 + aSeed * 0.036) * (1.0 + uShock * 0.8);
  gl_PointSize = clamp(size * uProjScale / max(-mv.z, 0.2), 0.8, 7.0);
  float tw = 0.7 + 0.3 * sin(uTime * 3.0 + aSeed * 50.0);
  vColor = aColor;
  vAlpha = uOpacity * tw * (0.55 + 0.45 * aSeed);
}
`;
const DISC_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}
`;

/** S5 暖金星环核心：暖白亮核 + 金橙吸积环盘（GPU 开普勒转速，内快外慢）+ 下方柔光倒影 */
export function createS05(): MotifScene {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 48, 32),
    new THREE.MeshBasicMaterial({ color: "#e8bd80", toneMapped: false }),
  );
  core.position.y = 0.05;
  group.add(core);
  const halo = glowQuad("#ffd9a0", 2.2, 0.17);
  halo.position.set(0, 0.05, 0.02);
  group.add(halo);

  const r = (() => {
    let s = 0x9911a5;
    return () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
  })();
  const aR = new Float32Array(DISC_COUNT);
  const aA = new Float32Array(DISC_COUNT);
  const aY = new Float32Array(DISC_COUNT);
  const aSeed = new Float32Array(DISC_COUNT);
  const aColor = new Float32Array(DISC_COUNT * 3);
  const cA = new THREE.Color("#ffdf9e");
  const cB = new THREE.Color("#ff9a3c");
  const cC = new THREE.Color("#fff1d6");
  for (let i = 0; i < DISC_COUNT; i += 1) {
    const rr = 1.5 + Math.pow(r(), 0.72) * 2.3;
    aR[i] = rr;
    aA[i] = r() * Math.PI * 2;
    aY[i] = (r() - 0.5) * 0.09 * (1.2 - (rr - 1.5) / 3.6);
    aSeed[i] = r();
    const inner = 1 - (rr - 1.5) / 2.3;
    const c = inner > 0.55 ? cC.clone().lerp(cA, r() * 0.4) : cA.clone().lerp(cB, r());
    aColor[i * 3] = c.r;
    aColor[i * 3 + 1] = c.g;
    aColor[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DISC_COUNT * 3), 3));
  geo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
  geo.setAttribute("aA", new THREE.BufferAttribute(aA, 1));
  geo.setAttribute("aY", new THREE.BufferAttribute(aY, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  geo.setAttribute("aColor", new THREE.BufferAttribute(aColor, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  const makeMat = (opacity: number) =>
    new THREE.ShaderMaterial({
      vertexShader: DISC_VERT,
      fragmentShader: DISC_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProjScale: { value: 1200 },
        uShock: { value: 0 },
        uOpacity: { value: opacity },
      },
    });
  const mat = makeMat(0.66);
  const disc = new THREE.Points(geo, mat);
  disc.frustumCulled = false;
  group.add(disc);
  const reflMat = makeMat(0.22);
  const refl = new THREE.Points(geo, reflMat);
  refl.frustumCulled = false;
  refl.scale.set(0.82, -0.5, 0.82);
  refl.position.y = -1.72;
  group.add(refl);
  const pool = glowQuad("#ffb86b", 6.4, 0.12);
  pool.scale.set(1.4, 0.36, 1);
  pool.position.set(0, -1.4, 0.2);
  group.add(pool);

  let shock = 0;
  let acc = 0;
  const colors = { a: cA, b: cB, c: cC };
  return {
    idx: 4,
    group,
    logoAnchor: new THREE.Vector3(0, 0.04, 0.8),
    setReveal(v) {
      applyGroupReveal(group, v);
    },
    setPalette(p: Palette, _skin: SkinTemplate) {
      const k = new THREE.Color(p.keyLight);
      colors.a.set(p.fillLight);
      colors.b.copy(k);
      colors.c.set("#ffffff").lerp(k, 0.4);
      const col = geo.getAttribute("aColor") as THREE.BufferAttribute;
      const tmp = new THREE.Color();
      for (let i = 0; i < DISC_COUNT; i += 1) {
        const inner = 1 - (aR[i] - 1.5) / 2.3;
        if (inner > 0.55) tmp.copy(colors.c).lerp(colors.a, aSeed[i] * 0.4);
        else tmp.copy(colors.a).lerp(colors.b, aSeed[i]);
        col.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      col.needsUpdate = true;
      (halo.material as THREE.ShaderMaterial).uniforms.uColor.value.set(p.keyLight);
      (pool.material as THREE.ShaderMaterial).uniforms.uColor.value.set(p.fillLight);
      (core.material as THREE.MeshBasicMaterial).color
        .set("#f0cd96")
        .lerp(new THREE.Color(p.fillLight), 0.28);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      mat.uniforms.uTime.value = time;
      reflMat.uniforms.uTime.value = time;
      shock = Math.max(0, shock - dt * 1.1);
      acc += dt;
      const vel = Math.hypot(ctx.pointerVel.x, ctx.pointerVel.y);
      if (vel > 2.2) shock = Math.min(1, shock + vel * 0.08);
      if (acc > 1.7) {
        acc = 0;
        shock = Math.min(1, shock + 0.25);
      }
      mat.uniforms.uShock.value = shock;
      reflMat.uniforms.uShock.value = shock * 0.6;
      const s = 1 + Math.sin(time * 1.6) * 0.04;
      core.scale.setScalar(s);
      halo.scale.setScalar(s * (1 + shock * 0.15));
      group.rotation.z = Math.sin(time * 0.21) * 0.04;
      group.rotation.x = 0.05 + Math.sin(time * 0.17) * 0.03;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      reflMat.dispose();
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
      (halo.material as THREE.Material).dispose();
      (pool.material as THREE.Material).dispose();
    },
  };
}
