"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { displayCategoryName } from "@/lib/category-display";
import { getProductCoverUrl } from "@/lib/product-media";
import type { ResourceCardData } from "@/lib/resource-service";

function formatDate(input: Date | string) {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  // 统一 UTC 格式化，避免服务端（UTC）与浏览器（本地时区）跨天导致 hydration 文本不一致
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** 环形最短偏移：返回 item 相对当前 active 的位置差 */
function relativeOffset(index: number, active: number, total: number) {
  let diff = index - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function LabWorksGallery({ items }: { items: ResourceCardData[] }) {
  const [active, setActive] = useState(0);
  const count = items.length;

  const prev = useCallback(() => {
    setActive((a) => (count > 0 ? (a - 1 + count) % count : 0));
  }, [count]);
  const next = useCallback(() => {
    setActive((a) => (count > 0 ? (a + 1) % count : 0));
  }, [count]);

  useEffect(() => {
    if (active >= count && count > 0) setActive(0);
  }, [active, count]);

  if (count === 0) return null;
  const current = items[active] ?? items[0];

  return (
    <section
      id="works"
      aria-label="精选作品画廊"
      className="relative overflow-hidden bg-[#020408] pb-16 pt-24 sm:pt-28"
    >
      {/* 曲面网格背景墙（纯 CSS 低占用）+ 后方白色大三角轮廓 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 60% 50% at 50% 42%, rgba(36,62,150,0.22), transparent 70%), linear-gradient(rgba(110,135,190,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(110,135,190,0.08) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 64px 64px, 64px 64px",
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 180"
        className="pointer-events-none absolute left-1/2 top-[18%] h-[420px] w-auto -translate-x-1/2 opacity-[0.07]"
      >
        <path d="M100 12 L190 168 L10 168 Z" fill="none" stroke="#fff" strokeWidth="3" />
      </svg>

      {/* 左缘刻度 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 items-center gap-2 lg:flex lg:flex-col"
      >
        <span className="lab-font-mono text-[9px] tracking-[0.2em] text-white/50 [writing-mode:vertical-rl]">
          WORKS
        </span>
        <span className="h-24 w-px bg-white/20" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[1500px] items-center justify-between px-6 sm:px-12">
        <p className="lab-font-mono text-xs tracking-[0.2em] text-white/70">
          01 — SELECTED WORKS <span className="text-white/35">/ 本周收录刊</span>
        </p>
        <p className="lab-font-mono text-xs tabular-nums text-white/60">
          {String(active + 1).padStart(2, "0")} <span className="text-white/30">/</span>{" "}
          {String(count).padStart(2, "0")}
        </p>
      </div>

      {/* 弧形轮播舞台：用 2D translate3d + scale 还原纵深叠层，避免 preserve-3d 逐帧重投影 */}
      <div
        className="relative z-10 mt-8 h-[250px] w-full sm:h-[360px] lg:h-[430px]"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") prev();
          if (e.key === "ArrowRight") next();
        }}
      >
        <div className="relative h-full w-full">
          {items.map((item, index) => {
            const offset = relativeOffset(index, active, count);
            const abs = Math.abs(offset);
            const isCurrent = offset === 0;
            const visible = abs <= 2;

            let x = "0px";
            let scale = 1;
            let opacity = 0;
            if (abs === 0) {
              x = "0px";
              scale = 1;
              opacity = 1;
            } else if (abs === 1) {
              x = offset < 0 ? "clamp(-540px, -42vw, -205px)" : "clamp(205px, 42vw, 540px)";
              scale = 0.84;
              opacity = 0.74;
            } else if (abs === 2) {
              x = offset < 0 ? "clamp(-920px, -76vw, -370px)" : "clamp(370px, 76vw, 920px)";
              scale = 0.7;
              opacity = 0.24;
            }

            return (
              <Link
                key={item.id}
                href={`/resources/${item.id}`}
                prefetch={false}
                onClick={(e) => {
                  if (!isCurrent) {
                    e.preventDefault();
                    setActive(index);
                  }
                }}
                aria-label={isCurrent ? `查看 ${item.name} 详情` : `切换到 ${item.name}`}
                aria-current={isCurrent ? "true" : undefined}
                aria-hidden={!visible}
                tabIndex={visible && abs <= 1 ? 0 : -1}
                className="group absolute left-1/2 top-1/2 block aspect-[16/9] w-[80vw] overflow-hidden rounded-sm border bg-[#0d1114] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-[transform,opacity,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[64vw] lg:w-[min(60vw,800px)]"
                style={{
                  transform: `translate(-50%, -50%) translate3d(${x}, 0px, 0) scale(${scale})`,
                  opacity,
                  visibility: visible ? "visible" : "hidden",
                  zIndex: 30 - abs * 10,
                  pointerEvents: visible ? "auto" : "none",
                  borderColor: isCurrent ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.14)",
                }}
              >
                {(() => {
                  const cover = getProductCoverUrl({
                    name: item.name,
                    officialUrl: item.officialUrl,
                    coverUrl: item.coverUrl,
                  });
                  return cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={item.name}
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-lg text-white/70">
                      {item.name}
                    </span>
                  );
                })()}
              </Link>
            );
          })}
        </div>

        {/* 左右切换按钮 */}
        <div className="pointer-events-none absolute inset-x-4 top-1/2 z-40 flex -translate-y-1/2 justify-between sm:inset-x-8">
          <button
            type="button"
            onClick={prev}
            aria-label="上一个精选作品"
            className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-white/25 bg-black/85 lab-font-mono text-lg text-white transition-colors hover:border-white hover:bg-white hover:text-black"
          >
            ←
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="下一个精选作品"
            className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-white/25 bg-black/85 lab-font-mono text-lg text-white transition-colors hover:border-white hover:bg-white hover:text-black"
          >
            →
          </button>
        </div>
      </div>

      {/* 底部信息区：左下日期+标题+标签，右下 More Works（对照 ALCHE Works 版式） */}
      <div className="relative z-10 mx-auto mt-8 flex max-w-[1500px] flex-col gap-8 px-6 sm:px-12 lg:flex-row lg:items-end lg:justify-between">
        <div key={current.id} className="max-w-2xl animate-fade-in">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 lab-font-mono text-xs text-white/60">
            <span className="tabular-nums text-white/85">{formatDate(current.createdAt)}</span>
            <span className="text-white/40">|</span>
            <span>{displayCategoryName(current.category.slug, current.category.name)}</span>
            {current.version ? <span className="text-white/45">{current.version}</span> : null}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            <Link href={`/resources/${current.id}`} className="transition-colors hover:text-white">
              {current.name}
            </Link>
          </h2>
          <p className="mt-2 line-clamp-1 text-sm text-[#cecece]">{current.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-sm border border-white/25 px-2.5 py-0.5 lab-font-mono text-[10px] text-white/80">
              {displayCategoryName(current.category.slug, current.category.name)}
            </span>
            {current.resourceTags.slice(0, 3).map(({ tag }) => (
              <span
                key={tag.id}
                className="rounded-sm border border-white/20 px-2.5 py-0.5 lab-font-mono text-[10px] text-white/65"
              >
                {tag.name}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 lg:items-end">
          <Link
            href="/resources"
            className="lab-font-mono text-xs tracking-wider text-white/85 transition-colors hover:text-white"
          >
            More Works ↗
          </Link>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="作品位置">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`第 ${i + 1} 个：${item.name}`}
                onClick={() => setActive(i)}
                className={`h-1 rounded-full transition-all duration-300 ${
                  i === active ? "w-7 bg-white" : "w-3 bg-white/25 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
