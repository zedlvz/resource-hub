/** React Bits Topography（MIT）— 类型定义。 */
import type { CSSProperties } from "react";

export type TopographyDirection = "forward" | "backward" | "left" | "right";
export type TopographyHoverEffect = "lift" | "trace" | "light";
export type TopographyClickEffect = "pulse" | "peak" | "none";
export type TopographyMarkers = "none" | "plus" | "dots";

export interface TopographyProps {
  color?: string;
  midColor?: string;
  lineCount?: number;
  lineWidth?: number;
  majorLines?: boolean;
  elevation?: number;
  foreground?: number;
  scale?: number;
  detail?: number;
  tilt?: number;
  speed?: number;
  direction?: TopographyDirection;
  morph?: number;
  glow?: number;
  depthOfField?: number;
  fog?: number;
  brightness?: number;
  opacity?: number;
  mouseInteraction?: boolean;
  hoverEffect?: TopographyHoverEffect;
  mouseRadius?: number;
  mouseStrength?: number;
  trail?: number;
  parallax?: number;
  clickEffect?: TopographyClickEffect;
  markers?: TopographyMarkers;
  glitch?: number;
  intro?: boolean;
  lightMode?: boolean;
  dpr?: number;
  /** 帧率上限（0 为不限制）；用于把背景动画限制在低帧率以降低 GPU/CPU 占用。 */
  maxFps?: number;
  /** 地形网格单元数上限，越小顶点越少、开销越低。 */
  maxCells?: number;
  className?: string;
  style?: CSSProperties;
}

export interface Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

export interface Target {
  texture: WebGLTexture | null;
  framebuffer: WebGLFramebuffer | null;
  depth: WebGLRenderbuffer | null;
  width: number;
  height: number;
}

export interface Frame {
  f: number[];
  r: number[];
  u: number[];
  eye: number[];
  distance: number;
}

export interface Hit {
  x: number;
  y: number;
  z: number;
  depth: number;
}

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  near: number;
}

export interface Pulse {
  x: number;
  z: number;
  age: number;
}

export interface TopographyState {
  intro: number;
  rise: number;
  travelX: number;
  travelZ: number;
  morph: number;
  yaw: number;
  pitch: number;
  yawVelocity: number;
  pitchVelocity: number;
  presence: number;
  focus: number;
  hit: Hit | null;
  brushFrom: { x: number; z: number } | null;
  sculptLife: number;
  burst: Pulse | null;
  level: number;
  trace: number;
  clock: number;
  tilt: number;
  elevation: number;
  scale: number;
}
