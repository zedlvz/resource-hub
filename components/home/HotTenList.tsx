import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { HotTenItem } from "@/lib/home-service";

/** 10 日热榜紧凑列表：近 10 日浏览优先，不足按累计热度补齐。 */
export function HotTenList({ items }: { items: HotTenItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-md border border-dusk-line bg-dusk-surface">
      <div className="divide-y divide-dusk-line">
        {items.map((item, index) => (
          <Link
            key={item.id}
            href={`/resources/${item.id}`}
            className="flex items-center gap-3 px-4 py-3 transition-colors duration-120 hover:bg-dusk-bg sm:px-5"
          >
            <span
              className={`meta w-7 shrink-0 text-center text-base font-semibold ${
                index < 3 ? "text-dusk-accent-ink" : "text-dusk-muted"
              }`}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-dusk-ink">{item.name}</span>
                {item.featured ? <Badge variant="accent">精选</Badge> : null}
              </div>
              <p className="mt-0.5 truncate text-12 text-dusk-muted">{item.tagline}</p>
            </div>
            <span className="hidden shrink-0 rounded-sm border border-dusk-line px-2 py-0.5 text-12 text-dusk-secondary sm:inline-block">
              {item.category.name}
            </span>
            <div className="meta shrink-0 text-right text-12 text-dusk-muted">
              {item.recentViews > 0 ? (
                <span className="text-dusk-ink">近10日 {item.recentViews} 次浏览</span>
              ) : (
                <span>累计 {item.viewsCount} 浏览</span>
              )}
              <span className="ml-2 hidden md:inline">· {item.favoritesCount} 收藏</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
