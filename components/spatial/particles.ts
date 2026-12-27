import * as THREE from "three";

import type { FocusVisualMode, SpatialMode } from "./types";

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function accentForCategory(slug: string): THREE.Color {
  const map: Record<string, string> = {
    "ai-tools": "#c84ba6",
    software: "#46b6cc",
    opensource: "#7d74e8",
    tutorials: "#d79a5a",
    "browser-extensions": "#a56ae6",
    mcp: "#4cc8d8",
    "doubao-skills": "#e06c95",
    "doubao-plugins": "#60c8a4",
  };
  return new THREE.Color(map[slug] ?? "#a96be0");
}

/** 粒子尺寸单位为世界单位（约 0.006～0.04），屏幕像素由顶点着色器按透视换算 */
export function makeParticleGeometry(
  count: number,
  seed: number,
  build: (
    i: number,
    r: () => number,
  ) => {
    pos: [number, number, number];
    size: number;
    color: THREE.Color;
  },
): THREE.BufferGeometry {
  let s = seed >>> 0;
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const p = build(i, r);
    positions[i * 3] = p.pos[0];
    positions[i * 3 + 1] = p.pos[1];
    positions[i * 3 + 2] = p.pos[2];
    sizes[i] = p.size;
    seeds[i] = r();
    colors[i * 3] = p.color.r;
    colors[i * 3 + 1] = p.color.g;
    colors[i * 3 + 2] = p.color.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
  return geo;
}

export type ParticlePreset = {
  ambient: THREE.BufferGeometry;
  repel: number;
  spin: number;
  opacity: number;
  maxPoint: number;
};

/**
 * 三态微粒（v3：只做局部聚集云团，绝不满屏均匀铺点）：
 * - HERO：玻璃环周围金粉环云 + 左下金粉尾迹（画面约 15～20% 有亮颗粒，其余保持暗场）
 * - GALLERY：聚焦卡环周围局部紫/粉/青颜料尘
 * - FOCUS A：致密发光核心 + 少量外溢金尘
 * - FOCUS B：台面上空极稀疏微尘（金属砂砾团由 streaks 负责）
 */
