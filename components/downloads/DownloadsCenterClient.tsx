"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download, KeyRound, Unlink } from "lucide-react";

import { ResourceIcon } from "@/components/ResourceIcon";
import { DownloadTaskCard, type TaskAction } from "@/components/downloads/DownloadTaskCard";
import {
  formatRelativeTime,
  isDeviceOnline,
  parseJsonSafe,
  type DownloadDeviceItem,
  type DownloadTaskItem,
} from "@/components/downloads/task-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { copyTextWithFallback, getApiErrorMessage } from "@/lib/api-error-message";

type FilterKey = "all" | "active" | "completed" | "paused_canceled" | "failed";

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "active", label: "进行中" },
  { key: "completed", label: "已完成" },
  { key: "paused_canceled", label: "已暂停或已取消" },
  { key: "failed", label: "失败" },
];

const ACTIVE_STATUS_SET = new Set([
  "queued",
  "claimed",
  "downloading",
  "extracting",
  "extracted_ready_install",
]);

type LinkedResourceItem = {
  id: string;
  name: string;
  tagline: string;
  iconUrl: string | null;
  categoryName: string;
  provider: string;
};

type Props = {
  assistantSha256: string;
  assistantSizeLabel: string;
  assistantRepoUrl: string;
  linkedResources?: LinkedResourceItem[];
};

