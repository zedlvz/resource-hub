import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { batchActionSchema } from "@/lib/admin-validation";
import type { DecisionAction } from "@/lib/admin-service";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const parsed = batchActionSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const { action, ids, reviewNote } = parsed.data;
  const uniqueIds = [...new Set(ids)];
  const resources = await prisma.resource.findMany({
    where: { id: { in: uniqueIds }, status: { not: "deleted" } },
    select: { id: true, status: true },
  });
  if (resources.length !== uniqueIds.length) {
    return apiError("NOT_FOUND", "批量操作中包含不存在的资源", 404);
  }

  const allowedSources: Record<DecisionAction, string[]> = {
    approve: ["pending", "rejected", "draft"],
    reject: ["pending", "approved", "removed", "draft"],
    remove: ["approved"],
    restore: ["removed"],
  };
  const invalid = resources.find((item) => !allowedSources[action].includes(item.status));
  if (invalid) {
    return apiError("CONFLICT", `资源 ${invalid.id} 当前状态不允许批量 ${action}`, 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const item of resources) {
      const nextStatus =
        action === "approve" ? "approved" : action === "reject" ? "rejected" : "removed";
      const result = await tx.resource.update({
        where: { id: item.id },
        data: {
          status: nextStatus,
          reviewNote: reviewNote?.trim() || null,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
        select: { id: true, status: true, reviewedAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action,
          targetType: "resource",
          targetId: item.id,
          detail: {
            from: item.status,
            to: nextStatus,
            batch: true,
            ...(reviewNote?.trim() ? { reviewNote: reviewNote.trim() } : {}),
          },
        },
      });
      results.push(result);
    }
    return results;
  });

  return NextResponse.json({ action, count: updated.length, items: updated });
}
