import * as THREE from "three";

import type { ModeB } from "./s04OpticalSlab";
import type { SpatialMode } from "../types";
import { createS01 } from "../scenes/s01GlassRing";
import { createS02 } from "../scenes/s02CrystalSpire";
import { createS03 } from "../scenes/s03LiquidMetal";
import { createS04 } from "../scenes/s04PrismBench";
import { createS05 } from "../scenes/s05GoldenCore";
import { createS06 } from "../scenes/s06GlassLattice";
import { createS07 } from "../scenes/s07AuroraRibbons";
import { createS08 } from "../scenes/s08HexDiscs";
import { createS09 } from "../scenes/s09PhyllotaxisBloom";
import { createS10 } from "../scenes/s10HelixTower";
import { createS11 } from "../scenes/s11MagneticCocoon";
import { createS12 } from "../scenes/s12GravityLens";
import { createS13 } from "../scenes/s13MobiusBand";
import { createS14 } from "../scenes/s14TorusFlow";
import { createS15 } from "../scenes/s15FloatingPrisms";
import { createS16 } from "../scenes/s16FractalCluster";
import { createS17 } from "../scenes/s17LiquidRipple";
import { createS18 } from "../scenes/s18GyroscopeRings";
import type { MotifScene, SceneCtx } from "../scenes/kit";
import { FieldParticles } from "./FieldParticles";
import { LogoField, type LogoData } from "./LogoField";
import { isLightPalette, PALETTES } from "./palettes";
import { SKINS } from "./skins";
import {
  CAMERA_COUNT,
  FIELD_COUNT,
  MOTIF_COUNT,
  MOTIFS,
  SIGNATURE_WORLD,
  WorldConfig,
} from "./WorldMixer";

export type StageFrame = {
  mode: SpatialMode;
  time: number;
  scrollNorm: number;
  pointerNorm: THREE.Vector2;
  pointerStage: THREE.Vector3;
  pointerVel: THREE.Vector2;
  camera: THREE.PerspectiveCamera;
  mobile: boolean;
};

export type StageOut = {
  dim: number;
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
  activeMotif: number;
};

const ZERO = new THREE.Vector3();

/** 只统计可见子网格的局部包围盒（排除隐藏的 S4 背板与未展示道具，保证首页雕塑自适应尺寸真实饱满） */
function computeVisibleLocalBox(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const walk = (o: THREE.Object3D) => {
    if (o !== root && !o.visible) return;
    const mesh = o as THREE.Mesh & { isInstancedMesh?: boolean };
    if (mesh.isMesh && !mesh.isInstancedMesh && mesh.geometry) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const gb = mesh.geometry.boundingBox;
      if (gb) {
        const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
        box.union(gb.clone().applyMatrix4(m));
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  if (box.isEmpty())
    return new THREE.Box3(new THREE.Vector3(-2, -2, -2), new THREE.Vector3(2, 2, 2));
  return box;
}

/** GALLERY 专属展示倾角（仅作用于外层 wrapper w；FOCUS/HERO 每帧将 w.rotation 置回 (0,0,0)，姿态完全不变） */
const GALLERY_TILT: Record<number, [number, number, number]> = {
  12: [0.62, 0, 0], // S13 莫比乌斯：环面法线与相机夹角约 54.5°（45°–58° 内），宽幅包绕卡片上下
  13: [0.12, 0, 0], // S14 超环流：叠加内部倾角后呈宽椭圆环带包绕卡片
  14: [1, 0, 0.9], // S15 晶塔：斜向展开层叠晶簇，宽高同时饱满
  15: [0.28, 0, 0], // S16 分形珊瑚簇：微倾展示扁球群落层次
  16: [0.65, 0, 0], // S17 涟漪盘：叠加内部 BASE_TILT_X≈0.22 后总倾角约 50°（50°–62° 内）
  17: [0.6, 0.4, -0.4], // S18 陀螺仪：斜正对镜头形成上下左右展开的立体球笼
};

/** S7 极光丝带特殊包络（顶点在着色器内定位，Points 本体不入实体顶点框，沿用丝带体积网格采样） */
const S7_RIBBON_BOX = { min: [-5.25, -2.75, -1.9] as const, max: [5.25, 2.75, 1.2] as const };
const MAX_GALLERY_SAMPLES = 3600;

function isGalleryEntityMesh(m: THREE.Mesh): boolean {
  if (m instanceof THREE.Points || m instanceof THREE.Line || !m.isMesh) return false;
  if (m.renderOrder < 0) return false;
  const n = m.name.toLowerCase();
  const ud = m.userData as Record<string, unknown>;
  if (/halo|glow|backdrop|aura|veil/.test(n)) return false;
  if (ud.halo || ud.glow || ud.backdrop || ud.decorative) return false;
  const geoType = m.geometry.type;
  const mat = m.material as THREE.Material;
  // 加性/透明 ShaderMaterial 平面片（kit.glowQuad 等光晕背板）不计入实体轮廓
  if (geoType === "PlaneGeometry" && mat.type === "ShaderMaterial" && mat.transparent) return false;
  return true;
}

/**
 * 采集当帧实体顶点在 scene.group 局部系下的采样坐标（不含 Points 散点与光晕面片）。
 * InstancedMesh 按实例矩阵位置 + 局部几何半尺寸关键点采样；S7 与实体缺失时回退包络采样。
 */
const BOX_SIGNS: [number, number, number][] = [
  [-1, -1, -1],
  [-1, -1, 1],
  [-1, 1, -1],
  [-1, 1, 1],
  [1, -1, -1],
  [1, -1, 1],
  [1, 1, -1],
  [1, 1, 1],
];

function collectGalleryEntitySamples(root: THREE.Object3D, idx: number, out: Float32Array): number {
  if (idx === 6) {
    for (let n = 0; n < 336; n += 1) {
      const b = S7_RIBBON_BOX,
        fx = (n % 12) / 11,
        fy = (Math.floor(n / 12) % 7) / 6,
        fz = Math.floor(n / 84) / 3;
      out[n * 3] = b.min[0] + (b.max[0] - b.min[0]) * fx;
      out[n * 3 + 1] = b.min[1] + (b.max[1] - b.min[1]) * fy;
      out[n * 3 + 2] = b.min[2] + (b.max[2] - b.min[2]) * fz;
    }
    return 336;
  }
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const meshes: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o !== root && !o.visible) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && isGalleryEntityMesh(m)) meshes.push(m);
    for (const c of o.children) walk(c);
  };
  walk(root);
  let count = 0;
  const perMesh = Math.max(
    24,
    Math.min(300, Math.floor(MAX_GALLERY_SAMPLES / Math.max(1, meshes.length))),
  );
  // prettier-ignore
  const rel = new THREE.Matrix4(), wm = new THREE.Matrix4(), im = new THREE.Matrix4(), tmp = new THREE.Vector3();
  // prettier-ignore
  const storeTmp = () => { if (count >= MAX_GALLERY_SAMPLES) return; out[count * 3] = tmp.x; out[count * 3 + 1] = tmp.y; out[count * 3 + 2] = tmp.z; count += 1; };
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    rel.multiplyMatrices(invRoot, m.matrixWorld);
    const inst = m as THREE.InstancedMesh;
    if (inst.isInstancedMesh) {
      const stride = Math.max(1, Math.ceil(inst.count / Math.max(8, Math.floor(perMesh / 9))));
      // prettier-ignore
      const gb = m.geometry.boundingBox || new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)), cx = (gb.min.x + gb.max.x) * 0.5, cy = (gb.min.y + gb.max.y) * 0.5, cz = (gb.min.z + gb.max.z) * 0.5, hx = (gb.max.x - gb.min.x) * 0.5, hy = (gb.max.y - gb.min.y) * 0.5, hz = (gb.max.z - gb.min.z) * 0.5;
      for (let i = 0; i < inst.count && count < MAX_GALLERY_SAMPLES; i += stride) {
        inst.getMatrixAt(i, im);
        wm.multiplyMatrices(rel, im);
        for (const [sx, sy, sz] of BOX_SIGNS) {
          tmp.set(cx + sx * hx, cy + sy * hy, cz + sz * hz).applyMatrix4(wm);
          storeTmp();
        }
      }
    } else {
      const pos = m.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
      if (pos && pos.count > 0) {
        const vStride = Math.max(1, Math.ceil(pos.count / perMesh));
        for (let i = 0; i < pos.count && count < MAX_GALLERY_SAMPLES; i += vStride) {
          tmp.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(rel);
          storeTmp();
        }
      } else {
        tmp.set(0, 0, 0).applyMatrix4(rel);
        storeTmp();
      }
    }
  }
  // prettier-ignore
  if (count < 24) {
    const box = computeVisibleLocalBox(root); count = 0;
    for (const cx of [box.min.x, box.max.x]) for (const cy of [box.min.y, box.max.y]) for (const cz of [box.min.z, box.max.z]) { out[count * 3] = cx; out[count * 3 + 1] = cy; out[count * 3 + 2] = cz; count += 1; }
  }
  return count;
}

