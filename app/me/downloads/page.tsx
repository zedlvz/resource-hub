import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DownloadsCenterClient } from "@/components/downloads/DownloadsCenterClient";
import { requireUser } from "@/lib/api";
import { displayCategoryName } from "@/lib/category-display";
import { prisma } from "@/lib/db";
import {
  ASSISTANT_PACKAGE_SHA256,
  ASSISTANT_PACKAGE_SIZE_LABEL,
} from "@/lib/downloads/assistant-release";

export const metadata: Metadata = {
  title: "我的下载 · 资源收录站",
};

export const dynamic = "force-dynamic";

export default async function MeDownloadsPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fme%2Fdownloads");

  // 展示当前已配置可用线路的资源，避免用户进下载中心后不知道去哪里发起下载
  // 注：DownloadSource.resourceId 为纯标量外键（无 Prisma relation），需单独查询资源后组装
  const lineSources = await prisma.downloadSource.findMany({
    where: { enabled: true, resourceId: { not: null } },
    select: { resourceId: true, provider: true },
    orderBy: { createdAt: "asc" },
  });
  const providerByResourceId = new Map<string, string>();
  for (const row of lineSources) {
    if (row.resourceId && !providerByResourceId.has(row.resourceId)) {
      providerByResourceId.set(row.resourceId, row.provider);
    }
  }
  const resourceIds = [...providerByResourceId.keys()];
  const resourceRows = resourceIds.length
    ? await prisma.resource.findMany({
        where: { id: { in: resourceIds }, status: "approved" },
        select: {
          id: true,
          name: true,
          tagline: true,
          iconUrl: true,
          category: { select: { name: true, slug: true } },
        },
      })
    : [];
  const resourceById = new Map(resourceRows.map((r) => [r.id, r]));
  const linkedResources = [...providerByResourceId.entries()]
    .map(([id, provider]) => {
      const r = resourceById.get(id);
      if (!r) return null;
      return {
        id: r.id,
        name: r.name,
        tagline: r.tagline,
        iconUrl: r.iconUrl,
        categoryName: displayCategoryName(r.category.slug, r.category.name),
        provider,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <DownloadsCenterClient
      assistantSha256={ASSISTANT_PACKAGE_SHA256}
      assistantSizeLabel={ASSISTANT_PACKAGE_SIZE_LABEL}
      assistantRepoUrl={
        process.env.NEXT_PUBLIC_ASSISTANT_REPO_URL?.trim() ||
        process.env.ASSISTANT_REPO_URL?.trim() ||
        ""
      }
      linkedResources={linkedResources}
    />
  );
}
