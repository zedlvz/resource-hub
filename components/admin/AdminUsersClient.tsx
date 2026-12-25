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

export type AdminUserItem = {
  id: string;
  email: string;
  nickname: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: Date;
  _count: { submittedResources: number };
};

const ROLE_LABEL: Record<string, string> = {
  visitor: "访客",
  user: "注册用户",
  admin: "管理员",
};

type Props = {
  initial: ListResponse<AdminUserItem>;
  filters: Record<string, string>;
  hasFilters: boolean;
};

type FilterForm = { role: string; status: string; keyword: string };

const ALL = "all";

const EMPTY_FILTERS: FilterForm = { role: "", status: "", keyword: "" };

function formFromFilters(filters: Record<string, string>): FilterForm {
  return {
    role: filters.role ?? "",
    status: filters.status ?? "",
    keyword: filters.keyword ?? "",
  };
}

export function AdminUsersClient({ initial, filters, hasFilters }: Props) {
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
    for (const key of ["role", "status", "keyword"] as const) {
      const value = form[key].trim();
      if (value) params[key] = value;
    }
    startTransition(() => router.push(buildAdminHref("/admin/users", params, 1)));
  }

  function resetFilters() {
    setForm(EMPTY_FILTERS);
    startTransition(() => router.push(buildAdminHref("/admin/users", {}, 1)));
  }

  async function update(id: string, body: { role?: string; status?: string }, label: string) {
    setBusy(true);
    setNotice(null);
    const result = await apiRequest("PATCH", `/api/admin/users/${id}`, body);
    setBusy(false);
    setNotice(
      result.ok
        ? { type: "success", text: `${label}成功` }
        : { type: "error", text: result.message ?? `${label}失败` },
    );
    if (result.ok) router.refresh();
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">用户管理</h2>
        <p className="text-13 text-ink-secondary">
          可筛选用户并调整角色或封禁状态，操作会写入日志。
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
          <Label htmlFor="admin-user-role" className="text-12 text-ink-secondary">
            角色
          </Label>
          <Select
            value={form.role || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, role: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger id="admin-user-role" aria-label="角色筛选" className="h-10 sm:h-9">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              <SelectItem value="user">注册用户</SelectItem>
              <SelectItem value="admin">管理员</SelectItem>
              <SelectItem value="visitor">访客</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:w-32">
          <Label htmlFor="admin-user-status" className="text-12 text-ink-secondary">
            状态
          </Label>
          <Select
            value={form.status || ALL}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, status: value === ALL ? "" : value }))
            }
          >
            <SelectTrigger id="admin-user-status" aria-label="状态筛选" className="h-10 sm:h-9">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部</SelectItem>
              <SelectItem value="active">正常</SelectItem>
              <SelectItem value="banned">已封禁</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1 sm:min-w-[200px] sm:flex-1">
          <Label htmlFor="admin-user-keyword" className="text-12 text-ink-secondary">
            关键词（昵称/邮箱）
          </Label>
          <Input
            id="admin-user-keyword"
            value={form.keyword}
            onChange={(event) => setForm((prev) => ({ ...prev, keyword: event.target.value }))}
            placeholder="搜索用户"
            className="h-10 sm:h-9"
          />
        </div>
      </FilterBar>

      {initial.items.length === 0 ? (
        <EmptyState
          kind={hasFilters ? "no-results" : "empty"}
          title={hasFilters ? "没有符合条件的用户" : "暂无用户"}
          description={
            hasFilters
              ? "可以调整筛选条件后重试，或重置筛选查看全部用户。"
              : "注册用户会出现在这里。"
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
          aria-label="用户管理列表"
          aria-busy={pending || busy || undefined}
          className={cn(
            "min-w-[820px] transition-opacity duration-120",
            (pending || busy) && "opacity-60",
          )}
        >
          <TableHeader>
            <TableRow>
              <TableHead>用户</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>提交数 / 注册时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initial.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="max-w-[240px]">
                  <p className="truncate text-13 font-semibold text-ink" title={item.nickname}>
                    {item.nickname}
                  </p>
                  <p
                    className="max-w-[220px] truncate text-12 text-ink-secondary"
                    title={item.email}
                  >
                    {item.email}
                  </p>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(item.role)}>
                    {ROLE_LABEL[item.role] ?? item.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={statusVariant(item.status)}>
                      {item.status === "banned" ? "已封禁" : "正常"}
                    </Badge>
                    {item.emailVerified ? (
                      <span className="text-12 text-ink-muted">已验证邮箱</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-12 text-ink-secondary tabular-nums">
                  <p>{item._count.submittedResources} 条提交</p>
                  <p>{formatDate(item.createdAt)}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={item.role}
                      disabled={busy}
                      onValueChange={(value) => {
                        if (value !== item.role) update(item.id, { role: value }, "角色调整");
                      }}
                    >
                      <SelectTrigger
                        aria-label={`调整 ${item.nickname} 的角色`}
                        className="h-10 w-28 text-12 sm:h-9"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">注册用户</SelectItem>
                        <SelectItem value="admin">管理员</SelectItem>
                        <SelectItem value="visitor">访客</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        update(
                          item.id,
                          { status: item.status === "banned" ? "active" : "banned" },
                          item.status === "banned" ? "解封" : "封禁",
                        )
                      }
                      className={cn(
                        "h-10 px-2.5 text-12 sm:h-8",
                        item.status === "banned"
                          ? "border-success text-success hover:border-success hover:bg-success-tint"
                          : "border-danger text-danger hover:border-danger hover:bg-danger-tint",
                      )}
                    >
                      {item.status === "banned" ? "解封" : "封禁"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        pathname="/admin/users"
        params={filters}
        page={initial.page}
        pageSize={initial.pageSize}
        total={initial.total}
      />
    </section>
  );
}
