import * as THREE from "three";

import { CardArtLibrary } from "./atlas";
import { loadSpatialEnvironment } from "./env";
import { accentForCategory, buildParticlePreset, clamp } from "./particles";
import { SpatialPost } from "./postprocessing";
import { probeGpu, probeLogoScreen } from "./spatialProbes";
import { createModeB, type ModeB } from "./world/s04OpticalSlab";
import {
  COPY_FRAG,
  FLOOR_GLOW_FRAG,
  FULLSCREEN_VERT,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  SMOKE_FRAG,
  WORLD_QUAD_VERT,
} from "./shaders";
import { MetalStreaks } from "./streaks";
import { WorldStage } from "./world/WorldStage";
import type { LogoData } from "./world/LogoField";
import { PALETTES } from "./world/palettes";
import { SIGNATURE_WORLD, type WorldConfig } from "./world/WorldMixer";
import { resolveShaderBgStyle } from "./world/BackgroundStyles";
import {
  CARD_COUNT,
  CARD_H,
  CARD_W,
  bindSlots,
  computeCardPose,
  normalizeStepTarget,
  projectCardRect,
  type BoundSlot,
} from "./world/CardRing";
import { StageInputController } from "./world/StageInputController";
import { FlightCard } from "./world/FlightCard";
import {
  computeBloom,
  createCardDetailTextures,
  makeGlassCardMaterial,
} from "./world/glassCardMaterial";
import type { CardScreenRect, FocusVisualMode, SpatialMode, SpatialState } from "./types";

type EngineCallbacks = {
  onCardRects: (rects: CardScreenRect[]) => void;
  onFrame?: (fps: number) => void;
};

/**
 * 常驻 WebGL 世界：HERO / GALLERY / FOCUS 三态共享一份渲染器与画布。
 * 卡环绑定/姿态在 CardRing.ts，指针微交互在 CardInteractions.ts（由 StageInputController 驱动），
 * 输入监听在 StageInputController.ts，背景参数在 BackgroundStyles.ts。
 */
export class SpatialEngine {
  private canvas: HTMLCanvasElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private backScene = new THREE.Scene();
  private glassScene = new THREE.Scene();
  private copyScene = new THREE.Scene();

  private bgTarget: THREE.WebGLRenderTarget;
  private compTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private snapshotTarget: THREE.WebGLRenderTarget;
  private compIndex = 0;
  private post: SpatialPost;

  private smokeMat: THREE.ShaderMaterial;
  private copyMat: THREE.ShaderMaterial;
  private atlas: CardArtLibrary;
  private cardNormTex: THREE.Texture;
  private cardRoughTex: THREE.Texture;
  private particleOpacity = 0.8;

  private modeB: ModeB;
  private stage: WorldStage;
  private worldConfig: WorldConfig = SIGNATURE_WORLD;
  private pointerStage = new THREE.Vector3(0, 0, -0.35);
  private stageDesiredPos = new THREE.Vector3(0, 0.15, 4.4);
  private stageDesiredLook = new THREE.Vector3(0, 0, 0);
  private streaks: MetalStreaks;
  private ambientPoints: THREE.Points;
  private ambientMat: THREE.ShaderMaterial;
  private floorMat: THREE.ShaderMaterial;
  private flightCard: FlightCard;
  private cards: BoundSlot[] = [];
  private input: StageInputController;
  private ringSwaps = 0;
  private drawerShift = 0;

