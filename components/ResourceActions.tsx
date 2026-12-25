"use client";

import Link from "next/link";
import { useState } from "react";
import { Flag, Heart } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";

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
  initialFavorited: boolean;
  initialFavoritesCount: number;
  initialRatingAvg: string;
  initialRatingCount: number;
  myRating: number | null;
};

export function ResourceActions({
  resourceId,
  isLoggedIn,
  initialFavorited,
  initialFavoritesCount,
  initialRatingAvg,
  initialRatingCount,
  myRating,
}: Props) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [favoritesCount, setFavoritesCount] = useState(initialFavoritesCount);
  const [ratingAvg, setRatingAvg] = useState(initialRatingAvg);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [selectedScore, setSelectedScore] = useState(myRating ?? 0);
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [detail, setDetail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function toggleFavorite() {
    if (!isLoggedIn) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/resources/${resourceId}/favorite`, {
        method: favorited ? "DELETE" : "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "操作失败");
        return;
      }
      setFavorited(data.favorited);
      setFavoritesCount(data.favoritesCount);
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  async function submitRating(score: number) {
    if (!isLoggedIn) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/resources/${resourceId}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "评分失败");
        return;
      }
      setSelectedScore(data.myRating);
      setRatingAvg(Number(data.ratingAvg).toFixed(2));
      setRatingCount(data.ratingCount);
      setMessage(`已评分 ${data.myRating} 分`);
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLoggedIn) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/resources/${resourceId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, detail: detail || null }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "举报失败");
        return;
      }
      setShowReport(false);
      setDetail("");
      setMessage("举报已提交，等待管理员复核");
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  const ratingText = ratingAvg === "暂无评分" ? ratingAvg : `${ratingAvg} 分（${ratingCount} 评）`;

  if (!isLoggedIn) {
    return (
      <Card className="p-4">
        <p className="meta text-sm text-ink-secondary">
          <Link
            href="/login"
            className="font-medium text-primary hover:text-primary-hover hover:underline"
          >
            登录
          </Link>{" "}
          后可收藏、评分与举报。 当前：{favoritesCount} 收藏 · {ratingText}
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <section aria-labelledby="resource-actions-heading" className="space-y-4 p-4 sm:p-5">
          <h2 id="resource-actions-heading" className="text-base font-semibold text-ink">
            收藏、评分与举报
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={favorited ? "outline" : "default"}
              onClick={toggleFavorite}
              disabled={loading}
              aria-busy={loading || undefined}
              aria-pressed={favorited}
              className={cn(
                favorited &&
                  "border-primary bg-primary-tint text-primary-hover hover:border-primary hover:bg-primary-tint hover:text-primary-hover",
              )}
            >
              <Heart aria-hidden="true" className={favorited ? "fill-current" : undefined} />
              {favorited ? "已收藏" : "收藏"}（
              <span className="tabular-nums">{favoritesCount}</span>）
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowReport(true)}
              disabled={loading}
              aria-busy={loading || undefined}
            >
              <Flag aria-hidden="true" />
              举报
            </Button>
            <span className="meta text-13 text-ink-secondary">当前评分：{ratingText}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span id="my-rating-label" className="text-13 text-ink-secondary">
              我的评分：
            </span>
            <div
              role="group"
              aria-labelledby="my-rating-label"
              className="flex items-center gap-1.5"
            >
              {[1, 2, 3, 4, 5].map((score) => (
                <Button
                  key={score}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void submitRating(score)}
                  disabled={loading}
                  aria-busy={loading || undefined}
                  aria-label={`评 ${score} 分`}
                  aria-pressed={score <= selectedScore}
                  className={cn(
                    "h-10 w-10 px-0 text-13 tabular-nums sm:h-8 sm:w-8",
                    score <= selectedScore
                      ? "border-accent bg-accent text-primary-foreground hover:border-accent hover:bg-accent"
                      : "bg-subtle text-ink-secondary",
                  )}
                >
                  {score}
                </Button>
              ))}
            </div>
          </div>

          {message ? (
            <Alert variant="success" role="status" className="py-2.5">
              <AlertDescription className="font-medium">{message}</AlertDescription>
            </Alert>
          ) : null}
          {error && !showReport ? (
            <Alert variant="error" className="py-2.5">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </section>
      </Card>

      <Dialog open={showReport} onOpenChange={setShowReport}>
        <DialogContent>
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
                <SelectTrigger id="report-reason" aria-label="举报原因" className="h-10 sm:h-9">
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
              />
            </div>
            {error ? (
              <Alert variant="error" className="py-2.5">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={loading}>
                  取消
                </Button>
              </DialogClose>
              <Button type="submit" variant="destructive" loading={loading}>
                {loading ? "提交中..." : "提交举报"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