/** 计算组合矩阵 P = proj * view * model，供迭代测量与探针纯标量投影 */
const COMBINED_MAT = new THREE.Matrix4();
function combinedProjection(worldMat: THREE.Matrix4, camera: THREE.PerspectiveCamera) {
  COMBINED_MAT.multiplyMatrices(camera.matrixWorldInverse, worldMat);
  COMBINED_MAT.premultiply(camera.projectionMatrix);
  return COMBINED_MAT.elements;
}

// 纯背景测试钩子：开启期间 backScene 仅绘制带 uBgStyle 的烟幕背景面，并跳过 autoClear=false 的玻璃卡环层；关闭即恢复原 render
type RendererRenderFn = (this: THREE.WebGLRenderer, s: THREE.Object3D, c: THREE.Camera) => void;
// prettier-ignore
let hookRenderer: THREE.WebGLRenderer | null = null, pureOrigRender: RendererRenderFn | null = null, pureBackScene: THREE.Scene | null = null;
// prettier-ignore
function setGalleryPureBg(on: boolean, backScene: THREE.Scene | null) {
  if (!on) { if (hookRenderer && pureOrigRender) hookRenderer.render = pureOrigRender; pureOrigRender = null; pureBackScene = null; return; }
  if (!hookRenderer) return;
  pureBackScene = backScene;
  if (pureOrigRender) return;
  pureOrigRender = hookRenderer.render as RendererRenderFn;
  hookRenderer.render = function (this: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera) {
    const orig = pureOrigRender as RendererRenderFn;
    const keepBg = (o: THREE.Object3D) => { const mt = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; return Boolean(mt && mt.uniforms && mt.uniforms.uBgStyle); };
    if (scene === pureBackScene) { const saved = scene.children.map((c) => c.visible); scene.children.forEach((c) => { if (!keepBg(c)) c.visible = false; }); try { orig.call(this, scene, camera); } finally { scene.children.forEach((c, i) => { c.visible = saved[i]; }); } return; }
    if (!(pureBackScene && !this.autoClear)) orig.call(this, scene, camera);
  } as RendererRenderFn;
}

/** FOCUS 各母题相对 Logo 中心的对齐参数：local 特征点 [lx,ly,lz] 与目标相对偏移 [dx,dy,dz] 和缩放 */
const FOCUS_ALIGN: Record<
  number,
  { local: [number, number, number]; off: [number, number, number]; scale: number; mScale: number }
