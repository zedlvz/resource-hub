import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toPublicSourceView } from "@/lib/downloads/task-view";

const querySchema = z.object({
  resourceId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const resourceId = new URL(request.url).searchParams.get("resourceId") ?? undefined;
  const parsed = querySchema.safeParse({ resourceId: resourceId || undefined });
  if (!parsed.success) {
    return apiError("VALIDATION", "resourceId 格式不正确（需 UUID）", 400, "resourceId");
  }

  const sources = await prisma.downloadSource.findMany({
    where: {
      enabled: true,
      ...(parsed.data.resourceId ? { resourceId: parsed.data.resourceId } : {}),
    },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items: sources.map(toPublicSourceView) });
}
