import { NextResponse } from "next/server";

import { requireAdmin, zodErrorResponse } from "@/lib/api";
import { adminLogQuerySchema, queryRecordSchema } from "@/lib/admin-validation";
import { getAdminLogs } from "@/lib/admin-service";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const parsed = adminLogQuerySchema.safeParse(queryRecordSchema(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  return NextResponse.json(await getAdminLogs(parsed.data));
}