function formatRemaining(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m} 分 ${s} 秒` : `${s} 秒`;
}

export function DownloadsCenterClient({
  assistantSha256,
  assistantSizeLabel,
  assistantRepoUrl,
  linkedResources = [],
}: Props) {
  const [tasks, setTasks] = useState<DownloadTaskItem[]>([]);
  const [devices, setDevices] = useState<DownloadDeviceItem[]>([]);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageNotice, setPageNotice] = useState<string | null>(null);

  const [origin, setOrigin] = useState("");
  const [originCopied, setOriginCopied] = useState(false);
  const [hashCopied, setHashCopied] = useState(false);

  const [pairBusy, setPairBusy] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);
  const [pairInfo, setPairInfo] = useState<{ code: string; expiresAt: string } | null>(null);
  const [pairNow, setPairNow] = useState(() => Date.now());
  const [codeCopied, setCodeCopied] = useState(false);

  const [unbindTarget, setUnbindTarget] = useState<DownloadDeviceItem | null>(null);
  const [unbindBusy, setUnbindBusy] = useState(false);
  const [unbindError, setUnbindError] = useState<string | null>(null);
  const [busyTaskIds, setBusyTaskIds] = useState<string[]>([]);

  const inFlightRef = useRef(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  const refreshAll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const [tasksRes, devicesRes] = await Promise.all([
        fetch("/api/downloads", { cache: "no-store" }),
        fetch("/api/downloads/devices", { cache: "no-store" }),
      ]);
      const tasksData = await parseJsonSafe(tasksRes);
      const devicesData = await parseJsonSafe(devicesRes);
      if (!tasksRes.ok) throw new Error(getApiErrorMessage(tasksData, "获取下载任务失败"));
      if (!devicesRes.ok) throw new Error(getApiErrorMessage(devicesData, "获取设备列表失败"));
      const taskItems = (tasksData as { items?: DownloadTaskItem[] })?.items;
      const deviceItems = (devicesData as { items?: DownloadDeviceItem[] })?.items;
      setTasks(Array.isArray(taskItems) ? taskItems.slice(0, 100) : []);
      setDevices(Array.isArray(deviceItems) ? deviceItems : []);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "刷新失败，请稍后重试");
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    refreshRef.current = refreshAll;
  }, [refreshAll]);

  useEffect(() => {
    setOrigin(window.location.origin);
    let timer: ReturnType<typeof setInterval> | null = null;
    const startTimer = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (document.visibilityState === "visible") void refreshRef.current();
      }, 2000);
    };
    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshRef.current();
        startTimer();
      } else {
        stopTimer();
      }
    };
    if (document.visibilityState === "visible") {
      void refreshRef.current();
      startTimer();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!pairInfo) return;
    setPairNow(Date.now());
    const timer = setInterval(() => setPairNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pairInfo]);

  const activeDevices = devices.filter((d) => !d.revokedAt);
  const filteredTasks = tasks.filter((task) => {
    if (filter === "active") return ACTIVE_STATUS_SET.has(task.status);
    if (filter === "completed") return task.status === "completed";
    if (filter === "paused_canceled") {
      return task.status === "paused" || task.status === "canceled";
    }
    if (filter === "failed") return task.status === "failed";
    return true;
  });

  async function generatePairCode() {
    if (pairBusy) return;
    setPairBusy(true);
    setPairError(null);
    try {
      const res = await fetch("/api/downloads/devices/pair-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setPairError(getApiErrorMessage(data, "生成配对码失败"));
        return;
      }
      const code = (data as { code?: unknown })?.code;
      const expiresAt = (data as { expiresAt?: unknown })?.expiresAt;
      if (typeof code === "string" && typeof expiresAt === "string") {
        setCodeCopied(false);
        setPairInfo({ code, expiresAt });
      } else {
        setPairError("服务器返回的配对码格式异常");
      }
    } catch {
      setPairError("网络错误，请稍后重试");
    } finally {
      setPairBusy(false);
    }
  }

  async function confirmUnbind() {
    if (!unbindTarget || unbindBusy) return;
    setUnbindBusy(true);
    setUnbindError(null);
    try {
      const res = await fetch(`/api/downloads/devices/${unbindTarget.id}`, { method: "DELETE" });
      if (res.status === 404) {
        setUnbindTarget(null);
        setPageNotice("该设备已被解绑或不存在，列表已刷新。");
        await refreshAll();
        return;
      }
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setUnbindError(getApiErrorMessage(data, "解绑失败"));
        return;
      }
      setUnbindTarget(null);
      setPageNotice("设备已解绑，未完成任务已退回排队队列。");
      await refreshAll();
    } catch {
      setUnbindError("网络错误，请稍后重试");
    } finally {
      setUnbindBusy(false);
    }
  }

  const handleTaskAction = useCallback(
    async (taskId: string, action: TaskAction): Promise<{ ok: boolean; message?: string }> => {
      setBusyTaskIds((prev) => [...prev, taskId]);
      try {
        const res = await fetch(`/api/downloads/${taskId}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          return { ok: false, message: getApiErrorMessage(data, "操作失败") };
        }
        const updated = (data as { task?: DownloadTaskItem })?.task;
        if (action === "delete" || (data as { deleted?: boolean })?.deleted) {
          setTasks((prev) => prev.filter((t) => t.id !== taskId));
        } else if (updated && updated.id) {
          setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
        }
        void refreshAll();
        return { ok: true };
      } catch {
        return { ok: false, message: "网络错误，请稍后重试" };
      } finally {
        setBusyTaskIds((prev) => prev.filter((id) => id !== taskId));
      }
    },
    [refreshAll],
  );

  const remainingSeconds = pairInfo
    ? Math.max(0, Math.floor((new Date(pairInfo.expiresAt).getTime() - pairNow) / 1000))
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">我的下载</h2>
        <span className="text-12 text-ink-muted">页面每 2 秒自动刷新（切到后台时暂停）</span>
      </div>

      {loadError ? (
        <Alert variant="warning" onClose={() => setLoadError(null)}>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void refreshAll()}>
              立即重试
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {pageNotice ? (
        <Alert variant="info" onClose={() => setPageNotice(null)}>
          <AlertDescription>{pageNotice}</AlertDescription>
        </Alert>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2" aria-label="小助手下载与设备绑定">
        <Card>
          <CardHeader>
            <CardTitle>下载本地小助手（Windows）</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Button asChild>
                <a href="/api/assistant-package" download>
                  <Download aria-hidden="true" />
                  下载 Windows 小助手（{assistantSizeLabel}）
                </a>
              </Button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-12 text-ink-secondary">
                <span>安装包 SHA-256（用于核对安装包未被篡改）</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    if (await copyTextWithFallback(assistantSha256)) {
                      setHashCopied(true);
                      setTimeout(() => setHashCopied(false), 2000);
                    }
                  }}
                >
                  {hashCopied ? <Check /> : <Copy />}
                  {hashCopied ? "已复制" : "复制"}
                </Button>
              </div>
              <p className="break-all rounded-sm bg-subtle px-2.5 py-2 font-mono text-12 text-ink">
                {assistantSha256}
              </p>
            </div>

            <details className="rounded-sm border border-line bg-subtle/60 px-3 py-2 text-12 text-ink-secondary">
              <summary className="cursor-pointer font-medium text-ink">
                首次运行遇到 Windows 蓝色提示怎么办？
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>先完整解压 zip，把整个 SiteLinkAssistant 文件夹放好再运行里面的 exe。</li>
                <li>
                  Windows 蓝色提示「Windows 已保护你的电脑」→ 点「更多信息」→ 点「仍要运行」。
                </li>
                <li>未购买商业代码签名证书时出现该提示属于正常现象。</li>
              </ol>
            </details>

            <div className="space-y-1.5 text-12 text-ink-secondary">
              <p>服务器地址参考（填在小助手「设置 → 网站助手」里）：</p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-sm bg-subtle px-2 py-1 font-mono text-12 text-ink">
                  {origin || "读取当前网站地址中…"}
                </code>
                {origin ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (await copyTextWithFallback(origin)) {
                        setOriginCopied(true);
                        setTimeout(() => setOriginCopied(false), 2000);
                      }
                    }}
                  >
                    {originCopied ? "已复制" : "复制地址"}
                  </Button>
                ) : null}
              </div>
              <p>
                本机使用时填这个地址；如果小助手运行在别的电脑，请填对方也能访问到的网站地址（公网需
                https）。
              </p>
            </div>

            <p className="text-12 text-ink-muted">
              小助手基于 YunX-Desktop 二次开发（AGPL-3.0，非商业用途）。源码：
              {assistantRepoUrl ? (
                <a
                  href={assistantRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="ml-1 text-primary hover:underline"
                >
                  公开源码仓库
                </a>
              ) : (
                <span className="ml-1">源码仓库将在正式发布时开放</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>我的设备与配对</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pairBusy}
                loading={pairBusy}
                onClick={() => void generatePairCode()}
              >
                <KeyRound aria-hidden="true" />
                生成配对码
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {pairError ? (
              <Alert variant="error" onClose={() => setPairError(null)}>
                <AlertDescription>{pairError}</AlertDescription>
              </Alert>
            ) : null}
            <p className="text-12 text-ink-secondary">
              点「生成配对码」后，在小助手「设置 → 网站助手」里填入服务器地址和 6
              位配对码完成绑定。配对码用一次即失效，请勿分享给别人。
            </p>

            <div className="space-y-2">
              <p className="text-13 font-medium text-ink">
                已绑定电脑（{activeDevices.length} 台）
              </p>
              {activeDevices.length === 0 ? (
                <p className="rounded-sm bg-subtle px-3 py-3 text-13 text-ink-secondary">
                  还没有绑定任何电脑。配对成功后，设备会显示在这里。
                </p>
              ) : (
                <ul className="space-y-2">
                  {activeDevices.map((device) => {
                    const online = isDeviceOnline(device);
                    return (
                      <li
                        key={device.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line px-3 py-2.5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`size-2 rounded-full ${online ? "bg-success" : "bg-ink-muted"}`}
                            />
                            <span className="truncate text-13 font-medium text-ink">
                              {device.name}
                            </span>
                            <Badge variant={online ? "success" : "secondary"}>
                              {online ? "在线" : "离线"}
                            </Badge>
                          </div>
                          <p className="text-12 text-ink-muted">
                            最近心跳：{formatRelativeTime(device.lastSeenAt)}
                            {device.appVersion ? ` · 版本 ${device.appVersion}` : ""}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setUnbindError(null);
                            setUnbindTarget(device);
                          }}
                        >
                          <Unlink aria-hidden="true" />
                          解绑
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {linkedResources.length > 0 ? (
        <section className="space-y-3" aria-label="已接入高速下载的资源">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">
              已接入高速下载的资源（{linkedResources.length} 个）
            </h3>
            <span className="text-12 text-ink-muted">
              点进详情页 → 在「高速下载」卡片点「下载到电脑」
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {linkedResources.map((item) => (
              <Link
                key={item.id}
                href={`/resources/${item.id}`}
                className="flex items-start gap-3 rounded-md border border-line bg-surface p-3.5 transition-colors hover:border-primary"
              >
                <ResourceIcon name={item.name} iconUrl={item.iconUrl} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">{item.name}</span>
                    <Badge variant="secondary">{item.provider}</Badge>
                  </div>
                  <p className="line-clamp-1 text-12 text-ink-secondary">{item.tagline}</p>
                  <p className="text-11 text-ink-muted">{item.categoryName} · 查看线路 →</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3" aria-label="我的下载任务">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <Button
              key={tab.key}
              type="button"
              size="sm"
              variant={filter === tab.key ? "default" : "outline"}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {activeDevices.length === 0 ? (
          <Alert variant="info">
            <AlertDescription>
              还没有在线小助手，下载任务会处于排队等待状态；去上方下载小助手并生成配对码完成绑定即可自动开始。
            </AlertDescription>
          </Alert>
        ) : null}

        {filteredTasks.length === 0 ? (
          <Card className="p-6 text-center text-13 text-ink-secondary">
            {tasks.length === 0 ? (
              <span>
                暂无下载任务。去资源详情页选择「下载到电脑」，或先前往{" "}
                <Link href="/resources" className="text-primary hover:underline">
                  资源列表
                </Link>{" "}
                浏览。
              </span>
            ) : (
              "当前筛选条件下没有任务。"
            )}
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <DownloadTaskCard
                key={task.id}
                task={task}
                busy={busyTaskIds.includes(task.id)}
                onAction={handleTaskAction}
              />
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(pairInfo)}
        onOpenChange={(open) => {
          if (!open) setPairInfo(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>小助手配对码</DialogTitle>
            <DialogDescription>
              在小助手「设置 → 网站助手」输入服务器地址和下方 6
              位配对码。配对码用一次即失效，请勿分享给别人。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-center">
            <p className="font-mono text-4xl font-semibold tracking-[0.3em] text-ink">
              {pairInfo?.code}
            </p>
            <p className="text-13 text-ink-secondary">
              {remainingSeconds > 0
                ? `有效期剩余：${formatRemaining(remainingSeconds)}`
                : "该配对码已过期，请关闭后重新生成"}
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                if (pairInfo && (await copyTextWithFallback(pairInfo.code))) {
                  setCodeCopied(true);
                  setTimeout(() => setCodeCopied(false), 2000);
                }
              }}
            >
              <Copy aria-hidden="true" />
              {codeCopied ? "已复制" : "复制配对码"}
            </Button>
            <Button type="button" onClick={() => setPairInfo(null)}>
              知道了
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(unbindTarget)}
        onOpenChange={(open) => {
          if (!open && !unbindBusy) setUnbindTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>解绑设备「{unbindTarget?.name}」？</DialogTitle>
            <DialogDescription>
              解绑后该电脑的小助手将立即停止领取任务；该设备未完成的下载会退回到排队队列，可由你的其他设备接着领。
            </DialogDescription>
          </DialogHeader>
          {unbindError ? (
            <Alert variant="error">
              <AlertDescription>{unbindError}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={unbindBusy}
              onClick={() => setUnbindTarget(null)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={unbindBusy}
              loading={unbindBusy}
              onClick={() => void confirmUnbind()}
            >
              确认解绑
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
