"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { SpatialEngine } from "./SpatialEngine";
import type { CardScreenRect, SpatialCardItem, SpatialFocusItem, SpatialMode } from "./types";
import { loadLogoData, type LogoData } from "./world/LogoField";
import { PALETTES } from "./world/palettes";
import {
  CURATED_WORLDS,
  createRandomWorld,
  seedStringToWorld,
  worldToSeedString,
  type WorldConfig,
} from "./world/WorldMixer";

type RectSubscriber = (rects: CardScreenRect[]) => void;

type SpatialContextValue = {
  mode: SpatialMode;
  immersive: boolean;
  reducedMotion: boolean;
  view2d: boolean;
  setView2d: (value: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  setCards: (items: SpatialCardItem[]) => void;
  setFocus: (item: SpatialFocusItem | null) => void;
  getLastFocus: () => SpatialFocusItem | null;
  setActiveCard: (id: string | null) => void;
  shouldSuppressCardClick: () => boolean;
  step: (direction: number) => void;
  triggerFlight: (rect?: DOMRect | null) => void;
  subscribeCardRects: (cb: RectSubscriber) => () => void;
  world: WorldConfig;
  applyWorld: (
    config: WorldConfig,
    opts?: { url?: boolean; instant?: boolean; duration?: number },
  ) => void;
  setAct: (act: number) => void;
  pickCategoryWorld: (slug: string | null | undefined) => void;
  urlWorldExplicit: boolean;
};

const SpatialContext = createContext<SpatialContextValue | null>(null);

const VIEW_2D_KEY = "resource-hub:spatial-view2d:v1";
const SESSION_KEYS: Record<SpatialMode, string> = {
  HERO: "rh-v42-world-home",
  GALLERY: "rh-v42-world-gallery",
  FOCUS: "rh-v42-world-detail",
};

function routeMode(pathname: string): SpatialMode | null {
  if (pathname === "/") return "HERO";
  if (pathname === "/resources") return "GALLERY";
  if (/^\/resources\/[0-9a-f-]{36}$/i.test(pathname)) return "FOCUS";
  return null;
}

const SYSTEM_WORLD_PARAM_KEY = "rh-system-world-param";

function readRawUrlWorld(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("world");
  } catch {
    return null;
  }
}

function readUrlWorld(): WorldConfig | null {
  return seedStringToWorld(readRawUrlWorld());
}

function readSystemWorldParam(): string | null {
  try {
    return window.sessionStorage.getItem(SYSTEM_WORLD_PARAM_KEY);
  } catch {
    return null;
  }
}

/** 仅当 URL ?world= 存在、与系统刚写入的串不同且可解码时，才视为外部显式分享串 */
function isExternalWorldParam(raw: string | null): raw is string {
  if (!raw || raw === readSystemWorldParam()) return false;
  return seedStringToWorld(raw) !== null;
}

function readExternalUrlWorld(): WorldConfig | null {
  const raw = readRawUrlWorld();
  return isExternalWorldParam(raw) ? seedStringToWorld(raw) : null;
}

function readSession(mode: SpatialMode): WorldConfig | null {
  try {
    return seedStringToWorld(window.sessionStorage.getItem(SESSION_KEYS[mode]));
  } catch {
    return null;
  }
}

function writeSession(mode: SpatialMode, config: WorldConfig) {
  try {
    window.sessionStorage.setItem(SESSION_KEYS[mode], worldToSeedString(config));
  } catch {
    // 忽略隐私模式存储异常
  }
}

function writeUrlWorld(config: WorldConfig) {
  try {
    const encoded = worldToSeedString(config);
    const url = new URL(window.location.href);
    url.searchParams.set("world", encoded);
    window.sessionStorage.setItem(SYSTEM_WORLD_PARAM_KEY, encoded);
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  } catch {
    // 忽略地址栏写入异常
  }
}

