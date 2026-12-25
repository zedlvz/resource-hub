"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface IndexCategory {
  id: string;
  name: string;
  slug: string;
  isFeatured: boolean;
}

export interface IndexTopResource {
  id: string;
  name: string;
  viewsCount: number;
}

const QUICK_LINKS = [
  { label: "高分榜", href: "/resources?sort=rating" },
  { label: "最新", href: "/resources?sort=latest" },
  { label: "热门", href: "/resources?sort=hot" },
  { label: "在线工具", href: "/tools" },
];

export function SiteIndexNav({
  categories,
  approvedCount = 0,
  topResources = [],
}: {
  categories: IndexCategory[];
  approvedCount?: number;
  topResources?: IndexTopResource[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category");
  const activeSort = searchParams.get("sort");
  const onList = pathname === "/resources";
  const allActive = onList && !activeCategory;

  const items = [
    { key: "", label: "全部资源", href: "/resources", active: allActive },
    ...categories.map((category) => ({
      key: category.slug,
      label: category.name,
      href: `/resources?category=${encodeURIComponent(category.slug)}`,
      active: onList && activeCategory === category.slug,
    })),
  ];

  return (
    <>
      {/* Tablet / mobile: horizontal category strip */}
      <nav
        aria-label="分类索引"
        className="-mx-4 border-b border-line bg-surface px-4 py-2 sm:-mx-6 sm:px-6 lg:hidden"
      >
        <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => (
            <Link
              key={item.key || "all"}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center rounded-sm border-l-2 px-3 text-13 transition-colors duration-120 ease-out",
                item.active
                  ? "border-primary bg-primary-tint font-medium text-primary-hover"
                  : "border-transparent text-ink-secondary hover:border-line-strong hover:bg-subtle hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Desktop: sticky full-height index sidebar */}
      <aside aria-label="分类索引与热榜" className="hidden w-sidebar shrink-0 lg:block">
        <div className="sticky top-[84px] flex h-[calc(100vh-104px)] flex-col rounded-md border border-line bg-surface p-2.5">
          <div className="shrink-0 px-2 pb-1.5 pt-0.5 text-12 font-medium text-ink-muted">
            分类索引
          </div>
          <nav
            aria-label="资源分类"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-0.5"
          >
            <div className="flex min-h-full flex-1 flex-col">
              {items.map((item) => (
                <Link
                  key={item.key || "all"}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "flex min-h-8 flex-1 items-center justify-between gap-2 border-l-2 px-3 py-1 text-base transition-colors duration-120 ease-out",
                    item.active
                      ? "border-primary bg-primary-tint font-medium text-primary-hover"
                      : "border-transparent text-ink-secondary hover:border-line-strong hover:bg-subtle hover:text-ink",
                  )}
                >
                  <span className="truncate">{item.label}</span>
                  {categories.find((c) => c.slug === item.key)?.isFeatured && (
                    <Badge variant="accent" className="h-6 px-2.5 text-12">
                      精选
                    </Badge>
                  )}
                </Link>
              ))}
            </div>
          </nav>

          <div className="shrink-0 space-y-2.5 pt-2">
            <div className="border-t border-line pt-2.5">
              <p className="mb-1.5 px-1 text-12 font-medium text-ink-muted">快捷入口</p>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_LINKS.map((link) => {
                  const active =
                    link.href === "/tools"
                      ? pathname === "/tools"
                      : onList && activeSort === link.href.split("=")[1];
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      className={cn(
                        "flex items-center justify-center rounded-sm border px-2 py-1.5 text-12 transition-colors",
                        active
                          ? "border-primary/60 bg-primary-tint text-primary-hover"
                          : "border-line bg-canvas/50 text-ink-secondary hover:border-line-strong hover:text-ink",
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            {topResources.length > 0 ? (
              <div className="border-t border-line pt-2">
                <div className="mb-1 flex items-center justify-between px-1">
                  <p className="text-12 font-medium text-ink-muted">本周热榜 Top 5</p>
                  <Link href="/resources?sort=hot" className="text-11 text-primary hover:underline">
                    更多
                  </Link>
                </div>
                <ol className="space-y-0.5">
                  {topResources.map((item, idx) => (
                    <li key={item.id}>
                      <Link
                        href={`/resources/${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-xs px-1.5 py-1 text-12 text-ink-secondary hover:bg-subtle hover:text-ink"
                        title={item.name}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="w-3 shrink-0 font-mono text-11 text-primary">
                            {idx + 1}
                          </span>
                          <span className="truncate">{item.name}</span>
                        </span>
                        <span className="shrink-0 font-mono text-11 text-ink-muted">
                          {item.viewsCount}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>

          <div className="mt-auto shrink-0 space-y-2 border-t border-line pt-2.5">
            <p className="px-1 text-12 text-ink-muted">
              已收录{" "}
              <strong className="font-mono text-ink">{approvedCount.toLocaleString()}</strong>{" "}
              个资源
            </p>
            <Link
              href="/submit"
              className="flex min-h-9 items-center justify-center rounded-sm border border-primary bg-primary px-3 text-13 font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              提交资源
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
