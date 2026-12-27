import Link from "next/link";
import { redirect } from "next/navigation";

import { Pagination } from "@/components/Pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import { RESOURCE_STATUS_LABELS } from "@/lib/labels";

const PAGE_SIZE = 20;

export default async function MySubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const pageParam = typeof sp.page === "string" ? `?page=${encodeURIComponent(sp.page)}` : "";
  if (!user) redirect(`/login?next=${encodeURIComponent(`/me/submissions${pageParam}`)}`);

  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const [items, total] = await Promise.all([
    prisma.resource.findMany({
      where: { submitterId: user.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        officialUrl: true,
        status: true,
        reviewNote: true,
        createdAt: true,
      },
    }),
    prisma.resource.count({ where: { submitterId: user.id } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">我的提交</h2>
        <span className="text-13 text-ink-muted tabular-nums">
          共 {total} 条 · 第 {page} / {totalPages} 页
        </span>
      </div>
      {items.length === 0 ? (
        <EmptyState
          kind="empty"
          title="暂无提交记录"
          description="提交外部链接资源后，会在这里看到审核状态与备注。"
          action={
            <Button asChild>
              <Link href="/submit">去提交资源</Link>
            </Button>
          }
        />
      ) : (
        <>
          <ul className="animate-fade-in space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Card className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold leading-tight text-ink">
                        {item.name}
                      </p>
                      <p
                        className="mt-1 truncate text-13 text-ink-secondary"
                        title={item.officialUrl}
                      >
                        {item.officialUrl}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-12 text-ink-muted">状态</span>
                      <Badge variant={statusVariant(item.status)}>
                        {RESOURCE_STATUS_LABELS[item.status] ?? item.status}
                      </Badge>
                    </div>
                  </div>
                  {item.reviewNote ? (
                    <Alert variant="warning" className="py-2">
                      <AlertDescription>审核备注：{item.reviewNote}</AlertDescription>
                    </Alert>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
          <Pagination
            pathname="/me/submissions"
            params={{}}
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
          />
        </>
      )}
    </section>
  );
}
