import * as THREE from "three";

const COUNT = 11000;

function buildGeometry(): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);

  let s = 0x51ed270b;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const offsets = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);
  const sizes = new Float32Array(COUNT);
  const colors = new Float32Array(COUNT * 3);
  // 凝聚在光学台面左下方的致密金属砂砾球团
  const cx = -0.92;
  const cy = -0.46;
  const cz = -0.72;
  const CLUSTER_R = 0.36;
  for (let i = 0; i < COUNT; i += 1) {
    // 凝聚的金属砂砾球团：中心密、外缘略疏，扁球
    const a = rand() * Math.PI * 2;
    const b = Math.acos(2 * rand() - 1);
    const rad = CLUSTER_R * Math.pow(rand(), 0.56) * (0.7 + 0.3 * rand());
    const norm = rad / CLUSTER_R;
    offsets[i * 3] = cx + Math.sin(b) * Math.cos(a) * rad * 1.06;
    offsets[i * 3 + 1] = cy + Math.cos(b) * rad * 0.72;
    offsets[i * 3 + 2] = cz + Math.sin(b) * Math.sin(a) * rad * 0.62;
    seeds[i] = rand();
    if (norm < 0.26 && rand() > 0.24) {
      // 球心高光核：少量亮银颗粒，Bloom 阈值以上才会发光
      sizes[i] = 0.0055 + rand() * 0.008;
      const g = 0.78 + rand() * 0.42;
      colors[i * 3] = g * 0.96;
      colors[i * 3 + 1] = g * 0.97;
      colors[i * 3 + 2] = g;
    } else if (rand() > 0.93) {
      // 金属高光闪粒（银 / 微暖钢）
      sizes[i] = 0.0045 + rand() * 0.009;
      const g = 0.42 + rand() * 0.3;
      const cool = rand() > 0.55;
      colors[i * 3] = g * (cool ? 0.9 : 1.04);
      colors[i * 3 + 1] = g * 0.93;
      colors[i * 3 + 2] = g * (cool ? 0.98 : 0.86);
    } else {
      // 暗银 / 深灰实体颗粒，提供球团明暗金属体积
      sizes[i] = 0.0032 + rand() * 0.0068;
      const g = 0.06 + rand() * 0.17;
      const warm = rand();
      colors[i * 3] = g * (warm > 0.5 ? 1.04 : 0.88);
      colors[i * 3 + 1] = g * 0.93;
      colors[i * 3 + 2] = g * (warm > 0.5 ? 0.86 : 1.0);
    }
  }
  geo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
  geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(sizes, 1));
  geo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
  geo.instanceCount = COUNT;
  return geo;
}

const VERT = /* glsl */ `
attribute vec3 aOffset;
attribute float aSeed;
attribute float aSize;
attribute vec3 aColor;
uniform float uTime;
uniform vec2 uPointerWorld;
uniform vec2 uVelocity;
uniform float uProjScale;
uniform float uRepel;
uniform float uDim;
uniform vec2 uResolution;
varying vec3 vColor;
varying float vAlpha;
varying float vStretch;
varying vec2 vUv;

void main() {
  vec3 p = aOffset;
  float s = aSeed * 6.28318;
  // 球簇内缓慢凝聚/呼吸（解析运动，无逐帧改数组）
  float breath = 1.0 + 0.045 * sin(uTime * 0.7 + s);
  p = vec3(aOffset.x * breath, aOffset.y * breath, aOffset.z * breath);
  p.x += sin(uTime * 0.55 + s) * 0.018;
  p.y += cos(uTime * 0.48 + s * 1.7) * 0.018;
  p.z += sin(uTime * 0.4 + s * 2.3) * 0.02;

  vec2 d = p.xy - uPointerWorld;
  float dist2 = dot(d, d);
  float speed = length(uVelocity);
  // 只扰动球团局部表层：扰动半径很小，大团不变形
  float local = exp(-dist2 * 26.0);
  float push = local * (0.03 + speed * 0.09) * uRepel;
  p.xy += normalize(d + vec2(1e-4)) * push;
  p.z += local * uRepel * 0.035;

  float near = exp(-dist2 * 20.0);
  float stretch = clamp(near * speed * 0.62, 0.0, 2.3);

  vec2 dirW = speed > 0.001 ? uVelocity / speed : vec2(1.0, 0.0);
  vec3 dirV = normalize((viewMatrix * vec4(dirW, 0.0, 0.0)).xyy + vec3(1e-5, 0.0, 0.0));
  vec2 dir = normalize(dirV.xy + vec2(1e-5));

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  float px = uProjScale / max(-mv.z, 0.4);
  float w = max(aSize * px, 1.15);
  float len = w * (1.0 + stretch * 7.5);
  vec2 offs = dir * (position.x * len) + vec2(-dir.y, dir.x) * (position.y * w);
  clip.xy += offs / uResolution * 2.0 * clip.w;
  gl_Position = clip;
  vUv = uv;

  // 拉丝瞬间沾染折射光谱：蓝 → 紫 → 红
  vec3 blue = vec3(0.16, 0.32, 1.0);
  vec3 violet = vec3(0.62, 0.22, 1.0);
  vec3 red = vec3(1.0, 0.2, 0.14);
  float ts = aSeed;
  vec3 tint = ts < 0.5 ? mix(blue, violet, ts * 2.0) : mix(violet, red, ts * 2.0 - 1.0);
  float tintMix = clamp(stretch * 0.9, 0.0, 0.85);
  vColor = mix(aColor, tint * (0.85 + 0.45 * aSeed), tintMix);
  vAlpha = (0.2 + 0.55 * aSeed) * uDim;
  vStretch = stretch;
}
`;

const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
varying float vStretch;
varying vec2 vUv;
void main() {
  float along = (vUv.x - 0.5) * 2.0;
  float across = abs(vUv.y - 0.5) * 2.0;
  float d = length(vec2(along, across));
  float dotMask = smoothstep(1.0, 0.15, d);
  float streakMask = smoothstep(1.0, 0.2, across) * smoothstep(-1.0, 0.85, along);
  float head = mix(0.28, 1.0, smoothstep(-1.0, 1.0, along));
  float mask = mix(dotMask, streakMask, smoothstep(0.04, 0.35, vStretch));
  float a = mask * (vStretch > 0.05 ? head * head : 1.0) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor * (1.0 + 0.5 * head), clamp(a * 1.25, 0.0, 1.0));
}
`;

/** 详情模式 B 金属砂砾簇：GPU 解析运动 + 鼠标速度方向拉伸拉丝 + 蓝红余晖 */
export class MetalStreaks {
  readonly mesh: THREE.Mesh;
  private geo: THREE.InstancedBufferGeometry;
  private mat: THREE.ShaderMaterial;

  constructor() {
    this.geo = buildGeometry();
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPointerWorld: { value: new THREE.Vector2(0, 0) },
        uVelocity: { value: new THREE.Vector2(0, 0) },
        uProjScale: { value: 1200 },
        uRepel: { value: 1 },
        uDim: { value: 1 },
        uResolution: { value: new THREE.Vector2(1440, 900) },
      },
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  updateUniforms(
    time: number,
    pointerWorld: THREE.Vector2,
    velocity: THREE.Vector2,
    projScale: number,
    resolution: THREE.Vector2,
    dim = 1,
  ) {
    const u = this.mat.uniforms;
    u.uTime.value = time;
    u.uPointerWorld.value.copy(pointerWorld);
    u.uVelocity.value.copy(velocity);
    u.uProjScale.value = projScale;
    u.uResolution.value.copy(resolution);
    u.uDim.value = dim;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
