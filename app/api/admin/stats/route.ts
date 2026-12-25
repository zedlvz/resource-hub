import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/api";
import { getAdminStats } from "@/lib/admin-service";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  return NextResponse.json(await getAdminStats());
}
