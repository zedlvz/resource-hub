import { NextResponse } from "next/server";

import { apiError, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({
    where: { id, status: "approved" },
    select: { id: true, favoritesCount: true },
  });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const existing = await prisma.favorite.findUnique({
    where: { userId_resourceId: { userId: user.id, resourceId: id } },
    select: { id: true },
  });
  if (existing)
    return NextResponse.json({
      ok: true,
      favorited: true,
      favoritesCount: resource.favoritesCount,
    });

  await prisma.$transaction([
    prisma.favorite.create({ data: { userId: user.id, resourceId: id } }),
    prisma.resource.update({ where: { id }, data: { favoritesCount: { increment: 1 } } }),
  ]);
  return NextResponse.json({
    ok: true,
    favorited: true,
    favoritesCount: resource.favoritesCount + 1,
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  const resource = await prisma.resource.findFirst({
    where: { id, status: "approved" },
    select: { id: true, favoritesCount: true },
  });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const existing = await prisma.favorite.findUnique({
    where: { userId_resourceId: { userId: user.id, resourceId: id } },
    select: { id: true },
  });
  if (!existing)
    return NextResponse.json({
      ok: true,
      favorited: false,
      favoritesCount: resource.favoritesCount,
    });

  await prisma.$transaction([
    prisma.favorite.delete({ where: { id: existing.id } }),
    prisma.resource.update({
      where: { id },
      data: { favoritesCount: { decrement: 1 } },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    favorited: false,
    favoritesCount: Math.max(0, resource.favoritesCount - 1),
  });
}
