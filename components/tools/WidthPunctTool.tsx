"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { convertWidth } from "@/lib/tools/text-transform";

export function WidthPunctTool() {
  const [input, setInput] = useState("Hello, 世界! Version 1.2.3 (测试: 99.5%)");
  const [includePunct, setIncludePunct] = useState(true);

  const toFullText = useMemo(() => convertWidth(input, true, includePunct), [input, includePunct]);
  const toHalfText = useMemo(() => convertWidth(input, false, includePunct), [input, includePunct]);

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-1.5 text-13 text-ink-secondary">
        <input
          type="checkbox"
          checked={includePunct}
          onChange={(e) => setIncludePunct(e.target.checked)}
          className="accent-primary"
        />
        同步转换常用中英文标点（小数点如 1.2 会自动保留半角）
      </label>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={5}
        className="font-mono text-13"
        aria-label="全半角转换输入"
      />
      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-13 font-medium text-ink">转为全角（Fullwidth）</span>
            <CopyButton text={toFullText} />
          </div>
          <Textarea readOnly value={toFullText} rows={3} className="font-mono text-13" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-13 font-medium text-ink">转为半角（Halfwidth）</span>
            <CopyButton text={toHalfText} />
          </div>
          <Textarea readOnly value={toHalfText} rows={3} className="font-mono text-13" />
        </div>
      </div>
      <Button size="sm" variant="ghost" onClick={() => setInput("")}>
        清空输入
      </Button>
    </div>
  );
}
