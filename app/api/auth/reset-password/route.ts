import { hash } from "bcryptjs";
import { NextResponse } from "next/server";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { parseToken, verifyToken } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const { token, password } = parsed.data;
  if (!parseToken(token, "reset")) {
    return apiError("VALIDATION", "重置链接无效或已过期", 400, "token");
  }

  const user = await prisma.user.findFirst({
    where: { verifyToken: token },
    select: { id: true, verifyToken: true },
  });
  if (!user || !verifyToken(user.verifyToken, token)) {
    return apiError("VALIDATION", "重置链接无效或已过期", 400, "token");
  }

  const passwordHash = await hash(password, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, verifyToken: null },
  });
  return NextResponse.json({ ok: true });
}
