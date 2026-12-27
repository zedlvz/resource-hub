import * as THREE from "three";

/** 只读探针：未屏蔽 GPU 渲染器字符串（供验收确认非 SwiftShader） */
export function probeGpu(renderer: THREE.WebGLRenderer): string {
  const gl = renderer.getContext();
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  return ext
    ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    : String(gl.getParameter(gl.RENDERER));
}

/** 只读探针：Logo 组世界原点投影到 drawingBuffer 像素坐标（供特写精准裁切） */
export function probeLogoScreen(
  logoGroup: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  renderer: THREE.WebGLRenderer,
): number[] {
  const v = new THREE.Vector3();
  logoGroup.getWorldPosition(v);
  v.project(camera);
  const scale = renderer.getPixelRatio();
  return [
    Math.round(((v.x + 1) / 2) * window.innerWidth * scale),
    Math.round(((1 - v.y) / 2) * window.innerHeight * scale),
  ];
}
