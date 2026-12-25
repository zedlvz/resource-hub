import { NextResponse } from "next/server";

import { apiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getRelatedResources } from "@/lib/resource-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const resource = await prisma.resource.findFirst({
    where: { id, status: "approved" },
    select: { id: true, categoryId: true, resourceTags: { select: { tagId: true } } },
  });
  if (!resource) return apiError("NOT_FOUND", "资源不存在", 404);

  const items = await getRelatedResources(
    resource.id,
    resource.categoryId,
    resource.resourceTags.map((item) => item.tagId),
  );
  return NextResponse.json({ items });
}
