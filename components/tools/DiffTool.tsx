"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { diffLines, formatJsonSafe } from "@/lib/tools/diff";
import { cn } from "@/lib/utils";

export function DiffTool() {
  const [left, setLeft] = useState(
    '{\n  "name": "demo",\n  "version": "1.0.0",\n  "enabled": false\n}',
  );
  const [right, setRight] = useState(
    '{\n  "name": "demo",\n  "version": "1.2.0",\n  "enabled": true,\n  "license": "MIT"\n}',
  );
  const [mode, setMode] = useState<"text" | "json">("text");

  const { rows, stats } = useMemo(() => {
    const a = mode === "json" ? formatJsonSafe(left) : left;
    const b = mode === "json" ? formatJsonSafe(right) : right;
    const all = diffLines(a, b);
    const added = all.filter((r) => r.type === "added").length;
    const removed = all.filter((r) => r.type === "removed").length;
    return { rows: all, stats: { added, removed } };
  }, [left, right, mode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={mode === "text" ? "default" : "outline"}
          onClick={() => setMode("text")}
        >
          纯文本对比
        </Button>
        <Button
          size="sm"
          variant={mode === "json" ? "default" : "outline"}
          onClick={() => setMode("json")}
        >
          JSON 格式化后对比
        </Button>
        <span className="ml-auto text-12 text-ink-secondary">
          <span className="text-emerald-400">+{stats.added} 新增</span> ·{" "}
          <span className="text-rose-400">-{stats.removed} 删除</span>
        </span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          rows={8}
          className="font-mono text-13"
          aria-label="原始文本"
        />
        <Textarea
          value={right}
          onChange={(e) => setRight(e.target.value)}
          rows={8}
          className="font-mono text-13"
          aria-label="修改后文本"
        />
      </div>
      <div className="max-h-[360px] overflow-auto rounded-md border border-line bg-surface font-mono text-12">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className={cn(
              "flex border-b border-line/40 px-2 py-0.5 leading-5",
              row.type === "added" && "bg-emerald-500/12 text-emerald-300",
              row.type === "removed" && "bg-rose-500/12 text-rose-300",
              row.type === "equal" && "text-ink-secondary",
            )}
          >
            <span className="mr-3 inline-block w-5 shrink-0 select-none text-ink-muted">
              {row.type === "added" ? "+" : row.type === "removed" ? "-" : " "}
            </span>
            <span className="whitespace-pre-wrap break-all">{row.text || " "}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
