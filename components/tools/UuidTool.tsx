"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { generateUuids } from "@/lib/tools/random";

export function UuidTool() {
  const [count, setCount] = useState(10);
  const [hyphen, setHyphen] = useState(true);
  const [upper, setUpper] = useState(false);
  const [list, setList] = useState<string[]>([]);

  const generate = useCallback(() => {
    setList(generateUuids(count, hyphen, upper));
  }, [count, hyphen, upper]);

  useEffect(() => {
    generate();
  }, [generate]);

  const allText = list.join("\n");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          生成数量
          <Input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="h-8 w-24 font-mono"
            aria-label="UUID 数量"
          />
        </label>
        <label className="flex items-center gap-1.5 text-13 text-ink">
          <input
            type="checkbox"
            checked={hyphen}
            onChange={(e) => setHyphen(e.target.checked)}
            className="accent-primary"
          />
          包含连字符（-）
        </label>
        <label className="flex items-center gap-1.5 text-13 text-ink">
          <input
            type="checkbox"
            checked={upper}
            onChange={(e) => setUpper(e.target.checked)}
            className="accent-primary"
          />
          大写
        </label>
        <Button size="sm" onClick={generate}>
          重新生成
        </Button>
        <CopyButton text={allText} label="复制全部" className="ml-auto" />
      </div>
      <textarea
        readOnly
        value={allText}
        rows={14}
        className="w-full rounded-md border border-line bg-surface p-3 font-mono text-13 text-ink"
        aria-label="UUID 列表"
      />
      <p className="text-12 text-ink-muted">
        使用浏览器原生 crypto.randomUUID() 生成符合 RFC 4122 的 UUID v4。
      </p>
    </div>
  );
}
