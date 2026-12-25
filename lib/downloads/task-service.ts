import type { DownloadTask } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isYunxSupportedPanType } from "@/lib/downloads/pan-types";
import { decryptSecret } from "@/lib/downloads/secret";
import { readSourceSnapshot } from "@/lib/downloads/source-policy";
import { resolveDownload } from "@/lib/downloads/providers";
import type { ResolvedDownload } from "@/lib/downloads/providers/types";

export const OFFLINE_FAIL_REASON = "小助手离线超时（超过60秒未上报进度）";
export const LEASE_EXTENSION_MS = 60_000;
export const PULL_LEASE_MS = 90_000;

const lastProgressWriteAt = new Map<string, number>();
const PROGRESS_THROTTLE_MS = 2000;

export function shouldThrottleProgress(
  taskId: string,
  isStatusChange: boolean,
  forceWrite: boolean,
): boolean {
  const now = Date.now();
  if (isStatusChange || forceWrite) {
    lastProgressWriteAt.set(taskId, now);
    return false;
  }
  const last = lastProgressWriteAt.get(taskId) ?? 0;
  if (now - last < PROGRESS_THROTTLE_MS) return true;
  lastProgressWriteAt.set(taskId, now);
  return false;
}

export function touchProgressWrite(taskId: string): void {
  lastProgressWriteAt.set(taskId, Date.now());
}

/** 过期任务租约检查：超时未上报进度直接判 failed，避免多设备同时下载同一任务。 */
export async function cleanupExpiredLeases(userId?: string): Promise<number> {
  const result = await prisma.downloadTask.updateMany({
    where: {
      ...(userId ? { userId } : {}),
      status: { in: ["claimed", "downloading", "extracting"] },
      leaseUntil: { lt: new Date() },
    },
    data: {
      status: "failed",
      failReason: OFFLINE_FAIL_REASON,
      speedBps: 0,
      leaseUntil: null,
    },
  });
  return result.count;
}

export async function cleanupExpiredPairCodes(): Promise<void> {
  const threshold = new Date(Date.now() - 5 * 60_000);
  await prisma.downloadPairCode.deleteMany({ where: { expiresAt: { lt: threshold } } });
}

function buildResolvedFields(resolved: ResolvedDownload) {
  if (resolved.resolveBy === "yunx_local") {
    return {
      resolveBy: "yunx_local" as const,
      shareUrl: resolved.shareUrl,
      shareCode: resolved.shareCode ?? null,
      panType: resolved.panType ?? null,
    };
  }
  if (resolved.resolveBy === "yunx_github") {
    return {
      resolveBy: "yunx_github" as const,
      downloadUrl: resolved.downloadUrl,
    };
  }
  return {
    resolveBy: "direct" as const,
    downloadUrl: resolved.downloadUrl,
    headers: resolved.headers ?? {},
    expiresInSec: resolved.expiresInSec ?? 900,
  };
}

/**
 * 为已领取任务实时解析并组装小助手下发结构。
 * 只有此处（小助手鉴权接口）才会解密 extractPasswordCipher；普通网页接口绝不解密。
 */
export async function prepareAgentTaskPayload(task: DownloadTask, userId: string) {
  const source = task.sourceId
    ? await prisma.downloadSource.findUnique({
        where: { id: task.sourceId },
        select: {
          shareUrl: true,
          shareCode: true,
          panType: true,
          odeParams: true,
          autoExtract: true,
          autoClean: true,
          isGreenSoftware: true,
        },
      })
    : null;

  const snapshot = readSourceSnapshot(task.sourceSnapshot);
  const resolved = await resolveDownload({
    taskId: task.id,
    provider: task.provider,
    title: task.title,
    fileName: task.fileName,
    totalBytes: Number(task.totalBytes),
    mode: task.mode,
    sourceSnapshot: snapshot,
    source: source
      ? {
          shareUrl: source.shareUrl,
          shareCode: source.shareCode,
          panType: source.panType,
          odeParams: source.odeParams,
        }
      : null,
  });

  if (!resolved.ok) {
    await prisma.downloadTask.updateMany({
      where: { id: task.id, userId },
      data: {
        status: "failed",
        failReason: resolved.message.slice(0, 500),
        speedBps: 0,
        leaseUntil: null,
      },
    });
    return null;
  }

  let extractPassword: string | null = null;
  if (task.extractPasswordCipher) {
    try {
      extractPassword = decryptSecret(task.extractPasswordCipher);
    } catch {
      await prisma.downloadTask.updateMany({
        where: { id: task.id, userId },
        data: {
          status: "failed",
          failReason: "解压密码解密失败，请联系管理员检查服务端密钥配置",
          speedBps: 0,
          leaseUntil: null,
        },
      });
      return null;
    }
  }

  const info = resolved.data;
  const nextTotalBytes =
    info.totalBytes !== undefined && info.totalBytes !== null && info.totalBytes > 0
      ? BigInt(Math.round(info.totalBytes))
      : task.totalBytes;
  const nextLeaseUntil = new Date(Date.now() + PULL_LEASE_MS);

  // 派单前校验：manualOnly/tianyi 绝不走自动队列（防御源在任务创建后被改）
  if (info.resolveBy === "yunx_local" && info.panType && !isYunxSupportedPanType(info.panType)) {
    await prisma.downloadTask.updateMany({
      where: { id: task.id, userId },
      data: {
        status: "failed",
        failReason: "分享网盘不在云析支持列表内",
        speedBps: 0,
        leaseUntil: null,
      },
    });
    return null;
  }

  await prisma.downloadTask.updateMany({
    where: { id: task.id, userId },
    data: {
      mode: info.mode,
      usedFallback: Boolean(info.usedFallback),
      fileName: info.fileName ? info.fileName.slice(0, 500) : task.fileName,
      totalBytes: nextTotalBytes,
      leaseUntil: nextLeaseUntil,
      desiredAction: null,
    },
  });

  return {
    taskId: task.id,
    title: task.title,
    provider: task.provider,
    mode: info.mode,
    status: "claimed" as const,
    fileName: info.fileName || task.fileName || task.title,
    totalBytes: Number(nextTotalBytes),
    ...buildResolvedFields(info),
    extractPassword,
    autoExtract: source?.autoExtract ?? snapshot.autoExtract ?? true,
    autoClean: source?.autoClean ?? snapshot.autoClean ?? true,
    isGreenSoftware: source?.isGreenSoftware ?? snapshot.isGreenSoftware ?? false,
    leaseUntil: nextLeaseUntil.toISOString(),
  };
}
