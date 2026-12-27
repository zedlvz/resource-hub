"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/.-";

function useGlitchDecode(text: string, active: boolean) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!active) {
      setOut(text);
      return;
    }
    let frame = 0;
    const total = 18;
    const timer = window.setInterval(() => {
      frame += 1;
      const locked = Math.floor((frame / total) * text.length);
      setOut(
        text
          .split("")
          .map((ch, i) =>
            i < locked || ch === " " || ch === "\n"
              ? ch
              : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      if (frame >= total) {
        window.clearInterval(timer);
        setOut(text);
      }
    }, 42);
    return () => window.clearInterval(timer);
  }, [active, text]);
  return out;
}

/** 首页 HERO：左侧错位切割大字 + 干净主入口（右侧信息栏已整体移除） */
export function SpatialHeroHud() {
  const [decoding, setDecoding] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setDecoding(false), 900);
    return () => window.clearTimeout(t);
  }, []);
  const decoded = useGlitchDecode("RESOURCE", decoding);

  return (
    <section
      aria-labelledby="spatial-hero-title"
      data-spatial-hero=""
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden px-5 pb-12 pt-28 sm:px-10 sm:pb-16 lg:px-16"
    >
      <div className="relative z-10 flex flex-col gap-8">
        <div className="max-w-full">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.32em] text-white/45">
            01 — MATERIAL / SPATIAL ARCHIVE
          </p>
          <h1 id="spatial-hero-title" className="hero-type relative m-0 w-fit leading-[0.84]">
            <span className="hero-line hero-line-1 block">
              <span className="relative inline-block">
                <span className="block font-sans text-[clamp(54px,10.8vw,170px)] font-light tracking-[-0.055em] text-white/95">
                  {decoded}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-slice-a pointer-events-none absolute inset-0 block font-sans text-[clamp(54px,10.8vw,170px)] font-light tracking-[-0.055em] text-cyan-100/35 mix-blend-screen"
                  style={{ clipPath: "inset(40% 0 42% 0)" }}
                >
                  RESOURCE
                </span>
                <span
                  aria-hidden="true"
                  className="hero-slice-b pointer-events-none absolute inset-0 block font-sans text-[clamp(54px,10.8vw,170px)] font-light tracking-[-0.055em] text-fuchsia-200/30 mix-blend-screen"
                  style={{ clipPath: "inset(68% 0 6% 0)" }}
                >
                  RESOURCE
                </span>
              </span>
            </span>
            <span className="hero-line hero-line-2 block pl-[0.16em]">
              <span className="relative inline-flex items-baseline">
                <span className="block font-sans text-[clamp(54px,10.8vw,170px)] font-light tracking-[-0.055em] text-white/95">
                  .HUB
                </span>
                <span
                  aria-hidden="true"
                  className="hero-slice-c pointer-events-none absolute inset-0 block font-sans text-[clamp(54px,10.8vw,170px)] font-light tracking-[-0.055em] text-cyan-200/30 mix-blend-screen"
                  style={{ clipPath: "inset(0 0 60% 0)" }}
                >
                  .HUB
                </span>
                <span className="ml-5 hidden font-mono text-[10px] uppercase tracking-[0.3em] text-white/40 sm:inline-block">
                  SCROLL ↓
                </span>
              </span>
            </span>
          </h1>
          <p className="mt-6 max-w-[440px] font-mono text-[11px] uppercase leading-[2] tracking-[0.24em] text-white/55">
            EXPLORE THE ART OF TOOLS
            <br />
            ONE SPACE AT A TIME.
          </p>
          <div className="mt-8">
            <Link
              href="/resources"
              prefetch={false}
              className="spatial-pill micro-press relative inline-flex min-h-12 items-center gap-3 overflow-hidden rounded-full border border-white/35 bg-white/[0.06] px-8 font-mono text-[11px] tracking-[0.22em] text-white/95 backdrop-blur-xl hover:border-white/80 hover:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span
                data-button-light-text=""
                className="relative z-10 inline-flex items-center gap-3"
              >
                <span>进入资源库</span>
                <span aria-hidden="true">↗</span>
              </span>
              <ButtonPathLight />
            </Link>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-12 font-mono text-[10px] uppercase tracking-[0.28em] text-white/30">
        SCROLL OR ENTER TO EXPLORE — 拖动 / 滚轮 / 方向键切换空间
      </p>
    </section>
  );
}
