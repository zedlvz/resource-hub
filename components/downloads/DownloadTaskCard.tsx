"use client";

import { useState } from "react";
import { Copy, Play } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { copyTextWithFallback } from "@/lib/api-error-message";
import {
  DESIRED_ACTION_HINTS,
  TASK_STATUS_META,
  formatBytes,
  type DownloadTaskItem,
} from "@/components/downloads/task-ui";

export type TaskAction = "pause" | "resume" | "cancel" | "retry" | "delete" | "run";

type Props = {
  task: DownloadTaskItem;
  busy: boolean;
  onAction: (taskId: string, action: TaskAction) => Promise<{ ok: boolean; message?: string }>;
};

export function DownloadTaskCard({ task, busy, onAction }: Props) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);

  const statusMeta = TASK_STATUS_META[task.status] ?? {
    label: task.status,
    variant: "secondary" as const,
  };
  const progress = Math.min(100, Math.max(0, Number(task.progress) || 0));
  const extractProgress = Math.min(100, Math.max(0, Number(task.extractProgress) || 0));
  const actionHint = task.desiredAction ? DESIRED_ACTION_HINTS[task.desiredAction] : null;
  const isCookieFail =
    task.status === "failed" &&
    Boolean(task.failReason && /Cookie|网盘账号/i.test(task.failReason));

  async function runAction(action: TaskAction) {
    setFeedback(null);
    if (
      action === "cancel" &&
      !window.confirm("确认取消该下载任务？已下载的分片进度会保留到本次取消结束。")
    ) {
      return;
    }
    if (
      action === "delete" &&
      !window.confirm("只删除网页上的记录，不删除你电脑里已经下载的文件。确认删除这条记录？")
    ) {
      return;
    }
    const result = await onAction(task.id, action);
    if (!result.ok) {
      if (installOpen) setInstallOpen(false);
      setFeedback({ ok: false, text: result.message ?? "操作失败" });
      return;
    }
    if (action === "run" && task.status === "extracted_ready_install") {
      setInstallOpen(false);
      setFeedback({
        ok: true,
        text: "安装指令已发送，小助手将在 30 秒内弹出安装界面，请在你的电脑上确认安装选项与权限授权",
      });
    } else if (action === "run") {
      setFeedback({
        ok: true,
        text: result.message || "运行指令已发送，小助手将在 30 秒内拉起程序",
      });
    } else if (result.message) {
      setFeedback({ ok: true, text: result.message });
    }
  }

  async function copySaveDir() {
    if (!task.saveDir) return;
    if (await copyTextWithFallback(task.saveDir)) {
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 2000);
    }
  }

  const showDownloadBar =
    task.status !== "extracting" || task.totalBytes > 0 || task.completedBytes > 0;

  return (
    <Card className="p-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="break-words text-sm font-semibold text-ink">{task.title}</h3>
            {task.fileName ? (
              <p className="break-all text-12 text-ink-secondary">{task.fileName}</p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {task.reparseCount > 0 && task.status !== "completed" ? (
              <span className="text-12 text-ink-muted">已自动换链 {task.reparseCount} 次</span>
            ) : null}
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
        </div>

        {showDownloadBar ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-12 text-ink-secondary tabular-nums">
              <span>下载进度 {Math.round(progress * 10) / 10}%</span>
              <span>
                {task.totalBytes > 0
                  ? `${formatBytes(task.completedBytes)} / ${formatBytes(task.totalBytes)}`
                  : formatBytes(task.completedBytes)}
                {task.status === "downloading" && task.speedBps > 0
                  ? ` · ${formatBytes(task.speedBps)}/s`
                  : ""}
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-sm bg-subtle"
              role="progressbar"
              aria-label="下载进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
            >
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}

        {task.status === "extracting" || task.extractProgress > 0 ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-12 text-ink-secondary tabular-nums">
              <span>解压进度</span>
              <span>{Math.round(extractProgress)}%</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-sm bg-subtle"
              role="progressbar"
              aria-label="解压进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(extractProgress)}
            >
              <div
                className="h-full bg-accent transition-all duration-200"
                style={{ width: `${extractProgress}%` }}
              />
            </div>
          </div>
        ) : null}

        {actionHint ? (
          <div className="rounded-sm border border-primary-tint bg-primary-tint/60 px-3 py-2 text-12 text-primary-hover">
            {actionHint}
          </div>
        ) : null}

        {task.status === "failed" && task.failReason ? (
          <Alert variant="error">
            <AlertDescription className="space-y-1">
              <p className="break-words">{task.failReason}</p>
              {isCookieFail ? <p>请打开本地小助手登录对应网盘后点下方「重试」</p> : null}
            </AlertDescription>
          </Alert>
        ) : null}

        {task.status === "completed" && task.saveDir ? (
          <div className="flex flex-wrap items-center gap-2 rounded-sm bg-subtle px-3 py-2 text-12 text-ink-secondary">
            <span className="min-w-0 flex-1 break-all font-mono">保存目录：{task.saveDir}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void copySaveDir()}>
              <Copy aria-hidden="true" />
              {copiedPath ? "已复制" : "复制路径"}
            </Button>
          </div>
        ) : null}

        {feedback ? (
          <Alert variant={feedback.ok ? "success" : "error"} className="py-2">
            <AlertDescription>{feedback.text}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-1">
          {["queued", "claimed", "downloading", "extracting"].includes(task.status) ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("pause")}
              >
                暂停
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("cancel")}
              >
                取消
              </Button>
            </>
          ) : null}

          {task.status === "paused" ? (
            <>
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("resume")}
              >
                继续
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("cancel")}
              >
                取消
              </Button>
            </>
          ) : null}

          {task.status === "failed" || task.status === "canceled" ? (
            <>
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("retry")}
              >
                重试
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("delete")}
              >
                删除记录
              </Button>
            </>
          ) : null}

          {task.status === "completed" ? (
            <>
              {task.mainExePath ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => void runAction("run")}
                >
                  <Play aria-hidden="true" />
                  运行程序
                </Button>
              ) : null}
              <Button
                type="button"
                variant={task.mainExePath ? "outline" : "default"}
                size="sm"
                disabled={busy}
                onClick={() => void runAction("delete")}
              >
                删除记录
              </Button>
            </>
          ) : null}

          {task.status === "extracted_ready_install" ? (
            <>
              <Button type="button" size="sm" disabled={busy} onClick={() => setInstallOpen(true)}>
                开始安装
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void runAction("delete")}
              >
                删除记录
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <Dialog open={installOpen} onOpenChange={setInstallOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>开始安装「{task.title}」</DialogTitle>
            <DialogDescription>
              将在你的电脑上弹出软件安装界面，需要你手动点击确认和系统权限授权。小助手不会替你静默安装。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setInstallOpen(false)}>
              再想想
            </Button>
            <Button
              type="button"
              loading={busy}
              disabled={busy}
              onClick={() => void runAction("run")}
            >
              确认开始安装
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
