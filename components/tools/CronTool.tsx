"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { parseCron } from "@/lib/tools/cron";

const PRESETS = [
  { label: "每 15 分钟", expr: "*/15 * * * *" },
  { label: "每天 9:30", expr: "30 9 * * *" },
  { label: "工作日 9 点", expr: "0 9 * * 1-5" },
  { label: "每周一 8:00", expr: "0 8 * * 1" },
  { label: "每月 1 号 0:00", expr: "0 0 1 * *" },
];

export function CronTool() {
  const [expr, setExpr] = useState("*/30 9-18 * * 1-5");
  const result = useMemo(() => parseCron(expr), [expr]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.expr}
            type="button"
            onClick={() => setExpr(p.expr)}
            className="rounded-sm border border-line bg-surface px-2.5 py-1 text-12 text-ink-secondary hover:border-primary hover:text-ink"
          >
            {p.label}（{p.expr}）
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          className="max-w-md font-mono text-base"
          placeholder="分 时 日 月 周（如 */5 * * * *）"
          aria-label="Cron 表达式"
        />
        <CopyButton text={expr} />
      </div>
      {result.error ? (
        <p role="alert" className="text-13 text-danger">
          {result.error}
        </p>
      ) : (
        <>
          <div className="rounded-md border border-line bg-surface p-3 text-13 text-ink">
            <span className="mr-2 font-medium text-ink-secondary">规则解读：</span>
            {result.summary}
          </div>
          {result.warning ? <p className="text-12 text-amber-300">{result.warning}</p> : null}
          <div className="space-y-2">
            <p className="text-13 font-medium text-ink">
              未来 5 次触发时间（按当前本地时区 {Intl.DateTimeFormat().resolvedOptions().timeZone}）
            </p>
            {result.nextRuns.map((d, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-sm border border-line bg-surface px-3 py-2 font-mono text-13 text-ink"
              >
                <span>
                  {i + 1}. {d.toLocaleString("zh-CN", { hour12: false })}
                </span>
                <span className="text-12 text-ink-muted">{d.toISOString()}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