  private state: SpatialState = {
    mode: "HERO",
    cards: [],
    focus: null,
    activeCardId: null,
    view2d: false,
    drawerOpen: false,
    reducedMotion: false,
    paused: false,
  };
  private mode: SpatialMode = "HERO";
  private focusMode: FocusVisualMode = "A";
  private accent = new THREE.Color("#c84ba6");
  private accentTarget = new THREE.Color("#c84ba6");
  private accentMix = 0;
  private prevPointerWorld = new THREE.Vector2(0, 0);
  private pointerVel = new THREE.Vector2(0, 0);
  private ringOffset = 0;
  private ringTarget = 0;
  private transitionStart = -1;
  private transitionDuration = 780;
  private transitionKind = 0;
  private logoCount = 0;
  private logoDominant = "";
  private logoIconKey = "";
  private maxAniso = 8;
  private bgStyle = 1;
  private presets = new Map<string, ReturnType<typeof buildParticlePreset>>();
  private lastPresetKey = "";
  private transitionCount = 0;
  private time = 0;
  private lastFrame = 0;
  private raf = 0;
  private disposed = false;
  private quality = 1;
  private mobile = false;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private projScale = 1200;
  private pixelW = 1440;
  private pixelH = 900;
  private camPos = new THREE.Vector3(0, 0.15, 4.4);
  private camLook = new THREE.Vector3(0, 0, 0);
  private desiredCamPos = new THREE.Vector3(0, 0.15, 4.4);
  private desiredCamLook = new THREE.Vector3(0, 0, 0);

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setClearColor(0x050608, 1);
    this.maxAniso = Math.min(16, this.renderer.capabilities.getMaxAnisotropy() || 8);

    (window as unknown as { __spatialInfo?: () => unknown }).__spatialInfo = () => ({
      memory: { ...this.renderer.info.memory },
      programs: this.renderer.info.programs?.length ?? 0,
      render: {
        calls: this.renderer.info.render.calls,
        points: this.renderer.info.render.points,
        triangles: this.renderer.info.render.triangles,
      },
      world: this.worldConfig,
      transitionActive: this.transitionStart > 0,
      transitionKind: this.transitionKind,
      logoMix: this.stage.logoMix(),
      logoCount: this.logoCount,
      logoDominant: this.logoDominant,
      logoIconKey: this.logoIconKey,
      logoPixelWidth: +this.stage.logoPixelWidth().toFixed(2),
      logoBackdropAlpha: this.stage.logo.getBackdropAlpha(),
      shaderBgStyle: resolveShaderBgStyle(this.mode, this.worldConfig.motif, this.worldConfig.bg),
      logoScreen: probeLogoScreen(this.stage.logo.group, this.camera, this.renderer),
      dpr: this.renderer.getPixelRatio(),
      drawingBuffer: [this.renderer.domElement.width, this.renderer.domElement.height],
      bgTargetSize: { w: this.bgTarget.width, h: this.bgTarget.height },
      quality: this.quality,
      bg: this.worldConfig.bg,
      cardAnisotropy: this.atlas.getAnisotropy(),
      ringOffset: +this.ringOffset.toFixed(4),
      ringTarget: this.ringTarget,
      ringTotal: this.state.cards.length,
      ringIndex:
        this.state.cards.length > 0
          ? ((Math.round(this.ringTarget) % this.state.cards.length) + this.state.cards.length) %
            this.state.cards.length
          : 0,
      ringSwaps: this.ringSwaps,
      drawerOpen: this.state.drawerOpen,
      activeCard: this.state.activeCardId,
      modeName: this.mode,
      focusMode: this.focusMode,
      heroDevice: this.mode === "HERO" ? this.stage.heroDeviceCircle(this.camera) : null,
      galleryModel: this.mode === "GALLERY" ? this.stage.galleryModelProbe(this.camera) : null,
      logoAnchor: this.stage.heroCenter.toArray(),
      gpu: probeGpu(this.renderer),
    });

    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.copy(this.camPos);

