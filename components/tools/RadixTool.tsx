"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { convertRadix } from "@/lib/tools/random";

const BASES = [
  { value: "2", label: "二进制 (2)" },
  { value: "8", label: "八进制 (8)" },
  { value: "10", label: "十进制 (10)" },
  { value: "16", label: "十六进制 (16)" },
  { value: "32", label: "32 进制" },
  { value: "36", label: "36 进制" },
];

export function RadixTool() {
  const [input, setInput] = useState("255");
  const [fromBase, setFromBase] = useState("10");

  const outputs = useMemo(() => {
    try {
      const n = Number(fromBase);
      return {
        error: "",
        values: BASES.map((b) => ({
          label: b.label,
          value:
            Number(b.value) === n
              ? input.trim().toUpperCase()
              : convertRadix(input, n, Number(b.value)).toUpperCase(),
        })),
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "转换失败", values: [] };
    }
  }, [input, fromBase]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToolSelect label="源进制" value={fromBase} onChange={setFromBase} options={BASES} />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-xs font-mono"
          placeholder="输入整数，支持 BigInt 超大整数"
          aria-label="进制转换输入"
        />
      </div>
      {outputs.error ? (
        <p role="alert" className="text-13 text-danger">
          {outputs.error}
        </p>
      ) : null}
      <div className="space-y-2">
        {outputs.values.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2"
          >
            <span className="w-36 text-12 text-ink-secondary">{row.label}</span>
            <code className="flex-1 break-all font-mono text-13 text-ink">{row.value || "0"}</code>
            <CopyButton text={row.value} />
          </div>
        ))}
      </div>
    </div>
  );
}
