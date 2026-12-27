"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * 内页常驻环境背景（外层策略组件，不修改 Topography 本体逻辑）。
 * - 首页 /、/admin、/403 完全不初始化 WebGL；
 * - 非首页内页在 requestIdleCallback（或 setTimeout 兜底）后才懒加载挂载 Topography；
 * - prefers-reduced-motion: reduce 下始终使用静态 CSS 等高线纹理；
 * - Dialog/抽屉打开或 document.hidden 时通过 speed=0/morph=0 让 Topography 自身进入空闲停帧并压暗遮罩。
 */

const LazyTopography = dynamic(
  () => import("@/components/effects/Topography/Topography").then((mod) => mod.Topography),
  { ssr: false, loading: () => null },
);

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function StaticContourTexture() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-70"
      style={{
        backgroundImage:
          "repeating-radial-gradient(ellipse 60% 45% at 78% 12%, rgba(138,42,47,0.13) 0px, rgba(138,42,47,0.13) 1px, transparent 1px, transparent 28px), repeating-radial-gradient(ellipse 50% 40% at 14% 88%, rgba(110,34,38,0.1) 0px, rgba(110,34,38,0.1) 1px, transparent 1px, transparent 32px)",
      }}
    />
  );
}

export function AmbientBackground({ lowIntensity = false }: { lowIntensity?: boolean }) {
  const pathname = usePathname();
  const enabledRoute =
    pathname !== "/" &&
    pathname !== "/resources" &&
    !/^\/resources\/[^/]+$/.test(pathname) &&
    !pathname.startsWith("/admin") &&
    pathname !== "/403";

  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener("change", syncMotion);

    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const isLowPower =
      Boolean(nav.connection?.saveData) ||
      (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4) ||
      window.matchMedia("(pointer: coarse)").matches;
    setLowPower(isLowPower);

    return () => mq.removeEventListener("change", syncMotion);
  }, []);

  useEffect(() => {
    if (!enabledRoute || reducedMotion || ready) return;
    const w = window as IdleWindow;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;
    if (typeof w.requestIdleCallback === "function") {
      idleId = w.requestIdleCallback(
        () => {
          idleId = null;
          setReady(true);
        },
        { timeout: 1800 },
      );
    } else {
      timer = setTimeout(() => {
        timer = null;
        setReady(true);
      }, 900);
    }
    return () => {
      if (idleId !== null && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
      if (timer !== null) clearTimeout(timer);
    };
  }, [enabledRoute, reducedMotion, ready]);

  useEffect(() => {
    if (!enabledRoute || reducedMotion) return;
    const checkDialogs = () => {
      setDialogOpen(
        Boolean(document.querySelector('[role="dialog"], [data-slot="dialog-content"]')),
      );
    };
    checkDialogs();
    const observer = new MutationObserver(checkDialogs);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "open"],
    });
    const onVisibility = () => setPageHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabledRoute, reducedMotion]);

  if (!enabledRoute) return null;

  const paused = dialogOpen || pageHidden;

  return (
    <div
      aria-hidden="true"
      data-ambient-background=""
      data-webgl-mounted={String(ready && !reducedMotion)}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090d]"
    >
      <StaticContourTexture />
      {!reducedMotion && ready ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-[400ms] ease-out",
            paused ? "opacity-20" : lowIntensity ? "opacity-55" : "opacity-80",
          )}
        >
          <LazyTopography
            color="#7a262b"
            midColor="#4d1b20"
            lineCount={18}
            lineWidth={1.1}
            elevation={0.9}
            scale={1.05}
            detail={0.3}
            tilt={34}
            speed={paused ? 0 : 0.16}
            morph={paused ? 0 : 0.08}
            glow={0.18}
            depthOfField={0.25}
            fog={0.42}
            brightness={0.78}
            opacity={0.8}
            intro={false}
            mouseInteraction={false}
            clickEffect="none"
            trail={0}
            parallax={0}
            maxFps={24}
            maxCells={lowPower ? 20000 : 45000}
            dpr={lowPower ? 1 : 1.25}
          />
        </div>
      ) : null}
      {/* 外层暗色遮罩压低等高线强度：阅读区靠 100% 实色面板与遮罩双重保障可读性 */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-b",
          lowIntensity
            ? "from-[#07090d]/80 via-[#07090d]/90 to-[#07090d]/84"
            : "from-[#07090d]/64 via-[#07090d]/86 to-[#07090d]/74",
        )}
      />
    </div>
  );
}
