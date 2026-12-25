"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { formatXml } from "@/lib/tools/xml";

const SAMPLE = `<rss version="2.0"><channel><title>Weekly Picks</title><item><title>Hello &amp; World</title><link>https://example.com</link></item></channel></rss>`;

export function XmlFormatTool() {
  const [input, setInput] = useState(SAMPLE);
  const [minify, setMinify] = useState(false);
  const result = useMemo(() => formatXml(input, minify), [input, minify]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={!minify ? "default" : "outline"}
          onClick={() => setMinify(false)}
        >
          格式化缩进
        </Button>
        <Button size="sm" variant={minify ? "default" : "outline"} onClick={() => setMinify(true)}>
          压缩 XML
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>
          示例
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton text={result.output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={13}
          className="font-mono text-13"
          aria-label="XML 输入"
        />
        <Textarea
          readOnly
          value={result.output}
          rows={13}
          className="font-mono text-13"
          placeholder="格式化结果…"
        />
      </div>
      {result.error ? (
        <p role="alert" className="text-13 text-danger">
          XML 语法错误：{result.error}
        </p>
      ) : null}
    </div>
  );
}
