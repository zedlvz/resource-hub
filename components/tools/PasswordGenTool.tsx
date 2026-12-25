"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { generatePassword } from "@/lib/tools/random";

export function PasswordGenTool() {
  const [length, setLength] = useState(20);
  const [opts, setOpts] = useState({
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false,
  });
  const [output, setOutput] = useState("");
  const [batch, setBatch] = useState<string[]>([]);
  const [error, setError] = useState("");

  const regenerate = useCallback(() => {
    try {
      setOutput(generatePassword(length, opts));
      setBatch(Array.from({ length: 5 }, () => generatePassword(length, opts)));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
      setOutput("");
      setBatch([]);
    }
  }, [length, opts]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          长度
          <input
            type="range"
            min={4}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="accent-primary"
          />
          <Input
            type="number"
            min={4}
            max={128}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="h-8 w-20 font-mono text-13"
            aria-label="密码长度"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 text-13 text-ink">
        {(
          [
            ["lower", "小写字母 a-z"],
            ["upper", "大写字母 A-Z"],
            ["digits", "数字 0-9"],
            ["symbols", "符号 !@#…"],
            ["excludeAmbiguous", "排除易混字符 Il1O0"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={opts[key]}
              onChange={(e) => setOpts((prev) => ({ ...prev, [key]: e.target.checked }))}
              className="accent-primary"
            />
            {label}
          </label>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-13 text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface p-4">
        <code className="flex-1 break-all font-mono text-lg text-ink">{output || "—"}</code>
        <CopyButton text={output} label="复制密码" />
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={regenerate}>
          重新生成
        </Button>
        <span className="text-12 text-ink-muted">
          使用 crypto.getRandomValues 拒绝采样，无模偏差。
        </span>
      </div>
      <div className="space-y-1.5">
        <p className="text-12 text-ink-secondary">批量备选</p>
        {batch.map((pw) => (
          <div
            key={pw}
            className="flex items-center justify-between gap-2 rounded-sm border border-line bg-surface px-3 py-1.5"
          >
            <code className="break-all font-mono text-12 text-ink">{pw}</code>
            <CopyButton text={pw} />
          </div>
        ))}
      </div>
    </div>
  );
}