export function SpatialProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mode = routeMode(pathname);
  const immersive = mode !== null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpatialEngine | null>(null);
  const rectSubs = useRef(new Set<RectSubscriber>());
  const stateRef = useRef({
    mode: (mode ?? "HERO") as SpatialMode,
    cards: [] as SpatialCardItem[],
    focus: null as SpatialFocusItem | null,
    activeCardId: null as string | null,
    view2d: false,
    drawerOpen: false,
    reducedMotion: false,
    paused: !immersive,
    immersive,
  });

  const worldRef = useRef<WorldConfig>(CURATED_WORLDS[0]);
  const actRef = useRef(0);
  const logoRef = useRef<LogoData | null>(null);
  const focusSeenRef = useRef(false);
  const skipFocusRerollRef = useRef(false);
  const lastFocusRef = useRef<SpatialFocusItem | null>(null);
  const lastFocusIdRef = useRef<string | null>(null);
  const lastModeRef = useRef<SpatialMode | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const [reducedMotion, setReducedMotion] = useState(false);
  const [view2d, setView2dState] = useState(false);
  const [world, setWorldState] = useState<WorldConfig>(CURATED_WORLDS[0]);
  // 当前 URL ?world= 是否为外部显式分享串（系统自动写入并记入 sessionStorage 的串不算外部显式）
  const [urlWorldExplicit, setUrlWorldExplicit] = useState<boolean>(() =>
    typeof window !== "undefined" ? isExternalWorldParam(readRawUrlWorld()) : false,
  );
  const [focusTick, setFocusTick] = useState(0);

  const pushWorld = useCallback(
    (config: WorldConfig, opts: { url?: boolean; instant?: boolean; duration?: number } = {}) => {
      worldRef.current = config;
      const m = modeRef.current ?? "HERO";
      writeSession(m, config);
      engineRef.current?.setWorld(config, { instant: opts.instant, duration: opts.duration });
      if (opts.url !== false) {
        writeUrlWorld(config);
        setUrlWorldExplicit(false);
      }
      setWorldState(config);
    },
    [],
  );

  const applyWorld = useCallback(
    (config: WorldConfig, opts?: { url?: boolean; instant?: boolean; duration?: number }) => {
      actRef.current = 0;
      pushWorld(config, opts);
    },
    [pushWorld],
  );

  // 自动化画质稳定性验收钩子：与内部切换共用同一条生产 setWorld 管线，不开放任何界面按钮
  useEffect(() => {
    (window as unknown as { __spatialApplyWorld?: (c: WorldConfig) => void }).__spatialApplyWorld =
      (c: WorldConfig) => {
        pushWorld(c, { url: false, duration: 360 });
      };
  }, [pushWorld]);

  const setAct = useCallback((act: number) => {
    const a = Math.max(0, Math.min(4, act));
    const changed = actRef.current !== a;
    actRef.current = a;
    const cfg: WorldConfig =
      a === 0 ? (readSession("HERO") ?? worldRef.current) : { ...CURATED_WORLDS[a - 1] };
    worldRef.current = cfg;
    if (changed) engineRef.current?.setWorld(cfg, { duration: 720 });
    setWorldState(cfg);
  }, []);

  const pickCategoryWorld = useCallback(() => {
    actRef.current = 0;
    const cfg = createRandomWorld(worldRef.current);
    pushWorld(cfg, { url: true, duration: 640 });
  }, [pushWorld]);

  // 引擎异步懒加载，不阻塞首屏 SSR HTML
  useEffect(() => {
    let cancelled = false;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(mq.matches);
      stateRef.current.reducedMotion = mq.matches;
      engineRef.current?.setState({ ...stateRef.current });
    };
    syncMotion();
    mq.addEventListener("change", syncMotion);
    try {
      setView2dState(window.localStorage.getItem(VIEW_2D_KEY) === "1");
      stateRef.current.view2d = window.localStorage.getItem(VIEW_2D_KEY) === "1";
    } catch {
      // 忽略隐私模式存储异常
    }

    // 首次进入：外部显式分享串严格优先；GALLERY 非外部串一律按上次画廊世界重 roll（F5 也换新）；其余走原命名空间会话
    const m = modeRef.current ?? "HERO";
    lastModeRef.current = m;
    const fromUrl = readExternalUrlWorld();
    const initial =
      m === "GALLERY"
        ? (fromUrl ?? createRandomWorld(readSession("GALLERY")))
        : (fromUrl ?? readSession(m) ?? createRandomWorld(null));
    worldRef.current = initial;
    setWorldState(initial);
    writeSession(m, initial);
    writeUrlWorld(initial);
    setUrlWorldExplicit(false);
    lastFocusIdRef.current = null;
    focusSeenRef.current = false;

    void import("./SpatialEngine").then(({ SpatialEngine: Engine }) => {
      if (cancelled || !canvasRef.current || engineRef.current) return;
      try {
        engineRef.current = new Engine(canvasRef.current, {
          onCardRects: (rects) => {
            for (const cb of rectSubs.current) cb(rects);
          },
        });
        engineRef.current.setState({ ...stateRef.current });
        engineRef.current.setWorld(worldRef.current, { instant: true });
        if (logoRef.current) engineRef.current.setLogo(logoRef.current, true);
      } catch {
        // WebGL 不可用时保留纯 DOM 2D 界面
      }
    });

    return () => {
      cancelled = true;
      mq.removeEventListener("change", syncMotion);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const sync = useCallback(() => {
    engineRef.current?.setState({ ...stateRef.current });
  }, []);

  // 路由切换：首页恢复会话世界；详情首屏自动随机（URL 显式 ?world= 时严格还原）
  useEffect(() => {
    const nextMode = mode ?? "HERO";
    stateRef.current.mode = nextMode;
    stateRef.current.immersive = immersive;
    stateRef.current.paused = !immersive;
    sync();
    if (nextMode !== "FOCUS") lastFocusRef.current = null;

    const prevMode = lastModeRef.current;
    lastModeRef.current = nextMode;
    if (prevMode === null) return;

    if (nextMode === "HERO") {
      actRef.current = 0;
      const cfg = readSession("HERO") ?? createRandomWorld(null);
      worldRef.current = cfg;
      engineRef.current?.setWorld(cfg, { duration: 720 });
      setWorldState(cfg);
      writeSession("HERO", cfg);
      // 延后到 Next 路由提交历史状态之后写回 ?world=，保证返回首页刷新可复现
      window.setTimeout(() => writeUrlWorld(cfg), 120);
    } else if (nextMode === "FOCUS") {
      const fromUrl = readUrlWorld();
      if (fromUrl) {
        worldRef.current = fromUrl;
        engineRef.current?.setWorld(fromUrl, { instant: true });
        setWorldState(fromUrl);
        writeSession("FOCUS", fromUrl);
        writeUrlWorld(fromUrl);
      } else {
        actRef.current = 0;
        const next = createRandomWorld(worldRef.current);
        worldRef.current = next;
        engineRef.current?.setWorld(next, { duration: 640 });
        setWorldState(next);
        writeSession("FOCUS", next);
        writeUrlWorld(next);
      }
      skipFocusRerollRef.current = true;
    } else if (nextMode === "GALLERY" && prevMode !== "GALLERY") {
      // SPA 非 GALLERY → GALLERY：外部显式串精确复现，否则以离开前最后画廊世界为基准全 18 池换新（三项均不同）
      const external = readExternalUrlWorld();
      const cfg = external ?? createRandomWorld(readSession("GALLERY") ?? worldRef.current);
      actRef.current = 0;
      pushWorld(cfg, { url: true, duration: 640 });
    }
  }, [immersive, mode, pushWorld, sync]);

  // 详情页换资源（下一条 / 上一条 / 相关推荐 / 随机穿越）→ 自动换新世界 + 重拼 Logo
  useEffect(() => {
    const focus = stateRef.current.focus;
    const id = mode === "FOCUS" ? (focus?.id ?? null) : null;
    if (!id) return;
    if (!focusSeenRef.current) {
      focusSeenRef.current = true;
      lastFocusIdRef.current = id;
      skipFocusRerollRef.current = false;
      return;
    }
    if (lastFocusIdRef.current === id) return;
    lastFocusIdRef.current = id;
    if (skipFocusRerollRef.current) {
      skipFocusRerollRef.current = false;
      return;
    }
    actRef.current = 0;
    const next = createRandomWorld(worldRef.current);
    worldRef.current = next;
    engineRef.current?.setWorld(next, { duration: 640 });
    writeSession("FOCUS", next);
    writeUrlWorld(next);
    setWorldState(next);
  }, [focusTick, mode]);

  // Logo 粒子层：读取本地真图标缓存，512 画布采样 30,000 有效不透明像素点
  const focusId = stateRef.current.focus?.id ?? null;
  useEffect(() => {
    if ((mode ?? "HERO") !== "FOCUS" || !focusId) {
      logoRef.current = null;
      engineRef.current?.setLogo(null);
      return;
    }
    const focus = stateRef.current.focus;
    if (!focus) return;
    let cancelled = false;
    const keyLight = PALETTES[world.palette % PALETTES.length].keyLight;
    engineRef.current?.setLogo(null);
    void loadLogoData(focus.id, focus.name, keyLight).then((data) => {
      if (cancelled) return;
      logoRef.current = data;
      engineRef.current?.setLogo(data);
    });
    return () => {
      cancelled = true;
    };
  }, [focusId, mode, world.palette]);

  useEffect(() => {
    if ((mode ?? "HERO") === "HERO") {
      focusSeenRef.current = false;
      lastFocusIdRef.current = null;
    }
  }, [mode]);

  const setView2d = useCallback(
    (value: boolean) => {
      stateRef.current.view2d = value;
      setView2dState(value);
      try {
        window.localStorage.setItem(VIEW_2D_KEY, value ? "1" : "0");
      } catch {
        // 忽略存储异常
      }
      sync();
    },
    [sync],
  );

  const setDrawerOpen = useCallback(
    (open: boolean) => {
      stateRef.current.drawerOpen = open;
      sync();
    },
    [sync],
  );

  const shouldSuppressCardClick = useCallback(
    () => engineRef.current?.shouldSuppressCardClick() ?? false,
    [],
  );

  const setCards = useCallback(
    (items: SpatialCardItem[]) => {
      stateRef.current.cards = items;
      sync();
    },
    [sync],
  );

  const setFocus = useCallback(
    (item: SpatialFocusItem | null) => {
      if (item) lastFocusRef.current = item;
      stateRef.current.focus = item;
      sync();
      setFocusTick((v) => v + 1);
    },
    [sync],
  );
  const getLastFocus = useCallback(() => lastFocusRef.current, []);

  const setActiveCard = useCallback((id: string | null) => {
    stateRef.current.activeCardId = id;
    engineRef.current?.setHoverCard(id);
  }, []);

  const step = useCallback((direction: number) => engineRef.current?.step(direction), []);
  const triggerFlight = useCallback(
    (rect?: DOMRect | null) => engineRef.current?.triggerFlight(rect),
    [],
  );
  const subscribeCardRects = useCallback((cb: RectSubscriber) => {
    rectSubs.current.add(cb);
    return () => {
      rectSubs.current.delete(cb);
    };
  }, []);

  const value = useMemo<SpatialContextValue>(
    () => ({
      mode: mode ?? "HERO",
      immersive,
      reducedMotion,
      view2d,
      setView2d,
      setDrawerOpen,
      setCards,
      setFocus,
      getLastFocus,
      setActiveCard,
      shouldSuppressCardClick,
      step,
      triggerFlight,
      subscribeCardRects,
      world,
      applyWorld,
      setAct,
      pickCategoryWorld,
      urlWorldExplicit,
    }),
    [
      immersive,
      mode,
      reducedMotion,
      setActiveCard,
      setCards,
      setFocus,
      getLastFocus,
      setView2d,
      setDrawerOpen,
      shouldSuppressCardClick,
      step,
      subscribeCardRects,
      triggerFlight,
      view2d,
      world,
      applyWorld,
      setAct,
      pickCategoryWorld,
      urlWorldExplicit,
    ],
  );

  return (
    <SpatialContext.Provider value={value}>
      <canvas
        ref={canvasRef}
        data-spatial-canvas=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-500"
        style={{ opacity: immersive ? 1 : 0 }}
      />
      {children}
    </SpatialContext.Provider>
  );
}

export function useSpatial(): SpatialContextValue {
  const ctx = useContext(SpatialContext);
  if (!ctx) throw new Error("useSpatial must be used inside SpatialProvider");
  return ctx;
}
