"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { analyzePasswordStrength } from "@/lib/tools/text-transform";
import { cn } from "@/lib/utils";

export function PasswordStrengthTool() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const res = useMemo(() => analyzePasswordStrength(password), [password]);

  const barColors = [
    "bg-neutral-500",
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-400",
    "bg-emerald-500",
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Input
          type={show ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="输入待评估密码（纯本地分析，不会离开浏览器）…"
          className="max-w-md font-mono"
          autoComplete="off"
          aria-label="密码输入"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="rounded-sm border border-line bg-surface px-3 text-13 text-ink-secondary hover:text-ink"
        >
          {show ? "隐藏" : "显示"}
        </button>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={cn(
                "h-2 rounded-xs transition-colors duration-150",
                idx < res.score ? barColors[res.score] : "bg-subtle",
              )}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between text-13">
          <span className="font-medium text-ink">强度等级：{res.label}</span>
          <span className="font-mono text-12 text-ink-muted">
            估算熵约 {res.entropy} bit · 字符池 {res.poolSize}
          </span>
        </div>
      </div>

      {res.warnings.length > 0 ? (
        <div className="space-y-1 rounded-md border border-danger/50 bg-surface p-3">
          {res.warnings.map((w) => (
            <p key={w} className="text-13 text-danger">
              {w}
            </p>
          ))}
        </div>
      ) : null}

      <div className="rounded-md border border-line bg-surface p-3">
        <p className="mb-2 text-13 font-medium text-ink">安全建议</p>
        <ul className="list-disc space-y-1 pl-5 text-13 text-ink-secondary">
          {res.suggestions.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
