import { unstable_cache } from "next/cache";

import { ResourcesBrowser } from "@/components/resources/ResourcesBrowser";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// 授权类型在会话内很少变化，缓存 10 分钟避免每次进入列表全表扫描
const getLicenseOptions = unstable_cache(
  async () => {
    const rows = await prisma.resource.findMany({
      where: { status: "approved", licenseType: { not: null } },
      distinct: ["licenseType"],
      select: { licenseType: true },
    });
    return rows
      .map((row) => row.licenseType)
      .filter((value): value is string => value !== null)
      .sort();
  },
  ["resource-license-options"],
  { revalidate: 600 },
);

/**
 * /resources 段级布局：筛选控件、抽屉、分类菜单常驻不随 searchParams 重挂载；
 * 分类附 _count.resources 供前端隐藏 0 条分类、显示数量并按数量降序排列。
 */
export default async function ResourcesLayout({ children }: { children: React.ReactNode }) {
  const [licenses, categories, totalApproved] = await Promise.all([
    getLicenseOptions(),
    prisma.category.findMany({
      orderBy: { sort: "asc" },
      select: {
        name: true,
        slug: true,
        _count: { select: { resources: { where: { status: "approved" } } } },
      },
    }),
    prisma.resource.count({ where: { status: "approved" } }),
  ]);

  return (
    <ResourcesBrowser licenses={licenses} categories={categories} totalApproved={totalApproved}>
      {children}
    </ResourcesBrowser>
  );
}
