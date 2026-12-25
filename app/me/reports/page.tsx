"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { MePagination } from "@/components/MePagination";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS } from "@/lib/labels";

type ReportItem = {
  id: string;
  reason: string;
  detail: string | null;
  status: string;
  createdAt: string;
  resource: { id: string; name: string };
};

type ResponseData = { items: ReportItem[]; total: number; page: number; pageSize: number };

export default function MeReportsPage() {
  const [page, setPage] = useState(1);
  const [retryKey, setRetryKey] = useState(0);
  const [data, setData] = useState<ResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/me/reports?page=${page}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "加载失败");
        setData(body as ResponseData);
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "网络错误，请重试"),
      )
      .finally(() => setLoading(false));
  }, [page, retryKey]);

  if (loading)
    return (
      <section className="space-y-4" aria-busy="true">
        <h2 className="text-lg font-semibold text-ink">我的举报</h2>
        <div className="space-y-3" role="status" aria-label="加载举报记录中">
          {[0, 1, 2].map((index) => (
            <Card key={index} className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-4 w-2/3" />
            </Card>
          ))}
          <span className="sr-only">加载中...</span>
        </div>
      </section>
    );
  if (error)
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">我的举报</h2>
        <Alert variant="error">
          <AlertTitle>加载举报记录失败</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 px-3 sm:h-8"
              onClick={() => setRetryKey((value) => value + 1)}
            >
              重试
            </Button>
          </AlertAction>
        </Alert>
      </section>
    );
  if (!data || data.items.length === 0)
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">我的举报</h2>
        <EmptyState
          kind="empty"
          title="暂无举报记录"
          description="在资源详情页可提交举报，处理进度会显示在这里。"
          action={
            <Button asChild>
              <Link href="/resources">浏览资源</Link>
            </Button>
          }
        />
      </section>
    );

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-ink">我的举报</h2>
      <ul key={page} className="animate-fade-in space-y-3">
        {data.items.map((item) => (
          <li key={item.id}>
            <Card className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/resources/${item.resource.id}`}
                    title={item.resource.name}
                    className="block truncate text-base font-semibold leading-tight text-ink transition-colors duration-120 hover:text-primary"
                  >
                    {item.resource.name}
                  </Link>
                  <p className="mt-1 text-13 text-ink-secondary">
                    原因：{REPORT_REASON_LABELS[item.reason] ?? item.reason}
                    {item.detail ? ` · ${item.detail}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-12 text-ink-muted">状态</span>
                  <Badge variant={statusVariant(item.status)}>
                    {REPORT_STATUS_LABELS[item.status] ?? item.status}
                  </Badge>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <MePagination page={page} totalPages={totalPages} total={data.total} onPageChange={setPage} />
    </section>
  );
}
