import { hash } from "bcryptjs";
import { NextResponse } from "next/server";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isMailConfigured, sendVerifyEmail } from "@/lib/mail";
import { createToken } from "@/lib/tokens";
import { registerSchema } from "@/lib/validation";

const isProduction = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  // 生产环境未配置发信时直接明确失败，不创建无法完成验证的账号，也不暴露配置细节。
  if (isProduction && !isMailConfigured()) {
    console.error("[register] mail service is not configured");
    return apiError("INTERNAL", "邮件服务暂不可用，请稍后重试", 500);
  }

  const { email, nickname, password } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return apiError("CONFLICT", "该邮箱已注册", 409, "email");

  const passwordHash = await hash(password, 12);
  const verifyToken = createToken("verify");
  const user = await prisma.user.create({
    data: { email, nickname, passwordHash, verifyToken },
    select: { id: true, email: true, nickname: true, role: true, emailVerified: true },
  });

  try {
    await sendVerifyEmail(user.email, verifyToken);
  } catch {
    // 账号已创建不回滚；失败细节由 mail 模块记录在服务端日志。
    return apiError(
      "INTERNAL",
      "账号已创建，但验证邮件发送失败，请稍后登录或使用找回密码功能重置密码",
      500,
    );
  }

  await signIn("credentials", { email, password, redirect: false });

  return NextResponse.json(
    {
      user,
      // 开发环境回传验证令牌便于本地联调；生产环境仅通过邮件服务发送。
      ...(isProduction ? {} : { devVerifyToken: verifyToken }),
    },
    { status: 201 },
  );
}
