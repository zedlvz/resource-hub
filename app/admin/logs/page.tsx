import { AdminLogsClient } from "@/components/admin/AdminLogsClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminLogs } from "@/lib/admin-service";
import { adminLogQuerySchema } from "@/lib/admin-validation";
import { parsePageParams, type PageSearchParams } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await parsePageParams(searchParams);
  const parsed = adminLogQuerySchema.safeParse(params);
  if (!parsed.success) {
    return (
      <Alert variant="error">
        <AlertDescription>筛选参数不合法：{parsed.error.issues[0]?.message}</AlertDescription>
      </Alert>
    );
  }

  const data = await getAdminLogs(parsed.data);
  return (
    <AdminLogsClient
      initial={data}
      filters={params}
      hasFilters={Boolean(params.action || params.targetType || params.actorId || params.keyword)}
    />
  );
}
