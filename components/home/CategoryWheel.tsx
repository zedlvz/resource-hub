"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useState } from "react";

import { ResourceIcon } from "@/components/ResourceIcon";
import { StarCtaLink } from "@/components/effects/MotionPrimitives";
import type { CategorySummary } from "@/lib/home-service";
import { cn } from "@/lib/utils";

export interface CategoryWheelItem {
  name: string;
  slug: string;
  isFeatured: boolean;
}

/** 首页分类入口：清晰的分类选择面板 + 右侧实时摘要，替代带模糊渐隐的 3D 滚轮。 */
export function CategoryWheel({
  categories,
  summaries,
}: {
  categories: CategoryWheelItem[];
  summaries?: Record<string, CategorySummary>;
}) {
  const [selected, setSelected] = useState(0);
  const category = selected > 0 ? categories[selected - 1] : null;
  const href = category ? `/resources?category=${encodeURIComponent(category.slug)}` : "/resources";
  const summary = summaries?.[category ? category.slug : "all"];

  const tabs = [
    { name: "全部资源", slug: "", count: summaries?.all?.count },
    ...categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      count: summaries?.[c.slug]?.count,
    })),
  ];

  return (
    <div className="rounded-lg border border-dusk-line bg-dusk-surface p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div
          className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:w-[380px] lg:grid-cols-2 xl:w-[420px]"
          role="group"
          aria-label="分类选择"
        >
          {tabs.map((tab, index) => {
            const active = selected === index;
            return (
              <button
                key={tab.slug || "__all"}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(index)}
                className={cn(
                  "group flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors duration-150",
                  active
                    ? "border-dusk-accent bg-dusk-bg text-dusk-ink"
                    : "border-dusk-line bg-dusk-bg text-dusk-ink-secondary hover:border-dusk-line-strong hover:text-dusk-ink",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-sm text-[11px] font-semibold",
                      active ? "bg-dusk-accent text-white" : "bg-dusk-surface text-dusk-accent-ink",
                    )}
                  >
                    {tab.name.slice(0, 1)}
                  </span>
                  <span className="truncate text-13 font-medium">{tab.name}</span>
                </span>
                {typeof tab.count === "number" ? (
                  <span className="meta shrink-0 text-12 text-dusk-muted">{tab.count}</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-md border border-dusk-line bg-dusk-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="display text-dusk-ink">{category ? category.name : "全部资源"}</p>
              {category?.isFeatured ? (
                <span className="rounded-sm border border-dusk-line-strong px-1.5 py-0.5 text-12 text-dusk-accent-ink">
                  精选
                </span>
              ) : null}
            </div>
            {summary ? (
              <span className="text-12 text-dusk-muted">
                共 <span className="meta font-semibold text-dusk-ink">{summary.count}</span> 个资源
              </span>
            ) : null}
          </div>

          {summary && summary.items.length > 0 ? (
            <ul className="mt-2 divide-y divide-dusk-line" aria-label="代表资源">
              {summary.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/resources/${item.id}`}
                    className="group flex items-center gap-3 py-2.5 transition-colors hover:text-dusk-accent-ink"
                  >
                    <ResourceIcon name={item.name} iconUrl={item.iconUrl} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-13 font-medium text-dusk-ink group-hover:text-dusk-accent-ink">
                        {item.name}
                      </p>
                      <p className="truncate text-12 text-dusk-muted">{item.tagline}</p>
                    </div>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-dusk-muted transition-transform group-hover:translate-x-0.5 group-hover:text-dusk-accent-ink"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-3 flex items-center justify-between gap-3 pt-1">
            {summary && summary.count === 0 ? (
              <p className="text-12 text-dusk-muted">该分类暂未收录资源</p>
            ) : (
              <span />
            )}
            <StarCtaLink href={href} magnet={false}>
              <span className="inline-flex items-center gap-1.5">
                {category ? `进入${category.name}` : "浏览全部资源"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </StarCtaLink>
          </div>
        </div>
      </div>
    </div>
  );
}
