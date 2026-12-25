"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { convertS2T } from "@/lib/tools/text-transform";

export function S2tTool() {
  const [direction, setDirection] = useState<"s2t" | "t2s">("s2t");
  const [input, setInput] = useState(
    "开放、简洁、可信赖的资源收录站，让软件与开发工具的发现更加高效。",
  );

  const output = useMemo(() => convertS2T(input, direction), [input, direction]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolSelect
          value={direction}
          onChange={setDirection}
          options={[
            { value: "s2t", label: "简体中文 → 繁体中文" },
            { value: "t2s", label: "繁体中文 → 简体中文" },
          ]}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setInput(output);
            setDirection((d) => (d === "s2t" ? "t2s" : "s2t"));
          }}
        >
          互换输入与结果
        </Button>
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={10}
          className="text-13"
          aria-label="简繁输入"
        />
        <Textarea readOnly value={output} rows={10} className="text-13" aria-label="简繁输出" />
      </div>
      <p className="text-12 text-ink-muted">
        使用 OpenCC 单字对照表纯离线转换；「头发 / 发财」「干 / 乾 /
        幹」等一对多词组按首选字映射，个别多音词可能存在字义差异。
      </p>
    </div>
  );
}
