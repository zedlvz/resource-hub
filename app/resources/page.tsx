import { type FilterValues } from "@/components/ResourceFilters";
import { SpatialGalleryResults } from "@/components/spatial/hud/SpatialGalleryResults";
import type { SpatialCardItem } from "@/components/spatial/types";
import { displayCategoryName } from "@/lib/category-display";
import { RESOURCE_TYPE_LABELS } from "@/lib/labels";
import { getProductCoverUrl } from "@/lib/product-media";
import { listResources, listRingResources } from "@/lib/resource-service";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const SORTS = ["latest", "hot", "rating"] as const;

type SearchParams = Record<string, string | string[] | undefined>;

function single(params: SearchParams, key: string): string {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

/**
 * 纯服务端结果区：2D 视图用 20 条分页 cards，3D 卡环用不受分页限制的精简列表 ringItems（上限 2000）。
 * 两者 SSR 同步直出，首屏无闪烁；筛选 URL 变化时随 React 服务端渲染自动更新。
 */
export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sort = SORTS.includes(single(params, "sort") as (typeof SORTS)[number])
    ? single(params, "sort")
    : "latest";
  const values: FilterValues = {
    keyword: single(params, "keyword"),
    category: single(params, "category"),
    type: single(params, "type"),
    platform: single(params, "platform"),
    license: single(params, "license"),
    sort,
  };
  const page = Math.max(1, Number.parseInt(single(params, "page"), 10) || 1);

  const [result, ringResult, categories] = await Promise.all([
    listResources({ ...values, page, pageSize: PAGE_SIZE }),
    listRingResources({ ...values, limit: 2000 }),
    prisma.category.findMany({
      orderBy: { sort: "asc" },
      select: { name: true, slug: true },
    }),
  ]);

  const activeLabels: string[] = [];
  if (values.keyword) activeLabels.push(`关键词：${values.keyword}`);
  if (values.category) {
    const cat = categories.find((item) => item.slug === values.category);
    const label = cat ? displayCategoryName(cat.slug, cat.name) : values.category;
    activeLabels.push(`分类：${label}`);
  }
  if (values.type) activeLabels.push(`类型：${RESOURCE_TYPE_LABELS[values.type] ?? values.type}`);
  if (values.platform) activeLabels.push(`平台：${values.platform}`);
  if (values.license) activeLabels.push(`授权：${values.license}`);
  const hasFilters = activeLabels.length > 0;
  const activeSortLabel = sort === "latest" ? "最新收录" : sort === "hot" ? "热门浏览" : "高分优先";

  const cards: SpatialCardItem[] = result.items.map((item) => ({
    id: item.id,
    name: item.name,
    tagline: item.tagline,
    categorySlug: item.category.slug,
    categoryName: displayCategoryName(item.category.slug, item.category.name),
    href: `/resources/${item.id}`,
    logoUrl: `/icons-cache/${item.id}.webp`,
    coverUrl: getProductCoverUrl(item) ?? item.coverUrl,
  }));

  const ringItems: SpatialCardItem[] = ringResult.items.map((item) => ({
    id: item.id,
    name: item.name,
    tagline: item.tagline,
    categorySlug: item.category.slug,
    categoryName: displayCategoryName(item.category.slug, item.category.name),
    href: `/resources/${item.id}`,
    logoUrl: `/icons-cache/${item.id}.webp`,
    coverUrl: null,
  }));

  return (
    <SpatialGalleryResults
      cards={cards}
      ringItems={ringItems}
      total={result.total}
      page={result.page}
      pageSize={result.pageSize}
      values={values}
      activeLabels={activeLabels}
      hasFilters={hasFilters}
      sortLabel={activeSortLabel}
    />
  );
}
