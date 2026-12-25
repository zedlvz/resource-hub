import { NextResponse } from "next/server";

import { apiError, parsePagination, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { page, pageSize, skip } = parsePagination(request);
  const [items, total] = await Promise.all([
    prisma.rating.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      skip,
      take: pageSize,
      select: {
        id: true,
        score: true,
        createdAt: true,
        updatedAt: true,
        resource: {
          select: { id: true, name: true, tagline: true, officialUrl: true, status: true },
        },
      },
    }),
    prisma.rating.count({ where: { userId: user.id } }),
  ]);

  return NextResponse.json({ items, page, pageSize, total });
}
