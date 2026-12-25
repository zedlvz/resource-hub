"use client";

import { useMemo, useState } from "react";

import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { processLines } from "@/lib/tools/text-transform";

export function TextLinesTool() {
  const [input, setInput] = useState("banana\napple\n\ncherry\napple\n  orange  \nbanana\npear");
  const [dedupe, setDedupe] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [trim, setTrim] = useState(true);
  const [sort, setSort] = useState<"none" | "asc" | "desc" | "len">("none");
  const [numberLines, setNumberLines] = useState(false);

  const output = useMemo(
    () => processLines(input, { dedupe, removeEmpty, trim, sort, numberLines }),
    [input, dedupe, removeEmpty, trim, sort, numberLines],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-13 text-ink">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={dedupe}
            onChange={(e) => setDedupe(e.target.checked)}
            className="accent-primary"
          />
          去重（保序）
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={removeEmpty}
            onChange={(e) => setRemoveEmpty(e.target.checked)}
            className="accent-primary"
          />
          去空行
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={trim}
            onChange={(e) => setTrim(e.target.checked)}
            className="accent-primary"
          />
          去首尾空格
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={numberLines}
            onChange={(e) => setNumberLines(e.target.checked)}
            className="accent-primary"
          />
          加行号
        </label>
        <ToolSelect
          label="排序"
          value={sort}
          onChange={setSort}
          options={[
            { value: "none", label: "保持原顺序" },
            { value: "asc", label: "升序 A→Z" },
            { value: "desc", label: "降序 Z→A" },
            { value: "len", label: "按长度排序" },
          ]}
        />
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-1">
          <p className="text-12 text-ink-muted">输入（{input.split(/\r?\n/).length} 行）</p>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            className="font-mono text-13"
          />
        </div>
        <div className="space-y-1">
          <p className="text-12 text-ink-muted">
            结果（{output ? output.split("\n").length : 0} 行）
          </p>
          <Textarea readOnly value={output} rows={12} className="font-mono text-13" />
        </div>
      </div>
    </div>
  );
}
