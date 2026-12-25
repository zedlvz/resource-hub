"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { HTTP_STATUSES } from "@/lib/tools/http-status-data";

const GROUPS = [
  { label: "全部", prefix: "" },
  { label: "2xx 成功", prefix: "2" },
  { label: "3xx 重定向", prefix: "3" },
  { label: "4xx 客户端错误", prefix: "4" },
  { label: "5xx 服务端错误", prefix: "5" },
];

export function HttpStatusTool() {
  const [query, setQuery] = useState("");
  const [prefix, setPrefix] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HTTP_STATUSES.filter((item) => {
      if (prefix && !String(item.code).startsWith(prefix)) return false;
      if (!q) return true;
      return `${item.code} ${item.name} ${item.zh} ${item.detail}`.toLowerCase().includes(q);
    });
  }, [query, prefix]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 max-w-sm"
          placeholder="搜索状态码或关键词，如 404 / timeout / 权限"
          aria-label="搜索状态码"
        />
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => setPrefix(g.prefix)}
              className={
                prefix === g.prefix
                  ? "rounded-sm border border-primary bg-primary px-2.5 py-1 text-12 text-primary-foreground"
                  : "rounded-sm border border-line bg-surface px-2.5 py-1 text-12 text-ink-secondary hover:text-ink"
              }
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {filtered.map((item) => (
          <div key={item.code} className="rounded-md border border-line bg-surface p-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-base font-semibold text-primary">{item.code}</span>
              <span className="font-medium text-ink">{item.zh}</span>
              <code className="text-12 text-ink-muted">{item.name}</code>
            </div>
            <p className="mt-1 text-13 text-ink-secondary">{item.detail}</p>
            <p className="mt-1 text-12 text-ink-muted">排查提示：{item.tip}</p>
          </div>
        ))}
        {filtered.length === 0 ? (
          <p className="text-13 text-ink-muted">未找到匹配的状态码。</p>
        ) : null}
      </div>
    </div>
  );
}
