"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Pagination } from "@/components/Pagination";
import {
  apiRequest,
  buildAdminHref,
  formatDate,
  Notice,
  type ListResponse,
} from "@/components/admin/utils";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type AdminReportItem = {
  id: string;
  reason: string;
  detail: string | null;
  status: string;
  createdAt: Date;
  handledAt: Date | null;
  user: { id: string; nickname: string; email: string };
  resource: { id: string; name: string; officialUrl: string; status: string };
  handledBy: { id: string; nickname: string } | null;
};

const REASON_LABEL: Record<string, string> = {
  illegal: "违法违规",
  infringement: "侵权",
  malware: "恶意程序",
  spam: "垃圾信息",
  offtopic: "内容不符",
  other: "其他",
};

const STATUS_LABEL: Record<string, string> = {
  open: "待处理",
  resolved: "已处理",
  dismissed: "已驳回",
};

type Props = {
  initial: ListResponse<AdminReportItem>;
  filters: Record<string, string>;
  hasFilters: boolean;
};

type FilterForm = { status: string; keyword: string };

const ALL = "all";

const EMPTY_FILTERS: FilterForm = { status: "", keyword: "" };

function formFromFilters(filters: Record<string, string>): FilterForm {
  return { status: filters.status ?? "", keyword: filters.keyword ?? "" };
}

export function AdminReportsClient({ initial, filters, hasFilters }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState<FilterForm>(() => formFromFilters(filters));

  useEffect(() => {
    setForm(formFromFilters(filters));
  }, [filters]);

  function applyFilters() {
    const params: Record<string, string> = {};
    for (const key of ["status", "keyword"] as const) {
      const value = form[key].trim();
      if (value) params[key] = value;
    }
    startTransition(() => router.push(buildAdminHref("/admin/reports", params, 1)));
  }

  function resetFilters() {
    setForm(EMPTY_FILTERS);
    startTransition(() => router.push(buildAdminHref("/admin/reports", {}, 1)));
  }

  async function handle(id: string, status: "resolved" | "dismissed") {
    const note = window.prompt("处理备注（可选）") ?? undefined;
    setBusy(true);
    setNotice(null);
    const result = await apiRequest("POST", `/api/admin/reports/${id}/handle`, {
      status,
      ...(note?.trim() ? { note: note.trim() } : {}),
    });
    setBusy(false);
    setNotice(
      result.ok
        ? { type: "success", text: status === "resolved" ? "举报已处理" : "举报已忽略" }
        : { type: "error", text: result.message ?? "处理失败" },
    );
    if (result.ok) router.refresh();
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">举报队列</h2>
        <p className="text-13 text-ink-secondary">
          处理举报时会记录处理人与备注，可在操作日志中追溯。
        </p>
      </div>
      <Notice notice={notice} />

      <FilterBar
        pending={pending}
        submitLabel="筛选"
        resetLabel="重置"
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters();
        }}
        onReset={resetFilters}
      >
        <div className="flex min-w-0 flex-col gap-1 sm:w-36">
          <Label htmlFor="admin-report-status" className="text-12 text-ink-secondary">
            状态
          </Label>
          <Select
            value={form.status || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, status: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger id="admin-report-status" aria-label="状态筛选" className="h-10 sm:h-9">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              <SelectItem value="open">待处理</SelectItem>
              <SelectItem value="resolved">已处理</SelectItem>
              <SelectItem value="dismissed">已驳回</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:min-w-[220px] sm:flex-1">
          <Label htmlFor="admin-report-keyword" className="text-12 text-ink-secondary">
            关键词（资源名/详情/举报人邮箱）
          </Label>
          <Input
            id="admin-report-keyword"
            value={form.keyword}
            onChange={(event) => setForm((prev) => ({ ...prev, keyword: event.target.value }))}
            placeholder="搜索举报"
            className="h-10 sm:h-9"
          />
        </div>
      </FilterBar>

      {initial.items.length === 0 ? (
        <EmptyState
          kind={hasFilters ? "no-results" : "empty"}
          title={hasFilters ? "没有符合条件的举报" : "暂无举报记录"}
          description={
            hasFilters
              ? "可以调整筛选条件后重试，或重置筛选查看全部举报。"
              : "用户提交的举报会出现在这里等待处理。"
          }
          action={
            hasFilters ? (
              <Button type="button" variant="outline" onClick={resetFilters}>
                重置筛选
              </Button>
            ) : (
              <Button type="button" variant="outline" onClick={() => router.refresh()}>
                刷新列表
              </Button>
            )
          }
        />
      ) : (
        <Table
          aria-label="举报队列列表"
          aria-busy={pending || busy || undefined}
          className={cn(
            "min-w-[920px] transition-opacity duration-120",
            (pending || busy) && "opacity-60",
          )}
        >
          <TableHeader>
            <TableRow>
              <TableHead>资源 / 原因</TableHead>
              <TableHead>举报人</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initial.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="max-w-[300px]">
                  <p className="truncate text-13 font-semibold text-ink" title={item.resource.name}>
                    {item.resource.name}
                  </p>
                  <p
                    className="mt-0.5 line-clamp-2 break-words text-12 text-ink-secondary"
                    title={item.detail ?? undefined}
                  >
                    {REASON_LABEL[item.reason] ?? item.reason}
                    {item.detail ? ` · ${item.detail}` : ""}
                  </p>
                </TableCell>
                <TableCell className="max-w-[200px] text-12 text-ink-secondary">
                  <p className="truncate text-ink" title={item.user.nickname}>
                    {item.user.nickname}
                  </p>
                  <p className="max-w-[180px] truncate" title={item.user.email}>
                    {item.user.email}
                  </p>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(item.status)}>
                    {STATUS_LABEL[item.status] ?? item.status}
                  </Badge>
                  {item.handledBy ? (
                    <p
                      className="mt-1 max-w-[120px] truncate text-12 text-ink-muted"
                      title={item.handledBy.nickname}
                    >
                      处理人：{item.handledBy.nickname}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="whitespace-nowrap text-12 text-ink-secondary tabular-nums">
                  <p>{formatDate(item.createdAt)}</p>
                  {item.handledAt ? <p>处理：{formatDate(item.handledAt)}</p> : null}
                </TableCell>
                <TableCell>
                  {item.status === "open" ? (
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => handle(item.id, "resolved")}
                        className="h-10 border-success px-2.5 text-12 text-success hover:border-success hover:bg-success-tint sm:h-8"
                      >
                        标记已处理
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => handle(item.id, "dismissed")}
                        className="h-10 px-2.5 text-12 sm:h-8"
                      >
                        忽略举报
                      </Button>
                    </div>
                  ) : (
                    <span className="text-12 text-ink-muted">已结束</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        pathname="/admin/reports"
        params={filters}
        page={initial.page}
        pageSize={initial.pageSize}
        total={initial.total}
      />
    </section>
  );
}
