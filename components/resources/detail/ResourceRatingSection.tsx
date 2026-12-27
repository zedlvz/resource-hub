"use client";

import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Props = {
  resourceId: string;
  isLoggedIn: boolean;
  canInteract: boolean;
  initialRatingAvg: string;
  initialRatingCount: number;
  myRating: number | null;
};

/**
 * 底部唯一评分区（id="resource-rating"）：只处理评分均分/人数/我的评分，不重复收藏或举报入口。
 */
export function ResourceRatingSection({
  resourceId,
  isLoggedIn,
  canInteract,
  initialRatingAvg,
  initialRatingCount,
  myRating,
}: Props) {
  const [ratingAvg, setRatingAvg] = useState(initialRatingAvg);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [selectedScore, setSelectedScore] = useState(myRating ?? 0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasRating = ratingAvg !== "暂无评分";
  const avgNumber = hasRating ? Number(ratingAvg) : 0;
  const filledStars = hasRating ? Math.round(avgNumber) : 0;
  const loginHref = `/login?next=${encodeURIComponent(`/resources/${resourceId}#resource-rating`)}`;

  async function submitRating(score: number) {
    if (!isLoggedIn || !canInteract || saving) return;
    setSaving(true);
    setError(null);
    setNotice("");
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
      setNotice(`已记录你的评分：${data.myRating} 分`);
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="resource-rating"
      data-resource-rating=""
      aria-labelledby="resource-rating-heading"
      className="scroll-mt-28 rounded-lg border border-white/10 bg-surface p-5 text-ink sm:p-7"
    >
      <div className="space-y-2">
        <p className="lab-font-mono text-[10px] tracking-[0.24em] text-white/45">04 — RATING</p>
        <h2
          id="resource-rating-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
        >
          社区评分
        </h2>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="lab-font-mono text-3xl font-semibold text-white tabular-nums">
            {hasRating ? ratingAvg : "—"}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={cn(
                    "size-4",
                    i <= filledStars ? "fill-white text-white" : "text-white/25",
                  )}
                />
              ))}
            </div>
            <p className="text-12 text-ink-secondary">
              {hasRating ? `${ratingAvg} 分 · 共 ${ratingCount} 人评分` : `暂无评分 · 共 0 人评分`}
            </p>
          </div>
        </div>

        {isLoggedIn && canInteract ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span id="my-rating-label" className="text-13 text-ink-secondary">
                我的评分
              </span>
              <div
                role="group"
                aria-labelledby="my-rating-label"
                className="flex items-center gap-1"
              >
                {[1, 2, 3, 4, 5].map((score) => {
                  const active = score <= selectedScore;
                  return (
                    <button
                      key={score}
                      type="button"
                      onClick={() => void submitRating(score)}
                      disabled={saving}
                      aria-busy={saving || undefined}
                      aria-label={`评 ${score} 分`}
                      aria-pressed={score === selectedScore}
                      className={cn(
                        "inline-flex size-10 items-center justify-center rounded-md border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1217] disabled:opacity-60",
                        active
                          ? "border-white/45 bg-white/10 text-white"
                          : "border-white/10 bg-transparent text-white/40 hover:border-white/25 hover:text-white",
                      )}
                    >
                      <Star className={cn("size-4", active && "fill-current")} />
                    </button>
                  );
                })}
              </div>
              {selectedScore > 0 ? (
                <span className="text-12 text-white/60 tabular-nums">{selectedScore} 分</span>
              ) : null}
            </div>
          </div>
        ) : canInteract ? (
          <Link
            href={loginHref}
            prefetch={false}
            className="inline-flex h-10 items-center rounded-md border border-white/15 px-4 text-13 font-medium text-white transition-colors duration-200 hover:border-white/30 hover:bg-white/5"
          >
            登录后参与评分
          </Link>
        ) : (
          <p className="text-13 text-ink-muted">资源未公开期间不开放评分。</p>
        )}
      </div>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-12 text-ink-secondary">
        {notice}
      </p>
      {error ? (
        <Alert variant="error" className="mt-2 py-2.5">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
