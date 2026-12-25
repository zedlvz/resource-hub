import { ReportReason } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireUser, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";

const reportSchema = z.object({
  reason: z.nativeEnum(ReportReason),
  detail: z.string().trim().max(2000).optional().nullable(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({
    where: { id, status: "approved" },
    select: { id: true, reportStatus: true },
  });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const parsed = reportSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const report = await prisma.report.create({
    data: {
      userId: user.id,
      resourceId: id,
      reason: parsed.data.reason,
      detail: parsed.data.detail ?? null,
    },
    select: { id: true, reason: true, status: true, createdAt: true },
  });
  if (resource.reportStatus === "none") {
    await prisma.resource.update({ where: { id }, data: { reportStatus: "pending" } });
  }

  return NextResponse.json({ report }, { status: 201 });
}
