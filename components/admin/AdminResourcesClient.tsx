"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Pagination } from "@/components/Pagination";
import { ResourceDownloadSourcesDialog } from "@/components/admin/ResourceDownloadSourcesDialog";
import {
  apiRequest,
  buildAdminHref,
  formatDate,
  Notice,
  type ListResponse,
} from "@/components/admin/utils";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

export type AdminResourceItem = {
  id: string;
  name: string;
  tagline: string;
  officialUrl: string;
  status: string;
  reviewNote: string | null;
  reviewedAt: Date | null;
  featured: boolean;
  pinned: boolean;
  reportStatus: string;
  viewsCount: number;
  favoritesCount: number;
  createdAt: Date;
  category: { id: string; name: string; slug: string };
  submitter: { id: string; nickname: string; email: string };
  reviewer: { id: string; nickname: string } | null;
};

type Props = {
  initial: ListResponse<AdminResourceItem>;
  filters: Record<string, string>;
  categories: { id: string; name: string }[];
  hasFilters: boolean;
};

type FilterForm = { status: string; category: string; from: string; to: string; keyword: string };

const ALL = "all";

const EMPTY_FILTERS: FilterForm = { status: "", category: "", from: "", to: "", keyword: "" };

const STATUS_LABEL: Record<string, string> = {
  draft: "草稿",
  pending: "待审核",
  approved: "已通过",
  rejected: "已驳回",
  removed: "已下架",
  deleted: "已删除",
};

const STATUS_OPTIONS = Object.entries(STATUS_LABEL);

function formFromFilters(filters: Record<string, string>): FilterForm {
  return {
    status: filters.status ?? "",
    category: filters.category ?? "",
    from: filters.from ?? "",
    to: filters.to ?? "",
    keyword: filters.keyword ?? "",
  };
}

