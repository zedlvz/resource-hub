"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SAMPLE = '{"name":"资源收录站","count":1000,"tags":["开源","工具"],"nested":{"ok":true}}';

export function JsonFormatterTool() {
  const [input, setInput] = useState(SAMPLE);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [indent, setIndent] = useState<"2" | "4">("2");
  const [copied, setCopied] = useState(false);

  const runFormat = (space: number) => {
    try {
      const value = JSON.parse(input);
      setOutput(JSON.stringify(value, null, space));
      setError("");
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "JSON 语法错误");
    }
  };

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => runFormat(Number(indent))}>
          格式化
        </Button>
        <Button size="sm" variant="outline" onClick={() => runFormat(0)}>
          压缩
        </Button>
        <label className="flex items-center gap-1.5 text-13 text-ink-secondary">
          缩进
          <select
            value={indent}
            onChange={(e) => setIndent(e.target.value as "2" | "4")}
            className="h-8 rounded-sm border border-line bg-surface px-2 text-13 text-ink"
          >
            <option value="2">2 空格</option>
            <option value="4">4 空格</option>
          </select>
        </label>
        <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>
          示例
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setInput("");
            setOutput("");
            setError("");
          }}
        >
          清空
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={copyOutput}
          disabled={!output}
        >
          {copied ? "已复制" : "复制结果"}
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-13 text-ink-muted">输入 JSON</p>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="JSON 输入"
            spellCheck={false}
            className="min-h-[280px] font-mono text-13"
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-13 text-ink-muted">输出结果</p>
          {error ? (
            <div
              role="alert"
              className="rounded-sm border border-danger bg-danger-tint p-3 text-13 text-danger"
            >
              解析失败：{error}
            </div>
          ) : null}
          <Textarea
            value={output}
            readOnly
            aria-label="JSON 输出"
            placeholder="点击「格式化」或「压缩」查看结果"
            spellCheck={false}
            className="min-h-[280px] font-mono text-13"
          />
        </div>
      </div>
    </div>
  );
}
