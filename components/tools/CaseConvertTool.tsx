"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { convertCase } from "@/lib/tools/text-transform";

export function CaseConvertTool() {
  const [input, setInput] = useState("The quick brown fox jumps over the lazy dog.");
  const [mode, setMode] = useState("upper");
  const output = useMemo(() => convertCase(input, mode), [input, mode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolSelect
          value={mode}
          onChange={setMode}
          options={[
            { value: "upper", label: "全大写 UPPERCASE" },
            { value: "lower", label: "全小写 lowercase" },
            { value: "title", label: "单词首字母大写 Title Case" },
            { value: "sentence", label: "句首大写 Sentence case" },
            { value: "toggle", label: "大小写反转 tOGGLE" },
            { value: "reverse", label: "字符顺序反转" },
          ]}
        />
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={10}
          className="font-mono text-13"
          aria-label="大小写输入"
        />
        <Textarea
          readOnly
          value={output}
          rows={10}
          className="font-mono text-13"
          aria-label="大小写输出"
        />
      </div>
    </div>
  );
}
