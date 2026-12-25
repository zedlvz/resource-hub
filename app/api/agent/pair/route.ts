import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { hashDeviceToken } from "@/lib/downloads/agent-auth";
import { hashPairCode, isPairCodeHmacConfigured } from "@/lib/downloads/pair-code";
import { prisma } from "@/lib/db";
import {
  clearPairFailures,
  getClientIp,
  isPairIpBlocked,
  recordPairFailure,
} from "@/lib/downloads/rate-limit";

class PairCodeInvalidError extends Error {}

const pairSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "配对码需为 6 位数字"),
  deviceName: z.string().trim().min(1, "设备名称不能为空").max(100),
  appVersion: z.string().max(30).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (isPairIpBlocked(ip)) {
    return apiError("RATE_LIMITED", "配对失败次数过多，请 1 分钟后再试", 429);
  }
  if (!isPairCodeHmacConfigured()) {
    return apiError(
      "INTERNAL",
      "配对码服务未配置有效密钥（PAIR_CODE_HMAC_SECRET），暂无法配对",
      503,
    );
  }

  const parsed = pairSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    recordPairFailure(ip);
    return zodErrorResponse(parsed.error);
  }
  const { code, deviceName, appVersion } = parsed.data;
  const codeHash = hashPairCode(code);
  const deviceToken = randomBytes(32).toString("base64url");
  const tokenHash = hashDeviceToken(deviceToken);

  try {
    const deviceId = await prisma.$transaction(async (tx) => {
      const now = new Date();
      // 按 HMAC 哈希原子消费配对码（usedAt == null 且未过期），防并发重用同一配对码
      const consumed = await tx.downloadPairCode.updateMany({
        where: { codeHash, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        throw new PairCodeInvalidError("配对码无效、已使用或已过期");
      }
      const pairRecord = await tx.downloadPairCode.findUnique({ where: { codeHash } });
      if (!pairRecord) throw new PairCodeInvalidError("配对码不存在");

      const device = await tx.downloadDevice.create({
        data: {
          userId: pairRecord.userId,
          name: deviceName,
          appVersion: appVersion ?? null,
          tokenHash,
          lastSeenAt: now,
        },
      });
      return device.id;
    });

    clearPairFailures(ip);
    // deviceToken 仅在此处明文下发一次，库中只存 SHA-256 hex
    return NextResponse.json({ deviceToken, deviceId });
  } catch (error) {
    if (error instanceof PairCodeInvalidError) {
      recordPairFailure(ip);
      return apiError("UNAUTHORIZED", "配对码无效、已使用或已过期", 401);
    }
    throw error;
  }
}
