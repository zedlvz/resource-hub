"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { convertNaming } from "@/lib/tools/text-transform";

const STYLES = [
  { id: "camel", label: "camelCase（小驼峰）" },
  { id: "pascal", label: "PascalCase（大驼峰）" },
  { id: "snake", label: "snake_case（下划线）" },
  { id: "kebab", label: "kebab-case（短横线）" },
  { id: "upper-snake", label: "UPPER_SNAKE（常量）" },
];

export function NamingTool() {
  const [input, setInput] = useState("user profile HTTPResponse 2026");

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
      </div>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        placeholder="输入变量名、标题或短语（支持多行批量转换）…"
        aria-label="命名转换输入"
      />
      <div className="space-y-2">
        {STYLES.map((s) => {
          const converted = input
            .split(/\r?\n/)
            .map((line) => convertNaming(line, s.id))
            .join("\n");
          return (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-12 text-ink-muted">{s.label}</p>
                <code className="break-all font-mono text-13 text-ink">{converted || "—"}</code>
              </div>
              <CopyButton text={converted} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
