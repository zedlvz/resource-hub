"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";

import OptionWheel from "@/components/effects/OptionWheel/OptionWheel";
import { StarCtaLink } from "@/components/effects/MotionPrimitives";
import type { CategorySummary } from "@/lib/home-service";

export interface CategoryWheelItem {
  name: string;
  slug: string;
  isFeatured: boolean;
}

/** 首页分类入口：弧形滚轮选择器，选中后右侧展示资源数、代表资源与分类列表入口。 */
export function CategoryWheel({
  categories,
  summaries,
}: {
  categories: CategoryWheelItem[];
  summaries?: Record<string, CategorySummary>;
}) {
  const items = useMemo(() => ["全部资源", ...categories.map((c) => c.name)], [categories]);
  const [selected, setSelected] = useState(0);
  const category = selected > 0 ? categories[selected - 1] : null;
  const href = category ? `/resources?category=${encodeURIComponent(category.slug)}` : "/resources";
  const summary = summaries?.[category ? category.slug : "all"];

  return (
    <div className="rounded-lg border border-dusk-line bg-dusk-surface p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
        <div className="h-[216px] w-full shrink-0 sm:w-[340px] lg:w-[400px]">
          <OptionWheel
            items={items}
            defaultSelected={0}
            onChange={(index) => setSelected(index)}
            textColor="var(--dusk-ink-muted)"
            activeColor="var(--dusk-ink)"
            fontSize={1.125}
            spacing={2.2}
            curve={1}
            tilt={14}
            blur={0}
            maxFps={30}
            fade={0.28}
            minOpacity={0.08}
            smoothing={160}
            center
            loop
            draggable
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center sm:border-l sm:border-dusk-line sm:pl-6">
          <div className="flex flex-wrap items-center gap-2">
            <p className="display text-dusk-ink">{category ? category.name : "全部资源"}</p>
            {category?.isFeatured ? (
              <span className="rounded-sm border border-dusk-line-strong px-1.5 py-0.5 text-12 text-dusk-accent-ink">
                精选
              </span>
            ) : null}
          </div>
          {summary ? (
            <div className="mt-3 space-y-3">
              <p className="text-13 text-dusk-muted">
                已收录 <span className="font-semibold text-dusk-ink">{summary.count}</span> 个资源
              </p>
              {summary.count === 0 ? (
                <p className="text-13 text-dusk-muted">
                  该分类暂未收录资源，欢迎前往提交或看看其他分类。
                </p>
              ) : summary.items.length > 0 ? (
                <ul className="space-y-1.5" aria-label="代表资源">
                  {summary.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/resources/${item.id}`}
                        className="group flex items-baseline gap-2 rounded-sm py-0.5 text-13 text-dusk-ink transition-colors hover:text-dusk-accent-ink"
                      >
                        <span className="shrink-0 font-medium">{item.name}</span>
                        <span className="min-w-0 truncate text-12 text-dusk-muted group-hover:text-dusk-secondary">
                          {item.tagline}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <div className="mt-4 w-fit">
            <StarCtaLink href={href} magnet>
              <span className="inline-flex items-center gap-1.5">
                {category ? `进入${category.name}` : "进入资源列表"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </StarCtaLink>
          </div>
        </div>
      </div>
    </div>
  );
}
