import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { requireAgentDevice } from "@/lib/downloads/agent-auth";
import { prisma } from "@/lib/db";
import { cleanupExpiredLeases, cleanupExpiredPairCodes } from "@/lib/downloads/task-service";

const heartbeatSchema = z.object({
  appVersion: z.string().max(30).optional(),
});

export async function POST(request: Request) {
  const auth = await requireAgentDevice(request);
  if (auth.error) return auth.error;

  const body = await readJson(request);
  const parsed = heartbeatSchema.safeParse(body ?? {});
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const now = new Date();
  const updated = await prisma.downloadDevice.updateMany({
    where: { id: auth.device.id, revokedAt: null },
    data: {
      lastSeenAt: now,
      ...(parsed.data.appVersion !== undefined ? { appVersion: parsed.data.appVersion } : {}),
    },
  });
  if (updated.count !== 1) {
    return apiError("UNAUTHORIZED", "设备已被吊销", 401);
  }

  await cleanupExpiredPairCodes();
  await cleanupExpiredLeases();

  // 已完成/待安装任务不再周期报进度，通过心跳下发 run 等指令给本设备（或未指定设备的任务）
  const pendingCommands = await prisma.downloadTask.findMany({
    where: {
      userId: auth.device.userId,
      desiredAction: { not: null },
      status: { in: ["completed", "extracted_ready_install"] },
      OR: [{ deviceId: null }, { deviceId: auth.device.id }],
    },
    select: { id: true, desiredAction: true },
    take: 50,
  });

  return NextResponse.json({
    ok: true,
    serverTime: now.toISOString(),
    commands: pendingCommands
      .filter((item): item is { id: string; desiredAction: string } => Boolean(item.desiredAction))
      .map((item) => ({ taskId: item.id, action: item.desiredAction })),
  });
}
