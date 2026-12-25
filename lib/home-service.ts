import { prisma } from "@/lib/db";
import { RESOURCE_CARD_SELECT, type ResourceCardData } from "@/lib/resource-service";

export type CategorySummary = {
  count: number;
  items: ResourceCardData[];
};

export type HotTenItem = ResourceCardData & { recentViews: number };

const HOT_WINDOW_DAYS = 10;
const HOT_LIMIT = 10;

/** 分类轮盘右侧摘要：各分类（及 all 汇总）的 approved 数量与前 3 个代表资源。 */
export async function getCategorySummaries(
  categories: { id: string; slug: string }[],
): Promise<Record<string, CategorySummary>> {
  const countRows = await prisma.resource.groupBy({
    by: ["categoryId"],
    where: { status: "approved" },
    _count: { _all: true },
  });
  const countMap = new Map(countRows.map((row) => [row.categoryId, row._count._all]));
  const totalCount = countRows.reduce((sum, row) => sum + row._count._all, 0);

  const repWhere = { status: "approved" as const };
  const repOrder = [
    { pinned: "desc" as const },
    { featured: "desc" as const },
    { viewsCount: "desc" as const },
  ];

  const [allItems, ...categoryItems] = await Promise.all([
    prisma.resource.findMany({
      where: repWhere,
      orderBy: repOrder,
      take: 3,
      select: RESOURCE_CARD_SELECT,
    }),
    ...categories.map((category) =>
      prisma.resource.findMany({
        where: { ...repWhere, categoryId: category.id },
        orderBy: repOrder,
        take: 3,
        select: RESOURCE_CARD_SELECT,
      }),
    ),
  ]);

  const result: Record<string, CategorySummary> = {
    all: { count: totalCount, items: allItems },
  };
  categories.forEach((category, index) => {
    result[category.slug] = {
      count: countMap.get(category.id) ?? 0,
      items: categoryItems[index],
    };
  });
  return result;
}

/** 10 日热榜：近 10 日 resourceView 浏览次数优先，不足 10 条按累计浏览/收藏补齐。 */
export async function getHotTenResources(): Promise<HotTenItem[]> {
  const since = new Date(Date.now() - HOT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const viewRows = await prisma.resourceView.groupBy({
    by: ["resourceId"],
    where: { viewedAt: { gte: since } },
    _count: { _all: true },
  });
  const recentMap = new Map(viewRows.map((row) => [row.resourceId, row._count._all]));
  const rankedIds = viewRows
    .sort((a, b) => b._count._all - a._count._all)
    .map((row) => row.resourceId);

  const recentResources = rankedIds.length
    ? await prisma.resource.findMany({
        where: { id: { in: rankedIds.slice(0, HOT_LIMIT) }, status: "approved" },
        select: RESOURCE_CARD_SELECT,
      })
    : [];
  const resourceMap = new Map(recentResources.map((item) => [item.id, item]));
  const orderedRecent: ResourceCardData[] = [];
  for (const id of rankedIds) {
    const item = resourceMap.get(id);
    if (item) orderedRecent.push(item);
    if (orderedRecent.length >= HOT_LIMIT) break;
  }

  if (orderedRecent.length >= HOT_LIMIT) {
    return orderedRecent.map((item) => ({ ...item, recentViews: recentMap.get(item.id) ?? 0 }));
  }

  const existingIds = new Set(orderedRecent.map((item) => item.id));
  const fallback = await prisma.resource.findMany({
    where: { status: "approved", id: { notIn: Array.from(existingIds) } },
    orderBy: [{ viewsCount: "desc" }, { favoritesCount: "desc" }, { createdAt: "desc" }],
    take: HOT_LIMIT - orderedRecent.length,
    select: RESOURCE_CARD_SELECT,
  });

  return [...orderedRecent, ...fallback].map((item) => ({
    ...item,
    recentViews: recentMap.get(item.id) ?? 0,
  }));
}
