"use client";

import { useParams } from "next/navigation";

import { detailNavStep } from "@/components/spatial/detailNav";
import { useSpatial } from "@/components/spatial/SpatialProvider";

/**
 * 详情路由 Suspense 兜底期间的极简上/下一条切换器：与 SpatialDetailHud 右上控件同位置同尺寸，
 * 直接复用 detailNav 模块级 pending 序号步进，保证快速连点/连按"下一条"不丢步。
 */
export function SpatialDetailQuickNav() {
  const params = useParams<{ id?: string }>();
  const { getLastFocus } = useSpatial();
  const ids = getLastFocus()?.siblingIds ?? [];
  const id = typeof params?.id === "string" ? params.id : "";
  const idx = Math.max(0, ids.indexOf(id));
  if (ids.length < 2) return null;

  return (
    <div
      data-spatial-detail-quicknav=""
      data-spatial-hud-interactive=""
      className="pointer-events-auto fixed right-5 top-[100px] z-[120] flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/65 sm:right-10"
    >
      <span className="tabular-nums text-white/90">
        {String(idx + 1).padStart(2, "0")} / {String(ids.length).padStart(2, "0")}
      </span>
      <span aria-hidden="true" className="text-white/25">
        —
      </span>
      <button
        type="button"
        aria-label="上一条资源"
        onClick={() => detailNavStep(-1)}
        className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-[#080b0d]/70 backdrop-blur-xl transition-colors hover:border-white/60 hover:text-white"
      >
        ←
      </button>
      <button
        type="button"
        aria-label="下一条资源"
        onClick={() => detailNavStep(1)}
        className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-[#080b0d]/70 backdrop-blur-xl transition-colors hover:border-white/60 hover:text-white"
      >
        →
      </button>
    </div>
  );
}
