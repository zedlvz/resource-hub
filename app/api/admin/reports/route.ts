import { NextResponse } from "next/server";

import { requireAdmin, zodErrorResponse } from "@/lib/api";
import { adminReportQuerySchema, queryRecordSchema } from "@/lib/admin-validation";
import { getAdminReports } from "@/lib/admin-service";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const parsed = adminReportQuerySchema.safeParse(queryRecordSchema(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  return NextResponse.json(await getAdminReports(parsed.data));
}
