"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Flag, Heart, Star } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { copyTextWithFallback } from "@/lib/api-error-message";

const REPORT_REASONS = [
  { value: "illegal", label: "违法违规" },
  { value: "infringement", label: "侵权" },
  { value: "malware", label: "恶意程序" },
  { value: "spam", label: "垃圾信息" },
  { value: "offtopic", label: "内容不符" },
  { value: "other", label: "其他" },
] as const;

type Props = {
  resourceId: string;
  isLoggedIn: boolean;
  canInteract: boolean;
  initialFavorited: boolean;
  initialFavoritesCount: number;
  compact?: boolean;
};

/**
 * Hero 内唯一的收藏 / 举报 / 复制链接 / 去评分状态入口（详情底部不再重复收藏与举报按钮）。
 */
export function ResourceQuickActions({
  resourceId,
  isLoggedIn,
  canInteract,
  initialFavorited,
  initialFavoritesCount,
  compact = false,
}: Props) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [favoritesCount, setFavoritesCount] = useState(initialFavoritesCount);
  const [favLoading, setFavLoading] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [detail, setDetail] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const loginHref = `/login?next=${encodeURIComponent(`/resources/${resourceId}`)}`;

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );

  async function toggleFavorite() {
    if (!isLoggedIn || !canInteract || favLoading) return;
    setFavLoading(true);
    setStatusMessage("");
    try {
      const response = await fetch(`/api/resources/${resourceId}/favorite`, {
        method: favorited ? "DELETE" : "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setStatusMessage(data.error?.message ?? "收藏操作失败");
        return;
      }
      setFavorited(Boolean(data.favorited));
      setFavoritesCount(data.favoritesCount);
      setPopKey((k) => k + 1);
      setStatusMessage(data.favorited ? "已加入收藏" : "已取消收藏");
    } catch {
      setStatusMessage("网络错误，请重试");
    } finally {
      setFavLoading(false);
    }
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/resources/${resourceId}`;
    const ok = await copyTextWithFallback(url);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    if (ok) {
      setCopied(true);
      setStatusMessage("链接已复制到剪贴板");
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
      setStatusMessage("复制失败，请手动复制浏览器地址");
    }
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLoggedIn || !canInteract) return;
    setReportLoading(true);
    setReportError(null);
    try {
      const response = await fetch(`/api/resources/${resourceId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, detail: detail || null }),
      });
      const data = await response.json();
      if (!response.ok) {
        setReportError(data.error?.message ?? "举报失败");
        return;
      }
      setReportOpen(false);
      setDetail("");
      setStatusMessage("举报已提交，等待管理员复核");
    } catch {
      setReportError("网络错误，请重试");
    } finally {
      setReportLoading(false);
    }
  }

  const btnH = compact ? "h-8" : "h-10";
  const btnRadius = compact ? "rounded-full" : "rounded-md";

  return (
    <div data-resource-quick-actions="" className={compact ? undefined : "space-y-2.5"}>
      <div className="flex flex-wrap items-center gap-2">
        {canInteract ? (
          isLoggedIn ? (
            <Button
              type="button"
              variant="outline"
              data-favorite-button=""
              onClick={() => void toggleFavorite()}
              disabled={favLoading}
              aria-busy={favLoading || undefined}
              aria-pressed={favorited}
              aria-label={favorited ? "取消收藏" : "收藏此资源"}
              className={`${btnH} ${btnRadius} border-white/15 bg-white/[0.04] px-3.5 text-white hover:border-white/30 hover:bg-white/[0.09]`}
            >
              <span key={popKey} className={popKey > 0 ? "heart-pop inline-flex" : "inline-flex"}>
                <Heart
                  aria-hidden="true"
                  className={favorited ? "fill-white text-white" : "text-white/85"}
                />
              </span>
              {favorited ? "已收藏" : "收藏"}
              <span className="lab-font-mono text-12 text-white/55 tabular-nums">
                {favoritesCount}
              </span>
            </Button>
          ) : (
            <Button asChild variant="outline" className={`${btnH} ${btnRadius}`}>
              <Link href={loginHref} prefetch={false}>
                <Heart aria-hidden="true" />
                收藏
              </Link>
            </Button>
          )
        ) : null}

        <Button
          type="button"
          variant="outline"
          data-copy-link=""
          onClick={() => void handleCopyLink()}
          className={`${btnH} ${btnRadius} border-white/15 bg-white/[0.04] px-3.5 text-white hover:border-white/30 hover:bg-white/[0.09]`}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? "已复制" : "复制链接"}
        </Button>

        {canInteract ? (
          <Button asChild variant="outline" className={`${btnH} ${btnRadius}`}>
            <a href="#resource-rating" data-rating-anchor="">
              <Star aria-hidden="true" />
              去评分
            </a>
          </Button>
        ) : null}

        {canInteract ? (
          isLoggedIn ? (
            <Button
              type="button"
              variant="ghost"
              data-report-trigger=""
              onClick={() => {
                setReportError(null);
                setReportOpen(true);
              }}
              className={`${btnH} ${btnRadius} text-white/70 hover:bg-white/5 hover:text-white`}
            >
              <Flag aria-hidden="true" />
              举报
            </Button>
          ) : (
            <Button asChild variant="ghost" className={`${btnH} ${btnRadius} text-white/70`}>
              <Link href={loginHref} prefetch={false}>
                <Flag aria-hidden="true" />
                举报
              </Link>
            </Button>
          )
        ) : null}
      </div>

      {/* aria-live 播报：复制成功、收藏变更与举报结果统一在此反馈 */}
      <p
        role="status"
        aria-live="polite"
        data-quick-actions-status=""
        className={compact ? "sr-only" : "min-h-5 text-12 text-ink-secondary"}
      >
        {statusMessage}
      </p>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="rounded-lg bg-surface text-ink">
          <DialogHeader>
            <DialogTitle>举报资源</DialogTitle>
            <DialogDescription>请选择举报原因并补充说明，管理员会进行人工复核。</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitReport} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-reason" className="text-13 text-ink-secondary">
                举报原因
              </Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger id="report-reason" aria-label="举报原因" className="h-10 rounded-md">
                  <SelectValue placeholder="选择举报原因" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-detail" className="text-13 text-ink-secondary">
                补充说明（选填）
              </Label>
              <Textarea
                id="report-detail"
                rows={3}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="可补充具体问题或复现方式"
                className="rounded-md"
              />
            </div>
            {reportError ? (
              <Alert variant="error" className="py-2.5">
                <AlertDescription>{reportError}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={reportLoading}
                  className="rounded-md"
                >
                  取消
                </Button>
              </DialogClose>
              <Button
                type="submit"
                variant="default"
                loading={reportLoading}
                className="rounded-md"
              >
                提交举报
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
