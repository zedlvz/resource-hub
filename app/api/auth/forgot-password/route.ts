import { NextResponse } from "next/server";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { isMailConfigured, sendResetEmail } from "@/lib/mail";
import { createToken } from "@/lib/tokens";
import { forgotPasswordSchema } from "@/lib/validation";

const isProduction = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  // 生产环境未配置发信时统一明确失败（先于邮箱查询，不区分邮箱是否已注册）。
  if (isProduction && !isMailConfigured()) {
    console.error("[forgot-password] mail service is not configured");
    return apiError("INTERNAL", "邮件服务暂不可用，请稍后重试", 500);
  }

  const { email } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, status: true },
  });
  if (!user || user.status !== "active") {
    // 不泄露邮箱是否注册；开发环境联调可用 seed 管理员邮箱触发。
    return NextResponse.json({ ok: true });
  }

  const resetToken = createToken("reset");
  await prisma.user.update({ where: { id: user.id }, data: { verifyToken: resetToken } });

  try {
    await sendResetEmail(email, resetToken);
  } catch {
    // 发信失败不向前端暴露：与未注册邮箱保持同一响应，避免邮箱枚举；错误由 lib/mail.ts 记入服务端日志。
  }

  return NextResponse.json({
    ok: true,
    ...(isProduction ? {} : { devResetToken: resetToken }),
  });
}
