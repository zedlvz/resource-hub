import type { DownloadTaskStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireUser, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { isYunxSupportedPanType } from "@/lib/downloads/pan-types";
import { buildSourceSnapshot } from "@/lib/downloads/source-policy";
import { isSourceManualOnly, toPublicTaskView } from "@/lib/downloads/task-view";

const ACTIVE_STATUSES: DownloadTaskStatus[] = [
  "queued",
  "claimed",
  "downloading",
  "extracting",
  "paused",
];

const ALL_STATUSES: DownloadTaskStatus[] = [
  "queued",
  "claimed",
  "downloading",
  "extracting",
  "extracted_ready_install",
  "completed",
  "failed",
  "paused",
  "canceled",
];

const createTaskSchema = z.object({
  sourceId: z.string().min(1).max(64),
  deviceId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const parsed = createTaskSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const { sourceId, deviceId } = parsed.data;

  const source = await prisma.downloadSource.findUnique({ where: { id: sourceId } });
  if (!source || !source.enabled) {
    return apiError("NOT_FOUND", "下载源不存在或未启用", 404);
  }

  // manualOnly（含 tianyi 强制视同 manualOnly）一律拒绝进入自动下载队列
  if (isSourceManualOnly(source)) {
    return apiError(
      "VALIDATION",
      "该网盘线路暂不支持小助手自动下载，请手动复制链接到网盘客户端",
      400,
    );
  }
  if (source.provider === "SHARE" && !isYunxSupportedPanType(source.panType)) {
    return apiError("VALIDATION", "该网盘不在云析支持的分享列表内", 400, "panType");
  }

  if (deviceId) {
    const device = await prisma.downloadDevice.findFirst({
      where: { id: deviceId, userId: user.id, revokedAt: null },
      select: { id: true },
    });
    if (!device) return apiError("NOT_FOUND", "指定设备不存在、已解绑或不属于当前账号", 404);
  }

  const activeCount = await prisma.downloadTask.count({
    where: { userId: user.id, status: { in: ACTIVE_STATUSES } },
  });
  if (activeCount >= 50) {
    return apiError("RATE_LIMITED", "同时进行中的下载任务已达上限（50 个），请稍后重试", 429);
  }

  const mode: "direct" | "fallback_share" =
    source.provider === "SHARE" ? "fallback_share" : "direct";

  const task = await prisma.downloadTask.create({
    data: {
      userId: user.id,
      sourceId: source.id,
      deviceId: deviceId ?? null,
      title: source.title,
      provider: source.provider,
      mode,
      status: "queued",
      totalBytes: source.fileSizeBytes ?? BigInt(0),
      sourceSnapshot: buildSourceSnapshot(source) as unknown as Prisma.InputJsonValue,
      extractPasswordCipher: source.extractPassword,
    },
  });

  return NextResponse.json({ task: toPublicTaskView(task) }, { status: 201 });
}

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const statusParam = new URL(request.url).searchParams.get("status") ?? undefined;
  if (statusParam && !(ALL_STATUSES as string[]).includes(statusParam)) {
    return apiError("VALIDATION", "status 筛选值不合法", 400, "status");
  }

  const where: Prisma.DownloadTaskWhereInput = {
    userId: user.id,
    ...(statusParam ? { status: statusParam as DownloadTaskStatus } : {}),
  };
  const tasks = await prisma.downloadTask.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ items: tasks.map(toPublicTaskView) });
}