export function buildParticlePreset(mode: SpatialMode, focusMode: FocusVisualMode): ParticlePreset {
  if (mode === "HERO") {
    return {
      ambient: makeParticleGeometry(46000, 101, (i, r) => {
        const pick = r();
        if (pick < 0.5) {
          // 云团 A：玻璃主环外缘的环形金粉（围绕环体，不铺满屏）
          const a = r() * Math.PI * 2;
          const rad = 0.82 + Math.pow(r(), 1.6) * 0.62;
          const gold = r() > 0.34;
          return {
            pos: [
              -0.22 + Math.cos(a) * rad * 1.06,
              -0.06 + Math.sin(a) * rad * 0.82,
              -0.72 + (r() - 0.5) * 0.55,
            ],
            size: r() > 0.975 ? 0.024 + r() * 0.014 : 0.008 + r() * 0.012,
            color: gold
              ? new THREE.Color("#e6b85e").multiplyScalar(0.5 + r() * 0.55)
              : new THREE.Color("#5fb9ae").multiplyScalar(0.35 + r() * 0.35),
          };
        }
        if (pick < 0.86) {
          // 云团 B：左下方金粉尾迹（指数聚集，形似原片右下飘散金尘）
          const t = Math.pow(r(), 1.5);
          const a = r() * Math.PI * 2;
          const rad = 0.1 + t * 0.52;
          return {
            pos: [
              -0.92 + Math.cos(a) * rad * 1.25 - t * 0.22,
              -1.02 + Math.sin(a) * rad * 0.72 + t * 0.12,
              -0.95 + (r() - 0.5) * 0.5,
            ],
            size: r() > 0.972 ? 0.022 + r() * 0.012 : 0.007 + r() * 0.011,
            color: new THREE.Color("#e9bd63").multiplyScalar(0.45 + r() * 0.55),
          };
        }
        // 云团 C：右侧一簇细小金尘，贴近雕塑右缘
        const a = r() * Math.PI * 2;
        const rad = Math.pow(r(), 0.7) * 0.34;
        return {
          pos: [
            0.92 + Math.cos(a) * rad,
            0.14 + Math.sin(a) * rad * 1.2,
            -0.82 + (r() - 0.5) * 0.4,
          ],
          size: 0.007 + r() * 0.012,
          color: new THREE.Color("#d9ae5a").multiplyScalar(0.35 + r() * 0.45),
        };
      }),
      repel: 0.45,
      spin: 0.16,
      opacity: 0.78,
      maxPoint: 14,
    };
  }

  if (mode === "GALLERY") {
    return {
      ambient: makeParticleGeometry(26000, 202, (_i, r) => {
        // 集中在画面中右（水晶主柱与聚焦卡右侧），不覆盖全屏
        const a = r() * Math.PI * 2;
        const rad = 0.28 + Math.pow(r(), 0.8) * 1.55;
        const y = (r() - 0.5) * 3.6;
        const pick = r();
        const c =
          pick < 0.36
            ? new THREE.Color("#d556b2")
            : pick < 0.68
              ? new THREE.Color("#8052e6")
              : new THREE.Color("#3fc6dc");
        return {
          pos: [0.95 + Math.cos(a) * rad * 0.9, y, -2.5 + Math.sin(a) * rad * 0.6],
          size: r() > 0.985 ? 0.02 + r() * 0.012 : 0.006 + r() * 0.012,
          color: c.multiplyScalar(0.3 + r() * 0.38),
        };
      }),
      repel: 0.9,
      spin: 0.5,
      opacity: 0.55,
      maxPoint: 13,
    };
  }

  if (focusMode === "A") {
    // 实心致密发光核心：中心高密度白亮、外层金橙包裹、扁椭球体积；少量外溢金尘紧贴核心
    return {
      ambient: makeParticleGeometry(112000, 303, (i, r) => {
        if (i > 103000) {
          // 紧贴核心的短尾金尘：只在外缘薄薄一层，不铺满屏
          const a = r() * Math.PI * 2;
          const b = Math.acos(2 * r() - 1);
          const rad = 0.5 + Math.pow(r(), 1.1) * 0.34;
          return {
            pos: [
              Math.sin(b) * Math.cos(a) * rad,
              Math.cos(b) * rad * 0.8 + 0.1,
              -0.42 + Math.sin(b) * Math.sin(a) * rad * 0.84,
            ],
            size: 0.003 + r() * 0.006,
            color: new THREE.Color("#ffab5e").multiplyScalar(0.14 + r() * 0.16),
          };
        }
        const a = r() * Math.PI * 2;
        const b = Math.acos(2 * r() - 1);
        const t = clamp(-Math.log(Math.max(1 - r() * 0.97, 0.012)) * 0.23, 0, 0.62);
        const rad = t;
        const flare = r() > 0.985;
        const col =
          t < 0.13
            ? new THREE.Color("#fff4dc").multiplyScalar(0.38 + r() * 0.3)
            : t < 0.29
              ? new THREE.Color("#ffc978").multiplyScalar(0.3 + r() * 0.24)
              : new THREE.Color("#ff8f45").multiplyScalar(0.2 + r() * 0.18);
        return {
          pos: [
            Math.sin(b) * Math.cos(a) * rad,
            Math.cos(b) * rad * 0.56 + 0.1,
            -0.42 + Math.sin(b) * Math.sin(a) * rad * 0.9,
          ],
          size: flare ? 0.011 + r() * 0.011 : 0.003 + r() * 0.0068,
          color: col,
        };
      }),
      repel: 0.3,
      spin: 0.3,
      opacity: 0.86,
      maxPoint: 14,
    };
  }

  // FOCUS B：台面周围极稀疏微尘
  return {
    ambient: makeParticleGeometry(9000, 404, (_i, r) => {
      const x = (r() - 0.5) * 4.2;
      const y = (r() - 0.5) * 2.6 + 0.1;
      const z = -1.2 + (r() - 0.5) * 1.8;
      const pick = r();
      return {
        pos: [x, y, z],
        size: 0.003 + r() * 0.007,
        color:
          pick < 0.14
            ? new THREE.Color("#6c8cff").multiplyScalar(0.34)
            : pick < 0.26
              ? new THREE.Color("#ff8a6c").multiplyScalar(0.34)
              : new THREE.Color("#d9d4c8").multiplyScalar(0.1 + r() * 0.14),
      };
    }),
    repel: 0.8,
    spin: 0.2,
    opacity: 0.32,
    maxPoint: 10,
  };
}
