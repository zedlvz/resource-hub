"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { HeroSearch } from "@/components/home/HeroSearch";

import { LabHeroScene } from "./LabHeroScene";

export type LabNewsItem = {
  id: string;
  name: string;
  createdAt: string;
};

type LabHeroProps = {
  news: LabNewsItem[];
  stats: { label: string; value: number }[];
};

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const INTRO_KEY = "resource-lab-intro-v1";

export function LabHero({ news, stats }: LabHeroProps) {
  const [sceneOn, setSceneOn] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [skipIntro, setSkipIntro] = useState(false);
  const anglesTextRef = useRef<HTMLSpanElement | null>(null);
  const dialDotRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const titleParallaxRef = useRef<HTMLDivElement | null>(null);
  const searchParallaxRef = useRef<HTMLDivElement | null>(null);
  const markIntroSeenRef = useRef(false);

  // 同 session 回访跳过开场；useLayoutEffect 在首帧绘制前切换，避免闪屏
  useIsoLayoutEffect(() => {
    try {
      if (
        window.sessionStorage.getItem(INTRO_KEY) === "1" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setSkipIntro(true);
      }
      markIntroSeenRef.current = true;
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // sessionStorage 不可用时正常播放开场
    }
  }, []);

  // 视差滚动：直接写 DOM transform/opacity（不触发 React 重渲染）
  useEffect(() => {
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
      ref={sectionRef}
      className={`relative flex min-h-[100svh] flex-col overflow-hidden bg-black text-white ${
        skipIntro ? "lab-intro-skip" : ""
      }`}
    >
      <LabHeroScene
        active={sceneOn}
        resetToken={resetToken}
        anglesTextRef={anglesTextRef}
        dialDotRef={dialDotRef}
      />

      {/* 顶部渐隐遮罩，保证透明导航文字清晰可读 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 to-transparent"
      />

      {/* 开场中央细线扫描（参考 ALCHE 开场线稿与苹果式极简进度线） */}
      <div className="pointer-events-none absolute inset-x-0 top-[24%] z-20 flex justify-center">
        <div className="lab-intro-bar h-[2px] w-40 origin-center bg-white/90 shadow-[0_0_18px_rgba(160,190,255,0.8)]" />
      </div>

      {/* 左缘竖向刻度尺 */}
      <div
        aria-hidden="true"
        className="lab-intro-hud pointer-events-none absolute left-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
      >
        <div
          className="h-44 w-2.5 opacity-50"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, rgba(255,255,255,0.45) 0 1px, transparent 1px 8px)",
          }}
        />
        <span className="lab-font-mono text-[9px] tracking-[0.25em] text-white/70 [writing-mode:vertical-rl]">
          KV
        </span>
      </div>

      {/* 右上四元数姿态仪 HUD */}
      <div className="lab-intro-hud absolute right-5 top-24 z-20 hidden w-48 flex-col items-center md:flex lg:right-8">
        <div className="w-full text-center">
          <p className="lab-font-mono text-[10px] tracking-wider text-white/75">Quaternion</p>
          <p className="mt-1 flex items-center justify-center gap-2 lab-font-mono text-[10px] text-[#cecece]">
            <span className="inline-block size-1.5 rounded-full bg-white/80" />
            <span ref={anglesTextRef} className="tabular-nums">
              0.00 0.00 0.00
            </span>
          </p>
        </div>

        <div className="relative my-4 size-16 rounded-full border border-white/25">
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/15" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/15" />
          <div ref={dialDotRef} className="absolute inset-0">
            <span className="absolute left-1/2 top-1 size-1.5 -translate-x-1/2 rounded-full bg-[#4ade80]" />
            <span className="absolute bottom-1.5 right-2 size-1.5 rounded-full bg-[#f87171]" />
            <span className="absolute bottom-2 left-2.5 size-1.5 rounded-full bg-[#60a5fa]" />
          </div>
          <span className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 shadow" />
        </div>

        <button
          type="button"
          onClick={() => setResetToken((v) => v + 1)}
          className="lab-font-mono text-[10px] text-white/65 transition-colors hover:text-white"
        >
          Reset Quaternion
        </button>

        <button
          type="button"
          aria-pressed={sceneOn}
          onClick={() => setSceneOn((v) => !v)}
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3 py-1 lab-font-mono text-[10px] text-white/80 backdrop-blur-sm transition-colors hover:border-white/50 hover:text-white"
        >
          <span className={`size-1.5 rounded-full ${sceneOn ? "bg-[#8fb0ff]" : "bg-white/30"}`} />
          3D Scene {sceneOn ? "On" : "Off"}
        </button>
      </div>

      {/* 左下材质参数 HUD */}
      <div className="lab-intro-hud pointer-events-none absolute bottom-7 left-6 z-20 hidden w-52 sm:block lg:left-10">
        <p className="lab-font-mono text-[9px] tracking-widest text-white/45">
          — Metallic Material
        </p>
        <dl className="mt-2 space-y-1.5 lab-font-mono text-[10px] text-white/60">
          <div className="flex items-center justify-between gap-3">
            <dt>Roughness</dt>
            <dd className="flex items-center gap-2">
              <span className="relative h-px w-16 bg-white/20">
                <span className="absolute -top-[3px] left-[18%] h-[7px] w-[3px] bg-white/85" />
              </span>
              <span className="tabular-nums text-white/85">0.18</span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>Reflectance</dt>
            <dd className="flex items-center gap-2">
              <span className="relative h-px w-16 bg-white/20">
                <span className="absolute -top-[3px] left-[78%] h-[7px] w-[3px] bg-white/85" />
              </span>
              <span className="tabular-nums text-white/85">0.92</span>
            </dd>
          </div>
        </dl>
        <div className="mt-3 flex items-center gap-2 lab-font-mono text-[9px] text-white/55">
          <span className="size-3 bg-white" />
          <span>sRGB 255, 255, 255</span>
        </div>
      </div>

      {/* 右下 NEWS 列表 */}
      {news.length > 0 ? (
        <aside className="lab-intro-hud absolute bottom-8 right-8 z-20 hidden w-60 xl:block">
          <p className="lab-font-mono text-[11px] font-semibold tracking-[0.2em] text-white">
            NEWS
          </p>
          <ul className="mt-3 space-y-3">
            {news.map((item) => (
              <li key={item.id} className="border-t border-white/10 pt-2">
                <p className="lab-font-mono text-[10px] tabular-nums text-white/50">
                  {new Date(item.createdAt).toISOString().slice(0, 10).replaceAll("-", ".")}
                </p>
                <Link
                  href={`/resources/${item.id}`}
                  className="mt-0.5 block truncate text-xs text-white/90 transition-colors hover:text-[#8fb0ff]"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}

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
          scroll to explore <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
