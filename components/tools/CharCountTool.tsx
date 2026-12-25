"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { textStats } from "@/lib/tools/text-transform";

export function CharCountTool() {
  const [text, setText] = useState(
    "专注、克制、可信赖的工具集合。\nLocal-first tools for everyday work.",
  );
  const s = useMemo(() => textStats(text), [text]);

  const cards = [
    { label: "总字符数（含空格/换行）", value: s.chars },
    { label: "去空白字符数", value: s.noSpace },
    { label: "汉字数", value: s.cjk },
    { label: "英文单词数", value: s.enWords },
    { label: "总行数", value: s.lines },
    { label: "非空行数", value: s.nonEmptyLines },
    { label: "段落数", value: s.paragraphs },
    { label: "UTF-8 字节数", value: new TextEncoder().encode(text).length },
  ];

  return (
    <div className="space-y-3">
      <div className="flex justify-between">
        <span className="text-12 text-ink-muted">输入时实时统计，不会上传文本。</span>
        <Button size="sm" variant="ghost" onClick={() => setText("")}>
          清空
        </Button>
      </div>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        className="text-13"
        aria-label="统计文本"
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-md border border-line bg-surface p-3">
            <p className="font-mono text-xl font-semibold text-primary">
              {c.value.toLocaleString()}
            </p>
            <p className="mt-1 text-12 text-ink-secondary">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
