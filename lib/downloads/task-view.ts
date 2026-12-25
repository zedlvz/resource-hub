import type { DownloadSource, DownloadTask } from "@prisma/client";

import { isTianyiPanType } from "@/lib/downloads/pan-types";

export function isSourceManualOnly(
  source: Pick<DownloadSource, "manualOnly" | "panType">,
): boolean {
  return Boolean(source.manualOnly) || isTianyiPanType(source.panType);
}

/** 网页端下载源视图：绝不包含 extractPassword、odeParams 或 Cookie。 */
export function toPublicSourceView(source: DownloadSource) {
  const manualOnly = isSourceManualOnly(source);
  return {
    id: source.id,
    title: source.title,
    provider: source.provider,
    panType: source.panType,
    fileSizeBytes: Number(source.fileSizeBytes ?? 0),
    manualOnly,
    isGreenSoftware: source.isGreenSoftware,
    autoExtract: source.autoExtract,
    ...(manualOnly ? { shareUrl: source.shareUrl, shareCode: source.shareCode } : {}),
  };
}

function readSnapshotPanType(snapshot: unknown): string | null {
  if (snapshot && typeof snapshot === "object" && "panType" in snapshot) {
    const value = (snapshot as { panType?: unknown }).panType;
    return typeof value === "string" ? value : null;
  }
  return null;
}

/** 网页端任务脱敏视图：绝不返回下载直链、请求头、Cookie、解压密码明文/密文。 */
export function toPublicTaskView(task: DownloadTask) {
  return {
    id: task.id,
    sourceId: task.sourceId,
    deviceId: task.deviceId,
    title: task.title,
    provider: task.provider,
    mode: task.mode,
    panType: readSnapshotPanType(task.sourceSnapshot),
    status: task.status,
    desiredAction: task.desiredAction,
    fileName: task.fileName,
    saveDir: task.saveDir,
    mainExePath: task.mainExePath,
    totalBytes: Number(task.totalBytes),
    completedBytes: Number(task.completedBytes),
    speedBps: Number(task.speedBps),
    progress: task.progress,
    extractProgress: task.extractProgress,
    retryCount: task.retryCount,
    reparseCount: task.reparseCount,
    usedFallback: task.usedFallback,
    failReason: task.failReason,
    leaseUntil: task.leaseUntil,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}
