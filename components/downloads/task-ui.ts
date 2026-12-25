export type BadgeVariant =
  "default" | "secondary" | "outline" | "accent" | "success" | "warning" | "danger" | "destructive";

export type PublicSourceItem = {
  id: string;
  title: string;
  provider: string;
  panType: string | null;
  fileSizeBytes: number;
  manualOnly: boolean;
  isGreenSoftware: boolean;
  autoExtract: boolean;
  shareUrl?: string | null;
  shareCode?: string | null;
};

export type DownloadDeviceItem = {
  id: string;
  name: string;
  appVersion?: string | null;
  lastSeenAt: string | null;
  createdAt: string;
  online?: boolean;
  revokedAt?: string | null;
};

export type DownloadTaskItem = {
  id: string;
  sourceId: string | null;
  deviceId: string | null;
  title: string;
  provider: string;
  mode: string;
  panType: string | null;
  status: string;
  desiredAction: string | null;
  fileName: string | null;
  saveDir: string | null;
  mainExePath: string | null;
  totalBytes: number;
  completedBytes: number;
  speedBps: number;
  progress: number;
  extractProgress: number;
  retryCount: number;
  reparseCount: number;
  usedFallback: boolean;
  failReason: string | null;
  leaseUntil: string | null;
  createdAt: string;
  updatedAt: string;
};

export const TASK_STATUS_META: Record<string, { label: string; variant: BadgeVariant }> = {
  queued: { label: "排队中", variant: "secondary" },
  claimed: { label: "已领取", variant: "outline" },
  downloading: { label: "下载中", variant: "default" },
  extracting: { label: "解压中", variant: "accent" },
  extracted_ready_install: { label: "待安装", variant: "warning" },
  completed: { label: "已完成", variant: "success" },
  failed: { label: "失败", variant: "danger" },
  paused: { label: "已暂停", variant: "warning" },
  canceled: { label: "已取消", variant: "secondary" },
};

export const DESIRED_ACTION_HINTS: Record<string, string> = {
  pause: "暂停指令下发中，请稍候…",
  resume: "继续下载指令下发中，请稍候…",
  cancel: "取消指令下发中，请稍候…",
  run: "启动指令已发送，小助手将在 30 秒内响应",
  reparse: "换链重解析指令下发中，请稍候…",
};

export function formatBytes(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${Math.round(safe)} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  if (safe < 1024 * 1024 * 1024) return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  return `${(safe / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "暂无心跳";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "暂无心跳";
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 10) return "刚刚";
  if (sec < 60) return `${sec} 秒前`;
  if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} 小时前`;
  return new Date(iso).toLocaleString("zh-CN", { hour12: false });
}

export function isDeviceOnline(device: DownloadDeviceItem): boolean {
  if (device.revokedAt || !device.lastSeenAt) return false;
  const ts = new Date(device.lastSeenAt).getTime();
  return !Number.isNaN(ts) && Date.now() - ts <= 45_000;
}

export async function parseJsonSafe(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
