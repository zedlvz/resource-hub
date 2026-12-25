import { NextResponse } from "next/server";

import { apiError, requireUser } from "@/lib/api";

export async function GET() {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);
  return NextResponse.json({ user });
}
