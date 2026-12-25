import { AdminUsersClient } from "@/components/admin/AdminUsersClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminUsers } from "@/lib/admin-service";
import { adminUserQuerySchema } from "@/lib/admin-validation";
import { parsePageParams, type PageSearchParams } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await parsePageParams(searchParams);
  const parsed = adminUserQuerySchema.safeParse(params);
  if (!parsed.success) {
    return (
      <Alert variant="error">
        <AlertDescription>筛选参数不合法：{parsed.error.issues[0]?.message}</AlertDescription>
      </Alert>
    );
  }

  const data = await getAdminUsers(parsed.data);
  return (
    <AdminUsersClient
      initial={data}
      filters={params}
      hasFilters={Boolean(params.role || params.status || params.keyword)}
    />
  );
}
