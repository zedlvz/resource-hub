"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ResourceSourceFormFields,
  type AdminSourceItem,
} from "@/components/admin/ResourceSourceFormFields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { PAN_TYPE_LABELS } from "@/lib/downloads/pan-types";
import { getApiErrorMessage } from "@/lib/api-error-message";

type Props = {
  resource: { id: string; name: string } | null;
  onClose: () => void;
};

export function ResourceDownloadSourcesDialog({ resource, onClose }: Props) {
  const [items, setItems] = useState<AdminSourceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminSourceItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadItems = useCallback(async () => {
    if (!resource) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/download-sources?resourceId=${encodeURIComponent(resource.id)}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(getApiErrorMessage(data, `加载下载线路失败（HTTP ${res.status}）`));
        return;
      }
      const list = (data as { items?: AdminSourceItem[] })?.items;
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setError("网络错误，加载下载线路失败");
    } finally {
      setLoading(false);
    }
  }, [resource]);

  useEffect(() => {
    setItems([]);
    setEditing(null);
    setFormOpen(false);
    setNotice(null);
    setError(null);
    if (resource) void loadItems();
  }, [resource, loadItems]);

  async function mutateSource(
    url: string,
    method: string,
    body: unknown,
    successText: string,
    confirmText?: string,
  ) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(url);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(getApiErrorMessage(data, `操作失败（HTTP ${res.status}）`));
        return;
      }
      setNotice(successText);
      await loadItems();
    } catch {
      setError("网络错误，操作失败");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Dialog
      open={Boolean(resource)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>下载线路管理 · {resource?.name}</DialogTitle>
          <DialogDescription>
            管理该资源挂载的下载线路（含已停用项）。非公开直链与解压密码密文不会下发到浏览器。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <Alert variant="error" onClose={() => setError(null)}>
              <AlertDescription className="whitespace-pre-wrap">{error}</AlertDescription>
            </Alert>
          ) : null}
          {notice ? (
            <Alert variant="success" onClose={() => setNotice(null)}>
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-13 font-medium text-ink">已挂载线路（{items.length} 条）</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => void loadItems()}
                >
                  刷新列表
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  新增下载线路
                </Button>
              </div>
            </div>

            {loading ? (
              <p className="py-4 text-center text-13 text-ink-muted">正在加载线路…</p>
            ) : items.length === 0 ? (
              <p className="rounded-sm bg-subtle px-3 py-4 text-center text-13 text-ink-secondary">
                该资源暂未挂载下载线路
              </p>
            ) : (
              <ul className="space-y-2">
                {items.map((item) => {
                  const busy = busyId !== null && busyId.includes(item.id);
                  const label = item.panType
                    ? (PAN_TYPE_LABELS[item.panType] ?? item.panType)
                    : item.provider;
                  return (
                    <li key={item.id} className="rounded-md border border-line p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="text-13 font-medium text-ink">{item.title}</span>
                          <Badge variant="outline">{label}</Badge>
                          <Badge variant={item.enabled ? "success" : "secondary"}>
                            {item.enabled ? "已启用" : "已停用"}
                          </Badge>
                          {item.manualOnly ? <Badge variant="warning">仅手动复制</Badge> : null}
                          {item.hasExtractPassword ? (
                            <Badge variant="secondary">已存解压密码</Badge>
                          ) : null}
                          <span className="text-12 text-ink-muted">优先级 {item.priority}</span>
                        </div>
                        <Switch
                          label={item.enabled ? "启用中" : "已停用"}
                          checked={item.enabled}
                          disabled={busyId !== null}
                          ariaLabel={`切换线路 ${item.title} 启用状态`}
                          onChange={(next) =>
                            void mutateSource(
                              `/api/admin/download-sources/${item.id}`,
                              "PUT",
                              { enabled: next },
                              next ? "已启用该线路" : "已停用该线路",
                            )
                          }
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setEditing(item);
                            setFormOpen(true);
                          }}
                        >
                          编辑
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy || !item.enabled}
                          onClick={() =>
                            void mutateSource(
                              `/api/admin/download-sources/${item.id}`,
                              "DELETE",
                              undefined,
                              "已停用该线路（软删除）",
                              `确认停用「${item.title}」？停用后资源详情页将不再展示该线路。`,
                            )
                          }
                        >
                          停用
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          className="text-danger hover:text-danger"
                          onClick={() =>
                            void mutateSource(
                              `/api/admin/download-sources/${item.id}?hard=true`,
                              "DELETE",
                              undefined,
                              "已物理删除该线路",
                              `物理删除会解除历史任务关联，建议优先使用停用。确认永久物理删除「${item.title}」？此操作不可恢复！`,
                            )
                          }
                        >
                          物理删除
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {formOpen && resource ? (
            <ResourceSourceFormFields
              key={editing?.id ?? `new-${resource.id}`}
              resourceId={resource.id}
              initial={editing}
              onSaved={() => {
                setFormOpen(false);
                setEditing(null);
                setNotice(editing ? "线路已更新" : "线路已新增");
                void loadItems();
              }}
              onCancel={() => {
                setFormOpen(false);
                setEditing(null);
              }}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
