import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { requireAgentDevice } from "@/lib/downloads/agent-auth";
import { prisma } from "@/lib/db";
import { LEASE_EXTENSION_MS, shouldThrottleProgress } from "@/lib/downloads/task-service";

const progressSchema = z.object({
  status: z.enum([
    "queued",
    "claimed",
    "downloading",
    "extracting",
    "extracted_ready_install",
    "completed",
    "failed",
    "paused",
    "canceled",
  ]),
  progress: z.number().min(0).max(100).optional(),
  extractProgress: z.number().min(0).max(100).optional(),
  completedBytes: z.number().nonnegative().optional(),
  totalBytes: z.number().nonnegative().optional(),
  speedBps: z.number().nonnegative().optional(),
  fileName: z.string().max(500).optional(),
  saveDir: z.string().max(500).nullable().optional(),
  mainExePath: z.string().max(1000).nullable().optional(),
  failReason: z.string().max(1000).nullable().optional(),
  // 小助手执行完 desiredAction 后回传 appliedAction 闭环确认，服务端清除 desiredAction
  appliedAction: z.string().max(40).nullable().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAgentDevice(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const parsed = progressSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const input = parsed.data;

  const task = await prisma.downloadTask.findUnique({ where: { id } });
  // 强隔离：任务不属于本设备绑定的用户一律 404，且绝不写库
  if (!task || task.userId !== auth.device.userId) {
    return apiError("NOT_FOUND", "任务不存在", 404);
  }

  // 网页已取消任务：通知小助手停止本地任务
  if (task.status === "canceled") {
    return NextResponse.json({ ok: true, desiredAction: "cancel" });
  }

  let nextDesired: string | null = task.desiredAction;
  let clearDesired = false;
  if (
    (input.appliedAction && nextDesired && input.appliedAction === nextDesired) ||
    (nextDesired === "cancel" && input.status === "canceled") ||
    (nextDesired === "pause" && input.status === "paused" && input.appliedAction === "pause")
  ) {
    nextDesired = null;
    clearDesired = true;
  }

  const isStatusChange = input.status !== task.status;
  const forceWrite =
    clearDesired ||
    Boolean(input.appliedAction) ||
    input.status === "completed" ||
    input.status === "failed";

  if (shouldThrottleProgress(task.id, isStatusChange, forceWrite)) {
    return NextResponse.json({ ok: true, desiredAction: nextDesired, throttled: true });
  }

  const data: Prisma.DownloadTaskUpdateManyMutationInput = {
    status: input.status,
  };
  if (input.progress !== undefined) data.progress = input.progress;
  if (input.extractProgress !== undefined) data.extractProgress = input.extractProgress;
  if (input.completedBytes !== undefined) {
    const bytes = BigInt(Math.round(input.completedBytes));
    data.completedBytes = bytes;
    if (bytes > task.completedBytes) data.reparseCount = 0;
  }
  if (input.totalBytes !== undefined) data.totalBytes = BigInt(Math.round(input.totalBytes));
  if (input.speedBps !== undefined) data.speedBps = BigInt(Math.round(input.speedBps));
  if (input.fileName !== undefined) data.fileName = input.fileName;
  if (input.saveDir !== undefined) data.saveDir = input.saveDir;
  if (input.mainExePath !== undefined) data.mainExePath = input.mainExePath;
  if (input.failReason !== undefined) data.failReason = input.failReason;
  if (clearDesired) data.desiredAction = null;

  if (input.status === "completed" || input.status === "failed") {
    data.speedBps = input.speedBps !== undefined ? BigInt(Math.round(input.speedBps)) : BigInt(0);
    data.leaseUntil = null;
  } else {
    data.leaseUntil = new Date(Date.now() + LEASE_EXTENSION_MS);
  }

  await prisma.downloadTask.updateMany({
    where: { id: task.id, userId: auth.device.userId },
    data,
  });

  return NextResponse.json({ ok: true, desiredAction: nextDesired });
}
