import { Suspense } from "react";
import { SiteIndexNav } from "@/components/layout/SiteIndexNav";
import { prisma } from "@/lib/db";

export async function SiteIndex() {
  const [categories, approvedCount, topResources] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sort: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isFeatured: true },
    }),
    prisma.resource.count({ where: { status: "approved" } }),
    prisma.resource.findMany({
      where: { status: "approved" },
      orderBy: [{ viewsCount: "desc" }, { favoritesCount: "desc" }, { createdAt: "desc" }],
      take: 5,
      select: { id: true, name: true, viewsCount: true },
    }),
  ]);

  return (
    <Suspense fallback={null}>
      <SiteIndexNav
        categories={categories}
        approvedCount={approvedCount}
        topResources={topResources}
      />
    </Suspense>
  );
}
