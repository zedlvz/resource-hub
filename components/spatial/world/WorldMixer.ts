import { PALETTES } from "./palettes";
import { SKINS } from "./skins";

export type WorldConfig = {
  motif: number; // 0..17
  skin: number; // 0..7
  palette: number; // 0..15
  field: number; // 0..5
  camera: number; // 0..4
  bg: number; // 0..11 背景空间风格
  seed: number;
};

export const MOTIF_COUNT = 18;
export const SKIN_COUNT = SKINS.length;
export const PALETTE_COUNT = PALETTES.length;
export const FIELD_COUNT = 6;
export const CAMERA_COUNT = 5;
export const BG_COUNT = 12;
/** 旧 12 母题编码的历史基数：旧串解码写死 46080 与步长 6，严禁随 MOTIF_COUNT/BG_COUNT 扩容变化 */
export const LEGACY_COMBINATIONS = 46080;
export const WORLD_COMBINATIONS =
  MOTIF_COUNT * SKIN_COUNT * PALETTE_COUNT * FIELD_COUNT * CAMERA_COUNT * BG_COUNT;

/** 12 种背景空间风格（仅内部调度，不在界面展示名称） */
export const BG_STYLES = [
  "aurora",
  "nebula",
  "silk",
  "grid",
  "corona",
  "trails",
  "deep-rays",
  "mist-layers",
  "orbital-halo",
  "liquid-horizon",
  "twin-mist",
  "silk-veil",
] as const;

export type MotifMeta = {
  idx: number;
  code: string;
  name: string;
  en: string;
  skin: number;
  field: number;
  camera: number;
  logoAnchor: [number, number, number];
};

export const MOTIFS: MotifMeta[] = [
  {
    idx: 0,
    code: "S1",
    name: "液态玻璃环",
    en: "Liquid Glass Halo",
    skin: 0,
    field: 0,
    camera: 0,
    logoAnchor: [0.02, 0.1, 0.5],
  },
  {
    idx: 1,
    code: "S2",
    name: "虹彩水晶塔",
    en: "Opaline Crystal Spire",
    skin: 2,
    field: 1,
    camera: 4,
    logoAnchor: [0, 0.95, 0.6],
  },
  {
    idx: 2,
    code: "S3",
    name: "磁流液态金属",
    en: "Ferrofluid Chrome",
    skin: 3,
    field: 2,
    camera: 1,
    logoAnchor: [0, 0.1, 1.15],
  },
  {
    idx: 3,
    code: "S4",
    name: "色散棱镜光学台",
    en: "Dispersion Prism Bench",
    skin: 0,
    field: 5,
    camera: 2,
    logoAnchor: [0.05, 0.95, 0.2],
  },
  {
    idx: 4,
    code: "S5",
    name: "暖金星环核心",
    en: "Golden Accretion Core",
    skin: 5,
    field: 0,
    camera: 0,
    logoAnchor: [0, 0.12, 0.75],
  },
  {
    idx: 5,
    code: "S6",
    name: "悬浮玻璃晶格",
    en: "Glass Lattice Matrix",
    skin: 0,
    field: 3,
    camera: 0,
    logoAnchor: [0, 0.05, 1.5],
  },
  {
    idx: 6,
    code: "S7",
    name: "极光流光丝带",
    en: "Aurora Silk Ribbons",
    skin: 3,
    field: 4,
    camera: 4,
    logoAnchor: [0, 0.05, 0.9],
  },
  {
    idx: 7,
    code: "S8",
    name: "六边形金属圆盘",
    en: "Hex Metal Disc Array",
    skin: 3,
    field: 2,
    camera: 2,
    logoAnchor: [0, 0.7, 0.5],
  },
  {
    idx: 8,
    code: "S9",
    name: "黄金螺旋花瓣球",
    en: "Phyllotaxis Bloom",
    skin: 2,
    field: 1,
    camera: 1,
    logoAnchor: [0, 0.05, 1.0],
  },
  {
    idx: 9,
    code: "S10",
    name: "双螺旋玻璃基因塔",
    en: "Helix Genome Tower",
    skin: 7,
    field: 5,
    camera: 3,
    logoAnchor: [0, 0.1, 0.55],
  },
  {
    idx: 10,
    code: "S11",
    name: "磁力线流光茧",
    en: "Magnetic Field Cocoon",
    skin: 3,
    field: 3,
    camera: 2,
    logoAnchor: [0, 0.05, 0.85],
  },
  {
    idx: 11,
    code: "S12",
    name: "引力透镜吸积星门",
    en: "Gravity Lens Gate",
    skin: 3,
    field: 4,
    camera: 0,
    logoAnchor: [0, 0.02, 1.05],
  },
  {
    idx: 12,
    code: "S13",
    name: "莫比乌斯扭转环带",
    en: "Mobius Twist Band",
    skin: 0,
    field: 1,
    camera: 1,
    logoAnchor: [0, 0.05, 1.05],
  },
  {
    idx: 13,
    code: "S14",
    name: "超环面螺旋流线空笼",
    en: "Toroidal Flow Cage",
    skin: 0,
    field: 3,
    camera: 0,
    logoAnchor: [0, 0.04, 1.35],
  },
  {
    idx: 14,
    code: "S15",
    name: "错位悬浮玻璃棱镜",
    en: "Floating Prism Cascade",
    skin: 0,
    field: 2,
    camera: 2,
    logoAnchor: [0, 0.04, 1.05],
  },
  {
    idx: 15,
    code: "S16",
    name: "自相似分形珊瑚簇",
    en: "Fractal Coral Cluster",
    skin: 2,
    field: 1,
    camera: 1,
    logoAnchor: [0, 0.05, 2.35],
  },
  {
    idx: 16,
    code: "S17",
    name: "液态金属波浪涟漪盘",
    en: "Liquid Ripple Basin",
    skin: 3,
    field: 2,
    camera: 1,
    logoAnchor: [0, 0.42, 0.15],
  },
  {
    idx: 17,
    code: "S18",
    name: "天文陀螺仪多层转环",
    en: "Gyroscope Rings",
    skin: 0,
    field: 4,
    camera: 0,
    logoAnchor: [0, 0.08, 1.85],
  },
];

