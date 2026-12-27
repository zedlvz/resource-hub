import { createHash } from "crypto";
import type { Prisma } from "@prisma/client";

import type { SessionUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import { PLATFORMS, RESOURCE_TYPES } from "@/lib/validation";

const VIEW_DEDUPE_WINDOW_MS = 10 * 60 * 1000;
const RELATED_LIMIT = 6;

export const RESOURCE_CARD_SELECT = {
  id: true,
  name: true,
  tagline: true,
  iconUrl: true,
  coverUrl: true,
  resourceType: true,
  platforms: true,
  licenseType: true,
  isOpenSource: true,
  version: true,
  categoryId: true,
  officialUrl: true,
  viewsCount: true,
  favoritesCount: true,
  ratingAvg: true,
  ratingCount: true,
  featured: true,
  pinned: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  resourceTags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
} satisfies Prisma.ResourceSelect;

export type ResourceCardData = Prisma.ResourceGetPayload<{ select: typeof RESOURCE_CARD_SELECT }>;

export type ListFilters = {
  keyword?: string;
  category?: string;
  type?: string;
  platform?: string;
  license?: string;
  sort?: string;
  page: number;
  pageSize: number;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function resolveCategoryId(value: string): Promise<string | null> {
  const category = await prisma.category.findFirst({
    where: isUuid(value) ? { OR: [{ id: value }, { slug: value }] } : { slug: value },
    select: { id: true },
  });
  return category?.id ?? null;
}

async function buildListWhereAndOrder(filters: Omit<ListFilters, "page" | "pageSize">): Promise<{
  where: Prisma.ResourceWhereInput | null;
  orderBy: Prisma.ResourceOrderByWithRelationInput[];
}> {
  const where: Prisma.ResourceWhereInput = { status: "approved" };

  const keyword = filters.keyword?.trim();
  if (keyword) {
    where.OR = [
      { name: { contains: keyword, mode: "insensitive" } },
      { tagline: { contains: keyword, mode: "insensitive" } },
      { description: { contains: keyword, mode: "insensitive" } },
    ];
  }
  if (filters.category) {
    const categoryId = await resolveCategoryId(filters.category);
    if (!categoryId) return { where: null, orderBy: [] };
    where.categoryId = categoryId;
  }
  if (filters.type && (RESOURCE_TYPES as readonly string[]).includes(filters.type)) {
    where.resourceType = filters.type as (typeof RESOURCE_TYPES)[number];
  }
  if (filters.platform && (PLATFORMS as readonly string[]).includes(filters.platform)) {
    where.platforms = { has: filters.platform };
  }
  if (filters.license) {
    where.licenseType = { equals: filters.license, mode: "insensitive" };
  }

  const orderBy: Prisma.ResourceOrderByWithRelationInput[] =
    filters.sort === "hot"
      ? [{ viewsCount: "desc" }, { favoritesCount: "desc" }, { createdAt: "desc" }]
      : filters.sort === "rating"
        ? [
            { ratingAvg: { sort: "desc", nulls: "last" } },
            { ratingCount: "desc" },
            { createdAt: "desc" },
          ]
        : [{ createdAt: "desc" }];
  return { where, orderBy };
}

export async function listResources(filters: ListFilters) {
  const { where, orderBy } = await buildListWhereAndOrder(filters);
  if (!where) {
    return { items: [], page: filters.page, pageSize: filters.pageSize, total: 0 };
  }
  const [items, total] = await Promise.all([
    prisma.resource.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      select: RESOURCE_CARD_SELECT,
    }),
    prisma.resource.count({ where }),
  ]);
  return { items, page: filters.page, pageSize: filters.pageSize, total };
}

/** 3D 卡环完整精简列表（复用同一筛选/排序逻辑，不受 20 条分页限制，不查 description 长文本） */
export const RING_RESOURCE_SELECT = {
  id: true,
  name: true,
  tagline: true,
  iconUrl: true,
  coverUrl: true,
  category: { select: { slug: true, name: true } },
} satisfies Prisma.ResourceSelect;

