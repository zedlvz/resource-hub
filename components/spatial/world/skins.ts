import * as THREE from "three";

import { isLightPalette, type Palette } from "./palettes";

/** 8 种材质皮肤模板（MeshPhysicalMaterial 参数，颜色在运行时由色板注入） */
export type SkinTemplate = {
  id: string;
  name: string;
  transmission: number;
  metalness: number;
  roughness: number;
  ior: number;
  thickness: number;
  dispersion: number;
  iridescence: number;
  iridescenceIOR: number;
  iridescenceThicknessRange?: [number, number];
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  emissive: number;
  envMapIntensity: number;
  attenuationScale: number;
  attenuationDistance: number;
};

const S = (v: Partial<SkinTemplate> & { id: string; name: string }): SkinTemplate => ({
  transmission: 0,
  metalness: 0,
  roughness: 0.1,
  ior: 1.5,
  thickness: 1,
  dispersion: 0,
  iridescence: 0,
  iridescenceIOR: 1.3,
  clearcoat: 0,
  clearcoatRoughness: 0.1,
  sheen: 0,
  emissive: 0,
  envMapIntensity: 1.8,
  attenuationScale: 1,
  attenuationDistance: 1.1,
  ...v,
});

export const SKINS: SkinTemplate[] = [
  S({
    id: "K1",
    name: "冰透玻璃",
    transmission: 1,
    roughness: 0.03,
    ior: 1.48,
    thickness: 1.4,
    dispersion: 3,
    iridescence: 0.2,
    clearcoat: 1,
  }),
  S({
    id: "K2",
    name: "烟茶色晶",
    transmission: 0.95,
    roughness: 0.06,
    ior: 1.55,
    thickness: 2.6,
    dispersion: 4,
    iridescence: 0.15,
    attenuationScale: 0.62,
    attenuationDistance: 0.9,
  }),
  S({
    id: "K3",
    name: "彩虹欧泊",
    transmission: 0.75,
    metalness: 0.05,
    roughness: 0.1,
    ior: 1.45,
    thickness: 1.0,
    dispersion: 4,
    iridescence: 1.0,
    iridescenceIOR: 1.4,
    iridescenceThicknessRange: [180, 560],
    envMapIntensity: 2.2,
    attenuationDistance: 0.85,
  }),
  S({
    id: "K4",
    name: "液态水银",
    transmission: 0,
    metalness: 1.0,
    roughness: 0.06,
    iridescence: 0.55,
    iridescenceIOR: 1.4,
    envMapIntensity: 2.4,
  }),
  S({
    id: "K5",
    name: "黑金曜石",
    transmission: 0.5,
    metalness: 0.45,
    roughness: 0.08,
    ior: 1.6,
    thickness: 1.8,
    dispersion: 2,
    iridescence: 0.4,
    envMapIntensity: 2.0,
    attenuationScale: 0.5,
    attenuationDistance: 0.6,
  }),
  S({
    id: "K6",
    name: "珠光陶瓷",
    transmission: 0.12,
    metalness: 0.05,
    roughness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.5,
    sheen: 0.6,
    envMapIntensity: 1.6,
  }),
  S({
    id: "K7",
    name: "果冻霓虹磨砂",
    transmission: 0.78,
    roughness: 0.32,
    ior: 1.42,
    thickness: 1.6,
    dispersion: 3,
    emissive: 0.12,
    envMapIntensity: 1.8,
    attenuationDistance: 1.4,
  }),
  S({
    id: "K8",
    name: "极光色散晶",
    transmission: 1,
    roughness: 0.04,
    ior: 1.62,
    thickness: 1.2,
    dispersion: 8,
    iridescence: 0.85,
    envMapIntensity: 2.2,
    attenuationDistance: 1.0,
  }),
];

type ColorInputs = {
  color: string;
  attenuationColor: string;
  emissive: string;
  emissiveIntensity: number;
  envMapIntensity: number;
  sheenColor?: string;
};