> = {
  0: { local: [-0.3, -0.16, -0.72], off: [0, 0, -2.4], scale: 1.15, mScale: 0.78 }, // S1 环心对准 Logo
  1: { local: [0, -0.85, 0], off: [0.16, -0.86, -2.3], scale: 0.62, mScale: 0.44 }, // S2 侧后下方托起
  2: { local: [0, 0, 0], off: [0, 0, -2.35], scale: 1.18, mScale: 0.82 }, // S3 液态金属球正后方略大
  3: { local: [0, 0, 0], off: [0, -1.08, -2.4], scale: 0.5, mScale: 0.36 }, // S4 棱镜台在 Logo 下方紧凑承托，避开左下标题
  4: { local: [0, 0.05, 0], off: [0, 0, -2.35], scale: 1.95, mScale: 1.3 }, // S5 金核在 Logo 正后方
  5: { local: [0, 0, 0], off: [0, 0, -2.5], scale: 1.06, mScale: 0.66 }, // S6 晶格环绕留腔
  6: { local: [0, 0, 0], off: [0, 0, -2.4], scale: 0.8, mScale: 0.52 },
  7: { local: [0, 0, 0], off: [0, -1.16, -2.3], scale: 0.72, mScale: 0.46 }, // S8 圆盘正下方底座
  8: { local: [0, 0, 0], off: [0, 0, -2.2], scale: 1.28, mScale: 0.82 }, // S9 花瓣环心对准 Logo
  9: { local: [0, 0, 0], off: [0, 0, -2.6], scale: 0.86, mScale: 0.52 }, // S10 螺旋中轴对准 Logo 核心
  10: { local: [0, 0, 0], off: [0, 0, -2.35], scale: 0.86, mScale: 0.52 }, // S11 磁极左右对称
  11: { local: [0, -0.36, -0.2], off: [0, 0, -2.3], scale: 1.1, mScale: 0.68 }, // S12 吸积环心对准 Logo
  12: { local: [0, 0, 0], off: [0, -0.2, -2.45], scale: 0.88, mScale: 0.6 }, // S13 莫比乌斯扭转环带环绕 Logo
  13: { local: [0, 0, 0], off: [0, 0.1, -2.3], scale: 0.92, mScale: 0.64 }, // S14 超环面流线空笼留腔
  14: { local: [0, 0.6, 0], off: [0.32, -1.55, -2.5], scale: 0.62, mScale: 0.44 }, // S15 棱镜塔右下后承托
  15: { local: [0, 0, 0], off: [0, 0.05, -2.55], scale: 0.72, mScale: 0.52 }, // S16 分形球簇在 Logo 后方
  16: { local: [0, 0, 0], off: [0, -1.2, -2.5], scale: 0.9, mScale: 0.62 }, // S17 涟漪盘在 Logo 下方铺开
  17: { local: [0, 0, 0], off: [0, 0.22, -2.2], scale: 0.86, mScale: 0.64 }, // S18 多层转环绕 Logo 互转
};

/**
 * 随机世界舞台：外层 wrapper 隔离各母题内部自转/浮动，FOCUS 以 Logo 3D 中心（heroCenter）为唯一对中锚点。
 */
export class WorldStage {
  readonly group = new THREE.Group();
  readonly field = new FieldParticles();
  readonly logo = new LogoField();
  readonly heroCenter = new THREE.Vector3(0, 0.12, 1.05);
  private modeB: ModeB;
  private scenes: (MotifScene | null)[] = new Array(MOTIF_COUNT).fill(null);
  private wrappers: (THREE.Group | null)[] = new Array(MOTIF_COUNT).fill(null);
  private localBoxes: (THREE.Box3 | null)[] = new Array(MOTIF_COUNT).fill(null);
  private galleryScales = new Array<number>(MOTIF_COUNT).fill(0);
  private gallerySamples = new Float32Array(MAX_GALLERY_SAMPLES * 3);
  private gallerySampleCount = 0;
  private galleryTestHidden = false;
  private galleryTestTilt: [number, number, number] | null = null;
  private galleryRectCss = { left: 0, top: 0, right: 0, bottom: 0 };
  private heroRectCss = { left: 0, top: 0, right: 0, bottom: 0 };
  private active = -1;
  private motif = SIGNATURE_WORLD.motif;
  private paletteIdx = 0;
  private skinIdx = 0;
  private fieldIdx = 0;
  private camIdx = 0;
  private reveal = 1;
  private revealStart = -1;
  private revealDur = 0.9;
  private dim = 1;
  private camPosOut = new THREE.Vector3();
  private camLookOut = new THREE.Vector3();
  private logoAnchor = new THREE.Vector3(0, 0.12, 1.05);
  private logoOpacity = 1;
  private galleryAnchorWorld = new THREE.Vector3();
  private galleryAnchorValid = false;
  private view2d = false;
  private lastCam: THREE.PerspectiveCamera | null = null;

  constructor(modeB: ModeB) {
    this.modeB = modeB;
    this.group.add(this.field.points);
    // prettier-ignore
    this.field.points.onBeforeRender = (renderer) => { hookRenderer = renderer; };
    this.group.add(this.logo.group);
    this.logo.group.renderOrder = 50;
    const win = window as unknown as {
      __galleryTestModelVisible?: (v: boolean) => void;
      __galleryTestTilt?: (rx: number, ry: number, rz: number) => void;
      __galleryTestPureBackground?: (v: boolean) => void;
    };
    win.__galleryTestModelVisible = (v: boolean) => {
      this.galleryTestHidden = !v;
      const w = this.active >= 0 ? this.wrappers[this.active] : null;
      if (w) w.visible = !this.galleryTestHidden && this.reveal > 0.002 && !this.view2d;
    };
    win.__galleryTestTilt = (rx, ry, rz) => {
      this.galleryTestTilt = rx === 999 ? null : [rx, ry, rz];
    };
    win.__galleryTestPureBackground = (v: boolean) =>
      setGalleryPureBg(v, (this.group.parent as THREE.Scene | null) ?? null);
  }

