"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Pagination } from "@/components/Pagination";
import { buildAdminHref, formatDate, type ListResponse } from "@/components/admin/utils";
import { Badge } from "@/components/ui/badge";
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

export type AdminLogItem = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: unknown;
  createdAt: Date;
  actor: { id: string; nickname: string; email: string };
};

const ACTION_LABEL: Record<string, string> = {
  approve: "通过",
  reject: "驳回",
  remove: "下架",
  restore: "恢复",
  delete: "软删除",
  edit: "编辑",
  ban: "封禁",
  unban: "解封",
  feature: "精选",
  pin: "置顶",
  report_handle: "处理举报",
};

const TARGET_LABEL: Record<string, string> = {
  resource: "资源",
  user: "用户",
  report: "举报",
};

type Props = {
  initial: ListResponse<AdminLogItem>;
  filters: Record<string, string>;
  hasFilters: boolean;
};

type FilterForm = { action: string; targetType: string; keyword: string };

const ALL = "all";

const EMPTY_FILTERS: FilterForm = { action: "", targetType: "", keyword: "" };

function formFromFilters(filters: Record<string, string>): FilterForm {
  return {
    action: filters.action ?? "",
    targetType: filters.targetType ?? "",
    keyword: filters.keyword ?? "",
  };
}

export function AdminLogsClient({ initial, filters, hasFilters }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<FilterForm>(() => formFromFilters(filters));

  useEffect(() => {
    setForm(formFromFilters(filters));
  }, [filters]);

  function applyFilters() {
    const params: Record<string, string> = {};
    for (const key of ["action", "targetType", "keyword"] as const) {
      const value = form[key].trim();
      if (value) params[key] = value;
    }
    startTransition(() => router.push(buildAdminHref("/admin/logs", params, 1)));
  }

  function resetFilters() {
    setForm(EMPTY_FILTERS);
    startTransition(() => router.push(buildAdminHref("/admin/logs", {}, 1)));
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">操作日志</h2>
        <p className="text-13 text-ink-secondary">
          记录审核、用户与举报处理动作，可按动作与目标筛选。
        </p>
      </div>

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
        <div className="flex min-w-0 flex-col gap-1 sm:w-40">
          <Label htmlFor="admin-log-action" className="text-12 text-ink-secondary">
            动作
          </Label>
          <Select
            value={form.action || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, action: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger id="admin-log-action" aria-label="动作筛选" className="h-10 sm:h-9">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              {Object.entries(ACTION_LABEL).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:w-36">
          <Label htmlFor="admin-log-target-type" className="text-12 text-ink-secondary">
            目标类型
          </Label>
          <Select
            value={form.targetType || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, targetType: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger
              id="admin-log-target-type"
              aria-label="目标类型筛选"
              className="h-10 sm:h-9"
            >
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              <SelectItem value="resource">资源</SelectItem>
              <SelectItem value="user">用户</SelectItem>
              <SelectItem value="report">举报</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:min-w-[220px] sm:flex-1">
          <Label htmlFor="admin-log-keyword" className="text-12 text-ink-secondary">
            目标 ID（关键词）
          </Label>
          <Input
            id="admin-log-keyword"
            value={form.keyword}
            onChange={(event) => setForm((prev) => ({ ...prev, keyword: event.target.value }))}
            placeholder="搜索目标 ID"
            className="h-10 sm:h-9"
          />
        </div>
      </FilterBar>

      {initial.items.length === 0 ? (
        <EmptyState
          kind={hasFilters ? "no-results" : "empty"}
          title={hasFilters ? "没有符合条件的日志" : "暂无操作日志"}
          description={
            hasFilters
              ? "可以调整筛选条件后重试，或重置筛选查看全部日志。"
              : "审核、用户与举报处理动作会记录在这里。"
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
          aria-label="操作日志列表"
          aria-busy={pending || undefined}
          className={cn("min-w-[900px] transition-opacity duration-120", pending && "opacity-60")}
        >
          <TableHeader>
            <TableRow>
              <TableHead>时间</TableHead>
              <TableHead>操作人</TableHead>
              <TableHead>动作 / 目标</TableHead>
              <TableHead>变更摘要</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initial.items.map((item) => {
              const detailText = item.detail == null ? "—" : JSON.stringify(item.detail);
              return (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap text-12 text-ink-secondary tabular-nums">
                    {formatDate(item.createdAt)}
                  </TableCell>
                  <TableCell className="max-w-[200px] text-12">
                    <p className="truncate text-ink" title={item.actor.nickname}>
                      {item.actor.nickname}
                    </p>
                    <p
                      className="max-w-[180px] truncate text-ink-secondary"
                      title={item.actor.email}
                    >
                      {item.actor.email}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-[220px] text-12">
                    <Badge variant="secondary">{ACTION_LABEL[item.action] ?? item.action}</Badge>
                    <p className="mt-1 flex items-center gap-1.5 text-ink-secondary">
                      <span className="shrink-0">
                        {TARGET_LABEL[item.targetType] ?? item.targetType}
                      </span>
                      <span
                        className="max-w-[150px] truncate font-mono text-12"
                        title={item.targetId}
                      >
                        {item.targetId}
                      </span>
                    </p>
                  </TableCell>
                  <TableCell>
                    <span
                      className="line-clamp-2 block max-w-[320px] break-all font-mono text-12 text-ink-secondary"
                      title={detailText}
                    >
                      {detailText}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Pagination
        pathname="/admin/logs"
        params={filters}
        page={initial.page}
        pageSize={initial.pageSize}
        total={initial.total}
      />
    </section>
  );
}
