import { NextResponse } from "next/server";

import { apiError, requireAdmin } from "@/lib/api";
import { uuidSchema } from "@/lib/admin-validation";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return apiError("VALIDATION", "资源 ID 不合法", 400, "id");

  const existing = await prisma.resource.findFirst({
    where: { id, status: { not: "deleted" } },
    select: { id: true, status: true },
  });
  if (!existing) return apiError("NOT_FOUND", "资源不存在", 404);

  const updated = await prisma.resource.update({
    where: { id },
    data: { status: "deleted", reviewedById: user.id, reviewedAt: new Date() },
    select: { id: true, status: true, reviewedAt: true },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "delete",
    targetType: "resource",
    targetId: id,
    detail: { from: existing.status, to: "deleted" },
  });

  return NextResponse.json({ resource: updated });
}
