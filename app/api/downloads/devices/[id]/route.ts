import { NextResponse } from "next/server";

import { apiError, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await context.params;
  const device = await prisma.downloadDevice.findUnique({ where: { id } });
  if (!device || device.userId !== user.id) {
    return apiError("NOT_FOUND", "设备不存在", 404);
  }

  await prisma.downloadDevice.updateMany({
    where: { id: device.id, userId: user.id },
    data: { revokedAt: new Date() },
  });

  // 解绑策略：该设备名下未完成任务回到公共队列（status=queued、deviceId=null、leaseUntil=null），
  // 方便用户换其他已配对的小助手断点续传重领，而不是直接取消用户任务。
  await prisma.downloadTask.updateMany({
    where: {
      userId: user.id,
      deviceId: device.id,
      status: { in: ["queued", "claimed", "downloading", "extracting", "paused"] },
    },
    data: {
      status: "queued",
      deviceId: null,
      leaseUntil: null,
      speedBps: 0,
    },
  });

  return NextResponse.json({ ok: true });
}
