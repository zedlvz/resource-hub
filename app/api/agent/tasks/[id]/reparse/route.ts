import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, zodErrorResponse } from "@/lib/api";
import { requireAgentDevice } from "@/lib/downloads/agent-auth";
import { prisma } from "@/lib/db";
import { reparseDownload } from "@/lib/downloads/providers";
import { decryptSecret } from "@/lib/downloads/secret";
import { LEASE_EXTENSION_MS } from "@/lib/downloads/task-service";
import { readSourceSnapshot } from "@/lib/downloads/source-policy";

const reparseSchema = z.object({
  reason: z.string().max(500).optional(),
});

const TERMINAL_STATUSES = new Set(["completed", "failed", "canceled"]);
const MAX_REPARSE_COUNT = 3;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAgentDevice(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const parsed = reparseSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const task = await prisma.downloadTask.findUnique({ where: { id } });
  if (!task || task.userId !== auth.device.userId) {
    return apiError("NOT_FOUND", "任务不存在", 404);
  }
  if (TERMINAL_STATUSES.has(task.status)) {
    return apiError("VALIDATION", "终态任务不可重解析，请在网页点击重试", 400);
  }

  const exhaustedMessage =
    "连续 3 次重解析后 completedBytes 仍无增长：网盘池/线路暂时失效，请稍后在网页点击重试";
  if (task.reparseCount >= MAX_REPARSE_COUNT) {
    await prisma.downloadTask.updateMany({
      where: { id: task.id, userId: auth.device.userId },
      data: { status: "failed", failReason: exhaustedMessage, speedBps: 0, leaseUntil: null },
    });
    return NextResponse.json(
      { ok: false, error: { code: "REPARSE_EXHAUSTED", message: exhaustedMessage } },
      { status: 409 },
    );
  }

  const source = task.sourceId
    ? await prisma.downloadSource.findUnique({
        where: { id: task.sourceId },
        select: { shareUrl: true, shareCode: true, panType: true, odeParams: true },
      })
    : null;

  const resolved = await reparseDownload({
    taskId: task.id,
    provider: task.provider,
    title: task.title,
    fileName: task.fileName,
    totalBytes: Number(task.totalBytes),
    mode: task.mode,
    sourceSnapshot: readSourceSnapshot(task.sourceSnapshot),
    source,
  });

  const nextCount = task.reparseCount + 1;
  const nextLeaseUntil = new Date(Date.now() + LEASE_EXTENSION_MS);

  if (!resolved.ok) {
    const data: Prisma.DownloadTaskUpdateManyMutationInput = { reparseCount: nextCount };
    if (nextCount >= MAX_REPARSE_COUNT) {
      data.status = "failed";
      data.failReason =
        `重解析失败：${resolved.message}；已达 3 次上限（${exhaustedMessage}）`.slice(0, 500);
      data.speedBps = 0;
      data.leaseUntil = null;
    }
    await prisma.downloadTask.updateMany({
      where: { id: task.id, userId: auth.device.userId },
      data,
    });
    const status = nextCount >= MAX_REPARSE_COUNT ? 409 : 502;
    return NextResponse.json(
      { ok: false, error: { code: resolved.code, message: resolved.message } },
      { status },
    );
  }

  const info = resolved.data;
  const updateData: Prisma.DownloadTaskUpdateManyMutationInput = {
    reparseCount: nextCount,
    mode: info.mode,
    usedFallback: Boolean(info.usedFallback),
    leaseUntil: nextLeaseUntil,
  };
  if (info.fileName) updateData.fileName = info.fileName.slice(0, 500);
  if (info.totalBytes && info.totalBytes > 0) {
    updateData.totalBytes = BigInt(Math.round(info.totalBytes));
  }

  await prisma.downloadTask.updateMany({
    where: { id: task.id, userId: auth.device.userId },
    data: updateData,
  });

  let extractPassword: string | null = null;
  if (task.extractPasswordCipher) {
    try {
      extractPassword = decryptSecret(task.extractPasswordCipher);
    } catch {
      extractPassword = null;
    }
  }

  const common = {
    ok: true,
    taskId: task.id,
    mode: info.mode,
    reparseCount: nextCount,
    leaseUntil: nextLeaseUntil.toISOString(),
    extractPassword,
  };

  if (info.resolveBy === "yunx_local") {
    return NextResponse.json({
      ...common,
      resolveBy: "yunx_local",
      shareUrl: info.shareUrl,
      shareCode: info.shareCode ?? null,
      panType: info.panType ?? null,
    });
  }
  if (info.resolveBy === "yunx_github") {
    return NextResponse.json({
      ...common,
      resolveBy: "yunx_github",
      downloadUrl: info.downloadUrl,
    });
  }
  return NextResponse.json({
    ...common,
    resolveBy: "direct",
    downloadUrl: info.downloadUrl,
    headers: info.headers ?? {},
    expiresInSec: info.expiresInSec ?? 900,
  });
}
