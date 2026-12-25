import { NextResponse } from "next/server";
import { z } from "zod";

import { readJson, zodErrorResponse } from "@/lib/api";
import { requireAgentDevice } from "@/lib/downloads/agent-auth";
import { prisma } from "@/lib/db";
import {
  PULL_LEASE_MS,
  cleanupExpiredLeases,
  prepareAgentTaskPayload,
} from "@/lib/downloads/task-service";

const pullSchema = z.object({
  maxCount: z.number().int().min(1).max(5).optional(),
});

export async function POST(request: Request) {
  const auth = await requireAgentDevice(request);
  if (auth.error) return auth.error;
  const device = auth.device;

  const parsed = pullSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const maxCount = parsed.data.maxCount ?? 1;

  await cleanupExpiredLeases(device.userId);

  const candidates = await prisma.downloadTask.findMany({
    where: {
      userId: device.userId,
      status: "queued",
      OR: [{ deviceId: null }, { deviceId: device.id }],
    },
    orderBy: { createdAt: "asc" },
    take: 20,
  });

  const payloads = [];
  for (const candidate of candidates) {
    if (payloads.length >= maxCount) break;
    // 原子抢占：只有仍为 queued 才能改为 claimed，避免多设备重复领取
    const claimed = await prisma.downloadTask.updateMany({
      where: { id: candidate.id, userId: device.userId, status: "queued" },
      data: {
        status: "claimed",
        deviceId: device.id,
        leaseUntil: new Date(Date.now() + PULL_LEASE_MS),
      },
    });
    if (claimed.count !== 1) continue;

    const fresh = await prisma.downloadTask.findFirst({
      where: { id: candidate.id, userId: device.userId },
    });
    if (!fresh) continue;

    const payload = await prepareAgentTaskPayload(fresh, device.userId);
    if (payload) payloads.push(payload);
  }

  return NextResponse.json({ ok: true, tasks: payloads });
}
