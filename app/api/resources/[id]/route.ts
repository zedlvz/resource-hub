import { NextResponse } from "next/server";

import { apiError, readJson, requireUser } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { getClientIp, getResourceDetail, hashIp } from "@/lib/resource-service";
import { resourceUpdateSchema, urlDuplicateKey } from "@/lib/validation";

const OWNER_EDITABLE_STATUSES = ["draft", "pending", "rejected"] as const;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError("VALIDATION", "资源 ID 不合法", 400, "id");

  const user = await requireUser();
  const detail = await getResourceDetail(id, user, hashIp(getClientIp(request.headers)));
  if (!detail) return apiError("NOT_FOUND", "资源不存在", 404);
  return NextResponse.json(detail);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({ where: { id, status: { not: "deleted" } } });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const isAdmin = user.role === "admin";
  const isOwner = resource.submitterId === user.id;
  if (
    !isAdmin &&
    !(
      isOwner &&
      OWNER_EDITABLE_STATUSES.includes(resource.status as (typeof OWNER_EDITABLE_STATUSES)[number])
    )
  ) {
    return apiError("FORBIDDEN", "无权编辑该资源", 403);
  }

  const body = await readJson(request);
  const parsed = resourceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join(".");
    return apiError(
      /url/i.test(field ?? "") ? "LINK_INVALID" : "VALIDATION",
      issue?.message ?? "参数校验失败",
      400,
      field,
    );
  }

  const data = parsed.data;
  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) return apiError("VALIDATION", "分类不存在", 400, "categoryId");
  }
  if (data.tagIds && data.tagIds.length > 0) {
    const tagCount = await prisma.tag.count({ where: { id: { in: data.tagIds } } });
    if (tagCount !== data.tagIds.length) return apiError("VALIDATION", "标签不存在", 400, "tagIds");
  }
  if (data.officialUrl) {
    const duplicateKey = urlDuplicateKey(data.officialUrl);
    const existing = await prisma.resource.findMany({
      where: { id: { not: id }, status: { not: "deleted" } },
      select: { officialUrl: true },
    });
    if (existing.some((item) => urlDuplicateKey(item.officialUrl) === duplicateKey)) {
      return apiError("DUPLICATE_RESOURCE", "该资源已收录", 409, "officialUrl");
    }
  }

  const resubmit = !isAdmin && isOwner && resource.status === "rejected";
  const updated = await prisma.resource.update({
    where: { id },
    data: {
      ...(resubmit ? { status: "pending" as const, reviewNote: null } : {}),
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.tagline !== undefined ? { tagline: data.tagline } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.resourceType !== undefined ? { resourceType: data.resourceType } : {}),
      ...(data.platforms !== undefined ? { platforms: data.platforms } : {}),
      ...(data.licenseType !== undefined ? { licenseType: data.licenseType } : {}),
      ...(data.isOpenSource !== undefined ? { isOpenSource: data.isOpenSource } : {}),
      ...(data.version !== undefined ? { version: data.version } : {}),
      ...(data.officialUrl !== undefined ? { officialUrl: data.officialUrl } : {}),
      ...(data.githubUrl !== undefined ? { githubUrl: data.githubUrl } : {}),
      ...(data.docsUrl !== undefined ? { docsUrl: data.docsUrl } : {}),
      ...(data.downloadUrl !== undefined ? { downloadUrl: data.downloadUrl } : {}),
      ...(data.tutorialUrl !== undefined ? { tutorialUrl: data.tutorialUrl } : {}),
      ...(data.iconUrl !== undefined ? { iconUrl: data.iconUrl } : {}),
      ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
      ...(data.screenshots !== undefined
        ? { screenshots: data.screenshots.length > 0 ? data.screenshots : undefined }
        : {}),
      ...(data.tagIds !== undefined
        ? {
            resourceTags: {
              deleteMany: {},
              create: data.tagIds.map((tagId) => ({ tagId })),
            },
          }
        : {}),
    },
    select: { id: true, name: true, status: true, updatedAt: true },
  });

  return NextResponse.json({ resource: updated });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({ where: { id, status: { not: "deleted" } } });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const isAdmin = user.role === "admin";
  const isOwner = resource.submitterId === user.id;
  if (
    !isAdmin &&
    !(
      isOwner &&
      OWNER_EDITABLE_STATUSES.includes(resource.status as (typeof OWNER_EDITABLE_STATUSES)[number])
    )
  ) {
    return apiError("FORBIDDEN", "无权删除该资源", 403);
  }

  if (isAdmin) {
    await prisma.resource.update({ where: { id }, data: { status: "deleted" } });
    await writeAuditLog({
      actorId: user.id,
      action: "delete",
      targetType: "resource",
      targetId: id,
      detail: { from: resource.status, to: "deleted" },
    });
  } else {
    await prisma.resource.delete({ where: { id } });
  }
  return NextResponse.json({ ok: true });
}
