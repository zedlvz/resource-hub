"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

const STORAGE_KEY = "bg-anim-enabled-v2";
const CHANGE_EVENT = "bg-anim-change";

function readStoredEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === "1" || raw === "true";
  } catch {
    return false;
  }
}

/** 背景动效开关：localStorage 持久化，默认关闭以减轻首屏 GPU/CPU 压力，跨组件同步。 */
export function useBackgroundEnabled(): {
  enabled: boolean;
  setEnabled: (value: boolean) => void;
} {
  const [enabled, setEnabledState] = useState(false);

  useEffect(() => {
    setEnabledState(readStoredEnabled());
    const sync = () => setEnabledState(readStoredEnabled());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setEnabled = useCallback((value: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      // 隐私模式等写入失败时只在当前会话生效。
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { enabled, setEnabled };
}

export type BackgroundTier = "full" | "low" | "software" | "static";

/**
 * WebGL2 环境分级：
 * - hardware：独立/集成显卡硬件加速，走全档动效；
 * - software：SwiftShader / llvmpipe 等 CPU 软件光栅化（常见于关闭「使用硬件加速」或远程桌面），
 *   不再直接关掉动效，而是给超低分辨率 + 低帧率的轻量档，保证动效仍在且开销可控；
 * - none：确实拿不到 WebGL2，只能静态。
 */
export function detectWebGL2Environment(): "hardware" | "software" | "none" {
  if (typeof document === "undefined") return "none";
  try {
    const strictCanvas = document.createElement("canvas");
    const strictGl = strictCanvas.getContext("webgl2", {
      alpha: true,
      failIfMajorPerformanceCaveat: true,
    });
    if (strictGl) {
      strictGl.getExtension("WEBGL_lose_context")?.loseContext();
      return "hardware";
    }

    const looseGl = document.createElement("canvas").getContext("webgl2", { alpha: true });
    if (!looseGl) return "none";
    const debug = looseGl.getExtension("WEBGL_debug_renderer_info");
    const renderer = debug ? String(looseGl.getParameter(debug.UNMASKED_RENDERER_WEBGL) ?? "") : "";
    looseGl.getExtension("WEBGL_lose_context")?.loseContext();
    if (!renderer || /swiftshader|llvmpipe|software|basic render/i.test(renderer)) {
      return "software";
    }
    return "hardware";
  } catch {
    return "none";
  }
}

/** 初始档位：减弱动效给 static；窄屏 / 低配设备给 low。 */
export function preferredBackgroundTier(env: "hardware" | "software" | "none"): BackgroundTier {
  if (typeof window === "undefined") return "static";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";
  if (env === "none") return "static";
  if (env === "software") return "software";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const low =
    window.matchMedia("(max-width: 640px)").matches ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4;
  return low ? "low" : "full";
}

/**
 * 帧率守卫（只在 full ↔ low 之间双向调节，不自动关掉动效）：
 * - 统计窗口内「有效帧间隔」（排除 >400ms 的长任务/切后台卡顿），样本不足则跳过该窗口；
 * - full 连续两个 1.5s 窗口低于 20fps → 降 low；low 连续三个窗口高于 35fps → 升回 full；
 * - 切换档位后 4 秒冷却期，避免把切换开销误判成低帧率。software / static 档不参与。
 */
export function useAdaptiveTier(
  active: boolean,
  tier: BackgroundTier,
  setTier: Dispatch<SetStateAction<BackgroundTier>>,
) {
  useEffect(() => {
    if (!active || (tier !== "full" && tier !== "low") || typeof window === "undefined") return;
    let raf = 0;
    let prev = 0;
    let sum = 0;
    let count = 0;
    let slowWindows = 0;
    let fastWindows = 0;
    const startedAt = performance.now();
    const cooldownUntil = startedAt + 4000;

    const resetWindow = (now: number) => {
      prev = now;
      sum = 0;
      count = 0;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || document.visibilityState !== "visible") {
        resetWindow(now);
        slowWindows = 0;
        fastWindows = 0;
        return;
      }
      if (now < cooldownUntil) {
        resetWindow(now);
        return;
      }
      if (!prev) {
        resetWindow(now);
        return;
      }
      const delta = now - prev;
      prev = now;
      if (delta > 400) {
        // 单帧超长间隔属于主线程/GPU 阻塞，不据此判低帧率，重开窗口。
        resetWindow(now);
        return;
      }
      sum += delta;
      count += 1;
      if (sum < 1500) return;
      const fps = (count * 1000) / sum;
      sum = 0;
      count = 0;
      if (tier === "full") {
        slowWindows = fps < 20 ? slowWindows + 1 : 0;
        if (slowWindows >= 2) {
          cancelAnimationFrame(raf);
          setTier("low");
        }
      } else {
        fastWindows = fps > 35 ? fastWindows + 1 : 0;
        if (fastWindows >= 3) {
          cancelAnimationFrame(raf);
          setTier("full");
        }
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, tier, setTier]);
}
