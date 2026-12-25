import { randomInt } from "crypto";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { apiError, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import { hashPairCode, isPairCodeHmacConfigured } from "@/lib/downloads/pair-code";
import { consumePairCodeIssueQuota } from "@/lib/downloads/rate-limit";

const CODE_TTL_MS = 10 * 60_000;

export async function POST() {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  if (!isPairCodeHmacConfigured()) {
    return apiError(
      "INTERNAL",
      "配对码服务未配置有效密钥（PAIR_CODE_HMAC_SECRET），请联系管理员配置后重试",
      503,
    );
  }

  if (!consumePairCodeIssueQuota(user.id)) {
    return apiError("RATE_LIMITED", "配对码生成过于频繁，每分钟最多生成 5 次", 429);
  }

  const now = new Date();
  await prisma.downloadPairCode.deleteMany({
    where: { expiresAt: { lt: new Date(now.getTime() - 5 * 60_000) } },
  });

  const expiresAt = new Date(now.getTime() + CODE_TTL_MS);
  for (let attempt = 0; attempt < 20; attempt++) {
    // crypto 随机 6 位数字，String 保留前导零（如 012345）
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    try {
      await prisma.downloadPairCode.create({
        data: { codeHash: hashPairCode(code), userId: user.id, expiresAt },
      });
      return NextResponse.json({ code, expiresAt: expiresAt.toISOString() });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        continue;
      }
      throw error;
    }
  }

  return apiError("INTERNAL", "配对码分配冲突，请稍后重试", 500);
}
