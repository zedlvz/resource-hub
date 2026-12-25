"use client";

import { useEffect, useState } from "react";

import { useBackgroundEnabled } from "@/components/effects/background-support";
import {
  detectWebGL2Environment,
  preferredBackgroundTier,
  useAdaptiveTier,
  type BackgroundTier,
} from "@/components/effects/background-support";
import { DUSK_TOPOGRAPHY } from "@/components/effects/Topography/palette";
import RippleGrid from "@/components/effects/RippleGrid/RippleGrid";

const TIER_PARAMS = {
  full: {
    cellSize: 38,
    lineWidth: 1.1,
    glow: 0.45,
    rippleSpeed: 1.05,
    rippleStrength: 0.95,
    rippleInterval: 2.6,
    opacity: 0.6,
    dpr: 0.85,
    maxFps: 36,
    maxCells: 60000,
  },
  low: {
    cellSize: 44,
    lineWidth: 1,
    glow: 0.35,
    rippleSpeed: 0.85,
    rippleStrength: 0.8,
    rippleInterval: 3.2,
    opacity: 0.5,
    dpr: 0.6,
    maxFps: 24,
    maxCells: 30000,
  },
  software: {
    cellSize: 52,
    lineWidth: 1,
    glow: 0.2,
    rippleSpeed: 0.7,
    rippleStrength: 0.7,
    rippleInterval: 4,
    opacity: 0.45,
    dpr: 0.4,
    maxFps: 12,
    maxCells: 14000,
  },
} as const;

/**
 * 资源列表页整页背景：RippleGrid 透视点阵 + 中心扩散波纹（与首页 Topography 等高线区分）。
 * 沿用背景动效开关；关闭 / prefers-reduced-motion / 完全无 WebGL2 时退回纯色底；
 * 软件光栅化环境走轻量档，帧率偏低只在 full/low 之间调节，不直接关掉动效。
 */
export function ResourcesBackground() {
  const { enabled } = useBackgroundEnabled();
  const [tier, setTier] = useState<BackgroundTier>("full");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setMounted(false);
      return;
    }
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) {
      setMounted(false);
      setTier("static");
      return;
    }
    const next = preferredBackgroundTier(detectWebGL2Environment());
    setTier(next);
    if (next === "static") {
      setMounted(false);
      return;
    }

    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const mount = () => {
      if (!cancelled && !motionQuery.matches) setMounted(true);
    };
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(mount, { timeout: 600 });
    } else {
      timeoutId = window.setTimeout(mount, 180);
    }
    const onMotionChange = () => {
      if (motionQuery.matches) {
        setMounted(false);
        setTier("static");
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [enabled]);

  const active = enabled && mounted && tier !== "static";
  useAdaptiveTier(active, tier, setTier);
  const params = tier === "static" ? TIER_PARAMS.full : TIER_PARAMS[tier];

  return (
    <div
      aria-hidden="true"
      data-resources-bg={active ? tier : "static"}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas"
    >
      {active ? (
        <RippleGrid
          className="h-full w-full"
          color={DUSK_TOPOGRAPHY.highlight}
          variant="dots"
          autoRipple="center"
          rippleSize={1.35}
          tilt={56}
          rotation={-14}
          mouseInteraction={false}
          clickRipple={false}
          intro={false}
          fade={0.55}
          lightMode={false}
          {...params}
        />
      ) : null}
    </div>
  );
}
