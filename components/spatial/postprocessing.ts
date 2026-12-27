import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { FULLSCREEN_VERT, HEX_PORTAL_FRAG } from "./shaders";

/**
 * 官方后处理管线：
 *   compTarget(线性 HDR) → 六边形波纹转场 ShaderPass → UnrealBloomPass（半分辨率）
 *   → OutputPass（ACES 色调映射 + sRGB）。
 * 所有 pass 在 EffectComposer 内部 HalfFloat 缓冲里执行，不与折射用 FBO 抢 RenderTarget。
 */
export class SpatialPost {
  private composer: EffectComposer;
  private portal: ShaderPass;
  private bloom: UnrealBloomPass;
  private output: OutputPass;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    const rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.composer = new EffectComposer(renderer, rt);
    this.portal = new ShaderPass({
      uniforms: {
        uPrev: { value: null },
        uCurrent: { value: null },
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(width, height) },
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uActive: { value: 0 },
        uKind: { value: 0 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: HEX_PORTAL_FRAG,
    });
    this.composer.addPass(this.portal);

    this.bloom = new UnrealBloomPass(new THREE.Vector2(width * 0.5, height * 0.5), 0.55, 0.6, 0.65);
    this.composer.addPass(this.bloom);

    this.output = new OutputPass();
    this.composer.addPass(this.output);
  }

  setSize(width: number, height: number) {
    this.composer.setSize(width, height);
    this.bloom.setSize(Math.max(1, Math.round(width * 0.5)), Math.max(1, Math.round(height * 0.5)));
    (this.portal.uniforms.uResolution.value as THREE.Vector2).set(width, height);
  }

  render(
    prevTexture: THREE.Texture,
    currentTexture: THREE.Texture,
    progress: number,
    active: number,
    time: number,
    bloomStrength: number,
    bloomRadius: number,
    bloomThreshold: number,
    kind = 0,
  ) {
    const u = this.portal.uniforms;
    u.uKind.value = kind;
    u.uPrev.value = prevTexture;
    u.uCurrent.value = currentTexture;
    u.uProgress.value = progress;
    u.uActive.value = active;
    u.uTime.value = time;
    this.bloom.strength = bloomStrength;
    this.bloom.radius = bloomRadius;
    this.bloom.threshold = bloomThreshold;
    this.composer.render();
  }

  dispose() {
    this.bloom.dispose();
    this.portal.dispose();
    this.output.dispose();
    this.composer.dispose();
  }
}
