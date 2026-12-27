import * as THREE from "three";
import { GLASS_FRAG, GLASS_VERT } from "../shaders";
import type { FocusVisualMode, SpatialMode } from "../types";

export type GlassMaterialOpts = {
  artMix: number;
  dispersion: number;
  radius: number;
  rimStrength: number;
  sculpture: number;
  tint: THREE.Color;
};

export function createCardDetailTextures(anisotropy: number) {
  const loader = new THREE.TextureLoader();
  const load = (url: string) => {
    const t = loader.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };
  return {
    normTex: load("/textures/grain-normal.webp"),
    roughTex: load("/textures/silk-normal.webp"),
  };
}

/** 玻璃材质初始化一次建齐全部 uniform（含 uHover 与 uActive），后续切换只改 value 不触发 needsUpdate */
export function makeGlassCardMaterial(
  opts: GlassMaterialOpts,
  bgTexture: THREE.Texture,
  firstArt: THREE.Texture | null,
  normTex: THREE.Texture,
  roughTex: THREE.Texture,
) {
  return new THREE.ShaderMaterial({
    vertexShader: GLASS_VERT,
    fragmentShader: GLASS_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uBackground: { value: bgTexture },
      uArt: { value: firstArt },
      uArtRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uActive: { value: 0 },
      uDepth: { value: 0 },
      uOpacity: { value: 1 },
      uDispersion: { value: opts.dispersion },
      uArtMix: { value: opts.artMix },
      uTint: { value: opts.tint },
      uRadius: { value: opts.radius },
      uRimStrength: { value: opts.rimStrength },
      uSculpture: { value: opts.sculpture },
      uCream: { value: 0 },
      uNormTex: { value: normTex },
      uRoughTex: { value: roughTex },
    },
  });
}

export function computeBloom(mode: SpatialMode, focusMode: FocusVisualMode, dim: number) {
  let strength = 0.32;
  let radius = 0.32;
  let threshold = 0.86;
  if (mode === "GALLERY") {
    strength = 0.22;
    radius = 0.35;
    threshold = 0.95;
  } else if (mode === "FOCUS" && focusMode === "A") {
    strength = 0.3;
    radius = 0.3;
    threshold = 0.95;
  } else if (mode === "FOCUS") {
    strength = 0.18;
    radius = 0.38;
    threshold = 0.93;
  }
  return { strength: strength * (0.35 + 0.65 * dim), radius, threshold };
}