/** 全 18 母题池：放开分类窄池后所有分类统一可用全部 0..17 母题 */
const ALL_MOTIF_POOL: number[] = Array.from({ length: MOTIF_COUNT }, (_, i) => i);

export const CATEGORY_POOLS: Record<string, number[]> = {
  "ai-tools": ALL_MOTIF_POOL,
  mcp: ALL_MOTIF_POOL,
  "doubao-skills": ALL_MOTIF_POOL,
  "doubao-plugins": ALL_MOTIF_POOL,
  "browser-extensions": ALL_MOTIF_POOL,
  tutorials: ALL_MOTIF_POOL,
  software: ALL_MOTIF_POOL,
  opensource: ALL_MOTIF_POOL,
};

export function poolForCategory(_slug: string | undefined | null): number[] {
  void _slug;
  return Array.from({ length: MOTIF_COUNT }, (_, i) => i);
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawSeed(): number {
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] >>> 0;
  } catch {
    return (Math.random() * 4294967296) >>> 0;
  }
}

/** 六元组差异计数（motif/skin/palette/field/camera/bg） */
export function worldDiffCount(a: WorldConfig, b: WorldConfig): number {
  let n = 0;
  if (a.motif !== b.motif) n += 1;
  if (a.skin !== b.skin) n += 1;
  if (a.palette !== b.palette) n += 1;
  if (a.field !== b.field) n += 1;
  if (a.camera !== b.camera) n += 1;
  if (a.bg !== b.bg) n += 1;
  return n;
}

/** 确定性生成：同一 seed 必得同一世界（六元组） */
export function createWorldFromSeed(seed: number): WorldConfig {
  const r = mulberry32(seed >>> 0);
  return {
    motif: Math.floor(r() * MOTIF_COUNT),
    skin: Math.floor(r() * SKIN_COUNT),
    palette: Math.floor(r() * PALETTE_COUNT),
    field: Math.floor(r() * FIELD_COUNT),
    camera: Math.floor(r() * CAMERA_COUNT),
    bg: Math.floor(r() * BG_COUNT),
    seed: seed >>> 0,
  };
}

