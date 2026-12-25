import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireUser, zodErrorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toPublicTaskView } from "@/lib/downloads/task-view";

const actionSchema = z.object({
  action: z.enum(["pause", "resume", "cancel", "retry", "delete", "run"]),
});

const TERMINAL_STATUSES = new Set(["completed", "failed", "canceled"]);
const DELETABLE_STATUSES = new Set(["completed", "failed", "canceled"]);

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await context.params;
  const parsed = actionSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const { action } = parsed.data;

  const task = await prisma.downloadTask.findUnique({ where: { id } });
  if (!task || task.userId !== user.id) {
    return apiError("NOT_FOUND", "任务不存在", 404);
  }

  let data: Prisma.DownloadTaskUpdateManyMutationInput = {};
  let updatedTask = task;

  switch (action) {
    case "pause": {
      if (TERMINAL_STATUSES.has(task.status)) {
        return apiError("VALIDATION", "当前任务已结束，无法暂停", 400);
      }
      if (task.status === "queued") {
        data = { status: "paused", desiredAction: null, speedBps: 0 };
      } else if (task.status !== "paused") {
        data = { desiredAction: "pause" };
      }
      break;
    }
    case "cancel": {
      if (task.status === "canceled") break;
      if (task.status === "completed") {
        return apiError("VALIDATION", "任务已完成，无需取消", 400);
      }
      if (task.status === "queued" || task.status === "paused") {
        data = { status: "canceled", desiredAction: null, speedBps: 0, leaseUntil: null };
      } else {
        data = { desiredAction: "cancel" };
      }
      break;
    }
    case "resume": {
      if (task.status !== "paused") {
        return apiError("VALIDATION", "仅已暂停的任务可以恢复", 400);
      }
      data = {
        status: "queued",
        desiredAction: null,
        failReason: null,
        reparseCount: 0,
        speedBps: 0,
        leaseUntil: null,
      };
      break;
    }
    case "retry": {
      if (task.status !== "failed" && task.status !== "canceled" && task.status !== "paused") {
        return apiError("VALIDATION", "仅失败、已取消或已暂停的任务可以重试", 400);
      }
      data = {
        status: "queued",
        desiredAction: null,
        retryCount: 0,
        reparseCount: 0,
        failReason: null,
        speedBps: 0,
        leaseUntil: null,
      };
      break;
    }
    case "delete": {
      if (!DELETABLE_STATUSES.has(task.status)) {
        return apiError("VALIDATION", "任务尚未结束，请先取消后再删除", 400);
      }
      await prisma.downloadTask.deleteMany({ where: { id: task.id, userId: user.id } });
      return NextResponse.json({ ok: true, deleted: true, task: toPublicTaskView(task) });
    }
    case "run": {
      if (
        (task.status !== "completed" && task.status !== "extracted_ready_install") ||
        !task.mainExePath
      ) {
        return apiError("VALIDATION", "仅已完成或待安装且已定位主程序/安装器的任务可以运行", 400);
      }
      data = { desiredAction: "run" };
      break;
    }
  }

  if (Object.keys(data).length > 0) {
    // 强制 userId 条件更新，确保只能改自己的任务
    await prisma.downloadTask.updateMany({ where: { id: task.id, userId: user.id }, data });
    const fresh = await prisma.downloadTask.findFirst({ where: { id: task.id, userId: user.id } });
    if (fresh) updatedTask = fresh;
  }

  return NextResponse.json({ task: toPublicTaskView(updatedTask) });
}
