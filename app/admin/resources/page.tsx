import { AdminResourcesClient } from "@/components/admin/AdminResourcesClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminResources } from "@/lib/admin-service";
import { adminResourceQuerySchema } from "@/lib/admin-validation";
import { parsePageParams, type PageSearchParams } from "@/lib/admin-page";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const params = await parsePageParams(searchParams);

  const parsed = adminResourceQuerySchema.safeParse(params);
  if (!parsed.success) {
    return (
      <Alert variant="error">
        <AlertDescription>筛选参数不合法：{parsed.error.issues[0]?.message}</AlertDescription>
      </Alert>
    );
  }

  const [result, categories] = await Promise.all([
    getAdminResources(parsed.data),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { sort: "asc" } }),
  ]);
  if (result.error) {
    return (
      <Alert variant="error">
        <AlertDescription>筛选日期区间不合法</AlertDescription>
      </Alert>
    );
  }

  return (
    <AdminResourcesClient
      initial={result.data}
      filters={params}
      categories={categories}
      hasFilters={Boolean(
        params.status || params.category || params.from || params.to || params.keyword,
      )}
    />
  );
}