/** 随机世界：强制新母题、新配色、新背景均 ≠ prev，六元组至少 4 项不同 */
export function createRandomWorld(prev?: WorldConfig | null): WorldConfig {
  for (let i = 0; i < 600; i += 1) {
    const next = createWorldFromSeed(drawSeed());
    if (!prev) return next;
    if (next.motif === prev.motif || next.palette === prev.palette || next.bg === prev.bg) continue;
    if (worldDiffCount(next, prev) < 4) continue;
    return next;
  }
  // 极端兜底：手工构造满足约束的组合
  const base = prev ?? createWorldFromSeed(drawSeed());
  return {
    seed: drawSeed(),
    motif: (base.motif + 1 + Math.floor(Math.random() * (MOTIF_COUNT - 1))) % MOTIF_COUNT,
    skin: (base.skin + 1 + Math.floor(Math.random() * (SKIN_COUNT - 1))) % SKIN_COUNT,
    palette: (base.palette + 1 + Math.floor(Math.random() * (PALETTE_COUNT - 1))) % PALETTE_COUNT,
    field: (base.field + 1 + Math.floor(Math.random() * (FIELD_COUNT - 1))) % FIELD_COUNT,
    camera: (base.camera + 1 + Math.floor(Math.random() * (CAMERA_COUNT - 1))) % CAMERA_COUNT,
    bg: (base.bg + 1 + Math.floor(Math.random() * (BG_COUNT - 1))) % BG_COUNT,
  };
}

/** 以母题池约束随机一个世界（画廊分类联动） */
export function createWorldFromPool(pool: number[], prev?: WorldConfig | null): WorldConfig {
  for (let i = 0; i < 300; i += 1) {
    const next = createRandomWorld(prev);
    if (!pool.includes(next.motif)) continue;
    return next;
  }
  const base = prev ?? createWorldFromSeed(drawSeed());
  let next = createRandomWorld(prev);
  for (let i = 0; i < MOTIF_COUNT; i += 1) {
    const m = pool[(pool.indexOf(base.motif) + 1 + i) % pool.length];
    if (m === undefined || m === base.motif) continue;
    next = { ...next, motif: m };
    break;
  }
  return next;
}

/** v2 打包：packedV2 = ((((motif*8+skin)*16+palette)*6+field)*5+camera)*12 + bg，范围 [0, 829440) */
export function packWorld(w: WorldConfig): number {
  const sixTuple =
    (((w.motif * SKIN_COUNT + w.skin) * PALETTE_COUNT + w.palette) * FIELD_COUNT + w.field) *
      CAMERA_COUNT +
    w.camera;
  return (sixTuple * BG_COUNT + w.bg) >>> 0;
}

export function unpackWorld(value: number): {
  motif: number;
  skin: number;
  palette: number;
  field: number;
  camera: number;
  bg: number;
  legacy: boolean;
} | null {
  if (!Number.isFinite(value) || value < 0 || value >= WORLD_COMBINATIONS) return null;
  let packed = Math.floor(value);
  const bg = packed % BG_COUNT;
  packed = Math.floor(packed / BG_COUNT);
  const camera = packed % CAMERA_COUNT;
  packed = Math.floor(packed / CAMERA_COUNT);
  const field = packed % FIELD_COUNT;
  packed = Math.floor(packed / FIELD_COUNT);
  const palette = packed % PALETTE_COUNT;
  packed = Math.floor(packed / PALETTE_COUNT);
  const skin = packed % SKIN_COUNT;
  const motif = Math.floor(packed / SKIN_COUNT);
  return { motif, skin, palette, field, camera, bg, legacy: false };
}

/** 新格式：w2.<seed base36>.<packedV2 base36> */
export function worldToSeedString(w: WorldConfig): string {
  return `w2.${(w.seed >>> 0).toString(36)}.${packWorld(w).toString(36)}`;
}