  /** 当前画廊实体采样点的 CSS 像素投影（探针与验收复用） */
  private projectGalleryCss(camera: THREE.PerspectiveCamera): Float32Array {
    const scene = this.active >= 0 ? this.scenes[this.active] : null;
    const out = new Float32Array(this.gallerySampleCount * 2);
    if (!scene) return out;
    const e = combinedProjection(scene.group.matrixWorld, camera);
    const W = window.innerWidth;
    const H = window.innerHeight;
    for (let i = 0; i < this.gallerySampleCount; i += 1) {
      const x = this.gallerySamples[i * 3];
      const y = this.gallerySamples[i * 3 + 1];
      const z = this.gallerySamples[i * 3 + 2];
      const cx = e[0] * x + e[4] * y + e[8] * z + e[12];
      const cy = e[1] * x + e[5] * y + e[9] * z + e[13];
      const cw = e[3] * x + e[7] * y + e[11] * z + e[15] || 1;
      out[i * 2] = ((cx / cw) * 0.5 + 0.5) * W;
      out[i * 2 + 1] = ((-cy / cw) * 0.5 + 0.5) * H;
    }
    return out;
  }

  get currentMotif() {
    return this.motif;
  }

  setView2d(v: boolean) {
    this.view2d = v;
  }

  private ensure(idx: number): MotifScene {
    const existing = this.scenes[idx];
    if (existing) return existing;
    let scene: MotifScene;
    switch (idx) {
      case 0:
        scene = createS01();
        break;
      case 1:
        scene = createS02();
        break;
      case 2:
        scene = createS03();
        break;
      case 3:
        scene = createS04(this.modeB);
        break;
      case 4:
        scene = createS05();
        break;
      case 5:
        scene = createS06();
        break;
      case 6:
        scene = createS07();
        break;
      case 7:
        scene = createS08();
        break;
      case 8:
        scene = createS09();
        break;
      case 9:
        scene = createS10();
        break;
      case 10:
        scene = createS11();
        break;
      case 11:
        scene = createS12();
        break;
      case 12:
        scene = createS13();
        break;
      case 13:
        scene = createS14();
        break;
      case 14:
        scene = createS15();
        break;
      case 15:
        scene = createS16();
        break;
      case 16:
        scene = createS17();
        break;
      case 17:
        scene = createS18();
        break;
      default:
        scene = createS12();
        break;
    }
    const wrapper = new THREE.Group();
    wrapper.visible = false;
    scene.group.visible = false;
    scene.group.updateMatrixWorld(true);
    this.localBoxes[idx] = computeVisibleLocalBox(scene.group);
    wrapper.add(scene.group);
    this.group.add(wrapper);
    this.wrappers[idx] = wrapper;
    this.scenes[idx] = scene;
    return scene;
  }

  private applyConfig(scene: MotifScene, instant: boolean) {
    const palette = PALETTES[this.paletteIdx % PALETTES.length];
    const skin = SKINS[this.skinIdx % SKINS.length];
    scene.setPalette(palette, skin);
    this.field.setField(this.fieldIdx % FIELD_COUNT, palette, instant, 0.5);
  }

  setWorld(config: WorldConfig, opts: { instant?: boolean; duration?: number } = {}) {
    const instant = Boolean(opts.instant);
    const prevMotif = this.motif;
    const motifChanged = prevMotif !== config.motif || this.active < 0;
    this.motif = config.motif % MOTIFS.length;
    this.paletteIdx = config.palette % PALETTES.length;
    this.skinIdx = config.skin % SKINS.length;
    this.fieldIdx = config.field % FIELD_COUNT;
    this.camIdx = config.camera % CAMERA_COUNT;
    const scene = this.ensure(this.motif);
    this.applyConfig(scene, instant);
    if (motifChanged) {
      if (this.active >= 0 && this.active !== this.motif) {
        const old = this.scenes[this.active];
        const oldW = this.wrappers[this.active];
        if (old) old.group.visible = false;
        if (oldW) oldW.visible = false;
      }
      this.active = this.motif;
      this.galleryTestHidden = false;
      this.revealDur = (opts.duration ?? 900) / 1000;
      this.reveal = instant ? 1 : 0;
      this.revealStart = instant ? -1 : performance.now();
      scene.setReveal(this.reveal);
    }
    this.logoAnchor.set(0, 0.12, 1.05);
  }

  setLogo(data: LogoData | null, instant = false) {
    if (data) this.logo.setLogo(data, instant);
    else this.logo.reset();
  }

