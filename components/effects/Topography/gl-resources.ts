import { clamp, lens, NEAR, type Frame } from "./utils";
import type { Box, Target } from "./types";

/** 创建单 mip 线性过滤纹理（纯 GL 资源操作，不持有组件状态）。 */
export function createGlTexture(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  internal: number,
  wrap: number,
): WebGLTexture | null {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, internal, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
}

export function createGlTarget(gl: WebGL2RenderingContext): Target {
  return { texture: null, framebuffer: gl.createFramebuffer(), depth: null, width: 0, height: 0 };
}

export function allocateGlTarget(
  gl: WebGL2RenderingContext,
  target: Target,
  width: number,
  height: number,
  format: number,
  withDepth: boolean,
): void {
  if (target.texture && target.width === width && target.height === height) return;
  if (target.texture) gl.deleteTexture(target.texture);
  target.texture = createGlTexture(gl, width, height, format, gl.CLAMP_TO_EDGE);
  target.width = width;
  target.height = height;
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  if (withDepth) {
    if (!target.depth) target.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, target.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, target.depth);
  }
}

export function bindGlTexture(
  gl: WebGL2RenderingContext,
  unit: number,
  texture: WebGLTexture | null,
): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
}

export function rayDir(
  viewWidth: number,
  viewHeight: number,
  cam: Frame,
  nx: number,
  ny: number,
): number[] {
  const aspect = viewWidth / viewHeight;
  const t = lens(aspect);
  const d = [0, 1, 2].map((i) => cam.f[i] + cam.r[i] * nx * t * aspect + cam.u[i] * ny * t);
  const length = Math.hypot(d[0], d[1], d[2]);
  return d.map((v) => v / length);
}

export function calcGroundDepth(
  viewWidth: number,
  viewHeight: number,
  cam: Frame,
  ny: number,
): number {
  const d = rayDir(viewWidth, viewHeight, cam, 0, ny);
  if (d[1] > -1e-3) return Infinity;
  const forward = d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2];
  return (cam.eye[1] / -d[1]) * forward;
}

export function calcFootprint(
  cam: Frame,
  ceiling: number,
  fadeEnd: number,
  viewWidth: number,
  viewHeight: number,
): Box {
  const box: Box = {
    minX: Infinity,
    maxX: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity,
    near: Infinity,
  };
  const add = (d: number[], distance: number) => {
    const x = cam.eye[0] + d[0] * distance;
    const z = cam.eye[2] + d[2] * distance;
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minZ = Math.min(box.minZ, z);
    box.maxZ = Math.max(box.maxZ, z);
  };
  for (const nx of [-1.08, 0, 1.08]) {
    for (const ny of [-1.08, 1.08]) {
      const d = rayDir(viewWidth, viewHeight, cam, nx, ny);
      const forward = Math.max(d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2], 1e-3);
      let near = NEAR;
      let far = (fadeEnd * 1.05) / forward;
      if (d[1] < -1e-4) {
        near = Math.max(NEAR, (cam.eye[1] - ceiling) / -d[1]);
        far = Math.min(far, cam.eye[1] / -d[1]);
      }
      near = Math.min(near, far);
      add(d, near);
      add(d, far);
      box.near = Math.min(box.near, near * forward);
    }
  }
  return box;
}

export function computeGrid(
  travelX: number,
  travelZ: number,
  cellCap: number,
  box: Box,
  cell: number,
) {
  const camX = Math.floor(travelX / cell);
  const camZ = Math.floor(travelZ / cell);
  const fracX = travelX - camX * cell;
  const fracZ = travelZ - camZ * cell;
  const k0 = Math.floor((box.minX + fracX) / cell) - 2;
  const m0 = Math.floor((box.minZ + fracZ) / cell) - 2;
  const columns = clamp(Math.ceil((box.maxX + fracX) / cell) + 2 - k0, 1, 4000);
  const rows = clamp(
    Math.ceil((box.maxZ + fracZ) / cell) + 2 - m0,
    1,
    Math.floor((cellCap * 1.5) / columns),
  );
  return { cell, camX, camZ, fracX, fracZ, k0, m0, columns, rows };
}