export function AdminResourcesClient({ initial, filters, categories, hasFilters }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sourceResource, setSourceResource] = useState<{ id: string; name: string } | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState<FilterForm>(() => formFromFilters(filters));
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    setSelected([]);
    setNotice(null);
    setForm(formFromFilters(JSON.parse(filterKey) as Record<string, string>));
  }, [filterKey]);

  function applyFilters() {
    const params: Record<string, string> = {};
    for (const key of ["status", "category", "from", "to", "keyword"] as const) {
      const value = form[key].trim();
      if (value) params[key] = value;
    }
    startTransition(() => router.push(buildAdminHref("/admin/resources", params, 1)));
  }

  function resetFilters() {
    setForm(EMPTY_FILTERS);
    startTransition(() => router.push(buildAdminHref("/admin/resources", {}, 1)));
  }

  async function run(url: string, method: string, label: string, body?: unknown) {
    setBusy(true);
    setNotice(null);
    const result = await apiRequest(method, url, body);
    setBusy(false);
    if (!result.ok) {
      setNotice({ type: "error", text: result.message ?? `${label}失败` });
      return;
    }
    setNotice({ type: "success", text: `${label}成功` });
    setSelected([]);
    router.refresh();
  }

  function toggleSelect(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function batch(action: "approve" | "reject" | "remove") {
    let reviewNote: string | undefined;
    if (action === "reject") {
      const input = window.prompt("请输入批量驳回原因（必填）");
      if (input === null) return;
      reviewNote = input.trim();
      if (!reviewNote) {
        setNotice({ type: "error", text: "批量驳回必须填写原因" });
        return;
      }
    }
    await run(
      "/api/admin/resources/batch",
      "POST",
      `批量${action === "approve" ? "通过" : action === "reject" ? "驳回" : "下架"}`,
      { action, ids: selected, ...(reviewNote ? { reviewNote } : {}) },
    );
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">待审与资源管理</h2>
        <p className="text-13 text-ink-secondary">
          审核动作会写入操作日志，可在「操作日志」中追溯。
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
        <div className="flex min-w-0 flex-col gap-1 sm:w-32">
          <Label htmlFor="admin-resource-status" className="text-12 text-ink-secondary">
            状态
          </Label>
          <Select
            value={form.status || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, status: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger id="admin-resource-status" aria-label="状态筛选" className="h-10 sm:h-9">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              {STATUS_OPTIONS.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:w-40">
          <Label htmlFor="admin-resource-category" className="text-12 text-ink-secondary">
            分类
          </Label>
          <Select
            value={form.category || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, category: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger
              id="admin-resource-category"
              aria-label="分类筛选"
              className="h-10 sm:h-9"
            >
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:w-40">
          <Label htmlFor="admin-resource-from" className="text-12 text-ink-secondary">
            起始日期
          </Label>
          <Input
            id="admin-resource-from"
            type="date"
            value={form.from}
            onChange={(event) => setForm((prev) => ({ ...prev, from: event.target.value }))}
            className="h-10 sm:h-9"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:w-40">
          <Label htmlFor="admin-resource-to" className="text-12 text-ink-secondary">
            结束日期
          </Label>
          <Input
            id="admin-resource-to"
            type="date"
            value={form.to}
            onChange={(event) => setForm((prev) => ({ ...prev, to: event.target.value }))}
            className="h-10 sm:h-9"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:min-w-[180px] sm:flex-1">
          <Label htmlFor="admin-resource-keyword" className="text-12 text-ink-secondary">
            关键词（名称/简介/官网）
          </Label>
          <Input
            id="admin-resource-keyword"
            value={form.keyword}
            onChange={(event) => setForm((prev) => ({ ...prev, keyword: event.target.value }))}
            placeholder="搜索资源"
            className="h-10 sm:h-9"
          />
        </div>
      </FilterBar>

      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-subtle px-4 py-3 text-sm">
          <span className="font-medium text-ink tabular-nums">已选 {selected.length} 条</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => batch("approve")}
              className="h-10 border-success px-2.5 text-success hover:border-success hover:bg-success-tint sm:h-8"
            >
              批量通过
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => batch("reject")}
              className="h-10 border-warning px-2.5 text-warning hover:border-warning hover:bg-warning-tint sm:h-8"
            >
              批量驳回
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => batch("remove")}
              className="h-10 px-2.5 sm:h-8"
            >
              批量下架
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelected([])}
              className="h-10 px-2.5 sm:h-8"
            >
              取消选择
            </Button>
          </div>
        </div>
      ) : null}

      {initial.items.length === 0 ? (
        <EmptyState
          kind={hasFilters ? "no-results" : "empty"}
          title={hasFilters ? "没有符合条件的资源" : "暂无资源"}
          description={
            hasFilters
              ? "可以调整筛选条件后重试，或重置筛选查看全部资源。"
              : "新提交的资源会出现在这里等待审核。"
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
          aria-label="资源审核列表"
          aria-busy={pending || busy || undefined}
          className={cn(
            "min-w-[960px] table-fixed transition-opacity duration-120",
            (pending || busy) && "opacity-60",
          )}
        >
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span className="sr-only">选择</span>
              </TableHead>
              <TableHead className="w-[218px]">资源</TableHead>
              <TableHead className="w-[146px]">分类 / 提交者</TableHead>
              <TableHead className="w-[104px]">状态</TableHead>
              <TableHead className="w-[68px]">标注</TableHead>
              <TableHead className="w-[172px]">审核 / 提交时间</TableHead>
              <TableHead className="w-[212px]">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initial.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {item.status !== "deleted" ? (
                    <Checkbox
                      aria-label={`选择 ${item.name}`}
                      checked={selected.includes(item.id)}
                      onCheckedChange={() => toggleSelect(item.id)}
                    />
                  ) : null}
                </TableCell>
                <TableCell className="max-w-[218px]">
                  <p className="truncate text-13 font-semibold text-ink" title={item.name}>
                    {item.name}
                  </p>
                  <p
                    className="mt-0.5 max-w-[194px] truncate text-12 text-ink-secondary"
                    title={item.tagline}
                  >
                    {item.tagline}
                  </p>
                  <a
                    href={item.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    title={item.officialUrl}
                    className="relative mt-0.5 block max-w-[194px] text-12 text-primary before:absolute before:-inset-y-[11px] before:inset-x-0 before:content-[''] hover:text-primary-hover hover:underline"
                  >
                    <span className="block truncate">{item.officialUrl}</span>
                  </a>
                  {item.reviewNote ? (
                    <p
                      className="mt-1 line-clamp-2 break-words text-12 text-warning"
                      title={item.reviewNote}
                    >
                      备注：{item.reviewNote}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="max-w-[146px] text-12 text-ink-secondary">
                  <p className="truncate text-ink" title={item.category.name}>
                    {item.category.name}
                  </p>
                  <p className="truncate" title={item.submitter.nickname}>
                    {item.submitter.nickname}
                  </p>
                  <p className="truncate" title={item.submitter.email}>
                    {item.submitter.email}
                  </p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <Badge variant={statusVariant(item.status)}>
                      {STATUS_LABEL[item.status] ?? item.status}
                    </Badge>
                    {item.reportStatus === "pending" ? (
                      <Badge variant="danger">有待处理举报</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  {item.pinned || item.featured ? (
                    <div className="flex flex-wrap gap-1">
                      {item.pinned ? <Badge variant="accent">置顶</Badge> : null}
                      {item.featured ? <Badge variant="accent">精选</Badge> : null}
                    </div>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap text-12 text-ink-secondary tabular-nums">
                  <p>提交：{formatDate(item.createdAt)}</p>
                  <p>审核：{formatDate(item.reviewedAt)}</p>
                  {item.reviewer ? (
                    <p className="max-w-[150px] truncate" title={item.reviewer.nickname}>
                      审核人：{item.reviewer.nickname}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    {item.status !== "deleted" ? (
                      <>
                        {["draft", "pending", "rejected"].includes(item.status) ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              run(`/api/admin/resources/${item.id}/approve`, "POST", "通过")
                            }
                            className="h-10 border-success px-2.5 text-12 text-success hover:border-success hover:bg-success-tint sm:h-8"
                          >
                            通过
                          </Button>
                        ) : null}
                        {["draft", "pending", "approved", "removed"].includes(item.status) ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              const note = window.prompt("请输入驳回原因（必填）");
                              if (note === null) return;
                              if (!note.trim()) {
                                setNotice({ type: "error", text: "驳回原因必填" });
                                return;
                              }
                              void run(`/api/admin/resources/${item.id}/reject`, "POST", "驳回", {
                                reviewNote: note.trim(),
                              });
                            }}
                            className="h-10 border-warning px-2.5 text-12 text-warning hover:border-warning hover:bg-warning-tint sm:h-8"
                          >
                            驳回
                          </Button>
                        ) : null}
                        {item.status === "approved" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              run(`/api/admin/resources/${item.id}/remove`, "POST", "下架")
                            }
                            className="h-10 px-2.5 text-12 sm:h-8"
                          >
                            下架
                          </Button>
                        ) : null}
                        {item.status === "removed" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              run(`/api/admin/resources/${item.id}/restore`, "POST", "恢复")
                            }
                            className="h-10 border-primary px-2.5 text-12 text-primary hover:border-primary hover:bg-primary-tint hover:text-primary-hover sm:h-8"
                          >
                            恢复
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            run(`/api/admin/resources/${item.id}/feature`, "PUT", "精选设置", {
                              featured: !item.featured,
                            })
                          }
                          className={cn(
                            "h-10 px-2.5 text-12 sm:h-8",
                            item.featured &&
                              "border-accent text-accent hover:border-accent hover:bg-accent-tint",
                          )}
                        >
                          {item.featured ? "取消精选" : "设精选"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            run(`/api/admin/resources/${item.id}/feature`, "PUT", "置顶设置", {
                              pinned: !item.pinned,
                            })
                          }
                          className={cn(
                            "h-10 px-2.5 text-12 sm:h-8",
                            item.pinned &&
                              "border-accent text-accent hover:border-accent hover:bg-accent-tint",
                          )}
                        >
                          {item.pinned ? "取消置顶" : "置顶"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(`确认软删除「${item.name}」？`)) {
                              void run(`/api/admin/resources/${item.id}`, "DELETE", "软删除");
                            }
                          }}
                          className="h-10 border-danger px-2.5 text-12 text-danger hover:border-danger hover:bg-danger-tint sm:h-8"
                        >
                          删除
                        </Button>
                      </>
                    ) : (
                      <span className="text-12 text-ink-muted">已软删除</span>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSourceResource({ id: item.id, name: item.name })}
                      className="h-10 px-2.5 text-12 sm:h-8"
                    >
                      下载线路
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        pathname="/admin/resources"
        params={filters}
        page={initial.page}
        pageSize={initial.pageSize}
        total={initial.total}
      />

      <ResourceDownloadSourcesDialog
        resource={sourceResource}
        onClose={() => setSourceResource(null)}
      />
    </section>
  );
}
