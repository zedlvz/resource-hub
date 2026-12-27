import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api";
import { getProductCoverUrl } from "@/lib/product-media";

import { SiteHeaderView, type HeaderNavData } from "./SiteHeaderView";

/** 顶栏悬停面板数据：5 分钟缓存，避免每次请求重复查分类与精选。 */
const getHeaderNavData = unstable_cache(
  async (): Promise<HeaderNavData> => {
    const [categories, picks] = await Promise.all([
      prisma.category.findMany({
        where: { resources: { some: { status: "approved" } } },
        orderBy: [{ sort: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true },
        take: 20,
      }),
      prisma.resource.findMany({
        where: { status: "approved", featured: true },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 4,
        select: { id: true, name: true, tagline: true, coverUrl: true, officialUrl: true },
      }),
    ]);

    return {
      categories,
      picks: picks.map((p) => ({
        id: p.id,
        name: p.name,
        tagline: p.tagline,
        cover: getProductCoverUrl({
          name: p.name,
          officialUrl: p.officialUrl,
          coverUrl: p.coverUrl,
        }),
      })),
    };
  },
  ["site-header-nav-data"],
  { revalidate: 300 },
);

export async function SiteHeader() {
  const [user, navData] = await Promise.all([requireUser(), getHeaderNavData()]);
  return <SiteHeaderView user={user ? { role: user.role } : null} navData={navData} />;
}
