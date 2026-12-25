"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";

function decodeEntities(text: string): string {
  // text/plain 文档中的 <textarea> innerHTML 解码不会执行脚本或加载资源
  const doc = new DOMParser().parseFromString("<textarea></textarea>", "text/html");
  const el = doc.querySelector("textarea")!;
  el.innerHTML = text;
  return el.value;
}

function encodeEntities(text: string, allNonAscii: boolean): string {
  let out = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  if (allNonAscii) {
    out = Array.from(out)
      .map((ch) => (ch.codePointAt(0)! > 127 ? `&#${ch.codePointAt(0)};` : ch))
      .join("");
  }
  return out;
}

export function HtmlEntityTool() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [allAscii, setAllAscii] = useState(false);
  const [input, setInput] = useState('<div class="card">Hello & "世界" © 2026</div>');

  const output = useMemo(
    () => (mode === "encode" ? encodeEntities(input, allAscii) : decodeEntities(input)),
    [input, mode, allAscii],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolSelect
          value={mode}
          onChange={setMode}
          options={[
            { value: "encode", label: "编码（文本 → 实体）" },
            { value: "decode", label: "解码（实体 → 文本）" },
          ]}
        />
        {mode === "encode" ? (
          <label className="flex items-center gap-1.5 text-13 text-ink-secondary">
            <input
              type="checkbox"
              checked={allAscii}
              onChange={(e) => setAllAscii(e.target.checked)}
              className="accent-primary"
            />
            非 ASCII 字符也转为数字实体（如中文）
          </label>
        ) : null}
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          className="font-mono text-13"
          aria-label="HTML 实体输入"
        />
        <Textarea
          readOnly
          value={output}
          rows={12}
          className="font-mono text-13"
          aria-label="HTML 实体输出"
        />
      </div>
      <p className="text-12 text-ink-muted">
        解码在隔离的内存文档中完成，不会执行 &lt;script&gt; 或加载外部资源。
      </p>
    </div>
  );
}