/** 旧格式（不含 w2. 前缀）专用解码：写死旧常量 46080 与旧步长 6，绝不引用改后的 BG_COUNT */
function decodeLegacyWorld(seed: number, value: number): WorldConfig | null {
  if (!Number.isFinite(value) || value < 0) return null;
  let packed5 = value;
  let bg: number | null = null;
  if (value >= LEGACY_COMBINATIONS) {
    const body = value - LEGACY_COMBINATIONS;
    bg = body % 6;
    packed5 = Math.floor(body / 6);
  }
  if (packed5 < 0 || packed5 >= LEGACY_COMBINATIONS) return null;
  const camera = packed5 % 5;
  packed5 = Math.floor(packed5 / 5);
  const field = packed5 % 6;
  packed5 = Math.floor(packed5 / 6);
  const palette = packed5 % 16;
  packed5 = Math.floor(packed5 / 16);
  const skin = packed5 % 8;
  const motif = Math.floor(packed5 / 8);
  if (motif >= 12 || skin >= SKIN_COUNT || palette >= PALETTE_COUNT) return null;
  return {
    motif,
    skin,
    palette,
    field,
    camera,
    bg: bg !== null ? bg : createWorldFromSeed(seed).bg,
    seed,
  };
}

export function seedStringToWorld(value: string | null | undefined): WorldConfig | null {
  if (!value) return null;
  const s = value.trim();
  const m2 = /^w2\.([0-9a-z]+)\.([0-9a-z]+)$/i.exec(s);
  if (m2) {
    const seed = parseInt(m2[1], 36) >>> 0;
    const packedV2 = parseInt(m2[2], 36);
    if (!Number.isFinite(seed) || !Number.isFinite(packedV2)) return null;
    const u = unpackWorld(packedV2);
    if (!u || u.motif >= MOTIF_COUNT || u.skin >= SKIN_COUNT || u.palette >= PALETTE_COUNT) {
      return null;
    }
    return {
      motif: u.motif,
      skin: u.skin,
      palette: u.palette,
      field: u.field,
      camera: u.camera,
      bg: u.bg,
      seed,
    };
  }
  const m1 = /^([0-9a-z]{1,8})\.([0-9a-z]{1,7})$/i.exec(s);
  if (!m1) return null;
  const seed = parseInt(m1[1], 36) >>> 0;
  const packed = parseInt(m1[2], 36);
  if (!Number.isFinite(seed) || !Number.isFinite(packed)) return null;
  return decodeLegacyWorld(seed, packed);
}

/** 固定招牌世界：S1 冰透玻璃 × 墨绿冷雾金 × 体积星云深雾 */
export const SIGNATURE_WORLD: WorldConfig = {
  motif: 0,
  skin: 0,
  palette: 0,
  field: 0,
  camera: 0,
  bg: 1,
  seed: 0x51a7c0de,
};

/** 详情页「下一个装置」：顺序轮换母题，其余随机（bg/palette 亦与 prev 不同，六元组≥4 项不同） */
export function nextMotifWorld(prev: WorldConfig, dir = 1): WorldConfig {
  for (let i = 0; i < 400; i += 1) {
    const next = createRandomWorld(prev);
    next.motif = (prev.motif + dir + MOTIF_COUNT) % MOTIF_COUNT;
    next.seed = Math.imul(next.seed ^ 0x9e3779b9, 2654435761) >>> 0 || 1;
    if (worldDiffCount(next, prev) >= 4 && next.bg !== prev.bg && next.palette !== prev.palette)
      return next;
  }
  return { ...createRandomWorld(prev), motif: (prev.motif + dir + MOTIF_COUNT) % MOTIF_COUNT };
}

/** 首页第 2～5 幕固定策展世界（母题与配色不被首屏随机种子改乱） */
export const CURATED_WORLDS: WorldConfig[] = [
  { motif: 7, skin: 3, palette: 4, field: 2, camera: 2, bg: 2, seed: 0x2a01 }, // S8 六边圆盘
  { motif: 2, skin: 3, palette: 6, field: 1, camera: 1, bg: 0, seed: 0x2a02 }, // S3 液态金属
  { motif: 6, skin: 3, palette: 4, field: 4, camera: 4, bg: 5, seed: 0x2a03 }, // S7 极光丝带
  { motif: 5, skin: 0, palette: 2, field: 3, camera: 0, bg: 3, seed: 0x2a04 }, // S6 玻璃晶格
];