  private placeWrapper(
    scene: MotifScene,
    mode: SpatialMode,
    mobile: boolean,
    hero: THREE.Vector3,
    ease: number,
    camera: THREE.PerspectiveCamera,
  ) {
    const idx = scene.idx;
    const w = this.wrappers[idx];
    if (!w) return;
    if (mode === "HERO") {
      // 首页雕塑按真实 3D 包围盒投影自适应放入右半净空区，彻底避开左下 RESOURCE .HUB 大标题
      w.rotation.set(0, 0, 0);
      if (!this.localBoxes[idx]) {
        const wp = w.position.clone();
        const ws = w.scale.clone();
        w.position.set(0, 0, 0);
        w.scale.set(1, 1, 1);
        w.updateMatrixWorld(true);
        scene.group.updateMatrixWorld(true);
        this.localBoxes[idx] = computeVisibleLocalBox(scene.group);
        w.position.copy(wp);
        w.scale.copy(ws);
      }
      const box = this.localBoxes[idx];
      w.scale.setScalar(mobile ? 0.45 : 0.68);
      w.position.set(mobile ? 0.1 : 1.7, mobile ? 0.85 : 0.2, mobile ? -1.5 : -0.9);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const tx0 = W * (mobile ? 0.14 : 0.52);
      const tx1 = W * (mobile ? 0.88 : 0.93);
      const ty0 = H * (mobile ? 0.11 : 0.16);
      const ty1 = H * (mobile ? 0.45 : 0.72);
      const measure = () => {
        w.updateMatrixWorld(true);
        scene.group.updateMatrixWorld(true);
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const cx of [box.min.x, box.max.x]) {
          for (const cy of [box.min.y, box.max.y]) {
            for (const cz of [box.min.z, box.max.z]) {
              const v = new THREE.Vector3(cx, cy, cz)
                .applyMatrix4(scene.group.matrixWorld)
                .project(camera);
              const px = (v.x * 0.5 + 0.5) * W;
              const py = (-v.y * 0.5 + 0.5) * H;
              minX = Math.min(minX, px);
              maxX = Math.max(maxX, px);
              minY = Math.min(minY, py);
              maxY = Math.max(maxY, py);
            }
          }
        }
        return { left: minX, top: minY, right: maxX, bottom: maxY };
      };
      for (let pass = 0; pass < 4; pass++) {
        const r = measure();
        const k = Math.min(
          1,
          (tx1 - tx0) / Math.max(1, r.right - r.left),
          (ty1 - ty0) / Math.max(1, r.bottom - r.top),
        );
        if (k < 0.998) w.scale.multiplyScalar(k);
        const r2 = measure();
        const cxPx = (r2.left + r2.right) / 2;
        const cyPx = (r2.top + r2.bottom) / 2;
        const wp = w.getWorldPosition(new THREE.Vector3());
        const dist = Math.max(2, camera.position.distanceTo(wp));
        const worldPerPxY = (2 * Math.tan(((camera.fov || 42) * Math.PI) / 360) * dist) / H;
        const rightV = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const upV = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        w.position.addScaledVector(rightV, ((tx0 + tx1) / 2 - cxPx) * worldPerPxY);
        w.position.addScaledVector(upV, -((ty0 + ty1) / 2 - cyPx) * worldPerPxY);
      }
      const finalR = measure();
      this.heroRectCss = finalR;
    } else if (mode === "GALLERY") {
      // GALLERY：用当帧真实实体采样点屏幕投影迭代缩放与居中；仅外层 wrapper 加展示倾角，深度保持卡片之后
      const tilt = this.galleryTestTilt ?? GALLERY_TILT[idx] ?? [0, 0, 0];
      w.rotation.set(tilt[0], tilt[1], tilt[2]);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const tx0 = W * (mobile ? 0.03 : 0.04375);
      const tx1 = W * (mobile ? 0.97 : 0.95625);
      const ty0 = H * (mobile ? 0.12 : 0.07);
      const ty1 = H * (mobile ? 0.88 : 0.93);
      const zPlane = mobile ? -9.6 : -7.8;
      camera.updateMatrixWorld(true);
      const endDir = camera.getWorldDirection(new THREE.Vector3());
      const tDist = (zPlane - camera.position.z) / (endDir.z || -1);
      const targetCenter = camera.position.clone().addScaledVector(endDir, tDist);
      targetCenter.z = zPlane;
      let s = this.galleryScales[idx] > 0 ? this.galleryScales[idx] : mobile ? 0.9 : 1.5;
      w.scale.setScalar(s);
      w.position.copy(targetCenter);
      w.updateMatrixWorld(true);
      scene.group.updateMatrixWorld(true);
      this.gallerySampleCount = collectGalleryEntitySamples(scene.group, idx, this.gallerySamples);
      const samples = this.gallerySamples;
      const nSamples = this.gallerySampleCount;
      const groupRel = new THREE.Matrix4().copy(w.matrixWorld).invert();
      groupRel.multiply(scene.group.matrixWorld);
      const groupWorld = new THREE.Matrix4();
      const parentWorld = w.parent ? w.parent.matrixWorld : new THREE.Matrix4();
      const measure = () => {
        w.updateMatrix();
        w.matrixWorld.multiplyMatrices(parentWorld, w.matrix);
        groupWorld.multiplyMatrices(w.matrixWorld, groupRel);
        const e = combinedProjection(groupWorld, camera);
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (let i = 0; i < nSamples; i += 1) {
          const x = samples[i * 3],
            y = samples[i * 3 + 1],
            z = samples[i * 3 + 2];
          const cx = e[0] * x + e[4] * y + e[8] * z + e[12];
          const cy = e[1] * x + e[5] * y + e[9] * z + e[13];
          const cw = e[3] * x + e[7] * y + e[11] * z + e[15] || 1;
          const px = ((cx / cw) * 0.5 + 0.5) * W;
          const py = ((-cy / cw) * 0.5 + 0.5) * H;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
        return { left: minX, top: minY, right: maxX, bottom: maxY };
      };
      const rightV = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const upV = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const worldPerPxY =
        (2 *
          Math.tan(((camera.fov || 42) * Math.PI) / 360) *
          camera.position.distanceTo(targetCenter)) /
        Math.max(1, H);
      for (let pass = 0; pass < 4; pass += 1) {
        const r = measure();
        s *= Math.min(
          (tx1 - tx0) / Math.max(1, r.right - r.left),
          (ty1 - ty0) / Math.max(1, r.bottom - r.top),
        );
        w.scale.setScalar(s);
        const r2 = measure();
        w.position.addScaledVector(rightV, (W / 2 - (r2.left + r2.right) / 2) * worldPerPxY);
        w.position.addScaledVector(upV, -(H / 2 - (r2.top + r2.bottom) / 2) * worldPerPxY);
      }
      for (let iter = 0; iter < 3; iter += 1) {
        const rA = measure();
        const cxA = (rA.left + rA.right) / 2,
          cyA = (rA.top + rA.bottom) / 2;
        const basePos = w.position.clone();
        w.position.addScaledVector(rightV, 0.05);
        const rR = measure();
        w.position.copy(basePos).addScaledVector(upV, 0.05);
        const rU = measure();
        w.position.copy(basePos);
        const jxx = ((rR.left + rR.right) / 2 - cxA) / 0.05,
          jxy = ((rR.top + rR.bottom) / 2 - cyA) / 0.05;
        const jyx = ((rU.left + rU.right) / 2 - cxA) / 0.05,
          jyy = ((rU.top + rU.bottom) / 2 - cyA) / 0.05;
        const det = jxx * jyy - jxy * jyx;
        if (Math.abs(det) > 1e-6) {
          const ex = W / 2 - cxA,
            ey = H / 2 - cyA;
          w.position
            .addScaledVector(rightV, (jyy * ex - jxy * ey) / det)
            .addScaledVector(upV, (-jyx * ex + jxx * ey) / det);
        }
      }
      this.galleryScales[idx] = s;
      const finalR = measure();
      this.galleryRectCss = {
        left: +finalR.left.toFixed(2),
        top: +finalR.top.toFixed(2),
        right: +finalR.right.toFixed(2),
        bottom: +finalR.bottom.toFixed(2),
      };
      this.galleryAnchorWorld.copy(targetCenter);
      this.galleryAnchorValid = true;
    } else {
      this.galleryAnchorValid = false;
      const a = FOCUS_ALIGN[idx] ?? FOCUS_ALIGN[2];
      const s = (mobile ? a.mScale : a.scale) * (0.86 + 0.14 * ease);
      const dx = a.off[0] * (mobile ? 0.5 : 1);
      w.scale.setScalar(s);
      w.position.set(
        hero.x + dx - a.local[0] * s,
        hero.y + a.off[1] * (mobile ? 0.75 : 1) - a.local[1] * s,
        hero.z + a.off[2] - a.local[2] * s,
      );
      w.rotation.set(0, 0, 0);
      // S4 光学台在 FOCUS 固定置于 Logo 正下方净空屏幕框（避开左下标题/按钮行与 Logo 本体）
      const box = this.localBoxes[idx];
      if (idx === 3 && box) {
        const W = window.innerWidth;
        const H = window.innerHeight;
        const tx0 = W * (mobile ? 0.14 : 0.38);
        const tx1 = W * (mobile ? 0.86 : 0.62);
        const ty0 = H * (mobile ? 0.71 : 0.77);
        const ty1 = H * (mobile ? 0.85 : 0.935);
        for (let iter = 0; iter < 4; iter += 1) {
          w.updateMatrixWorld(true);
          scene.group.updateMatrixWorld(true);
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const cx of [box.min.x, box.max.x]) {
            for (const cy of [box.min.y, box.max.y]) {
              for (const cz of [box.min.z, box.max.z]) {
                const v = new THREE.Vector3(cx, cy, cz)
                  .applyMatrix4(scene.group.matrixWorld)
                  .project(camera);
                const px = (v.x * 0.5 + 0.5) * W;
                const py = (-v.y * 0.5 + 0.5) * H;
                minX = Math.min(minX, px);
                maxX = Math.max(maxX, px);
                minY = Math.min(minY, py);
                maxY = Math.max(maxY, py);
              }
            }
          }
          const sx = (tx1 - tx0) / Math.max(1, maxX - minX);
          const sy = (ty1 - ty0) / Math.max(1, maxY - minY);
          const k = Math.min(sx, sy);
          w.scale.multiplyScalar(k);
          w.updateMatrixWorld(true);
          scene.group.updateMatrixWorld(true);
          // 再次测中心投影并平移到目标框中心（沿相机 right/up 屏幕平面平移，不改变透视尺寸）
          const boxCenter = box
            .getCenter(new THREE.Vector3())
            .applyMatrix4(scene.group.matrixWorld);
          const cNdc = boxCenter.clone().project(camera);
          const rightV = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
          const upV = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
          const distC = camera.position.distanceTo(boxCenter);
          const projScalePx = (0.5 * H) / Math.tan((camera.fov * Math.PI) / 360);
          const worldPerPx = distC / projScalePx;
          const targetCx = (tx0 + tx1) / 2;
          const targetCy = (ty0 + ty1) / 2;
          const curCx = (cNdc.x * 0.5 + 0.5) * W;
          const curCy = (-cNdc.y * 0.5 + 0.5) * H;
          w.position.addScaledVector(rightV, (targetCx - curCx) * worldPerPx);
          w.position.addScaledVector(upV, -(targetCy - curCy) * worldPerPx);
        }
      } else if (box) {
        const rLocal =
          idx === 5 ? 2.55 : Math.max(0.5, box.getSize(new THREE.Vector3()).length() * 0.5);
        const radiusWorld = rLocal * s;
        camera.updateMatrixWorld(true);
        w.updateMatrixWorld(true);
        scene.group.updateMatrixWorld(true);
        const camInv = camera.matrixWorldInverse;
        const heroViewZ = hero.clone().applyMatrix4(camInv).z;
        const centerViewZ = scene.group
          .getWorldPosition(new THREE.Vector3())
          .applyMatrix4(camInv).z;
        const targetCenterZ = heroViewZ - radiusWorld - (mobile ? 0.45 : 0.3);
        if (centerViewZ + radiusWorld > heroViewZ - (mobile ? 0.45 : 0.3)) {
          const pushDist = centerViewZ - targetCenterZ;
          const forward = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld);
          w.position.addScaledVector(forward, pushDist);
          w.updateMatrixWorld(true);
        }
      }
    }
  }

  update(dt: number, frame: StageFrame): StageOut {
    const { mode, time, mobile } = frame;
    this.lastCam = frame.camera;
    this.logo.setCameraRef(frame.camera);
    const scene = this.active >= 0 ? this.scenes[this.active] : null;
    const targetDim =
      mode === "FOCUS" ? Math.min(1, Math.max(0.18, 1 - (frame.scrollNorm - 0.5) / 0.34)) : 1;
    this.dim += (targetDim - this.dim) * (1 - Math.exp(-dt * 5));
    const dim = this.dim;

    for (let i = 0; i < this.scenes.length; i += 1) {
      const s = this.scenes[i];
      const w = this.wrappers[i];
      if (!s || !w) continue;
      const on = i === this.active;
      const testHide = mode === "GALLERY" && this.galleryTestHidden && i === this.active;
      const vis = on && this.reveal > 0.002 && !this.view2d && !testHide;
      w.visible = vis;
      s.group.visible = vis;
    }

    // FOCUS Logo 唯一中心：桌面固定世界点 heroCenter（相机 lookAt 对准它即投影在屏幕中心 50%,50%），手机居中偏上避开底部文案
    if (mobile) this.heroCenter.set(0, 0.62, 1.05);
    else this.heroCenter.set(0, 0.12, 1.05);

    if (scene) {
      const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, this.reveal)), 3);
      if (mode !== "GALLERY")
        this.placeWrapper(scene, mode, mobile, this.heroCenter, ease, frame.camera);
      if (mode === "FOCUS") {
        const g = scene.group;
        const shift = Math.max(0, 1 - dim) * (frame.scrollNorm > 0.52 ? 1 : 0);
        const w = this.wrappers[scene.idx];
        if (w) {
          w.position.x += shift * 1.9;
          w.position.y -= shift * 0.72;
          w.scale.multiplyScalar(0.52 + 0.48 * dim);
        }
        if (scene.idx === 3) this.modeB.setFade(dim);
        void g;
      }
      const ctx: SceneCtx = {
        pointerNorm: frame.pointerNorm,
        pointerStage: frame.pointerStage,
        pointerVel: frame.pointerVel,
        camera: frame.camera,
        hover: mode === "FOCUS" ? dim : 0.6,
        mobile,
      };
      if (this.reveal < 1) {
        if (this.revealStart > 0) this.reveal = Math.min(1, this.reveal + dt / this.revealDur);
        else this.reveal = 1;
        scene.setReveal(this.reveal);
      }
      scene.update(time, dt, ctx);
      // GALLERY 在 scene.update 之后摆放，确保按当帧最新内部旋转/位移矩阵测量局部包围盒，居中零残差
      if (mode === "GALLERY")
        this.placeWrapper(scene, mode, mobile, this.heroCenter, ease, frame.camera);

      const chapterShift =
        mode === "FOCUS" ? Math.max(0, 1 - dim) * (frame.scrollNorm > 0.52 ? 1 : 0) : 0;
      const lx = mobile ? 0 : chapterShift * 1.55;
      const ly = mobile ? 0 : chapterShift * -0.35;
      this.logo.group.position.set(
        this.heroCenter.x + lx,
        this.heroCenter.y + ly,
        this.heroCenter.z,
      );
      this.logoAnchor.copy(this.logo.group.position);
      this.logoOpacity = mode === "FOCUS" ? (mobile ? dim : 0.6 + 0.4 * dim) : 0;
    }

    this.field.setVisible(!this.view2d);
    this.field.points.scale.setScalar(mode === "FOCUS" ? 0.62 : 1);
    this.field.points.position.set(0, mode === "FOCUS" ? 0.05 : 0, mode === "FOCUS" ? -2.3 : -0.2);
    const fieldOpacity = mode === "FOCUS" ? 0.1 + 0.06 * dim : mode === "GALLERY" ? 0.24 : 0.28;
    this.field.update(time, dt, this.projScale, fieldOpacity / 0.5);

    const targetLogoCss = mobile
      ? Math.min(window.innerWidth * 0.68, 280)
      : 412 * (0.78 + 0.22 * dim);
    const pal = PALETTES[this.paletteIdx % PALETTES.length];
    const keyHex = parseInt(pal.keyLight.replace("#", ""), 16);
    const keyLum =
      0.2126 * ((keyHex >> 16) & 255) + 0.7152 * ((keyHex >> 8) & 255) + 0.0722 * (keyHex & 255);
    const brightBackdrop =
      this.motif === 9 ||
      this.motif === 4 ||
      this.motif === 11 ||
      this.motif === 0 ||
      isLightPalette(pal) ||
      keyLum > 185;
    this.logo.update(
      time,
      dt,
      this.projScale,
      mode === "FOCUS" && !this.view2d,
      this.logoOpacity,
      targetLogoCss,
      brightBackdrop,
    );

    const k = mode === "HERO" ? 1 : mode === "GALLERY" ? 0.5 : 0.42 * (0.35 + 0.65 * dim);
    const lang = this.cameraLanguage(time, frame.pointerNorm, (mobile ? 0.45 : 1) * k);
    this.camPosOut.copy(lang.pos);
    // FOCUS lookAt 严格对准 heroCenter（Logo 3D 坐标即唯一中心，偏移为 0），Logo 屏幕投影稳在 50%,50%
    this.camLookOut.copy(mode === "FOCUS" ? ZERO : lang.look);
    return { dim, camPos: this.camPosOut, camLook: this.camLookOut, activeMotif: this.motif };
  }

  /** GALLERY 放大居中模型锚点投影探针（供验收核对水平/垂直居中与缩放） */
  galleryModelProbe(camera: THREE.PerspectiveCamera) {
    const w = this.active >= 0 ? this.wrappers[this.active] : null;
    if (!w || !this.galleryAnchorValid) return null;
    const v = this.galleryAnchorWorld.clone().project(camera);
    // 三张主前景卡片 DOM 槽位（slot 2/3/4）与实体投影采样点的卡片外露出占比
    const rects: { left: number; right: number; top: number; bottom: number }[] = [];
    document.querySelectorAll("a[data-spatial-hit-card]").forEach((el) => {
      const slot = el.getAttribute("data-slot-index");
      if (slot !== "2" && slot !== "3" && slot !== "4") return;
      const r = (el as HTMLElement).getBoundingClientRect();
      if (r.width > 20 && r.height > 20)
        rects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    });
    let outside = 0,
      above = 0,
      below = 0;
    if (rects.length && this.gallerySampleCount) {
      const minTop = Math.min(...rects.map((r) => r.top));
      const maxBottom = Math.max(...rects.map((r) => r.bottom));
      const pts = this.projectGalleryCss(camera);
      for (let i = 0; i < this.gallerySampleCount; i += 1) {
        const px = pts[i * 2],
          py = pts[i * 2 + 1];
        const inCard = rects.some(
          (r) => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom,
        );
        if (!inCard) outside += 1;
        if (py < minTop) above += 1;
        if (py > maxBottom) below += 1;
      }
    }
    const nS = Math.max(1, this.gallerySampleCount);
    return {
      motif: this.motif,
      scale: +w.scale.x.toFixed(4),
      position: w.position.toArray().map((n) => +n.toFixed(4)),
      visible: w.visible && w.scale.x > 0,
      reveal: +this.reveal.toFixed(4),
      rect: {
        ...this.galleryRectCss,
        width: +(this.galleryRectCss.right - this.galleryRectCss.left).toFixed(2),
        height: +(this.galleryRectCss.bottom - this.galleryRectCss.top).toFixed(2),
        cx: +((this.galleryRectCss.left + this.galleryRectCss.right) / 2).toFixed(2),
        cy: +((this.galleryRectCss.top + this.galleryRectCss.bottom) / 2).toFixed(2),
      },
      sampleCount: this.gallerySampleCount,
      outsideCardRatio: +(outside / nS).toFixed(4),
      aboveCardRatio: +(above / nS).toFixed(4),
      belowCardRatio: +(below / nS).toFixed(4),
      anchorScreenCss: {
        x: +((v.x * 0.5 + 0.5) * window.innerWidth).toFixed(2),
        y: +((-v.y * 0.5 + 0.5) * window.innerHeight).toFixed(2),
      },
      viewport: { w: window.innerWidth, h: window.innerHeight },
    };
  }

  /** 首页雕塑屏幕投影圆（CSS 像素），供标题无重叠验收读取 */
  heroDeviceCircle(camera: THREE.PerspectiveCamera): {
    cx: number;
    cy: number;
    r: number;
    rect: { left: number; top: number; right: number; bottom: number };
  } | null {
    const w = this.active >= 0 ? this.wrappers[this.active] : null;
    if (!w || this.view2d) return null;
    const p = new THREE.Vector3();
    w.getWorldPosition(p);
    const v = p.clone().project(camera);
    const edge = p
      .clone()
      .add(new THREE.Vector3(1.5 * w.scale.x, 0, 0))
      .project(camera);
    const cx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const cy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const ex = (edge.x * 0.5 + 0.5) * window.innerWidth;
    return {
      cx,
      cy,
      r: Math.abs(ex - cx),
      rect: {
        left: +this.heroRectCss.left.toFixed(1),
        top: +this.heroRectCss.top.toFixed(1),
        right: +this.heroRectCss.right.toFixed(1),
        bottom: +this.heroRectCss.bottom.toFixed(1),
      },
    };
  }

  logoPixelWidth(): number {
    return this.lastCam ? this.logo.pixelWidthCss(this.lastCam) : 0;
  }

  private projScale = 1200;
  setProjScale(v: number) {
    this.projScale = v;
    this.field.material.uniforms.uProjScale.value = v;
  }

  private cameraLanguage(time: number, p: THREE.Vector2, k: number) {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    const px = p.x * 0.14;
    const py = p.y * 0.1;
    switch (this.camIdx) {
      case 0:
        pos.set(
          Math.sin(time * 0.15) * 0.62 + px,
          0.14 + Math.sin(time * 0.11) * 0.2 + py,
          Math.cos(time * 0.13) * 0.22,
        );
        look.set(0, 0.06, 0);
        break;
      case 1:
        pos.set(
          Math.sin(time * 0.12) * 0.32 + px,
          0.1 + Math.cos(time * 0.09) * 0.14 + py,
          -0.62 + Math.sin(time * 0.2) * 0.16,
        );
        look.set(0.06 + p.x * 0.05, 0.06, 0);
        break;
      case 2:
        pos.set(
          -0.2 + Math.sin(time * 0.1) * 0.34 + px,
          -0.66 + Math.sin(time * 0.13) * 0.06 + py,
          -0.2,
        );
        look.set(0, 0.5, 0);
        break;
      case 3:
        pos.set(Math.sin(time * 0.14) * 0.95 + px, 0.22 + py, -0.4 + Math.sin(time * 0.18) * 0.28);
        look.set(0, 0.1, -0.3);
        break;
      default:
        pos.set(
          0.2 + Math.sin(time * 0.1) * 0.4 + px,
          0.24 + py,
          1.25 - Math.sin(time * 0.08) * 0.28,
        );
        look.set(0, 0.08, 0);
        break;
    }
    pos.multiplyScalar(k);
    look.multiplyScalar(k);
    return { pos, look };
  }

  logoMix() {
    return this.logo.getMix();
  }

  dispose() {
    for (const s of this.scenes) {
      if (!s) continue;
      if (s.idx !== 3) s.dispose();
      else s.group.clear();
    }
    this.field.dispose();
    this.logo.dispose();
  }
}

export { ZERO };
