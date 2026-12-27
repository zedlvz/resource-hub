"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { HeroSearch } from "@/components/home/HeroSearch";

import { LabHeroScene } from "./LabHeroScene";

type LabHeroProps = {
  stats: { label: string; value: number }[];
};

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const INTRO_KEY = "resource-lab-intro-v1";

export function LabHero({ stats }: LabHeroProps) {
  const [skipIntro, setSkipIntro] = useState(false);
  const titleParallaxRef = useRef<HTMLDivElement | null>(null);
  const searchParallaxRef = useRef<HTMLDivElement | null>(null);

  // 同 session 回访跳过开场；useLayoutEffect 在首帧绘制前切换，避免闪屏
  useIsoLayoutEffect(() => {
    try {
      if (
        window.sessionStorage.getItem(INTRO_KEY) === "1" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setSkipIntro(true);
      }
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // sessionStorage 不可用时正常播放开场
    }
  }, []);

  // 视差滚动：直接写 DOM transform/opacity（不触发 React 重渲染）；减少动态模式下完全短路
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const sy = window.scrollY;
      if (sy > window.innerHeight * 1.4) return;
      if (titleParallaxRef.current) {
        titleParallaxRef.current.style.transform = `translate3d(0, ${(-sy * 0.24).toFixed(1)}px, 0)`;
        titleParallaxRef.current.style.opacity = String(Math.max(1 - sy / 620, 0));
      }
      if (searchParallaxRef.current) {
        searchParallaxRef.current.style.transform = `translate3d(0, ${(-sy * 0.12).toFixed(1)}px, 0)`;
        searchParallaxRef.current.style.opacity = String(Math.max(1 - sy / 480, 0));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      className={`relative flex min-h-[100svh] flex-col overflow-hidden bg-black text-white ${
        skipIntro ? "lab-intro-skip" : ""
      }`}
    >
      <LabHeroScene />

      {/* 顶部渐隐遮罩，保证透明导航文字清晰可读 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 to-transparent"
      />

      {/* 开场中央细线扫描（参考 ALCHE 开场线稿与苹果式极简进度线） */}
      <div className="pointer-events-none absolute inset-x-0 top-[24%] z-20 flex justify-center">
        <div className="lab-intro-bar h-[2px] w-40 origin-center bg-white/85 shadow-[0_0_12px_rgba(255,255,255,0.35)]" />
      </div>

      {/* 三组材质/NEWS/四元数 HUD 与左缘刻度尺已按要求移除，画面保持纯粹 */}

      {/* 中央巨型字标与搜索（视差层与揭幕遮罩分层，互不覆盖） */}
      <div className="pointer-events-none relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-28 text-center sm:pt-32">
        <p className="lab-intro-kicker lab-font-mono text-[10px] tracking-[0.32em] text-white/60">
          RESOURCE INDEX LABORATORY
        </p>

        <div ref={titleParallaxRef} className="w-full will-change-transform">
          <div className="mt-4 overflow-hidden py-1">
            <h1
              aria-label="资源收录站"
              className="lab-intro-title select-none font-black leading-[0.88] tracking-[-0.055em] text-white"
              style={{ fontSize: "clamp(3.3rem, 14.8vw, 15.5rem)" }}
            >
              RESOURCE
            </h1>
          </div>
        </div>

        <p className="lab-intro-sub mt-5 text-xs tracking-[0.28em] text-white/85 sm:text-sm">
          在工具的边界里，寻找方法的纵深
        </p>

        <div ref={searchParallaxRef} className="w-full max-w-xl will-change-transform">
          <div className="lab-intro-search pointer-events-auto mt-9">
            <HeroSearch variant="lab" />
          </div>

          <dl className="lab-intro-stats mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-1 lab-font-mono text-[10px] text-white/50">
            {stats.map((s) => (
              <div key={s.label} className="flex items-baseline gap-2">
                <dt>{s.label}</dt>
                <dd className="text-xs font-semibold tabular-nums text-white">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <a
          href="#works"
          className="lab-intro-hud pointer-events-auto mt-10 inline-flex items-center gap-2 lab-font-mono text-[10px] tracking-[0.2em] text-white/65 transition-colors hover:text-white"
        >
          scroll to explore <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
