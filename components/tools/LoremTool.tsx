"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { generateLorem } from "@/lib/tools/text-transform";

export function LoremTool() {
  const [lang, setLang] = useState<"zh" | "en">("zh");
  const [count, setCount] = useState(3);
  const [sentences, setSentences] = useState(4);
  const [seed, setSeed] = useState(0);

  const output = useMemo(
    () => generateLorem(count, lang, sentences, seed),
    [count, lang, sentences, seed],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToolSelect
          label="语言"
          value={lang}
          onChange={setLang}
          options={[
            { value: "zh", label: "中文占位段落" },
            { value: "en", label: "英文 Lorem ipsum" },
          ]}
        />
        <label className="text-13 text-ink-secondary">
          段落数{" "}
          <input
            type="number"
            min={1}
            max={20}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="h-8 w-16 rounded-sm border border-line bg-surface px-2 text-ink"
          />
        </label>
        <label className="text-13 text-ink-secondary">
          每段句数{" "}
          <input
            type="number"
            min={1}
            max={12}
            value={sentences}
            onChange={(e) => setSentences(Number(e.target.value))}
            className="h-8 w-16 rounded-sm border border-line bg-surface px-2 text-ink"
          />
        </label>
        <Button size="sm" variant="outline" onClick={() => setSeed((s) => s + 1)}>
          换一批
        </Button>
        <CopyButton text={output} label="复制文本" className="ml-auto" />
      </div>
      <Textarea readOnly value={output} rows={14} className="text-13 leading-6" />
    </div>
  );
}