export async function listRingResources(
  filters: Omit<ListFilters, "page" | "pageSize"> & { limit?: number },
) {
  const limit = Math.min(2000, Math.max(1, Math.floor(filters.limit ?? 2000)));
  const { where, orderBy } = await buildListWhereAndOrder(filters);
  if (!where) return { items: [], total: 0 };
  const [items, total] = await Promise.all([
    prisma.resource.findMany({
      where,
      orderBy,
      take: limit,
      select: RING_RESOURCE_SELECT,
    }),
    prisma.resource.count({ where }),
  ]);
  return { items, total };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  return (forwarded?.split(",")[0] ?? headers.get("x-real-ip") ?? "local").trim();
}

export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${ip}:${process.env.NEXTAUTH_SECRET ?? "local-dev"}`)
    .digest("hex")
    .slice(0, 64);
}

async function recordView(id: string, user: SessionUser | null, ipHash: string): Promise<boolean> {
  const cutoff = new Date(Date.now() - VIEW_DEDUPE_WINDOW_MS);
  const recent = await prisma.resourceView.findFirst({
    where: {
      resourceId: id,
      viewedAt: { gte: cutoff },
      ...(user ? { OR: [{ userId: user.id }, { ipHash }] } : { ipHash }),
    },
    select: { id: true },
  });
  if (recent) return false;

  await prisma.$transaction([
    prisma.resource.update({ where: { id }, data: { viewsCount: { increment: 1 } } }),
    prisma.resourceView.create({ data: { resourceId: id, userId: user?.id ?? null, ipHash } }),
  ]);
  return true;
}

export async function getRelatedResources(id: string, categoryId: string, tagIds: string[]) {
  return prisma.resource.findMany({
    where: {
      status: "approved",
      id: { not: id },
      OR: [
        { categoryId },
        ...(tagIds.length > 0 ? [{ resourceTags: { some: { tagId: { in: tagIds } } } }] : []),
      ],
    },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: RELATED_LIMIT,
    select: RESOURCE_CARD_SELECT,
  });
}

export async function getResourceDetail(id: string, user: SessionUser | null, ipHash: string) {
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: {
      ...RESOURCE_CARD_SELECT,
      description: true,
      githubUrl: true,
      docsUrl: true,
      downloadUrl: true,
      tutorialUrl: true,
      screenshots: true,
      status: true,
      reportStatus: true,
      reviewNote: true,
      reviewedAt: true,
      submitterId: true,
      submitter: { select: { id: true, nickname: true } },
    },
  });
  if (!resource) return null;

  const canSeeUnapproved = user && (user.role === "admin" || user.id === resource.submitterId);
  if (resource.status !== "approved" && !canSeeUnapproved) return null;

  const counted = resource.status === "approved" ? await recordView(id, user, ipHash) : false;
  const [related, favorite, rating] = await Promise.all([
    // 详情页「替代品」限定同分类；原 getRelatedResources 保持不变供相关推荐 API 使用。
    prisma.resource.findMany({
      where: { status: "approved", id: { not: id }, categoryId: resource.categoryId },
      orderBy: [{ featured: "desc" }, { viewsCount: "desc" }, { createdAt: "desc" }],
      take: RELATED_LIMIT,
      select: RESOURCE_CARD_SELECT,
    }),
    user
      ? prisma.favorite.findUnique({
          where: { userId_resourceId: { userId: user.id, resourceId: id } },
          select: { id: true },
        })
      : Promise.resolve(null),
    user
      ? prisma.rating.findUnique({
          where: { userId_resourceId: { userId: user.id, resourceId: id } },
          select: { score: true },
        })
      : Promise.resolve(null),
  ]);

  return {
    resource: { ...resource, viewsCount: resource.viewsCount + (counted ? 1 : 0) },
    related,
    isFavorited: Boolean(favorite),
    myRating: rating?.score ?? null,
  };
}
