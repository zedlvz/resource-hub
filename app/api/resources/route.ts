import { NextResponse } from "next/server";

import { apiError, parsePagination, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import { listResources } from "@/lib/resource-service";
import { hasSuspiciousKeywords, resourceCreateSchema, urlDuplicateKey } from "@/lib/validation";

const SORTS = ["latest", "hot", "rating"] as const;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { page, pageSize } = parsePagination(request);
  const sort = params.get("sort") ?? "latest";
  if (!(SORTS as readonly string[]).includes(sort)) {
    return apiError("VALIDATION", "排序参数不合法", 400, "sort");
  }

  const result = await listResources({
    keyword: params.get("keyword") ?? undefined,
    category: params.get("category") ?? undefined,
    type: params.get("type") ?? undefined,
    platform: params.get("platform") ?? undefined,
    license: params.get("license") ?? undefined,
    sort,
    page,
    pageSize,
  });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const body = await readJson(request);
  const parsed = resourceCreateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join(".");
    const isLink = /url/i.test(field ?? "");
    return apiError(
      isLink ? "LINK_INVALID" : "VALIDATION",
      issue?.message ?? "参数校验失败",
      400,
      field,
    );
  }

  const data = parsed.data;
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    select: { id: true },
  });
  if (!category) return apiError("VALIDATION", "分类不存在", 400, "categoryId");

  if (data.tagIds.length > 0) {
    const tagCount = await prisma.tag.count({ where: { id: { in: data.tagIds } } });
    if (tagCount !== data.tagIds.length) return apiError("VALIDATION", "标签不存在", 400, "tagIds");
  }

  const duplicateKey = urlDuplicateKey(data.officialUrl);
  const existing = await prisma.resource.findMany({
    where: { status: { not: "deleted" } },
    select: { id: true, officialUrl: true },
  });
  if (existing.some((item) => urlDuplicateKey(item.officialUrl) === duplicateKey)) {
    return apiError("DUPLICATE_RESOURCE", "该资源已收录", 409, "officialUrl");
  }

  const suspicious = hasSuspiciousKeywords(data.officialUrl, data.tagline);
  const resource = await prisma.resource.create({
    data: {
      name: data.name,
      tagline: data.tagline,
      description: data.description,
      categoryId: data.categoryId,
      resourceType: data.resourceType,
      platforms: data.platforms,
      licenseType: data.licenseType ?? null,
      isOpenSource: data.isOpenSource,
      version: data.version ?? null,
      officialUrl: data.officialUrl,
      githubUrl: data.githubUrl,
      docsUrl: data.docsUrl,
      downloadUrl: data.downloadUrl,
      tutorialUrl: data.tutorialUrl,
      iconUrl: data.iconUrl,
      coverUrl: data.coverUrl,
      screenshots: data.screenshots.length > 0 ? data.screenshots : undefined,
      submitterId: user.id,
      status: "pending",
      resourceTags: { create: data.tagIds.map((tagId) => ({ tagId })) },
    },
    select: {
      id: true,
      name: true,
      status: true,
      officialUrl: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ resource, suspicious }, { status: 201 });
}
