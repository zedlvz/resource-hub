import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminReports } from "@/lib/admin-service";
import { adminReportQuerySchema } from "@/lib/admin-validation";
import { parsePageParams, type PageSearchParams } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const params = await parsePageParams(searchParams);
  const parsed = adminReportQuerySchema.safeParse(params);
  if (!parsed.success) {
    return (
      <Alert variant="error">
        <AlertDescription>筛选参数不合法：{parsed.error.issues[0]?.message}</AlertDescription>
      </Alert>
    );
  }

  const data = await getAdminReports(parsed.data);
  return (
    <AdminReportsClient
      initial={data}
      filters={params}
      hasFilters={Boolean(params.status || params.keyword)}
    />
  );
}