/** 皮肤 → 材质参数（颜色由色板决定，叠加 extra 覆盖） */
export function skinColors(skin: SkinTemplate, palette: Palette): ColorInputs {
  const obsidian = skin.id === "K5" && !isLightPalette(palette);
  return {
    // K4 液态水银固定冷银 #d8dee6（不被色板暖色染成奶油石）；K5 黑曜深邃黑体 + 金边；K6 珠光陶瓷取色板填充
    color:
      skin.id === "K4"
        ? "#d8dee6"
        : skin.id === "K5"
          ? "#0e0c0a"
          : skin.id === "K6"
            ? palette.fillLight
            : "#ffffff",
    attenuationColor: obsidian ? palette.absorption : palette.absorption,
    emissive: palette.keyLight,
    emissiveIntensity: skin.emissive,
    envMapIntensity: skin.envMapIntensity,
    sheenColor: palette.accent,
  };
}

export function applyMaterialSkin(
  mat: THREE.MeshPhysicalMaterial,
  skin: SkinTemplate,
  palette: Palette,
): void {
  const c = skinColors(skin, palette);
  // 所有皮肤共用同一套着色器程序：特性开关保持恒为非零，仅调整数值/颜色，避免切皮肤触发重编译
  mat.transmission = Math.max(0.04, skin.transmission);
  mat.metalness = skin.metalness;
  mat.roughness = skin.roughness;
  mat.ior = skin.ior;
  mat.thickness = skin.thickness;
  mat.dispersion = Math.max(0.05, skin.dispersion);
  mat.iridescence = Math.max(0.02, skin.iridescence);
  mat.iridescenceIOR = skin.iridescenceIOR;
  if (skin.iridescenceThicknessRange) {
    mat.iridescenceThicknessRange = skin.iridescenceThicknessRange;
  }
  mat.clearcoat = Math.max(0.02, skin.clearcoat);
  mat.clearcoatRoughness = skin.clearcoatRoughness;
  mat.sheen = Math.max(0.02, skin.sheen);
  mat.sheenColor.set(palette.accent);
  mat.color.set(c.color);
  mat.attenuationColor.set(c.attenuationColor);
  mat.attenuationDistance = skin.attenuationDistance;
  mat.emissive.set(palette.keyLight);
  mat.emissiveIntensity = skin.emissive;
  mat.envMapIntensity = skin.envMapIntensity;
  mat.metalness = Math.min(1, mat.metalness);
  if (skin.id === "K4") {
    // 液态水银：流动镜面冷银
    mat.color.set("#d8dee6");
    mat.metalness = 1;
    mat.roughness = Math.min(0.08, Math.max(0.05, skin.roughness));
    mat.emissiveIntensity = 0;
    mat.sheen = 0.02;
    mat.envMapIntensity = Math.max(2.2, skin.envMapIntensity);
  } else if (skin.id === "K5") {
    // 黑曜金属：深邃黑体 + 金属金边高光
    mat.color.set("#0e0c0a");
    mat.metalness = 0.9;
    mat.roughness = Math.min(0.12, Math.max(0.05, skin.roughness));
    mat.clearcoat = 1;
    mat.clearcoatRoughness = 0.05;
    mat.sheen = 0.65;
    mat.sheenColor.set("#e2ac58");
    mat.emissive.set("#8a5a1c");
    mat.emissiveIntensity = 0.06;
    mat.envMapIntensity = 2.0;
    mat.transmission = 0.04;
  }
  mat.needsUpdate = false;
}

export function createSkinnedMaterial(
  skinIndex: number,
  palette: Palette,
  overrides: Partial<THREE.MeshPhysicalMaterialParameters> = {},
): THREE.MeshPhysicalMaterial {
  const skin = SKINS[skinIndex % SKINS.length];
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    side: THREE.FrontSide,
    ...overrides,
  });
  applyMaterialSkin(mat, skin, palette);
  return mat;
}
