import { compare } from "bcryptjs";
import { NextResponse } from "next/server";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash || user.status !== "active") {
    return apiError("UNAUTHORIZED", "账号或密码错误", 401);
  }
  const matched = await compare(password, user.passwordHash);
  if (!matched) return apiError("UNAUTHORIZED", "账号或密码错误", 401);

  await signIn("credentials", { email, password, redirect: false });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      nickname: user.nickname,
      role: user.role,
      emailVerified: user.emailVerified,
    },
  });
}
