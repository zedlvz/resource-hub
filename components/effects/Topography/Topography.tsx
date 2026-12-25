"use client";

import { useEffect, useRef, useState } from "react";

import {
  BLUR,
  COMPOSITE,
  DOWNSAMPLE,
  FIELD,
  FULLSCREEN,
  MARKER_FRAGMENT,
  MARKER_VERTEX,
  MAX_PULSES,
  SCULPT,
  SCULPT_SIZE,
  terrainFragment,
  terrainVertex,
} from "./shaders";
import {
  FAR,
  NEAR,
  clamp,
  fineDetail,
  lens,
  link,
  orient,
  relief,
  resolve,
  smoother,
  toRgb,
  viewProjection,
  type Frame,
  type Program,
} from "./utils";
import type { Box, Hit, Pulse, Target, TopographyProps, TopographyState } from "./types";
import {
  allocateGlTarget,
  bindGlTexture,
  calcFootprint,
  calcGroundDepth,
  computeGrid,
  createGlTarget,
  createGlTexture,
  rayDir,
} from "./gl-resources";

const ORBIT = 9;
const HEIGHT = 1.7;
const FREQUENCY = 0.45;
const INTRO_SECONDS = 2.8;
const BLOOM_LEVELS = 4;
const MAX_CELLS = 200000;
const SUN = [-0.81, 0.58, -0.02];
const DIRECTIONS: Record<string, number[]> = {
  forward: [0, 1],
  backward: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};
const HOVER_EFFECTS = ["lift", "trace", "light"];
const MARKER_STYLES: Record<string, number> = { plus: 0, dots: 1 };
const MARKER_SPACING = 1.25;

