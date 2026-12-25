import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { reportHandleSchema, uuidSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return apiError("VALIDATION", "举报 ID 不合法", 400, "id");

  const parsed = reportHandleSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const report = await prisma.report.findUnique({
    where: { id },
    select: { id: true, status: true, resourceId: true },
  });
  if (!report) return apiError("NOT_FOUND", "举报不存在", 404);
  if (report.status !== "open") return apiError("CONFLICT", "该举报已处理", 409);

  const { status, note } = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const handled = await tx.report.update({
      where: { id },
      data: {
        status,
        handledById: user.id,
        handledAt: new Date(),
      },
      select: { id: true, status: true, handledAt: true },
    });

    const openCount = await tx.report.count({
      where: { resourceId: report.resourceId, status: "open" },
    });
    await tx.resource.update({
      where: { id: report.resourceId },
      data: { reportStatus: openCount > 0 ? "pending" : "handled" },
      select: { id: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "report_handle",
        targetType: "report",
        targetId: id,
        detail: {
          from: report.status,
          to: status,
          resourceId: report.resourceId,
          resourceReportStatus: openCount > 0 ? "pending" : "handled",
          ...(note ? { note } : {}),
        },
      },
    });
    return handled;
  });

  return NextResponse.json({ report: updated });
}
