import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { featureSchema, uuidSchema } from "@/lib/admin-validation";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return apiError("VALIDATION", "资源 ID 不合法", 400, "id");

  const parsed = featureSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const existing = await prisma.resource.findFirst({
    where: { id, status: { not: "deleted" } },
    select: { id: true, featured: true, pinned: true },
  });
  if (!existing) return apiError("NOT_FOUND", "资源不存在", 404);

  const data = {
    ...(parsed.data.featured !== undefined ? { featured: parsed.data.featured } : {}),
    ...(parsed.data.pinned !== undefined ? { pinned: parsed.data.pinned } : {}),
  };
  const updated = await prisma.resource.update({
    where: { id },
    data,
    select: { id: true, featured: true, pinned: true },
  });

  if (parsed.data.featured !== undefined && parsed.data.featured !== existing.featured) {
    await writeAuditLog({
      actorId: user.id,
      action: "feature",
      targetType: "resource",
      targetId: id,
      detail: { from: existing.featured, to: parsed.data.featured },
    });
  }
  if (parsed.data.pinned !== undefined && parsed.data.pinned !== existing.pinned) {
    await writeAuditLog({
      actorId: user.id,
      action: "pin",
      targetType: "resource",
      targetId: id,
      detail: { from: existing.pinned, to: parsed.data.pinned },
    });
  }

  return NextResponse.json({ resource: updated });
}
