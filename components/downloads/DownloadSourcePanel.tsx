"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { copyTextWithFallback, getApiErrorMessage } from "@/lib/api-error-message";
import { PAN_TYPE_LABELS } from "@/lib/downloads/pan-types";
import {
  formatBytes,
  parseJsonSafe,
  type DownloadDeviceItem,
  type PublicSourceItem,
} from "@/components/downloads/task-ui";

type Props = { resourceId: string; isLoggedIn: boolean };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function DownloadSourcePanel({ resourceId, isLoggedIn }: Props) {
  const [sources, setSources] = useState<PublicSourceItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [devices, setDevices] = useState<DownloadDeviceItem[]>([]);
  const [selectedDevices, setSelectedDevices] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/download-sources?resourceId=${encodeURIComponent(resourceId)}`);
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(getApiErrorMessage(data, "获取下载线路失败"));
      const items = Array.isArray((data as { items?: unknown })?.items)
        ? (data as { items: PublicSourceItem[] }).items
        : [];
      setSources(items);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "获取下载线路失败");
    } finally {
      setLoading(false);
    }
  }, [resourceId]);

  useEffect(() => {
    if (!isLoggedIn) return;
    void loadSources();
  }, [isLoggedIn, loadSources]);

  useEffect(() => {
    if (!isLoggedIn || !sources || !sources.some((s) => !s.manualOnly)) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/downloads/devices");
        const data = await parseJsonSafe(res);
        if (!res.ok || cancelled) return;
        const items = (data as { items?: DownloadDeviceItem[] })?.items;
        if (Array.isArray(items)) setDevices(items);
      } catch {
        // 设备下拉非关键功能，失败时保持隐藏
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, sources]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  async function handleCopy(key: string, text: string | null | undefined) {
    if (!text) return;
    const ok = await copyTextWithFallback(text);
    setCopiedKey(ok ? key : null);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    if (ok) copyTimer.current = setTimeout(() => setCopiedKey(null), 2000);
  }

  async function createDownload(source: PublicSourceItem) {
    if (submittingId) return;
    setSubmittingId(source.id);
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[source.id];
      return next;
    });
    try {
      const rawDeviceId = selectedDevices[source.id] ?? "";
      const deviceId = UUID_RE.test(rawDeviceId) ? rawDeviceId : undefined;
      const res = await fetch("/api/downloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: source.id, ...(deviceId ? { deviceId } : {}) }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setFeedback((prev) => ({
          ...prev,
          [source.id]: { ok: false, text: getApiErrorMessage(data, "创建下载任务失败") },
        }));
        return;
      }
      setFeedback((prev) => ({
        ...prev,
        [source.id]: { ok: true, text: "已创建下载任务" },
      }));
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [source.id]: { ok: false, text: "网络错误，请稍后重试" },
      }));
    } finally {
      setSubmittingId(null);
    }
  }

  if (!isLoggedIn) {
    return (
      <Card className="border-white/10 bg-[#0b0e13]">
        <CardHeader>
          <CardTitle>下载线路</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-13 text-ink-secondary">登录后可使用本地小助手高速下载与自动解压安装</p>
          <div>
            <Button asChild>
              <Link
                href={`/login?next=${encodeURIComponent(`/resources/${resourceId}`)}`}
                prefetch={false}
              >
                前往登录
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!loading && sources && sources.length === 0) return null;

  if (loading && !sources) {
    return (
      <Card className="p-4" aria-busy="true" aria-label="正在加载下载线路">
        <div className="h-12 animate-pulse rounded-sm bg-subtle" />
      </Card>
    );
  }

  if (loadError && (!sources || sources.length === 0)) {
    return (
      <Alert variant="error" onClose={() => setLoadError(null)}>
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>{loadError}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadSources()}>
            重试
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!sources || sources.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>高速下载</CardTitle>
          {loadError ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => void loadSources()}>
              刷新失败，点此重试
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pb-4 pt-0">
        {loadError ? (
          <Alert variant="warning" onClose={() => setLoadError(null)}>
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        ) : null}
        {sources.map((source) => {
          const lineLabel =
            (source.panType && PAN_TYPE_LABELS[source.panType]) || source.provider || "线路";
          const fileSize = Number(source.fileSizeBytes) || 0;
          const itemFeedback = feedback[source.id];
          return (
            <div
              key={source.id}
              className="space-y-3 rounded-md border border-line bg-canvas/40 p-3.5 sm:p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">{source.title}</span>
                  <Badge variant="outline">{lineLabel}</Badge>
                  {fileSize > 0 ? (
                    <span className="text-12 text-ink-secondary tabular-nums">
                      {formatBytes(fileSize)}
                    </span>
                  ) : null}
                  <Badge variant={source.isGreenSoftware ? "success" : "secondary"}>
                    {source.isGreenSoftware ? "绿色免安装" : "安装版"}
                  </Badge>
                  {source.autoExtract ? <Badge variant="secondary">自动解压</Badge> : null}
                </div>
              </div>

              {source.manualOnly ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-13">
                    <span
                      className="min-w-0 max-w-full flex-1 truncate font-mono text-12 text-ink-secondary"
                      title={source.shareUrl ?? ""}
                    >
                      {source.shareUrl || "暂无分享链接"}
                    </span>
                    {source.shareCode ? (
                      <span className="text-ink">提取码：{source.shareCode}</span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!source.shareUrl}
                      onClick={() => void handleCopy(`${source.id}:url`, source.shareUrl)}
                    >
                      <Copy aria-hidden="true" />
                      {copiedKey === `${source.id}:url` ? "已复制" : "复制链接"}
                    </Button>
                    {source.shareCode ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopy(`${source.id}:code`, source.shareCode)}
                      >
                        <Copy aria-hidden="true" />
                        {copiedKey === `${source.id}:code` ? "已复制" : "复制提取码"}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        title="该线路未设置提取码"
                      >
                        复制提取码
                      </Button>
                    )}
                    {source.shareUrl ? (
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={source.shareUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                        >
                          <ExternalLink aria-hidden="true" />
                          打开网盘
                        </a>
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-12 text-ink-muted">
                    复制后到网盘客户端手动下载（天翼云盘仅支持此方式）
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <Button
                        type="button"
                        disabled={submittingId === source.id}
                        loading={submittingId === source.id}
                        onClick={() => void createDownload(source)}
                      >
                        {submittingId !== source.id ? <Download aria-hidden="true" /> : null}
                        {submittingId === source.id ? "创建任务中…" : "下载到电脑"}
                      </Button>
                    </div>
                    {devices.length > 0 ? (
                      <div className="flex min-w-0 flex-col gap-1 sm:min-w-56">
                        <Label
                          htmlFor={`download-device-${source.id}`}
                          className="text-12 text-ink-secondary"
                        >
                          下载到
                        </Label>
                        <select
                          id={`download-device-${source.id}`}
                          value={selectedDevices[source.id] ?? ""}
                          onChange={(event) =>
                            setSelectedDevices((prev) => ({
                              ...prev,
                              [source.id]: event.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-sm border border-line bg-surface px-3 text-sm text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <option value="">任意在线小助手（默认）</option>
                          {devices.map((device) => (
                            <option key={device.id} value={device.id}>
                              {device.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}
                  </div>
                  {devices.length === 0 ? (
                    <p className="text-12 text-ink-secondary">
                      还没绑定电脑？
                      <Link
                        href="/me/downloads"
                        className="ml-1 text-primary hover:text-primary-hover hover:underline"
                      >
                        去「我的下载」配对小助手
                      </Link>
                    </p>
                  ) : null}
                </div>
              )}

              {itemFeedback ? (
                <Alert variant={itemFeedback.ok ? "success" : "error"} className="py-2.5">
                  <AlertDescription className="space-y-2">
                    <p>{itemFeedback.text}</p>
                    {itemFeedback.ok ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <Button asChild variant="outline" size="sm">
                          <Link href="/me/downloads">前往我的下载查看进度</Link>
                        </Button>
                        <span className="text-12">请确保本地小助手已打开并完成配对</span>
                      </div>
                    ) : null}
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
