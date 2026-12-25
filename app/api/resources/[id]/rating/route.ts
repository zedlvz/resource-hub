import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireUser, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";

const ratingSchema = z.object({
  score: z.number().int().min(1, "评分须为 1–5").max(5, "评分须为 1–5"),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({
    where: { id, status: "approved" },
    select: { id: true },
  });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const parsed = ratingSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  await prisma.rating.upsert({
    where: { userId_resourceId: { userId: user.id, resourceId: id } },
    update: { score: parsed.data.score },
    create: { userId: user.id, resourceId: id, score: parsed.data.score },
  });

  const aggregate = await prisma.rating.aggregate({
    where: { resourceId: id },
    _avg: { score: true },
    _count: { _all: true },
  });
  const ratingAvg = Number((aggregate._avg.score ?? 0).toFixed(2));
  const ratingCount = aggregate._count._all;

  await prisma.resource.update({
    where: { id },
    data: { ratingAvg: new Prisma.Decimal(ratingAvg), ratingCount },
  });

  return NextResponse.json({
    ok: true,
    myRating: parsed.data.score,
    ratingAvg,
    ratingCount,
  });
}