    const rtBase: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      stencilBuffer: false,
      depthBuffer: true,
      samples: 4,
    };
    this.bgTarget = new THREE.WebGLRenderTarget(w, h, rtBase);
    this.compTargets = [
      new THREE.WebGLRenderTarget(w, h, { ...rtBase, depthBuffer: false }),
      new THREE.WebGLRenderTarget(w, h, { ...rtBase, depthBuffer: false }),
    ];
    this.snapshotTarget = new THREE.WebGLRenderTarget(w, h, {
      ...rtBase,
      depthBuffer: false,
      samples: 4,
    });

    this.atlas = new CardArtLibrary();
    this.atlas.setAnisotropy(this.maxAniso);
    const detail = createCardDetailTextures(this.maxAniso);
    this.cardNormTex = detail.normTex;
    this.cardRoughTex = detail.roughTex;

    this.smokeMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: SMOKE_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uMode: { value: 0 },
        uFocusSub: { value: 0 },
        uAccent: { value: this.accent.clone() },
        uAccentMix: { value: 0 },
        uIntensity: { value: 1 },
        uScroll: { value: 0 },
        uBgStyle: { value: 1 },
        uBgA: { value: new THREE.Color(PALETTES[0].keyLight) },
        uBgB: { value: new THREE.Color(PALETTES[0].fillLight) },
        uBgC: { value: new THREE.Color(PALETTES[0].accent) },
      },
    });
    const smokeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.smokeMat);
    smokeQuad.frustumCulled = false;
    smokeQuad.renderOrder = -100;
    this.backScene.add(smokeQuad);

    this.modeB = createModeB();
    this.stage = new WorldStage(this.modeB);
    this.backScene.add(this.stage.group);
    this.streaks = new MetalStreaks();
    this.streaks.mesh.visible = false;

    this.ambientMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPointerWorld: { value: new THREE.Vector2(0, 0) },
        uRepel: { value: 0.6 },
        uProjScale: { value: 1200 },
        uMode: { value: 0 },
        uScroll: { value: 0 },
        uSpin: { value: 1 },
        uOpacity: { value: 0.9 },
        uMaxPoint: { value: 20 },
      },
    });
    this.ambientPoints = new THREE.Points(new THREE.BufferGeometry(), this.ambientMat);
    this.ambientPoints.frustumCulled = false;
    this.backScene.add(this.ambientPoints);

    this.floorMat = new THREE.ShaderMaterial({
      vertexShader: WORLD_QUAD_VERT,
      fragmentShader: FLOOR_GLOW_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
    });
    this.floorMat.uniforms.uTime.value = 0;

    this.flightCard = new FlightCard(this.bgTarget.texture, this.cardNormTex, this.cardRoughTex);
    this.glassScene.add(this.flightCard.mesh);

    for (let i = 0; i < CARD_COUNT; i += 1) {
      const mat = makeGlassCardMaterial(
        {
          artMix: 0.9,
          dispersion: 1.1,
          radius: 0.06,
          rimStrength: 0.22,
          sculpture: 0,
          tint: new THREE.Color("#e6d6b8"),
        },
        this.bgTarget.texture,
        this.atlas.firstTexture(),
        this.cardNormTex,
        this.cardRoughTex,
      );
      mat.uniforms.uCream.value = 1;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), mat);
      mesh.userData.index = i;
      mesh.userData.slot = i;
      this.cards.push({ mesh, mat, boundIdx: null, boundSource: null });
      this.glassScene.add(mesh);
    }

    this.input = new StageInputController({
      camera: this.camera,
      isGallery3d: () => this.mode === "GALLERY" && !this.state.view2d,
      getCardMeshes: () => this.cards.map((c) => c.mesh),
      onStep: (dir) => this.step(dir),
      onResize: () => this.resize(),
    });

    (window as unknown as { __cardInteractionProbe?: () => unknown }).__cardInteractionProbe = () =>
      this.input.interactions.getProbe(this.cards.map((c) => c.mesh));
    (window as unknown as { __ringSlotsProbe?: () => unknown }).__ringSlotsProbe = () =>
      this.cards.map((c, i) => ({
        slot: i,
        boundIdx: c.boundIdx,
        itemId: (c.mesh.userData.item as { id?: string } | undefined)?.id ?? null,
        visible: c.mesh.visible,
        uHover: +c.mat.uniforms.uHover.value.toFixed(3),
        uActive: +c.mat.uniforms.uActive.value.toFixed(3),
      }));

    this.copyMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COPY_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: { uMap: { value: this.bgTarget.texture }, uGain: { value: 1 } },
    });
    const copyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copyMat);
    copyQuad.frustumCulled = false;
    this.copyScene.add(copyQuad);

    this.post = new SpatialPost(this.renderer, w, h);

    this.applyMode("HERO", "A", true);
    this.resize();
    this.input.attach();
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.tick);

    this.stage.setWorld(this.worldConfig, { instant: true });
    this.stage.setProjScale(this.projScale);

    void loadSpatialEnvironment(this.renderer).then((env) => {
      if (this.disposed || !env) return;
      this.backScene.environment = env.studio;
      this.modeB.applyEnv(env.studio, env.blue);
    });
  }

  private rebuildParticles(mode: SpatialMode, focusMode: FocusVisualMode) {
    const key = `${mode}:${focusMode}`;
    if (key === this.lastPresetKey) return;
    let preset = this.presets.get(key);
    if (!preset) {
      preset = buildParticlePreset(mode, focusMode);
      this.presets.set(key, preset);
    }
    this.lastPresetKey = key;
    this.ambientPoints.geometry = preset.ambient;
    this.ambientMat.uniforms.uRepel.value = preset.repel;
    this.ambientMat.uniforms.uSpin.value = preset.spin;
    this.ambientMat.uniforms.uMaxPoint.value = preset.maxPoint;
    this.particleOpacity = preset.opacity;
  }

  private syncVisibility() {
    const gallery = this.mode === "GALLERY";
    this.stage.setView2d(this.state.view2d);
    this.streaks.mesh.visible =
      this.mode === "FOCUS" && this.focusMode === "B" && this.worldConfig.motif === 3;
    for (const c of this.cards) c.mesh.visible = gallery && !this.state.view2d;
  }

  setWorld(config: WorldConfig, opts: { instant?: boolean; duration?: number } = {}) {
    const motifChanged = config.motif !== this.worldConfig.motif;
    this.worldConfig = config;
    this.bgStyle = resolveShaderBgStyle(this.mode, config.motif, config.bg);
    const palette = PALETTES[config.palette % PALETTES.length];
    const su = this.smokeMat.uniforms;
    su.uBgStyle.value = this.bgStyle;
    su.uBgA.value.set(palette.keyLight);
    su.uBgB.value.set(palette.fillLight);
    su.uBgC.value.set(palette.accent);
    this.stage.setWorld(config, opts);
    if (motifChanged) {
      this.syncVisibility();
      if (this.mode === "FOCUS") this.setCameraForMode();
    }
  }

  setLogo(data: LogoData | null, instant = false) {
    this.logoCount = data ? data.count : 0;
    this.logoDominant = data ? data.dominant.getHexString() : "";
    this.logoIconKey = data?.iconKey ?? "";
    this.stage.setLogo(data, instant);
  }

  private applyMode(mode: SpatialMode, focusMode: FocusVisualMode, instant = false) {
    const changed = this.mode !== mode || this.focusMode !== focusMode;
    this.mode = mode;
    this.focusMode = focusMode;
    this.bgStyle = resolveShaderBgStyle(mode, this.worldConfig.motif, this.worldConfig.bg);
    this.smokeMat.uniforms.uBgStyle.value = this.bgStyle;
    this.smokeMat.uniforms.uMode.value = mode === "HERO" ? 0 : mode === "GALLERY" ? 1 : 2;
    this.smokeMat.uniforms.uFocusSub.value = focusMode === "B" ? 1 : 0;
    this.ambientMat.uniforms.uMode.value = mode === "HERO" ? 0 : mode === "GALLERY" ? 1 : 2;
    this.syncVisibility();
    this.setCameraForMode();

    if (instant || this.state.reducedMotion) {
      this.camPos.copy(this.desiredCamPos);
      this.camLook.copy(this.desiredCamLook);
    }
    if (changed) {
      this.rebuildParticles(mode, focusMode);
      if (!instant && !this.state.reducedMotion) this.startTransition();
    }
  }

  private setCameraForMode() {
    const zBoost = this.mobile ? 1.15 : 0;
    if (this.mode === "HERO") {
      this.desiredCamPos.set(0, 0.15, 4.4 + zBoost);
      this.desiredCamLook.set(0, 0, 0);
      this.ambientMat.uniforms.uRepel.value = 0.5;
    } else if (this.mode === "GALLERY") {
      this.desiredCamPos.set(0, 0.12, 3.9 + zBoost);
      this.desiredCamLook.set(0, 0, -1.6);
      this.ambientMat.uniforms.uRepel.value = 0.9;
    } else if (this.worldConfig.motif === 3) {
      this.desiredCamPos.set(0, 0.32, 3.9 + zBoost);
      this.desiredCamLook.set(0, 0.12, 1.05);
      this.ambientMat.uniforms.uRepel.value = 0.7;
    } else {
      this.desiredCamPos.set(0, 0.1, 3.7 + zBoost);
      this.desiredCamLook.set(0, 0.12, 1.05);
      this.ambientMat.uniforms.uRepel.value = 0.55;
    }
  }

  private startTransition() {
    const cur = this.compTargets[this.compIndex];
    this.renderer.setRenderTarget(this.snapshotTarget);
    this.copyMat.uniforms.uMap.value = cur.texture;
    this.renderer.render(this.copyScene, this.quadCamera);
    this.renderer.setRenderTarget(null);
    this.transitionStart = performance.now();
    this.transitionKind = this.transitionCount % 3;
    this.transitionCount += 1;
  }

  setState(next: SpatialState) {
    const prev = this.state;
    this.state = next;
    if (
      next.mode !== prev.mode ||
      next.focus?.visualMode !== prev.focus?.visualMode ||
      next.focus?.id !== prev.focus?.id
    ) {
      this.applyMode(next.mode, next.focus?.visualMode ?? "A");
    }
    if (next.view2d !== prev.view2d || next.drawerOpen !== prev.drawerOpen) this.syncVisibility();
    if (next.reducedMotion !== prev.reducedMotion) this.quality = 1;
    if (next.cards !== prev.cards) {
      this.ringOffset = 0;
      this.ringTarget = 0;
      this.input.interactions.reset();
    }
    if (next.focus?.id && prev.focus?.id !== next.focus.id) {
      this.accentTarget.copy(accentForCategory(next.focus.categorySlug));
      this.accentMix = 0.4;
    }
  }

  setHoverCard(id: string | null) {
    const item = this.state.cards.find((c) => c.id === id);
    this.accentTarget.copy(
      item ? accentForCategory(item.categorySlug) : new THREE.Color("#b878e8"),
    );
    this.accentMix = item ? 1 : 0;
  }

  shouldSuppressCardClick(): boolean {
    return this.input.interactions.shouldSuppressClick();
  }

  step(direction: number) {
    this.ringTarget = normalizeStepTarget(this.state.cards.length, this.ringTarget, direction);
  }

  triggerFlight(screenRect?: DOMRect | null) {
    this.startTransition();
    const card =
      this.cards.find((c) => c.mesh.userData.item?.id === this.state.activeCardId) ?? this.cards[0];
    const art = card?.mat.uniforms.uArt.value as THREE.Texture | null;
    if (screenRect && art) this.flightCard.start(screenRect, art);
  }

  private resize = () => {
    if (this.disposed) return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.mobile = w < 768;
    this.setCameraForMode();
    this.syncVisibility();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // 与 WebGL drawingBuffer 像素尺寸严格 1:1
    const dbSize = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const pw = Math.max(1, Math.floor(dbSize.x));
    const ph = Math.max(1, Math.floor(dbSize.y));
    this.pixelW = pw;
    this.pixelH = ph;
    this.bgTarget.setSize(pw, ph);
    this.compTargets[0].setSize(pw, ph);
    this.compTargets[1].setSize(pw, ph);
    this.snapshotTarget.setSize(pw, ph);
    this.post.setSize(pw, ph);
    this.smokeMat.uniforms.uResolution.value.set(w, h);
    this.projScale = ph / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.ambientMat.uniforms.uProjScale.value = this.projScale;
    this.stage.setProjScale(this.projScale);
    this.streaks.updateUniforms(
      this.time,
      this.input.pointerWorld,
      this.pointerVel,
      this.projScale,
      new THREE.Vector2(pw, ph),
    );
    for (const c of this.cards) c.mat.uniforms.uResolution.value.set(pw, ph);
    this.flightCard.mat.uniforms.uResolution.value.set(pw, ph);
  };

  private updateCards(dt: number) {
    const damp = 1 - Math.exp(-dt * 6.0);
    this.ringOffset += (this.ringTarget - this.ringOffset) * damp;
    if (Math.abs(this.ringTarget - this.ringOffset) < 0.0004) this.ringOffset = this.ringTarget;
    const mobile = this.mobile;
    const drawerTarget = this.state.drawerOpen && !mobile ? 0.95 : 0;
    this.drawerShift += (drawerTarget - this.drawerShift) * (1 - Math.exp(-dt * 5));
    const galleryVisible = this.mode === "GALLERY" && !this.state.view2d;
    const mCard = mobile ? 0.55 : 0.88;
    const items = this.state.cards;
    this.ringSwaps += bindSlots(this.cards, items, this.ringOffset, (it) =>
      this.atlas.getCardTexture(it),
    );
    const inter = this.input.interactions.update(
      dt,
      this.cards.map((c) => c.mesh),
      galleryVisible,
    );
    const rects: CardScreenRect[] = [];
    const drawerW = Math.min(380, window.innerWidth * 0.92);
    const center = Math.round(this.ringOffset);
    const half = Math.floor(CARD_COUNT / 2);

    for (let i = 0; i < CARD_COUNT; i += 1) {
      const slot = this.cards[i];
      const item = slot.mesh.userData.item as (typeof items)[number] | undefined;
      const u = i - half + (center - this.ringOffset);
      const pose = computeCardPose(
        slot.boundIdx !== null ? u : 99,
        mobile,
        inter[i].hover,
        this.drawerShift,
      );
      const baseScale = mCard * (1.06 - pose.depth * 0.22);
      slot.mesh.scale.setScalar(
        baseScale * (1 + 0.08 * inter[i].hover) * (1 - 0.07 * inter[i].press),
      );
      slot.mesh.position.set(pose.x, pose.y, pose.z);
      slot.mesh.rotation.set(0, pose.rotY, pose.rotZ);
      slot.mat.uniforms.uDepth.value = pose.depth;
      slot.mat.uniforms.uOpacity.value = pose.opacity;
      slot.mesh.visible = galleryVisible && Boolean(item) && pose.visible;
      if (!slot.mesh.visible || !item) continue;
      slot.mesh.updateMatrixWorld();
      const r = projectCardRect(slot.mesh, this.camera, CARD_W, CARD_H);
      if (this.state.drawerOpen && r.x < drawerW + 2) {
        slot.mesh.visible = false;
        continue;
      }
      rects.push({
        id: item.id,
        slot: i,
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
        opacity: pose.opacity,
        z: pose.z,
        active: pose.active,
      });
    }
    this.callbacks.onCardRects(rects);
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden || this.state.paused) {
      this.lastFrame = now;
      return;
    }
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;
    if (dt <= 0) return;

    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.callbacks.onFrame?.(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (!this.state.reducedMotion) this.time += dt;
    const damp = 1 - Math.exp(-dt * 3.2);
    this.accent.lerp(this.accentTarget, 1 - Math.exp(-dt * 2.6));
    const pointerWorld = this.input.pointerWorld;
    const pointer = this.input.pointer;
    const rawVx = clamp((pointerWorld.x - this.prevPointerWorld.x) / dt, -9, 9);
    const rawVy = clamp((pointerWorld.y - this.prevPointerWorld.y) / dt, -9, 9);
    this.pointerVel.x += (rawVx - this.pointerVel.x) * (1 - Math.exp(-dt * 16));
    this.pointerVel.y += (rawVy - this.pointerVel.y) * (1 - Math.exp(-dt * 16));
    this.pointerVel.multiplyScalar(Math.exp(-dt * 1.4));
    this.prevPointerWorld.copy(pointerWorld);

    const scrollNorm = clamp(window.scrollY / Math.max(window.innerHeight, 1), 0, 2);
    this.smokeMat.uniforms.uTime.value = this.time;
    this.smokeMat.uniforms.uPointer.value.copy(pointer);
    this.smokeMat.uniforms.uAccent.value.copy(this.accent);
    this.smokeMat.uniforms.uAccentMix.value = this.accentMix;
    this.smokeMat.uniforms.uScroll.value = scrollNorm;
    this.ambientMat.uniforms.uTime.value = this.time;
    this.ambientMat.uniforms.uPointerWorld.value.copy(pointerWorld);
    this.ambientMat.uniforms.uScroll.value = scrollNorm;

    const kStage = (this.camPos.z + 0.35) / Math.max(this.camPos.z, 0.1);
    this.pointerStage.set(
      this.camPos.x + (pointerWorld.x - this.camPos.x) * kStage,
      this.camPos.y + (pointerWorld.y - this.camPos.y) * kStage,
      -0.35,
    );
    const so = this.stage.update(dt, {
      mode: this.mode,
      time: this.time,
      scrollNorm,
      pointerNorm: new THREE.Vector2(pointer.x * 2 - 1, pointer.y * 2 - 1),
      pointerStage: this.pointerStage,
      pointerVel: new THREE.Vector2(
        clamp(this.pointerVel.x * 0.25, -2, 2),
        clamp(this.pointerVel.y * 0.25, -2, 2),
      ),
      camera: this.camera,
      mobile: this.mobile,
    });
    const dim = so.dim;
    this.stageDesiredPos.copy(this.desiredCamPos).add(so.camPos);
    this.stageDesiredLook.copy(this.mode === "FOCUS" ? this.stage.heroCenter : this.desiredCamLook);
    this.stageDesiredLook.add(so.camLook);
    this.camPos.lerp(this.stageDesiredPos, damp);
    this.camLook.lerp(this.stageDesiredLook, damp);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.camera.updateMatrixWorld();

    // FOCUS（尤其详情 Logo 页）彻底关闭旧环境星点，保证 Logo 周围零干扰装饰环
    const showDust = this.mode !== "FOCUS" && this.bgStyle === 1 && !this.state.view2d;
    this.ambientPoints.visible = showDust;
    this.ambientMat.uniforms.uOpacity.value = showDust ? 0.12 * (0.3 + 0.7 * dim) : 0;
    if (this.worldConfig.motif === 3 && this.mode === "FOCUS") {
      this.streaks.updateUniforms(
        this.time,
        pointerWorld,
        this.pointerVel,
        this.projScale,
        new THREE.Vector2(this.pixelW, this.pixelH),
        dim,
      );
    }

    this.flightCard.mat.uniforms.uTime.value = this.time;
    this.flightCard.mat.uniforms.uPointer.value.copy(pointer);
    for (const c of this.cards) {
      c.mat.uniforms.uTime.value = this.time;
      c.mat.uniforms.uPointer.value.copy(pointer);
    }

    this.updateCards(dt);
    this.flightCard.update(now, this.mode);

    this.renderer.setRenderTarget(this.bgTarget);
    this.renderer.autoClear = true;
    this.renderer.render(this.backScene, this.camera);

    const idx = this.compIndex;
    this.renderer.setRenderTarget(this.compTargets[idx]);
    this.copyMat.uniforms.uMap.value = this.bgTarget.texture;
    this.renderer.render(this.copyScene, this.quadCamera);
    this.renderer.autoClear = false;
    this.renderer.render(this.glassScene, this.camera);
    this.renderer.autoClear = true;

    let progress = 0;
    let active = 0;
    if (this.transitionStart > 0) {
      progress = clamp((now - this.transitionStart) / this.transitionDuration, 0, 1);
      active = progress >= 1 ? 0 : 1;
      if (progress >= 1) this.transitionStart = -1;
    }
    const bloom = computeBloom(this.mode, this.focusMode, dim);
    this.renderer.setRenderTarget(null);
    this.post.render(
      this.snapshotTarget.texture,
      this.compTargets[idx].texture,
      progress,
      active,
      this.time,
      bloom.strength,
      bloom.radius,
      bloom.threshold,
      this.transitionKind,
    );
    this.compIndex = 1 - idx;
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.input.detach();
    delete (window as unknown as { __cardInteractionProbe?: unknown }).__cardInteractionProbe;
    delete (window as unknown as { __ringSlotsProbe?: unknown }).__ringSlotsProbe;
    this.atlas.dispose();
    this.stage.dispose();
    this.modeB.dispose();
    this.streaks.dispose();
    this.flightCard.dispose();
    for (const preset of this.presets.values()) preset.ambient.dispose();
    this.post.dispose();
    this.bgTarget.dispose();
    this.compTargets[0].dispose();
    this.compTargets[1].dispose();
    this.snapshotTarget.dispose();
    this.renderer.dispose();
  }
}
