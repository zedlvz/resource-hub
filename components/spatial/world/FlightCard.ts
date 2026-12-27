import * as THREE from "three";
import { clamp } from "../particles";
import { CARD_H, CARD_W } from "./CardRing";
import { makeGlassCardMaterial } from "./glassCardMaterial";
import type { SpatialMode } from "../types";

/** 画廊 → 详情共享飞行玻璃卡（从 SpatialEngine 拆出的独立小组件） */
export class FlightCard {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.ShaderMaterial;
  private anim: { x: number; y: number; w: number; h: number; t0: number } | null = null;

  constructor(bgTexture: THREE.Texture, normTex: THREE.Texture, roughTex: THREE.Texture) {
    this.mat = makeGlassCardMaterial(
      {
        artMix: 0.86,
        dispersion: 1.4,
        radius: 0.06,
        rimStrength: 0.32,
        sculpture: 0,
        tint: new THREE.Color("#e6d6b8"),
      },
      bgTexture,
      null,
      normTex,
      roughTex,
    );
    this.mat.uniforms.uCream.value = 1;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), this.mat);
    this.mesh.visible = false;
  }

  start(screenRect: DOMRect, sourceArt: THREE.Texture | null) {
    if (sourceArt) this.mat.uniforms.uArt.value = sourceArt;
    this.anim = {
      x: screenRect.left,
      y: screenRect.top,
      w: screenRect.width,
      h: screenRect.height,
      t0: performance.now(),
    };
    this.mesh.visible = true;
  }

  update(now: number, mode: SpatialMode) {
    if (!this.anim) return;
    const t = clamp((now - this.anim.t0) / 680, 0, 1);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const { x, y, w, h } = this.anim;
    const fromX = (x + w / 2) / window.innerWidth;
    const fromY = 1 - (y + h / 2) / window.innerHeight;
    const startZ = 1.2;
    const endZ = mode === "FOCUS" ? -0.5 : -0.8;
    const scale = (w / window.innerWidth / (CARD_W / 5.2)) * (1 + e * 0.55);
    this.mesh.position.set(
      (fromX - 0.5) * 4.5 * (1 - e),
      (fromY - 0.5) * 3.0 * (1 - e),
      startZ + (endZ - startZ) * e,
    );
    this.mesh.scale.setScalar(Math.max(0.35, scale));
    this.mat.uniforms.uOpacity.value = 1 - Math.pow(t, 3) * 0.85;
    this.mat.uniforms.uDispersion.value = 1.0 + e * 1.5;
    if (t >= 1) {
      this.anim = null;
      this.mesh.visible = false;
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}