const Topography = ({
  color = "#4f7cff",
  midColor,
  lineCount = 22,
  lineWidth = 1.2,
  majorLines = true,
  elevation = 1,
  foreground = 0.2,
  scale = 1,
  detail = 0.35,
  tilt = 32,
  speed = 0.25,
  direction = "forward",
  morph = 0.2,
  glow = 0.6,
  depthOfField = 0.4,
  fog = 0.35,
  brightness = 1,
  opacity = 1,
  mouseInteraction = true,
  hoverEffect = "lift",
  mouseRadius = 1,
  mouseStrength = 0.6,
  trail = 0.3,
  parallax = 0.5,
  clickEffect = "pulse",
  markers = "none",
  glitch = 0,
  intro = true,
  lightMode = false,
  dpr,
  maxFps = 0,
  maxCells = MAX_CELLS,
  className = "",
  style,
}: TopographyProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const releaseRef = useRef(0);
  const [generation, setGeneration] = useState(0);
  const settings = {
    color,
    midColor: midColor ?? color,
    lineCount: clamp(lineCount, 2, 80),
    lineWidth: Math.max(0.2, lineWidth),
    majorLines,
    elevation: clamp(elevation, 0, 3),
    foreground: clamp(foreground, 0, 1),
    scale: clamp(scale, 0.2, 5),
    detail: clamp(detail, 0, 1),
    tilt: clamp(tilt, 12, 90),
    speed,
    direction: DIRECTIONS[direction] ?? DIRECTIONS.forward,
    morph: Math.max(0, morph),
    glow: Math.max(0, glow),
    depthOfField: clamp(depthOfField, 0, 1),
    fog: clamp(fog, 0, 1),
    brightness: Math.max(0, brightness),
    opacity: clamp(opacity, 0, 1),
    mouseInteraction,
    hoverEffect: HOVER_EFFECTS.includes(hoverEffect) ? hoverEffect : "lift",
    mouseRadius: Math.max(0.1, mouseRadius),
    mouseStrength: Math.max(0, mouseStrength),
    trail: clamp(trail, 0, 1),
    parallax: clamp(parallax, 0, 1),
    clickEffect,
    markers: MARKER_STYLES[markers] ?? -1,
    glitch: clamp(glitch, 0, 1),
    intro,
    lightMode,
    dpr,
    maxFps: Math.max(0, maxFps),
    maxCells: clamp(maxCells, 8000, MAX_CELLS),
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ratio = Math.min(settingsRef.current.dpr || window.devicePixelRatio || 1, 2);
    const gl = canvas?.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: ratio < 1.5,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!container || !canvas || !gl) return undefined;
    cancelAnimationFrame(releaseRef.current);
    releaseRef.current = 0;

    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const floatTargets = !!gl.getExtension("EXT_color_buffer_float");
    const terrain = link(gl, terrainVertex(floatTargets), terrainFragment(floatTargets));
    let fieldProgram = floatTargets ? link(gl, FULLSCREEN, FIELD) : null;
    let sculptProgram = floatTargets ? link(gl, FULLSCREEN, SCULPT) : null;
    const downProgram = link(gl, FULLSCREEN, DOWNSAMPLE);
    const blurProgram = link(gl, FULLSCREEN, BLUR);
    const compositeProgram = link(gl, FULLSCREEN, COMPOSITE);
    const markerProgram = link(gl, MARKER_VERTEX, MARKER_FRAGMENT);
    if (!terrain || !downProgram || !blurProgram || !compositeProgram || !markerProgram)
      return undefined;
    const current = () =>
      [
        terrain,
        fieldProgram,
        sculptProgram,
        downProgram,
        blurProgram,
        compositeProgram,
        markerProgram,
      ].filter(Boolean) as Program[];
    const linked = () =>
      !parallel ||
      current().every((item) =>
        gl.getProgramParameter(item.program, parallel.COMPLETION_STATUS_KHR),
      );
    const optional = (item: Program | null) => {
      if (!item || resolve(gl, item)) return item;
      gl.deleteProgram(item.program);
      return null;
    };
    const settle = () => {
      fieldProgram = optional(fieldProgram);
      sculptProgram = optional(sculptProgram);
      return [terrain, downProgram, blurProgram, compositeProgram, markerProgram].every((item) =>
        resolve(gl, item),
      );
    };
    if (!parallel && !settle()) {
      current().forEach((item) => gl.deleteProgram(item.program));
      return undefined;
    }

    const onContextLost = (event: Event) => event.preventDefault();
    const onContextRestored = () => setGeneration((value) => value + 1);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const vao = gl.createVertexArray();
    const format = floatTargets ? gl.RGBA16F : gl.RGBA8;

    const createTexture = (width: number, height: number, internal: number, wrap: number) =>
      createGlTexture(gl, width, height, internal, wrap);
    const createTarget = (): Target => createGlTarget(gl);
    const allocate = (target: Target, width: number, height: number, withDepth: boolean) =>
      allocateGlTarget(gl, target, width, height, format, withDepth);

    const source = createTarget();
    const levels = Array.from({ length: BLOOM_LEVELS }, () => [createTarget(), createTarget()]);
    let sculpt = sculptProgram
      ? [0, 1].map(() => {
          const texture = createTexture(SCULPT_SIZE, SCULPT_SIZE, gl.RG16F, gl.REPEAT);
          const framebuffer = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          return { texture, framebuffer };
        })
      : null;
    const blank = createTexture(1, 1, gl.RGBA8, gl.REPEAT);
    const field: {
      texture: WebGLTexture | null;
      heights: WebGLTexture | null;
      framebuffer: WebGLFramebuffer | null;
      width: number;
      height: number;
    } = { texture: null, heights: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 };
    let sculptIndex = 0;

    const reserveField = (width: number, height: number) => {
      if (field.texture && width <= field.width && height <= field.height) return;
      if (field.texture) gl.deleteTexture(field.texture);
      if (field.heights) gl.deleteTexture(field.heights);
      field.width = Math.max(width, Math.ceil(field.width * 1.25), 64);
      field.height = Math.max(height, Math.ceil(field.height * 1.25), 64);
      field.texture = createTexture(field.width, field.height, gl.RGBA16F, gl.CLAMP_TO_EDGE);
      field.heights = createTexture(field.width, field.height, gl.R32F, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, field.heights);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, field.framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        field.texture,
        0,
      );
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT1,
        gl.TEXTURE_2D,
        field.heights,
        0,
      );
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    };

    const bind = (unit: number, texture: WebGLTexture | null) => bindGlTexture(gl, unit, texture);

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const matrix = new Float32Array(16);
    const pulseData = new Float32Array(MAX_PULSES * 4);
    const glitchData = new Float32Array(12);
    const glitch = { until: 0, next: 1.5, roll: 0, seed: 0 };
    let entropy = 7919;
    const random = () => {
      entropy = (entropy * 16807) % 2147483647;
      return (entropy - 1) / 2147483646;
    };
    const pulses: Pulse[] = [];
    const pointer = { x: 0, y: 0, inside: false };
    const view = { width: 1, height: 1, ratio: 1, cell: 0.05, cellKey: "" };
    const state: TopographyState = {
      intro: settingsRef.current.intro && !reduce ? 0 : 1,
      rise: 1,
      travelX: 0,
      travelZ: 0,
      morph: 0,
      yaw: 0,
      pitch: 0,
      yawVelocity: 0,
      pitchVelocity: 0,
      presence: 0,
      focus: ORBIT,
      hit: null,
      brushFrom: null,
      sculptLife: 0,
      burst: null,
      level: 0,
      trace: 0,
      clock: 0,
      tilt: settingsRef.current.tilt,
      elevation: settingsRef.current.elevation,
      scale: settingsRef.current.scale,
    };
    state.rise = smoother(state.intro);
    let raf = 0;
    let last = 0;
    let visible = true;
    let quiet = 0;
    let ready = !parallel;
    let disposed = false;

    const camera = (): Frame => {
      const pitch = Math.min((state.tilt * Math.PI) / 180 + state.pitch, Math.PI / 2 - 1e-4);
      const frame = orient(state.yaw, pitch);
      const lift = state.elevation * HEIGHT * state.rise * 0.18;
      const clearance = state.elevation * HEIGHT * state.rise * 1.3 + 0.9;
      const distance = Math.max(ORBIT, (clearance - lift) / Math.sin(pitch));
      return {
        ...frame,
        distance,
        eye: [-frame.f[0] * distance, lift - frame.f[1] * distance, -frame.f[2] * distance],
      };
    };

    const along = (cam: Frame, d: number[]) => d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2];
    const groundDepth = (cam: Frame, ny: number) =>
      calcGroundDepth(view.width, view.height, cam, ny);

    const nearRange = (cam: Frame, s: typeof settings) => [
      groundDepth(cam, -1) * 0.9,
      cam.distance,
      s.foreground,
    ];

    const settleAt = (cam: Frame, near: number[], x: number, z: number) => {
      const depth =
        (x - cam.eye[0]) * cam.f[0] - cam.eye[1] * cam.f[1] + (z - cam.eye[2]) * cam.f[2];
      return (
        near[2] + (1 - near[2]) * smoother((depth - near[0]) / Math.max(near[1] - near[0], 1e-3))
      );
    };

    const pick = (cam: Frame, s: typeof settings, nx: number, ny: number): Hit | null => {
      const d = rayDir(view.width, view.height, cam, nx, ny);
      const height = state.elevation * HEIGHT * state.rise;
      const frequency = FREQUENCY / state.scale;
      const near = nearRange(cam, s);
      const above = (distance: number) => {
        const x = cam.eye[0] + d[0] * distance;
        const z = cam.eye[2] + d[2] * distance;
        const ground = relief(
          state.travelX + x,
          state.travelZ + z,
          frequency,
          state.morph * 0.37,
          state.morph * 0.23,
        );
        return cam.eye[1] + d[1] * distance - ground * height * settleAt(cam, near, x, z);
      };
      let distance = NEAR;
      let gap = above(distance);
      for (let i = 0; i < 200 && distance < FAR * 0.5; i++) {
        const next = distance + Math.max(0.02, gap * 0.4);
        const value = above(next);
        if (value < 0) {
          let lo = distance;
          let hi = next;
          for (let k = 0; k < 10; k++) {
            const mid = (lo + hi) * 0.5;
            if (above(mid) < 0) hi = mid;
            else lo = mid;
          }
          return {
            x: state.travelX + cam.eye[0] + d[0] * hi,
            y: cam.eye[1] + d[1] * hi,
            z: state.travelZ + cam.eye[2] + d[2] * hi,
            depth: hi * along(cam, d),
          };
        }
        distance = next;
        gap = value;
      }
      return null;
    };

    const footprint = (cam: Frame, s: typeof settings, fadeEnd: number) =>
      calcFootprint(
        cam,
        state.elevation * HEIGHT * state.rise * 1.7 + 0.2 + s.mouseStrength,
        fadeEnd,
        view.width,
        view.height,
      );

    const grid = (box: Box, cell: number) =>
      computeGrid(
        state.travelX,
        state.travelZ,
        settingsRef.current.maxCells || MAX_CELLS,
        box,
        cell,
      );

    const render = () => {
      if (!ready) return;
      const s = settingsRef.current;
      const cam = camera();
      viewProjection(cam, view.width / view.height, matrix);

      const bottom = groundDepth(cam, -1);
      const top = Math.min(groundDepth(cam, 1), cam.distance * 3.2);
      const horizon = Math.max(top, bottom * 1.6, cam.distance * 1.4);
      const fadeEnd = horizon + (bottom * 1.8 - horizon) * s.fog;
      const fadeStart = fadeEnd * 0.7 + (bottom * 0.7 - fadeEnd * 0.7) * s.fog;
      const box = footprint(cam, s, fadeEnd);

      const cellKey = `${view.width}x${view.height}@${view.ratio}|${Math.round(state.tilt / 4)}|${Math.round(state.elevation * 5)}|${s.fog}`;
      if (cellKey !== view.cellKey) {
        view.cellKey = cellKey;
        const focal = (view.height * view.ratio * 0.5) / lens(view.width / view.height);
        let cell = clamp((14 * Math.max(box.near, 0.5)) / focal, 0.02, 0.4);
        const cells = ((box.maxX - box.minX) * (box.maxZ - box.minZ)) / (cell * cell);
        const cellCap = settingsRef.current.maxCells || MAX_CELLS;
        if (cells > cellCap) cell *= Math.sqrt(cells / cellCap);
        view.cell = cell;
      }

      const color = toRgb(s.color);
      const midColor = toRgb(s.midColor);
      const height = state.elevation * HEIGHT * state.rise;
      const layout = grid(box, view.cell);
      const near = nearRange(cam, s);
      const dots = s.markers >= 0 ? grid(box, MARKER_SPACING) : null;
      const touch = state.hit && s.mouseInteraction ? state.presence : 0;
      const heatStrength = touch * (0.35 + 0.5 * s.mouseStrength);
      const focusScale = s.depthOfField * view.height * 0.016;
      const reveal = smoother(state.intro / 0.35);
      const hitX = state.hit ? state.hit.x : 0;
      const hitZ = state.hit ? state.hit.z : 0;

      pulseData.fill(0);
      pulses.forEach((p, i) => {
        pulseData.set(
          [p.x, p.z, p.age * 4.2, Math.exp(-p.age * 1.1) * smoother(p.age / 0.08)],
          i * 4,
        );
      });

      gl.bindVertexArray(vao);
      if (fieldProgram) {
        const width = layout.columns + 7;
        const height2 = layout.rows + 7;
        reserveField(width, height2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, field.framebuffer);
        gl.viewport(0, 0, width, height2);
        gl.useProgram(fieldProgram.program);
        const f = fieldProgram.uniforms;
        bind(0, sculpt ? sculpt[sculptIndex].texture : blank);
        gl.uniform1i(f.uSculpt, 0);
        gl.uniform1f(f.uSculptOn, sculpt ? 1 : 0);
        gl.uniform1f(f.uFrequency, FREQUENCY / state.scale);
        gl.uniform2f(f.uMorph, state.morph * 0.37, state.morph * 0.23);
        gl.uniform4fv(f.uPulses, pulseData);
        gl.uniform2i(f.uBase, layout.k0 - 2 + layout.camX, layout.m0 - 2 + layout.camZ);
        gl.uniform1f(f.uCell, layout.cell);
        gl.uniform1f(f.uDetail, s.detail);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      const drawTerrain = (pixel: number, width: number, targetHeight: number, stride: number) => {
        gl.viewport(0, 0, width, targetHeight);
        gl.useProgram(terrain.program);
        const u = terrain.uniforms;
        bind(0, fieldProgram ? field.texture : blank);
        gl.uniform1i(u.uField, 0);
        bind(1, fieldProgram ? field.heights : blank);
        gl.uniform1i(u.uHeightField, 1);
        gl.uniform1f(u.uFrequency, FREQUENCY / state.scale);
        gl.uniform2f(u.uMorph, state.morph * 0.37, state.morph * 0.23);
        gl.uniform4fv(u.uPulses, pulseData);
        gl.uniform2i(u.uOrigin, layout.k0, layout.m0);
        gl.uniform2i(u.uCamCell, layout.camX, layout.camZ);
        gl.uniform2f(u.uCamFrac, layout.fracX, layout.fracZ);
        gl.uniform1f(u.uCell, layout.cell);
        gl.uniform1i(u.uStride, stride);
        gl.uniform1f(u.uHeight, height);
        gl.uniform3fv(u.uEye, cam.eye);
        gl.uniform3fv(u.uForward, cam.f);
        gl.uniform3fv(u.uNear, near);
        gl.uniform1f(u.uRefDepth, cam.distance);
        gl.uniformMatrix4fv(u.uViewProj, false, matrix);
        gl.uniform1f(u.uDetail, s.detail);
        gl.uniform1f(u.uLines, s.lineCount);
        gl.uniform1f(u.uLineWidth, s.lineWidth * pixel);
        gl.uniform1f(u.uMajor, s.majorLines ? 1 : 0);
        gl.uniform3fv(u.uColor, color);
        gl.uniform3fv(u.uMidColor, midColor);
        gl.uniform1f(u.uBrightness, s.brightness);
        gl.uniform2f(u.uFade, fadeStart, fadeEnd);
        gl.uniform3f(u.uFocus, state.focus, focusScale * pixel, view.height * 0.03 * pixel);
        gl.uniform4f(u.uHeat, hitX, hitZ, 0.9 * s.mouseRadius, heatStrength);
        gl.uniform4f(u.uLamp, hitX, state.hit ? state.hit.y + 1.4 : 0, hitZ, heatStrength);
        gl.uniform4f(u.uTrace, state.level, state.trace, hitX, hitZ);
        gl.uniform3fv(u.uSun, SUN);
        gl.uniform1f(u.uReveal, reveal);
        gl.uniform1f(u.uLightMode, s.lightMode ? 1 : 0);
        gl.uniform1f(u.uOpacity, s.opacity);
        gl.uniform4fv(u.uGlitch, glitchData);
        gl.uniform1f(u.uGlitchSeed, glitch.seed);
        gl.uniform1f(u.uPixel, pixel);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArraysInstanced(
          gl.TRIANGLE_STRIP,
          0,
          2 * (Math.ceil(layout.columns / stride) + 1),
          Math.ceil(layout.rows / stride),
        );
        if (dots) {
          gl.useProgram(markerProgram.program);
          const m = markerProgram.uniforms;
          bind(2, sculpt ? sculpt[sculptIndex].texture : blank);
          gl.uniform1i(m.uSculpt, 2);
          gl.uniform1f(m.uSculptOn, sculpt ? 1 : 0);
          gl.uniform1f(m.uFrequency, FREQUENCY / state.scale);
          gl.uniform2f(m.uMorph, state.morph * 0.37, state.morph * 0.23);
          gl.uniform4fv(m.uPulses, pulseData);
          gl.uniform3fv(m.uEye, cam.eye);
          gl.uniform3fv(m.uForward, cam.f);
          gl.uniform3fv(m.uNear, near);
          gl.uniform2i(m.uOrigin, dots.k0, dots.m0);
          gl.uniform2i(m.uCamCell, dots.camX, dots.camZ);
          gl.uniform2f(m.uCamFrac, dots.fracX, dots.fracZ);
          gl.uniform1f(m.uSpacing, dots.cell);
          gl.uniform1i(m.uColumns, dots.columns + 1);
          gl.uniform1f(m.uHeight, height);
          gl.uniformMatrix4fv(m.uViewProj, false, matrix);
          gl.uniform2f(m.uView, width, targetHeight);
          gl.uniform1f(m.uSize, 4 * pixel);
          gl.uniform1f(m.uRefDepth, cam.distance);
          gl.uniform4f(m.uHeat, hitX, hitZ, 1.2 * s.mouseRadius, heatStrength);
          gl.uniform1f(m.uTime, state.clock);
          gl.uniform4fv(m.uGlitch, glitchData);
          gl.uniform1f(m.uPixel, pixel);
          gl.uniform3fv(m.uColor, color);
          gl.uniform2f(m.uFade, fadeStart, fadeEnd);
          gl.uniform1f(m.uReveal, reveal);
          gl.uniform1f(m.uBrightness, s.brightness);
          gl.uniform1f(m.uLightMode, s.lightMode ? 1 : 0);
          gl.uniform1f(m.uOpacity, s.opacity);
          gl.uniform1f(m.uStyle, s.markers);
          gl.depthFunc(gl.LEQUAL);
          gl.depthMask(false);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (dots.columns + 1) * (dots.rows + 1));
          gl.disable(gl.BLEND);
          gl.depthMask(true);
        }
        gl.disable(gl.DEPTH_TEST);
      };

      const bloom = s.glow > 0.001;
      if (bloom) {
        const width = Math.max(1, Math.round(view.width / 2));
        const targetHeight = Math.max(1, Math.round(view.height / 2));
        allocate(source, width, targetHeight, true);
        levels.forEach((pair, index) => {
          const w = Math.max(1, Math.round(view.width / 2 ** (index + 2)));
          const h = Math.max(1, Math.round(view.height / 2 ** (index + 2)));
          allocate(pair[0], w, h, false);
          allocate(pair[1], w, h, false);
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, source.framebuffer);
        drawTerrain(0.5, width, targetHeight, 2);
        let from = source;
        levels.forEach(([front, back]) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, front.framebuffer);
          gl.viewport(0, 0, front.width, front.height);
          gl.useProgram(downProgram.program);
          bind(0, from.texture);
          gl.uniform1i(downProgram.uniforms.uSource, 0);
          gl.uniform2f(downProgram.uniforms.uTarget, front.width, front.height);
          gl.uniform2f(downProgram.uniforms.uTexel, 1 / from.width, 1 / from.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.useProgram(blurProgram.program);
          gl.uniform1i(blurProgram.uniforms.uSource, 0);
          gl.uniform2f(blurProgram.uniforms.uTarget, back.width, back.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, back.framebuffer);
          bind(0, front.texture);
          gl.uniform2f(blurProgram.uniforms.uStep, 1 / front.width, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindFramebuffer(gl.FRAMEBUFFER, front.framebuffer);
          bind(0, back.texture);
          gl.uniform2f(blurProgram.uniforms.uStep, 0, 1 / back.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          from = front;
        });
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      drawTerrain(view.ratio, canvas.width, canvas.height, 1);

      if (bloom) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(compositeProgram.program);
        const c = compositeProgram.uniforms;
        levels.forEach(([front], index) => {
          bind(index, front.texture);
          gl.uniform1i(c[`uBloom${index}`], index);
        });
        gl.uniform2f(c.uView, canvas.width, canvas.height);
        gl.uniform1f(c.uGlow, s.glow * reveal);
        gl.uniform1f(c.uLightMode, s.lightMode ? 1 : 0);
        gl.enable(gl.BLEND);
        if (s.lightMode) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
      }
      for (let unit = BLOOM_LEVELS; unit >= 0; unit--) bind(unit, null);
    };

    const updateSculpt = (s: typeof settings, dt: number) => {
      if (!sculpt || !sculptProgram) return false;
      const brush =
        s.mouseInteraction && s.hoverEffect === "lift" && state.presence > 0.001 ? state.hit : null;
      const burst = state.burst;
      if (!brush && !burst && state.sculptLife <= 0) return false;
      const from = state.brushFrom || brush;
      const read = sculpt[sculptIndex];
      const write = sculpt[1 - sculptIndex];
      gl.bindFramebuffer(gl.FRAMEBUFFER, write.framebuffer);
      gl.viewport(0, 0, SCULPT_SIZE, SCULPT_SIZE);
      gl.useProgram(sculptProgram.program);
      const u = sculptProgram.uniforms;
      bind(0, read.texture);
      gl.uniform1i(u.uPrevious, 0);
      if (brush && from) gl.uniform4f(u.uSegment, from.x, from.z, brush.x, brush.z);
      else gl.uniform4f(u.uSegment, 0, 0, 0, 0);
      gl.uniform4f(
        u.uBrush,
        1.1 * s.mouseRadius,
        0.9 * s.mouseStrength,
        1 - Math.exp(-dt * 7),
        brush ? state.presence : 0,
      );
      if (burst) {
        const before = smoother(burst.age / 0.7);
        burst.age += dt;
        const amount = (smoother(burst.age / 0.7) - before) * 0.9 * Math.max(s.mouseStrength, 0.3);
        gl.uniform4f(u.uBurst, burst.x, burst.z, 1.6 * s.mouseRadius, amount);
        if (burst.age >= 0.7) state.burst = null;
      } else {
        gl.uniform4f(u.uBurst, 0, 0, 1, 0);
      }
      const tau = 0.25 + 3 * s.trail * s.trail;
      gl.uniform2f(u.uDecay, Math.exp(-dt / tau), Math.exp(-dt / 0.7));
      gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sculptIndex = 1 - sculptIndex;
      state.brushFrom = brush ? { x: brush.x, z: brush.z } : null;
      if (brush || burst) state.sculptLife = tau * 6;
      else state.sculptLife -= dt;
      return true;
    };

    let sizedDpr = settingsRef.current.dpr;

    const resize = () => {
      const s = settingsRef.current;
      sizedDpr = s.dpr;
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(view.width * view.ratio));
      canvas.height = Math.max(1, Math.round(view.height * view.ratio));
      render();
      wake();
    };

    let lastPaint = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const maxFps = settingsRef.current.maxFps;
      if (maxFps > 0 && lastPaint > 0 && now - lastPaint < 1000 / maxFps - 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastPaint = now;
      if (!ready) {
        if (gl.isContextLost()) return;
        if (!linked()) {
          raf = requestAnimationFrame(frame);
          return;
        }
        if (!settle()) {
          dispose();
          return;
        }
        if (!sculptProgram && sculpt) {
          sculpt.forEach((target) => {
            gl.deleteTexture(target.texture);
            gl.deleteFramebuffer(target.framebuffer);
          });
          sculpt = null;
        }
        ready = true;
        render();
      }
      const s = settingsRef.current;
      if (s.dpr !== sizedDpr) resize();
      const dt = last ? clamp((now - last) / 1000, 0, 1 / 20) : 1 / 60;
      last = now;

      if (!s.intro || reduce) state.intro = 1;
      else if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
      state.rise = smoother(state.intro);
      const ease = reduce ? 1 : 1 - Math.exp(-dt / 0.4);
      state.tilt += (s.tilt - state.tilt) * ease;
      state.elevation += (s.elevation - state.elevation) * ease;
      state.scale = s.scale;

      state.clock += dt;
      const glitching = reduce ? 0 : s.glitch;
      if (glitching > 0) {
        if (state.clock >= glitch.next && state.clock >= glitch.until) {
          glitch.until = state.clock + 0.1 + random() * 0.22 * (0.5 + glitching);
          glitch.next = glitch.until + (9 - 7.4 * glitching) * (0.45 + random() * 1.1);
          glitch.roll = 0;
        }
        if (state.clock < glitch.until) {
          if (state.clock >= glitch.roll) {
            glitchData.fill(0);
            const count = 1 + Math.floor(random() * 3);
            for (let i = 0; i < count; i++) {
              const band = 3 + random() * random() * view.height * 0.14;
              const y = random() * view.height;
              const shift = (random() - 0.5) * 2 * (10 + 46 * glitching);
              glitchData.set([y, y + band, shift, 1 + random() * 3 * glitching], i * 4);
            }
            glitch.seed = random();
            glitch.roll = state.clock + 0.04 + random() * 0.05;
          }
        } else glitchData.fill(0);
      } else glitchData.fill(0);

      if (!reduce) {
        state.travelX += s.direction[0] * s.speed * 0.8 * dt;
        state.travelZ += s.direction[1] * s.speed * 0.8 * dt;
        state.morph += s.morph * 0.12 * dt;
      }

      const engaged = pointer.inside && s.mouseInteraction;
      state.presence +=
        ((engaged ? 1 : 0) - state.presence) * (1 - Math.exp(-dt / (engaged ? 0.18 : 0.45)));

      const nx = (pointer.x / view.width) * 2 - 1;
      const ny = 1 - (pointer.y / view.height) * 2;
      const lean = reduce || !engaged ? 0 : s.parallax;
      const targetYaw = nx * lean * 0.09;
      const targetPitch = -ny * lean * 0.045;
      state.yawVelocity += (38 * (targetYaw - state.yaw) - 11 * state.yawVelocity) * dt;
      state.pitchVelocity += (38 * (targetPitch - state.pitch) - 11 * state.pitchVelocity) * dt;
      state.yaw += state.yawVelocity * dt;
      state.pitch += state.pitchVelocity * dt;

      const cam = camera();
      if (engaged) {
        state.hit = pick(cam, s, nx, ny);
        if (state.hit && state.brushFrom) {
          const jump = Math.hypot(state.hit.x - state.brushFrom.x, state.hit.z - state.brushFrom.z);
          if (jump > 3 * s.mouseRadius) state.brushFrom = null;
        }
      } else if (state.presence < 0.002) {
        state.hit = null;
        state.brushFrom = null;
      }

      const tracing =
        state.hit && s.mouseInteraction && s.hoverEffect === "trace" ? state.presence : 0;
      if (state.hit) {
        const frequency = FREQUENCY / state.scale;
        const target =
          relief(state.hit.x, state.hit.z, frequency, state.morph * 0.37, state.morph * 0.23) +
          s.detail * 0.1 * fineDetail(state.hit.x, state.hit.z, frequency);
        state.level =
          state.trace < 0.01
            ? target
            : state.level + (target - state.level) * (1 - Math.exp(-dt / 0.09));
      }
      state.trace += (tracing - state.trace) * (1 - Math.exp(-dt / 0.2));

      const focusTarget = state.hit && s.depthOfField > 0 ? state.hit.depth : cam.distance;
      state.focus += (focusTarget - state.focus) * (1 - Math.exp(-dt / 0.35));

      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].age += dt;
        if (pulses[i].age > 4) pulses.splice(i, 1);
      }

      const sculpting = updateSculpt(s, dt);
      render();

      const settling =
        Math.abs(s.tilt - state.tilt) > 0.01 ||
        Math.abs(s.elevation - state.elevation) > 1e-4 ||
        Math.abs(state.yaw - targetYaw) > 1e-4 ||
        Math.abs(state.pitch - targetPitch) > 1e-4 ||
        Math.abs(state.yawVelocity) > 1e-4 ||
        Math.abs(state.pitchVelocity) > 1e-4 ||
        Math.abs(focusTarget - state.focus) > 1e-3 ||
        Math.abs(tracing - state.trace) > 1e-3;
      const busy =
        (!reduce && (s.speed !== 0 || s.morph !== 0 || s.glitch > 0 || s.markers >= 0)) ||
        state.intro < 1 ||
        pulses.length > 0 ||
        sculpting ||
        settling ||
        (state.presence > 0.001 && state.presence < 0.999);
      quiet = busy ? 0 : quiet + dt;
      if (quiet < 0.5) raf = requestAnimationFrame(frame);
    };

    function wake() {
      quiet = 0;
      if (!raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    const locate = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!settingsRef.current.mouseInteraction) return;
      const { x, y, inside } = locate(event);
      const was = pointer.inside;
      pointer.inside = inside;
      if (inside) {
        pointer.x = x;
        pointer.y = y;
      }
      if (inside || was) wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      const s = settingsRef.current;
      if (!s.mouseInteraction && s.glitch <= 0) return;
      const { x, y, inside } = locate(event);
      if (!inside) return;
      pointer.x = x;
      pointer.y = y;
      pointer.inside = true;
      wake();
      if (s.glitch > 0 && !reduce) {
        glitch.until = state.clock + 0.16;
        glitch.roll = 0;
      }
      if (!s.mouseInteraction || (s.clickEffect !== "pulse" && s.clickEffect !== "peak")) return;
      const hit = pick(camera(), s, (x / view.width) * 2 - 1, 1 - (y / view.height) * 2);
      if (!hit) return;
      if (s.clickEffect === "peak" && sculpt) {
        state.burst = { x: hit.x, z: hit.z, age: 0 };
      } else if (s.clickEffect === "pulse") {
        if (pulses.length >= MAX_PULSES) pulses.shift();
        pulses.push({ x: hit.x, z: hit.z, age: 0 });
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      pointer.inside = false;
      wake();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      wake();
    };

    const onVisibility = () => wake();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) wake();
    });
    intersection.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    const release = () => {
      if (gl.isContextLost()) return;
      if (!ready && !linked()) {
        requestAnimationFrame(release);
        return;
      }
      current().forEach((item) => gl.deleteProgram(item.program));
    };

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      [source, ...levels.flat()].forEach((target) => {
        if (target.texture) gl.deleteTexture(target.texture);
        if (target.depth) gl.deleteRenderbuffer(target.depth);
        gl.deleteFramebuffer(target.framebuffer);
      });
      sculpt?.forEach((target) => {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.framebuffer);
      });
      gl.deleteTexture(blank);
      gl.deleteVertexArray(vao);
      if (field.texture) gl.deleteTexture(field.texture);
      if (field.heights) gl.deleteTexture(field.heights);
      gl.deleteFramebuffer(field.framebuffer);
      release();
    };

    resize();
    wakeRef.current = wake;

    return () => {
      dispose();
      const free = () => {
        releaseRef.current = 0;
        if (!canvas.isConnected && !gl.isContextLost())
          gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
      if (canvas.isConnected) releaseRef.current = requestAnimationFrame(free);
      else free();
    };
  }, [generation]);

  useEffect(() => {
    wakeRef.current?.();
  });

  return (
    <div
      ref={containerRef}
      className={["relative w-full h-full overflow-hidden", className].filter(Boolean).join(" ")}
      style={style}
    >
      <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
    </div>
  );
};

export { Topography };
export default Topography;
