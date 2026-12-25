import Link from "next/link";

import { LabHero } from "@/components/home/lab/LabHero";
import { LabVisionSection } from "@/components/home/lab/LabVisionSection";
import { LabWorksGallery } from "@/components/home/lab/LabWorksGallery";
import { Reveal } from "@/components/home/lab/Reveal";
import { HotTenList } from "@/components/home/HotTenList";
import { ResourceCard } from "@/components/ResourceCard";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db";
import { getCategorySummaries, getHotTenResources } from "@/lib/home-service";
import { listResources, RESOURCE_CARD_SELECT, type ResourceCardData } from "@/lib/resource-service";
import { WEEKLY_PICK_IDS } from "@/lib/weekly-picks";

export const dynamic = "force-dynamic";

const SECTION_SIZE = 3;

function dedupeTop(items: ResourceCardData[], limit: number) {
  const seen = new Set<string>();
  const out: ResourceCardData[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export default async function HomePage() {
  const [featured, latest, hot, categories, stats, weeklyPicks, hotTen] = await Promise.all([
    prisma.resource.findMany({
      where: { status: "approved", featured: true },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: SECTION_SIZE,
      select: RESOURCE_CARD_SELECT,
    }),
    listResources({ sort: "latest", page: 1, pageSize: SECTION_SIZE }),
    listResources({ sort: "hot", page: 1, pageSize: SECTION_SIZE }),
    prisma.category.findMany({
      orderBy: [{ sort: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isFeatured: true },
    }),
    prisma.resource.aggregate({
      where: { status: "approved" },
      _count: { _all: true },
      _sum: { ratingCount: true, viewsCount: true },
    }),
    prisma.resource.findMany({
      where: { id: { in: WEEKLY_PICK_IDS }, status: "approved" },
      select: RESOURCE_CARD_SELECT,
    }),
    getHotTenResources(),
  ]);

  const summaries = await getCategorySummaries(categories);

  const statsItems = [
    { label: "已收录", value: stats._count._all },
    { label: "累计评分", value: stats._sum.ratingCount ?? 0 },
    { label: "累计浏览", value: stats._sum.viewsCount ?? 0 },
  ];

  // 选品画廊优先用本周选品（自带真实产品封面）；界面感强的产品排前，Logo 类封面靠后
  const GALLERY_PRIORITY = [
    "open-webui",
    "uptime-kuma",
    "immich",
    "rustdesk",
    "joplin",
    "comfyui",
    "ripgrep",
    "ollama",
  ];
  const orderedPicks = [...weeklyPicks].sort((a, b) => {
    const rank = (name: string) => {
      const n = name.toLowerCase();
      const idx = GALLERY_PRIORITY.findIndex((p) => n.includes(p));
      return idx === -1 ? 99 : idx;
    };
    return rank(a.name) - rank(b.name);
  });
  const galleryItems =
    orderedPicks.length > 0 ? orderedPicks : dedupeTop([...featured, ...hot.items], 8);

  const newsItems = latest.items.slice(0, 3).map((item) => ({
    id: item.id,
    name: item.name,
    createdAt: item.createdAt.toISOString(),
  }));

  const sections = [
    {
      key: "featured",
      title: "精选资源",
      items: featured,
      href: "/resources?sort=rating",
    },
    {
      key: "latest",
      title: "最新收录",
      items: latest.items,
      href: "/resources?sort=latest",
    },
    {
      key: "hot",
      title: "热门浏览",
      items: hot.items,
      href: "/resources?sort=hot",
    },
  ];

  return (
    <div className="lab-theme bg-black text-white">
      <LabHero news={newsItems} stats={statsItems} />

      <LabWorksGallery items={galleryItems} />

      <LabVisionSection />

      {/* 资源索引区：保留搜索优先与信息密度，统一冷黑蓝实验室视觉 */}
      <div id="index" className="space-y-20 bg-[#030507] px-5 py-24 sm:px-10 lg:px-16">
        <Reveal className="mx-auto max-w-[1360px]">
          <section aria-labelledby="lab-categories" className="w-full">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="lab-font-mono text-[10px] tracking-[0.22em] text-white/45">
                  03 — DIRECTORY
                </p>
                <h2
                  id="lab-categories"
                  className="mt-2 text-2xl font-semibold tracking-tight text-white"
                >
                  分类入口
                </h2>
              </div>
              <Link
                href="/resources"
                className="lab-font-mono text-xs text-white/70 transition-colors hover:text-white"
              >
                All Resources ↗
              </Link>
            </div>

            {categories.length === 0 ? (
              <EmptyState
                kind="empty"
                tone="dusk"
                title="暂无分类"
                description="分类创建后会显示在这里。"
                className="py-8"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {categories.map((category, index) => (
                  <Link
                    key={category.id}
                    href={`/resources?category=${encodeURIComponent(category.slug)}`}
                    className="group flex flex-col justify-between border border-dusk-line bg-dusk-surface p-4 transition-colors hover:border-white/60 hover:bg-[#141b24]"
                  >
                    <div className="flex items-center justify-between lab-font-mono text-[10px] text-white/45 group-hover:text-white/80">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <span className="tabular-nums">
                        {String(summaries[category.slug]?.count ?? 0).padStart(3, "0")}
                      </span>
                    </div>
                    <p className="mt-5 truncate text-sm font-medium text-white group-hover:text-[#8fb0ff]">
                      {category.name}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </Reveal>

        {hotTen.length > 0 ? (
          <Reveal className="mx-auto max-w-[1360px]">
            <section aria-labelledby="lab-hot-ten" className="w-full">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="lab-font-mono text-[10px] tracking-[0.22em] text-white/45">
                    04 — TRENDING
                  </p>
                  <h2
                    id="lab-hot-ten"
                    className="mt-2 text-2xl font-semibold tracking-tight text-white"
                  >
                    10 日热榜
                  </h2>
                </div>
                <p className="lab-font-mono text-[11px] text-white/45">
                  近 10 日浏览优先，不足 10 条按累计热度补齐
                </p>
              </div>
              <HotTenList items={hotTen} />
            </section>
          </Reveal>
        ) : null}

        <div className="mx-auto max-w-[1360px] space-y-16">
          {sections.map((section, sIdx) => (
            <Reveal key={section.key}>
              <section id={`home-${section.key}`} aria-labelledby={`home-${section.key}`}>
                <div className="mb-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="lab-font-mono text-[10px] tracking-[0.22em] text-white/45">
                      {String(5 + sIdx).padStart(2, "0")} — COLLECTION
                    </p>
                    <h2
                      id={`home-${section.key}`}
                      className="mt-2 text-2xl font-semibold tracking-tight text-white"
                    >
                      {section.title}
                    </h2>
                  </div>
                  <Link
                    href={section.href}
                    className="lab-font-mono text-xs text-white/70 transition-colors hover:text-white"
                  >
                    More ↗
                  </Link>
                </div>
                {section.items.length === 0 ? (
                  <EmptyState
                    kind="empty"
                    tone="dusk"
                    title={`暂无${section.title}`}
                    description="资源通过审核后会出现在这里。"
                    className="py-8"
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((resource) => (
                      <ResourceCard key={resource.id} resource={resource} />
                    ))}
                  </div>
                )}
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}
