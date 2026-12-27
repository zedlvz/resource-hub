import * as THREE from "three";

import { applyMaterialSkin } from "../world/skins";
import type { Palette } from "../world/palettes";
import type { SkinTemplate } from "../world/skins";
import { applyGroupReveal, springStep, type MotifScene, type SceneCtx } from "./kit";

const TURNS = 4.0;
const HEIGHT = 5.2;
const RADIUS = 1.12;
const LEVELS = 32;
const P_COUNT = 3400;

const HELIX_VERT = /* glsl */ `
attribute float aStrand;
attribute float aT;
attribute float aSeed;
uniform float uTime;
uniform float uProjScale;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float t = fract(aT + uTime * 0.11 * (0.7 + aSeed * 0.6));
  float ang = t * 25.1327 + aStrand * 3.14159;
  float r = 1.12 + (aSeed - 0.5) * 0.16;
  vec3 p = vec3(cos(ang) * r, -2.6 + t * 5.2, sin(ang) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((0.03 + aSeed * 0.045) * uProjScale / max(-mv.z, 0.2), 1.0, 8.0);
  vColor = mix(uColorA, uColorB, aStrand);
  vAlpha = uOpacity * (0.55 + 0.45 * sin(uTime * 3.0 + aSeed * 30.0));
}
`;
const HELIX_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}
`;

/** S10 双螺旋玻璃基因塔：两条相位差 180° 的螺旋玻璃晶带 + 64 根横向碱基圆杆 + 发光芯管 + 轨道光粒 */
export function createS10(): MotifScene {
  const group = new THREE.Group();
  const pointAt = (t: number, phase: number, out = new THREE.Vector3()) => {
    const a = t * TURNS * Math.PI * 2 + phase;
    return out.set(Math.cos(a) * RADIUS, -HEIGHT / 2 + t * HEIGHT, Math.sin(a) * RADIUS);
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.06,
    transparent: true,
  });
  const coreMatA = new THREE.MeshBasicMaterial({
    color: "#7fe9ff",
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });
  const coreMatB = new THREE.MeshBasicMaterial({
    color: "#ff8fb8",
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });
  const rungMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.05,
    transparent: true,
    opacity: 0.9,
  });

  for (const phase of [0, Math.PI]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i += 1) pts.push(pointAt(i / 80, phase));
    const curve = new THREE.CatmullRomCurve3(pts);
    const band = new THREE.Mesh(new THREE.TubeGeometry(curve, 380, 0.1, 10, false), mat);
    band.scale.set(1, 1, 0.72);
    group.add(band);
    const inner = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 300, 0.032, 6, false),
      phase === 0 ? coreMatA : coreMatB,
    );
    inner.scale.set(1, 1, 0.72);
    inner.position.x = phase === 0 ? 0.09 : -0.09;
    group.add(inner);
  }

  // 64 根横向碱基圆杆
  const rungs = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.026, 0.026, 1, 8),
    rungMat,
    LEVELS * 2,
  );
  rungs.frustumCulled = false;
  group.add(rungs);
  const swings = Array.from({ length: LEVELS * 2 }, () => ({ x: 0, v: 0, target: 0 }));
  const dummy = new THREE.Object3D();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const lengths: number[] = [];
  for (let l = 0; l < LEVELS; l += 1) {
    const t = (l + 0.5) / LEVELS;
    for (let s = 0; s < 2; s += 1) {
      const phase = s * Math.PI + (l % 2) * 0.5;
      pointAt(t, phase, p1);
      pointAt(t, phase + Math.PI, p2);
      p1.z *= 0.72;
      p2.z *= 0.72;
      lengths.push(p1.distanceTo(p2));
    }
  }

  // 沿双螺旋轨道奔跑的光粒
  const geo = new THREE.BufferGeometry();
  const aStrand = new Float32Array(P_COUNT);
  const aT = new Float32Array(P_COUNT);
  const aSeed = new Float32Array(P_COUNT);
  let seed = 0x10a11ce;
  const rnd = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  for (let i = 0; i < P_COUNT; i += 1) {
    aStrand[i] = i % 2;
    aT[i] = rnd();
    aSeed[i] = rnd();
  }
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P_COUNT * 3), 3));
  geo.setAttribute("aStrand", new THREE.BufferAttribute(aStrand, 1));
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  const helixMat = new THREE.ShaderMaterial({
    vertexShader: HELIX_VERT,
    fragmentShader: HELIX_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProjScale: { value: 1200 },
      uColorA: { value: new THREE.Color("#3de0ff") },
      uColorB: { value: new THREE.Color("#ff8fb8") },
      uOpacity: { value: 0.9 },
    },
  });
  const particles = new THREE.Points(geo, helixMat);
  particles.frustumCulled = false;
  group.add(particles);

  let pulse = 0;
  let pulseY = 0;
  return {
    idx: 9,
    group,
    logoAnchor: new THREE.Vector3(0, 0.08, 0.62),
    setReveal(v) {
      applyGroupReveal(group, v);
      helixMat.uniforms.uOpacity.value = 0.9 * v;
    },
    setPalette(p: Palette, skin: SkinTemplate) {
      applyMaterialSkin(mat, skin, p);
      mat.transparent = true;
      applyMaterialSkin(rungMat, skin, p);
      rungMat.transparent = true;
      rungMat.opacity = 0.85;
      coreMatA.color.set(p.keyLight);
      coreMatB.color.set(p.accent);
      helixMat.uniforms.uColorA.value.set(p.keyLight);
      helixMat.uniforms.uColorB.value.set(p.accent);
    },
    update(time: number, dt: number, ctx: SceneCtx) {
      helixMat.uniforms.uTime.value = time;
      // 指针高度附近的横杆像琴弦被拨动
      const py = ctx.pointerStage.y;
      const near = Math.max(0, 1 - Math.abs(py) / 1.4) * (ctx.mobile ? 0.5 : 1);
      if (near > 0.55) {
        pulse = Math.min(1, pulse + dt * 2.2);
        pulseY = py;
      }
      pulse = Math.max(0, pulse - dt * 0.8);
      let idx = 0;
      for (let l = 0; l < LEVELS; l += 1) {
        const t = (l + 0.5) / LEVELS;
        const y = -HEIGHT / 2 + t * HEIGHT;
        for (let s = 0; s < 2; s += 1) {
          const st = swings[idx];
          const phase = s * Math.PI + (l % 2) * 0.5;
          pointAt(t, phase, p1);
          pointAt(t, phase + Math.PI, p2);
          p1.z *= 0.72;
          p2.z *= 0.72;
          const band = Math.exp(-Math.pow((y - py) / 0.6, 2)) * (ctx.mobile ? 0.4 : 1);
          st.target = Math.sin(time * 7.0 + idx) * 0.34 * band;
          const sw = springStep(st, dt, 95, 8);
          p2.x += sw * 0.5;
          p2.z += sw * 0.3;
          mid.addVectors(p1, p2).multiplyScalar(0.5);
          dir.subVectors(p2, p1);
          const len = lengths[idx];
          q.setFromUnitVectors(up, dir.clone().normalize());
          dummy.position.copy(mid);
          dummy.quaternion.copy(q);
          dummy.scale.set(1, len, 1);
          dummy.updateMatrix();
          rungs.setMatrixAt(idx, dummy.matrix);
          idx += 1;
        }
      }
      rungs.instanceMatrix.needsUpdate = true;
      rungMat.emissiveIntensity = 0.06 + pulse * 0.5 * near;
      group.rotation.y = time * 0.22;
      group.position.y = Math.sin(time * 0.6) * 0.05;
      group.rotation.z = Math.sin(time * 0.3) * 0.02;
      pulseY = pulseY;
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      mat.dispose();
      rungMat.dispose();
      coreMatA.dispose();
      coreMatB.dispose();
      geo.dispose();
      helixMat.dispose();
    },
  };
}
