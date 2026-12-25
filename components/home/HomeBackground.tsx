"use client";

import { useEffect, useState } from "react";

import { useBackgroundEnabled } from "@/components/effects/background-support";
import {
  detectWebGL2Environment,
  preferredBackgroundTier,
  useAdaptiveTier,
  type BackgroundTier,
} from "@/components/effects/background-support";
import Topography from "@/components/effects/Topography/Topography";
import { DUSK_TOPOGRAPHY } from "@/components/effects/Topography/palette";

/** 三档渲染参数：full 保流畅与动感，low 降像素与网格，software 针对 CPU 软件光栅化极限压开销。 */
const TIER_PARAMS = {
  full: {
    lineCount: 22,
    lineWidth: 0.9,
    detail: 0.3,
    speed: 0.2,
    morph: 0.18,
    dpr: 0.85,
    maxFps: 36,
    maxCells: 60000,
  },
  low: {
    lineCount: 16,
    lineWidth: 0.85,
    detail: 0.2,
    speed: 0.13,
    morph: 0.12,
    dpr: 0.6,
    maxFps: 24,
    maxCells: 30000,
  },
  software: {
    lineCount: 12,
    lineWidth: 0.8,
    detail: 0.15,
    speed: 0.1,
    morph: 0.1,
    dpr: 0.4,
    maxFps: 12,
    maxCells: 14000,
  },
} as const;

/**
 * 首页整页深红背景：Topography 等高地形的 WebGL2 层，固定在视口最底层且不拦截事件。
 * 关闭开关 / prefers-reduced-motion / 完全无 WebGL2 时退回纯色 --dusk-bg；
 * 软件光栅化环境给低分辨率低帧率轻量档，帧率持续偏低只在 full/low 间双向调节，不直接关掉动效。
 */
export function HomeBackground() {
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
      data-home-bg={active ? tier : "static"}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-dusk-bg"
    >
      {active ? (
        <Topography
          className="h-full w-full"
          color={DUSK_TOPOGRAPHY.highlight}
          midColor={DUSK_TOPOGRAPHY.mid}
          elevation={1}
          tilt={38}
          glow={0}
          depthOfField={0.35}
          fog={0.4}
          brightness={0.95}
          opacity={0.9}
          mouseInteraction={false}
          hoverEffect="light"
          parallax={0}
          trail={0}
          clickEffect="none"
          markers="none"
          glitch={0}
          intro={false}
          lightMode={false}
          {...params}
        />
      ) : null}
    </div>
  );
}
