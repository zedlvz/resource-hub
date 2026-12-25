"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import {
  chmodToOctal,
  chmodToSymbolic,
  octalToChmod,
  type ChmodState,
} from "@/lib/tools/text-transform";

const PRESETS = [
  { label: "755（脚本/目录）", value: "755" },
  { label: "644（普通文件）", value: "644" },
  { label: "700（私有目录）", value: "700" },
  { label: "600（私钥/配置）", value: "600" },
  { label: "777（慎用）", value: "777" },
];

const ROLE_LABELS = {
  owner: "所有者 Owner",
  group: "所属组 Group",
  others: "其他用户 Others",
} as const;

export function ChmodTool() {
  const [state, setState] = useState<ChmodState>(octalToChmod("755")!);
  const [octalInput, setOctalInput] = useState("755");

  const octal = chmodToOctal(state);
  const symbolic = chmodToSymbolic(state);

  function applyOctal(raw: string) {
    setOctalInput(raw);
    const parsed = octalToChmod(raw);
    if (parsed) setState(parsed);
  }

  function toggle(role: keyof ChmodState, perm: "r" | "w" | "x") {
    const next = { ...state, [role]: { ...state[role], [perm]: !state[role][perm] } };
    setState(next);
    setOctalInput(chmodToOctal(next));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          数字权限
          <Input
            value={octalInput}
            onChange={(e) => applyOctal(e.target.value)}
            className="w-24 font-mono"
            maxLength={4}
            aria-label="八进制权限"
          />
        </label>
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2">
          <code className="font-mono text-base font-semibold text-primary">{symbolic}</code>
          <CopyButton text={symbolic} label="复制" />
        </div>
        <div className="flex items-center gap-1">
          <code className="rounded-sm border border-line bg-surface px-3 py-2 font-mono text-13 text-ink">
            chmod {octal}
          </code>
          <CopyButton text={`chmod ${octal}`} label="复制命令" />
        </div>
      </div>

      <div className="space-y-2">
        {(["owner", "group", "others"] as const).map((role) => (
          <div
            key={role}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2"
          >
            <span className="w-36 text-13 font-medium text-ink">{ROLE_LABELS[role]}</span>
            <div className="flex gap-4">
              {(
                [
                  ["r", "读 (4)"],
                  ["w", "写 (2)"],
                  ["x", "执行 (1)"],
                ] as const
              ).map(([perm, label]) => (
                <label
                  key={perm}
                  className="flex cursor-pointer items-center gap-1.5 text-13 text-ink-secondary"
                >
                  <input
                    type="checkbox"
                    checked={state[role][perm]}
                    onChange={() => toggle(role, perm)}
                    className="accent-primary"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => applyOctal(p.value)}
            className="rounded-sm border border-line bg-surface px-2.5 py-1 text-12 text-ink-secondary hover:border-primary hover:text-ink"
          >
            {p.label}
          </button>
        ))}
      </div>
      {octal === "777" ? (
        <p className="text-13 text-amber-300">
          安全提醒：777 允许所有人读写执行，生产环境敏感目录与脚本应避免使用。
        </p>
      ) : null}
    </div>
  );
}
