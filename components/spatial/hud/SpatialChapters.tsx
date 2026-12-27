"use client";

import { useEffect, useState, type ReactNode } from "react";

const CHAPTERS = [
  { id: "chapter-what", label: "它是什么" },
  { id: "chapter-how", label: "怎么用" },
  { id: "chapter-maintenance", label: "维护信息" },
  { id: "resource-rating", label: "评分" },
  { id: "related-resources-heading", label: "相关推荐" },
];

/**
 * 详情章节稀疏叙事（v3 裸文字浮在空间）：
 * - 只保留章节文字与底部细进度条，不再有 SaaS 卡片底；
 * - 每个 [data-chapter-block] 根据与视口中心的距离计算 opacity（偏离 > 44vh 即 opacity 0 + visibility hidden），
 *   同一时刻屏幕上最多 1～2 段干净文字块，滚过即退场，绝不与顶部导航 / 底部进度条重叠。
 */
export function SpatialChapters({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const apply = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      setProgress(Math.min(1, window.scrollY / max));
      const blocks = document.querySelectorAll<HTMLElement>("[data-chapter-block]");
      const topSafe = 112;
      const bottomSafe = vh - 44;
      for (const el of blocks) {
        const r = el.getBoundingClientRect();
        const center = r.top + r.height / 2;
        const dist = Math.abs(center - vh / 2);
        // 安全区闸门：区块一旦进入顶部导航(≤112px)或底部进度条上方 44px 内即淡出，章节文字绝不与导航/进度条重叠
        const gateTop = Math.min(1, Math.max(0, (r.top - topSafe) / 30));
        const gateBottom = Math.min(1, Math.max(0, (bottomSafe - r.bottom) / 30));
        const gate = Math.min(gateTop, gateBottom);
        if (dist > vh * 0.44 || gate <= 0.01) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          continue;
        }
        const focus = Math.min(1, Math.max(0, 1 - (dist - vh * 0.14) / (vh * 0.3)));
        const op = focus * gate;
        if (op <= 0.02) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          continue;
        }
        el.style.opacity = op.toFixed(3);
        el.style.visibility = "visible";
        el.style.pointerEvents = op > 0.5 ? "auto" : "none";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <div className="relative z-10 min-h-[100svh]">
        <div className="spatial-chapter-rail">{children}</div>
      </div>

      <nav
        aria-label="章节进度"
        data-spatial-hud-interactive=""
        className="pointer-events-auto fixed bottom-0 left-0 right-0 z-[118] flex h-8 items-center gap-1 border-t border-white/10 bg-[#050708]/75 px-5 backdrop-blur-xl sm:px-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/20"
          style={{ width: `${progress * 100}%`, background: "rgba(255,255,255,0.85)" }}
        />
        {CHAPTERS.map((chapter, i) => (
          <button
            key={chapter.id}
            type="button"
            onClick={() => {
              const el =
                document.getElementById(chapter.id) ??
                document.getElementById(chapter.id.replace("-heading", ""));
              el?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            className="inline-flex min-h-8 items-center gap-2 px-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/45 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
          >
            <span className="tabular-nums text-white/30">{String(i + 1).padStart(2, "0")}</span>
            <span className="hidden sm:inline">{chapter.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
