import * as THREE from "three";

import type { Palette } from "./palettes";

const COUNT = 16000;

const VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uPrev;
uniform float uField;
uniform float uMorph;
uniform float uProjScale;
uniform float uOpacity;
uniform float uSpin;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uAccent;
varying vec3 vColor;
varying float vAlpha;

const float TAU = 6.28318530718;

vec3 field1(vec4 s, float t) {
  float layer = floor(s.x * 4.0);
  float r = 1.6 + layer * 0.62 + (s.z - 0.5) * 0.16;
  float a = s.y * TAU + t * (0.36 - layer * 0.08) * uSpin;
  vec3 p = vec3(cos(a) * r, sin(a * 2.0 + layer) * 0.08 + (s.w - 0.5) * 0.08, sin(a) * r);
  float tilt = 0.22 + layer * 0.28;
  p.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p.yz;
  p.xz = mat2(cos(0.4), -sin(0.4), sin(0.4), cos(0.4)) * p.xz;
  return p * 0.92;
}
vec3 field2(vec4 s, float t) {
  float strand = s.x < 0.5 ? 0.0 : 1.0;
  float h = fract(s.y + t * 0.04 * (0.7 + s.z * 0.5));
  float y = -3.1 + h * 6.2;
  float ang = h * 11.0 + strand * 3.14159 + s.w * 0.35 + t * 0.2 * uSpin;
  float r = 1.05 + sin(h * 9.0 + strand * 2.0) * 0.22 + (s.z - 0.5) * 0.2;
  return vec3(cos(ang) * r, y, sin(ang) * r);
}
vec3 field3(vec4 s, float t) {
  float h = fract(s.y + t * 0.045);
  float y = -2.9 + h * 5.8;
  float r = mix(2.25, 0.35, pow(h, 0.72)) * (0.86 + s.z * 0.22);
  float ang = s.x * TAU + t * (1.5 / (0.35 + r)) * uSpin + h * 5.0;
  return vec3(cos(ang) * r, y + sin(ang * 3.0 + y) * 0.04, sin(ang) * r);
}
vec3 field4(vec4 s, float t) {
  float band = floor(s.x * 8.0);
  float theta = band / 8.0 * TAU + t * 0.09 * (1.0 + band * 0.03) * uSpin + (s.y - 0.5) * 0.04;
  float r = 1.45 + (band - 3.5) * 0.11 + 0.12 * sin(s.y * TAU * 2.0 + t * 0.5);
  float cy = sin(s.z * 3.14159) * 0.72 * (band / 8.0 - 0.5) * 2.0;
  return vec3(cos(theta) * r, cy * r * 0.45, sin(theta) * r);
}
vec3 field5(vec4 s, float t) {
  float ph = fract(s.y + t * (0.09 + 0.07 * s.z));
  float r = 0.22 + 3.5 * pow(ph, 1.7);
  float ang = s.x * TAU + t * (2.2 / (r + 0.45)) * (0.6 + uSpin);
  vec3 p = vec3(cos(ang) * r, sin(ang) * r, 0.0);
  float tilt = s.w * 3.14159;
  p.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p.yz;
  return p * 0.9;
}
vec3 field6(vec4 s, float t) {
  float prog = fract(s.w + t * (0.1 + 0.12 * s.y));
  vec3 base = vec3((s.x - 0.5) * 11.0, (s.z - 0.5) * 2.0 + 2.4, (s.z - 0.5) * 8.0);
  vec3 dir = normalize(vec3(-0.55, -1.0, -0.28));
  return base + dir * prog * 8.0;
}
vec3 fieldAt(float f, vec4 s, float t) {
  if (f < 0.5) return field1(s, t);
  if (f < 1.5) return field2(s, t);
  if (f < 2.5) return field3(s, t);
  if (f < 3.5) return field4(s, t);
  if (f < 4.5) return field5(s, t);
  return field6(s, t);
}

void main() {
  vec4 s = aSeed;
  vec3 pa = fieldAt(uPrev, s, uTime);
  vec3 pb = fieldAt(uField, s, uTime);
  float m = smoothstep(0.0, 1.0, uMorph);
  vec3 p = mix(pa, pb, m);
  // 缓慢整体自转，删去随机布朗散点外推
  float rot = uTime * 0.03 * uSpin;
  p.xz = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * p.xz;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = 0.0042 + s.w * 0.0028;
  gl_PointSize = clamp(size * uProjScale / max(-mv.z, 0.2), 1.2, 2.6);
  float tw = 0.78 + 0.22 * sin(uTime * 1.2 + s.x * 40.0);
  vColor = mix(uColorA, uColorB, s.y * 0.75 + s.z * 0.25) * 0.85;
  vColor += uAccent * pow(s.x, 6.0) * 0.25;
  vAlpha = uOpacity * tw * (0.30 + 0.28 * s.z);
}
`;

const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

/** 全局环境粒子场：6 种行为（GPU 顶点解析运动），无缝 morph */
export class FieldParticles {
  readonly points: THREE.Points;
  readonly material: THREE.ShaderMaterial;
  private morph = 1;
  private prev = 0;
  private field = 0;
  private opacity = 0.55;

  constructor() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT * 4);
    let s = 0x9e3779b9;
    const r = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return ((s >>> 0) / 4294967296) as number;
    };
    for (let i = 0; i < COUNT; i += 1) {
      seed[i * 4] = r();
      seed[i * 4 + 1] = r();
      seed[i * 4 + 2] = r();
      seed[i * 4 + 3] = r();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPrev: { value: 0 },
        uField: { value: 0 },
        uMorph: { value: 1 },
        uProjScale: { value: 1200 },
        uOpacity: { value: 0.55 },
        uSpin: { value: 1 },
        uColorA: { value: new THREE.Color("#9ff5dc") },
        uColorB: { value: new THREE.Color("#e6c875") },
        uAccent: { value: new THREE.Color("#d4f7e8") },
      },
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = -40;
  }

  setVisible(v: boolean) {
    this.points.visible = v;
  }

  setField(next: number, palette: Palette, instant = false, opacity = 0.55) {
    this.opacity = opacity;
    const u = this.material.uniforms;
    u.uColorA.value.set(palette.particleA);
    u.uColorB.value.set(palette.particleB);
    u.uAccent.value.set(palette.accent);
    if (instant) {
      this.prev = next;
      this.field = next;
      this.morph = 1;
      u.uPrev.value = next;
      u.uField.value = next;
      u.uMorph.value = 1;
      return;
    }
    if (next === this.field) return;
    this.prev = this.field;
    this.field = next;
    this.morph = 0;
    u.uPrev.value = this.prev;
    u.uField.value = next;
  }

  update(time: number, dt: number, projScale: number, opacityScale: number) {
    const u = this.material.uniforms;
    u.uTime.value = time;
    u.uProjScale.value = projScale;
    u.uOpacity.value = this.opacity * opacityScale;
    if (this.morph < 1) {
      this.morph = Math.min(1, this.morph + dt / 1.0);
      u.uMorph.value = this.morph;
    }
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
