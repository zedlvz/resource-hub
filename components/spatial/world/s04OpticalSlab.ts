import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { createBrushedMetalTexture } from "../textures";
import type { Palette } from "./palettes";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const TABLE_TOP = -0.44;
const TABLE_W = 6.8;
const TABLE_D = 4.6;
const TABLE_Z = -0.7;
const PILE_X = 0.86;
const PILE_Z = 0.3;
const PILE_RX = 0.66;
const PILE_RZ = 0.5;
const PILE_H = 0.36;
const GRIT_COUNT = 60000;
const GRIT_R = 0.0205;
const PUSH_R = 0.52;

const TABLE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const TABLE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uPointerUv;
uniform float uPointerGlow;
uniform vec2 uPrismUv;
uniform float uPrismAngle;
uniform float uDispersion;
uniform float uFade;
uniform float uHue;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 spectrum(float h) {
  return 0.5 + 0.5 * cos(6.28318 * (h * 0.82 + uHue + vec3(0.02, 0.34, 0.66)));
}

void main() {
  vec2 uv = vUv;
  vec2 pL = (uv - 0.5) * vec2(1.478, 1.0);
  // 暖白浅奶油哑光台面（sRGB 约 232,228,214 → 线性约 0.78,0.73,0.64）
  vec3 base = mix(vec3(0.82, 0.78, 0.69), vec3(0.62, 0.58, 0.50), smoothstep(0.18, 0.95, length(pL * vec2(0.78, 1.15))));
  base *= 0.94 + 0.06 * vnoise(uv * vec2(420.0, 280.0));
  base *= 0.97 + 0.03 * vnoise(uv * vec2(26.0, 18.0));
  // 远处细微水磨石颗粒
  float speck = step(0.9965, hash21(floor(uv * vec2(1800.0, 1180.0)))) * 0.18;
  base -= vec3(0.06, 0.055, 0.045) * speck;

  // 棱镜在台面上的接触阴影
  vec2 pc = (uPrismUv - 0.5) * vec2(1.478, 1.0);
  vec2 dv = pL - pc;
  float contact = exp(-pow(length(dv / vec2(0.42, 0.30)), 2.0) * 1.4);
  base *= 1.0 - 0.30 * contact;

  // 三棱镜色散光谱带：从棱镜底部沿角度方向扇形展开，随棱镜角度连续偏转
  float ang = 3.05 + uPrismAngle;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 nrm = vec2(-dir.y, dir.x);
  float along = dot(dv, dir);
  float across = dot(dv, nrm);
  float fan = 0.07 + max(along, 0.0) * 0.44;
  float t = across / max(fan * 0.62, 0.03);
  float bandMask = smoothstep(0.0, 0.08, along) * smoothstep(1.25, 0.18, along);
  float band = exp(-pow(t * 1.05, 2.0)) * bandMask;
  float h = clamp(0.5 + t * 0.5, 0.0, 1.0);
  vec3 rb = spectrum(h);
  float lum = dot(rb, vec3(0.333));
  rb = clamp(mix(vec3(lum), rb, 2.55), 0.0, 1.35);
  float grain = 0.82 + 0.18 * vnoise(vec2(uv.x * 60.0 + uTime * 0.15, uv.y * 34.0));
  // 染色叠在白台面上（保持通透高明度，不过曝成白雾）
  float w = clamp(band * 0.92 * uDispersion * grain, 0.0, 0.9);
  base = mix(base, rb * 1.02, clamp(w * 1.45, 0.0, 0.95));
  // 锐利焦散细亮线：光谱带中轴与上下边
  float caustic = exp(-pow(t * 6.0, 2.0)) + 0.6 * exp(-pow((abs(t) - 0.95) * 8.0, 2.0));
  base += vec3(1.0, 0.95, 0.86) * caustic * bandMask * 0.15 * uDispersion;

  // 次生反色小光斑（棱镜另一侧的蓝 / 红折射星点）
  float ang2 = ang - 1.5;
  vec2 d2 = vec2(cos(ang2), sin(ang2));
  vec2 n2 = vec2(-d2.y, d2.x);
  float al2 = dot(dv, d2);
  float ac2 = dot(dv, n2);
  float m2 = smoothstep(0.0, 0.08, al2) * exp(-max(al2, 0.0) * 3.2);
  float twin = exp(-pow((ac2 - 0.16) / 0.14, 2.0)) + exp(-pow((ac2 + 0.17) / 0.15, 2.0)) * 0.9;
  vec3 tint2 = mix(vec3(0.96, 0.22, 0.12), vec3(0.16, 0.34, 1.0), smoothstep(-0.2, 0.25, ac2));
  base = mix(base, tint2, clamp(twin * m2 * 0.62 * uDispersion, 0.0, 0.62));

  // 砂砾堆底部柔和环境遮蔽
  vec2 gd = (uv - vec2(0.626, 0.283)) * vec2(1.478, 1.0);
  float ao = exp(-pow(length(gd / vec2(0.62, 0.48)), 2.0) * 1.2);
  base *= 1.0 - 0.20 * ao;

  // 指针柔光
  float m = exp(-length((uv - uPointerUv) * vec2(1.478, 1.0) * 3.0) * 3.2) * uPointerGlow;
  base += vec3(0.10, 0.086, 0.068) * m;

  base *= uFade;
  gl_FragColor = vec4(base, 1.0);
}
`;

export type ModeB = {
  group: THREE.Group;
  applyEnv: (studio: THREE.Texture | null, blue: THREE.Texture | null) => void;
  update: (
    pointer: THREE.Vector2,
    time: number,
    mobile: boolean,
    dt?: number,
    local?: { x: number; z: number },
  ) => void;
  setFade: (fade: number) => void;
  setPalette: (p: Palette) => void;
  dispose: () => void;
};

type GritProbe = {
  count: number;
  activeMoved: number;
  maxDisplacement: number;
  meanDisplacement: number;
  dbg: {
    x: number;
    z: number;
    energy: number;
    pushing: boolean;
    hasPointer: boolean;
    local: boolean;
  };
};

/**
 * 详情模式 B（S4 色散棱镜光学台）：
 * - 深灰拉丝墙面 + 暖白浅奶油哑光光学台面（真实受光/阴影/细腻颗粒）
 * - 平放三角横截面高透玻璃三棱镜（transmission 1 / ior 1.55 / dispersion 12），台面投射实时彩虹色散光谱带与焦散亮线
 * - 台面右侧 60,000 颗金属砂砾小球（InstancedMesh + CPU 弹簧物理）：鼠标划过/按住拖动被真实推开弹起，松手回聚
 */
export function createModeB(): ModeB {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();

  // 1) 深灰拉丝金属背景墙 + 暗角（保持参考图暗场）
  const brushed = createBrushedMetalTexture();
  brushed.wrapS = THREE.RepeatWrapping;
  brushed.wrapT = THREE.RepeatWrapping;
  brushed.colorSpace = THREE.NoColorSpace;
  const backMat = new THREE.MeshBasicMaterial({ map: brushed, color: new THREE.Color("#7a7d82") });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), backMat);
  back.position.set(0, 0.2, -3.8);
  back.visible = false; // v4.3 降噪：由全屏背景 shader 承担底色，关闭自带拉丝横纹背板
  group.add(back);

  const vignetteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uFade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision mediump float; varying vec2 vUv; uniform float uFade;
      void main(){
        vec2 p = (vUv - 0.5) * vec2(1.25, 1.0);
        float v = smoothstep(0.30, 0.56, length(p));
        gl_FragColor = vec4(0.004, 0.005, 0.007, v * 0.9 * (0.35 + 0.65 * uFade));
      }`,
  });
  const vignette = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), vignetteMat);
  vignette.position.set(0, 0.2, -3.7);
  vignette.visible = false;
  group.add(vignette);

  // 2) 暖白光学台面（圆角实体台 + 顶面光谱 shader 平面）
  const tableMat = new THREE.MeshPhysicalMaterial({
    color: "#efe9dc",
    roughness: 0.62,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.5,
  });
  const tableGeo = new RoundedBoxGeometry(TABLE_W, 0.3, TABLE_D, 4, 0.1);
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.set(0, TABLE_TOP - 0.15, TABLE_Z);
  group.add(table);

  const normals = loader.load("/textures/brushed-normal.webp");
  normals.colorSpace = THREE.NoColorSpace;
  normals.wrapS = THREE.RepeatWrapping;
  normals.wrapT = THREE.RepeatWrapping;
  normals.repeat.set(3.5, 2.5);
  const topMat = new THREE.ShaderMaterial({
    vertexShader: TABLE_VERT,
    fragmentShader: TABLE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPointerUv: { value: new THREE.Vector2(0.5, 0.5) },
      uPointerGlow: { value: 0 },
      uPrismUv: { value: new THREE.Vector2(0.5, 0.5) },
      uPrismAngle: { value: 0 },
      uDispersion: { value: 1 },
      uFade: { value: 1 },
      uHue: { value: 0 },
    },
  });
  const topGeo = new THREE.PlaneGeometry(TABLE_W - 0.16, TABLE_D - 0.16);
  const top = new THREE.Mesh(topGeo, topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, TABLE_TOP + 0.004, TABLE_Z);
  group.add(top);

  // 3) 三棱镜：三角横截面挤出（Cylinder radialSegments=3 → 平放一矩形面朝下，顶脊朝上）
  const PRISM_R = 0.42;
  const PRISM_LEN = 1.62;
  const prismGeo = new THREE.CylinderGeometry(PRISM_R, PRISM_R, PRISM_LEN, 3, 1, false);
  prismGeo.rotateZ(Math.PI / 2);
  prismGeo.rotateX(-Math.PI / 2);
  const ripple = loader.load("/normals/ripple-01.webp");
  ripple.wrapS = THREE.RepeatWrapping;
  ripple.wrapT = THREE.RepeatWrapping;
  ripple.repeat.set(2.4, 2.0);
  ripple.colorSpace = THREE.NoColorSpace;
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: "#f2f5fb",
    transmission: 1,
    thickness: 1.15,
    ior: 1.55,
    dispersion: 12,
    roughness: 0.015,
    metalness: 0,
    envMapIntensity: 1.45,
    attenuationColor: new THREE.Color("#dbe8ff"),
    attenuationDistance: 2.4,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    specularIntensity: 1,
    normalMap: ripple,
    normalScale: new THREE.Vector2(0.035, 0.035),
  });
  const prism = new THREE.Mesh(prismGeo, prismMat);
  const baseYaw = 0.42;
  prism.position.set(-0.08, TABLE_TOP + PRISM_R * 0.5 + 0.002, -0.78);
  prism.rotation.y = baseYaw;
  group.add(prism);

  // 4) 60,000 颗金属砂砾（InstancedMesh + CPU 位置/速度弹簧物理）
  const gritGeo = new THREE.SphereGeometry(GRIT_R, 6, 5);
  const gritMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#d8b67a"),
    metalness: 0.92,
    roughness: 0.26,
    envMapIntensity: 1.35,
  });
  const grit = new THREE.InstancedMesh(gritGeo, gritMat, GRIT_COUNT);
  grit.frustumCulled = false;
  grit.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(grit);

  const homeX = new Float32Array(GRIT_COUNT);
  const homeY = new Float32Array(GRIT_COUNT);
  const homeZ = new Float32Array(GRIT_COUNT);
  const px = new Float32Array(GRIT_COUNT);
  const py = new Float32Array(GRIT_COUNT);
  const pz = new Float32Array(GRIT_COUNT);
  const vx = new Float32Array(GRIT_COUNT);
  const vy = new Float32Array(GRIT_COUNT);
  const vz = new Float32Array(GRIT_COUNT);
  let gs = 0x6a11b0de;
  const rnd = () => {
    gs ^= gs << 13;
    gs ^= gs >>> 17;
    gs ^= gs << 5;
    return (gs >>> 0) / 4294967296;
  };
  for (let i = 0; i < GRIT_COUNT; i += 1) {
    // 堆内均匀取点 + 少量裙边散落
    let dx = 0;
    let dz = 0;
    let rr = 0;
    for (let k = 0; k < 8; k += 1) {
      dx = (rnd() * 2 - 1) * PILE_RX;
      dz = (rnd() * 2 - 1) * PILE_RZ;
      rr = (dx * dx) / (PILE_RX * PILE_RX) + (dz * dz) / (PILE_RZ * PILE_RZ);
      if (rr <= 1) break;
    }
    const rim = Math.max(0, 1 - rr);
    const isSkirt = i % 11 === 0;
    const spread = isSkirt ? 1.55 : 1.0;
    const hx = PILE_X + dx * spread;
    const hz = PILE_Z + dz * spread;
    const mound = isSkirt
      ? 0.04 + rnd() * 0.03
      : PILE_H * Math.pow(rim, 0.72) * (0.82 + 0.3 * rnd()) + 0.02 + rnd() * 0.035;
    const hy = TABLE_TOP + GRIT_R + mound;
    homeX[i] = hx;
    homeY[i] = hy;
    homeZ[i] = hz;
    px[i] = hx;
    py[i] = hy;
    pz[i] = hz;
    vx[i] = 0;
    vy[i] = 0;
    vz[i] = 0;
  }
  const matrixArr = grit.instanceMatrix.array as Float32Array;
  for (let i = 0; i < GRIT_COUNT; i += 1) {
    const o = i * 16;
    matrixArr[o] = 1;
    matrixArr[o + 1] = 0;
    matrixArr[o + 2] = 0;
    matrixArr[o + 3] = 0;
    matrixArr[o + 4] = 0;
    matrixArr[o + 5] = 1;
    matrixArr[o + 6] = 0;
    matrixArr[o + 7] = 0;
    matrixArr[o + 8] = 0;
    matrixArr[o + 9] = 0;
    matrixArr[o + 10] = 1;
    matrixArr[o + 11] = 0;
    matrixArr[o + 12] = homeX[i];
    matrixArr[o + 13] = homeY[i];
    matrixArr[o + 14] = homeZ[i];
    matrixArr[o + 15] = 1;
  }
  grit.instanceMatrix.needsUpdate = true;

  // 只读砂砾探针（验收读取）
  (window as unknown as { __s4GritProbe?: () => GritProbe }).__s4GritProbe = () => {
    let activeMoved = 0;
    let maxDisplacement = 0;
    let sum = 0;
    for (let i = 0; i < GRIT_COUNT; i += 1) {
      const dx = px[i] - homeX[i];
      const dy = py[i] - homeY[i];
      const dz = pz[i] - homeZ[i];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 0.05) activeMoved += 1;
      if (d > maxDisplacement) maxDisplacement = d;
      sum += d;
    }
    return {
      count: GRIT_COUNT,
      activeMoved,
      maxDisplacement: +maxDisplacement.toFixed(4),
      meanDisplacement: +(sum / GRIT_COUNT).toFixed(5),
      dbg,
    };
  };

  // 物理与交互状态
  let fade = 1;
  let hue = 0;
  let yaw = baseYaw;
  let yawTarget = baseYaw;
  let lastPx = 0.5;
  let lastPy = 0.5;
  let energy = 0;
  let prevWorldX = PILE_X;
  let prevWorldZ = PILE_Z;
  let hasPointer = false;
  let anyAwake = false;
  let dbg = { x: 0, z: 0, energy: 0, pushing: false, hasPointer: false, local: false };
  const baseBack = new THREE.Color("#7a7d82");
  const tmpColor = new THREE.Color();

  return {
    group,
    applyEnv: (studio, blue) => {
      const env = blue ?? studio;
      prismMat.envMap = env;
      tableMat.envMap = env;
      gritMat.envMap = env;
      prismMat.needsUpdate = true;
      tableMat.needsUpdate = true;
      gritMat.needsUpdate = true;
    },
    setPalette: (p: Palette) => {
      // 色板微调：仅影响色散光谱色相偏移与棱镜吸收色，台面暖白基底不变
      const c = new THREE.Color(p.accent);
      hue = (c.r - c.b) * 0.95 + (c.g - 0.5) * 0.45;
      prismMat.attenuationColor.set("#dbe8ff").lerp(new THREE.Color(p.keyLight), 0.5).lerp(c, 0.18);
    },
    update: (pointer, time, mobile, dtArg, local) => {
      const dt = Math.min(Math.max(dtArg ?? 0.016, 0.001), 0.04);
      const k = mobile ? 0.4 : 1;
      const dx = pointer.x - lastPx;
      lastPx = pointer.x;
      lastPy = pointer.y;

      // 棱镜水平偏转：指针横向移动持续带动 yawTarget
      yawTarget += dx * 2.6 * k;
      if (yawTarget > baseYaw + 1.2) yawTarget = baseYaw + 1.2;
      if (yawTarget < baseYaw - 1.35) yawTarget = baseYaw - 1.35;
      yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 7));
      prism.rotation.y = yaw;
      prism.rotation.z = Math.sin(time * 0.23) * 0.012;

      // 棱镜随水平偏转同步横移（光谱带中心 uPrismUv 跟随）
      prism.position.x = -0.08 + Math.sin(yaw - baseYaw) * 0.34;
      // 指针在台面平面上的精确局部坐标（由相机射线与台面求交，供砂砾推挤与台面柔光）
      const worldX = local ? local.x : (pointer.x - 0.5) * 4.6 * k + 0.15;
      const worldZ = local ? local.z : 1.25 - pointer.y * 3.5 * k;
      // 首帧仅初始化指针基准位置：避免以 (PILE_X, PILE_Z) 默认值求首帧速度差导致加载瞬间自发性炸砂
      const moved = hasPointer ? Math.hypot(worldX - prevWorldX, worldZ - prevWorldZ) / dt : 0;
      energy += (Math.min(1.6, moved * 0.42) - energy) * (1 - Math.exp(-dt * 9));
      if (energy < 0.03) energy = 0;
      const pushing = hasPointer && energy > 0.05;
      prevWorldX = worldX;
      prevWorldZ = worldZ;
      hasPointer = true;
      dbg = { x: worldX, z: worldZ, energy, pushing, hasPointer, local: Boolean(local) };

      // 砂砾物理：60,000 颗全量弹簧回位 + 指针附近推力（每帧更新位置，写回实例矩阵）
      const K = 46;
      const D = 4.2;
      const R2 = PUSH_R * PUSH_R;
      const pushScale = Math.min(1, energy) * 135;
      if (pushing) anyAwake = true;
      if (anyAwake) {
        let stillAwake = 0;
        for (let i = 0; i < GRIT_COUNT; i += 1) {
          let ax = (homeX[i] - px[i]) * K - vx[i] * D;
          let ay = (homeY[i] - py[i]) * K - vy[i] * D;
          let az = (homeZ[i] - pz[i]) * K - vz[i] * D;
          let kicked = false;
          if (pushing) {
            const ox = px[i] - worldX;
            const oz = pz[i] - worldZ;
            const d2 = ox * ox + oz * oz;
            if (d2 < R2) {
              const d = Math.sqrt(d2) + 1e-4;
              const fall = 1 - d / PUSH_R;
              const f = pushScale * fall * fall;
              const inv = 1 / d;
              ax += ox * inv * f;
              az += oz * inv * f;
              ay += f * 1.0;
              kicked = true;
            }
          }
          vx[i] = (vx[i] + ax * dt) * (1 - 0.6 * dt);
          vy[i] = (vy[i] + ay * dt) * (1 - 0.6 * dt);
          vz[i] = (vz[i] + az * dt) * (1 - 0.6 * dt);
          px[i] += vx[i] * dt;
          py[i] += vy[i] * dt;
          pz[i] += vz[i] * dt;
          if (py[i] < TABLE_TOP + GRIT_R) {
            py[i] = TABLE_TOP + GRIT_R;
            if (vy[i] < 0) vy[i] = -vy[i] * 0.22;
          }
          const ox2 = px[i] - homeX[i];
          const oy2 = py[i] - homeY[i];
          const oz2 = pz[i] - homeZ[i];
          const dist2 = ox2 * ox2 + oy2 * oy2 + oz2 * oz2;
          const speed = Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(vz[i]);
          if (!kicked && dist2 < 0.000006 && speed < 0.025) {
            px[i] = homeX[i];
            py[i] = homeY[i];
            pz[i] = homeZ[i];
            vx[i] = 0;
            vy[i] = 0;
            vz[i] = 0;
          } else {
            stillAwake += 1;
          }
          const o = i * 16;
          matrixArr[o + 12] = px[i];
          matrixArr[o + 13] = py[i];
          matrixArr[o + 14] = pz[i];
        }
        grit.instanceMatrix.needsUpdate = true;
        if (!stillAwake) anyAwake = false;
      }

      // 台面与棱镜 uniform
      const u = topMat.uniforms;
      u.uTime.value = time;
      u.uPointerUv.value.set(
        clamp01(worldX / TABLE_W + 0.5),
        clamp01(0.5 + (TABLE_Z - worldZ) / TABLE_D),
      );
      u.uPointerGlow.value = 0.45 * (0.4 + 0.6 * fade);
      // 棱镜底部在台面平面上的投影（由网格世界位置换算到台面 UV）
      u.uPrismUv.value.set(
        prism.position.x / TABLE_W + 0.5,
        (TABLE_Z - prism.position.z) / TABLE_D + 0.5,
      );
      u.uPrismAngle.value = (yaw - baseYaw) * 1.05 + 0.08;
      u.uDispersion.value = 1.0 * (0.25 + 0.75 * fade);
      u.uFade.value = 0.1 + 0.9 * fade;
      u.uHue.value = hue;
      ripple.offset.x = time * 0.01;
      ripple.offset.y = time * 0.006;
      vignetteMat.uniforms.uFade.value = fade;
      void tmpColor;
    },
    setFade: (f) => {
      fade = f;
      backMat.color.copy(baseBack).multiplyScalar(0.22 + 0.78 * f);
      tableMat.envMapIntensity = 0.5 * (0.3 + 0.7 * f);
      gritMat.color.copy(tmpColor.set("#d8b67a")).multiplyScalar(0.45 + 0.55 * f);
      prismMat.envMapIntensity = 1.45 * (0.3 + 0.7 * f);
    },
    dispose: () => {
      brushed.dispose();
      normals.dispose();
      ripple.dispose();
      back.geometry.dispose();
      backMat.dispose();
      vignette.geometry.dispose();
      vignetteMat.dispose();
      tableGeo.dispose();
      tableMat.dispose();
      topGeo.dispose();
      topMat.dispose();
      prismGeo.dispose();
      prismMat.dispose();
      gritGeo.dispose();
      gritMat.dispose();
      grit.dispose();
    },
  };
}
