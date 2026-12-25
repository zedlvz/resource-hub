import { NextResponse } from "next/server";

import { requireAdmin, zodErrorResponse } from "@/lib/api";
import { adminResourceQuerySchema, queryRecordSchema } from "@/lib/admin-validation";
import { getAdminResources } from "@/lib/admin-service";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const parsed = adminResourceQuerySchema.safeParse(queryRecordSchema(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const result = await getAdminResources(parsed.data);
  if (result.error) return result.error;
  return NextResponse.json(result.data);
}
