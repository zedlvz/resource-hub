import { NextResponse } from "next/server";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { parseToken, verifyToken } from "@/lib/tokens";
import { verifyEmailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = verifyEmailSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const { token } = parsed.data;
  if (!parseToken(token, "verify")) {
    return apiError("VALIDATION", "验证链接无效或已过期", 400, "token");
  }

  const user = await prisma.user.findFirst({
    where: { verifyToken: token },
    select: { id: true, verifyToken: true },
  });
  if (!user || !verifyToken(user.verifyToken, token)) {
    return apiError("VALIDATION", "验证链接无效或已过期", 400, "token");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true, verifyToken: null },
  });
  return NextResponse.json({ ok: true });
}
