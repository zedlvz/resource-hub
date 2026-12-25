"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { shuffleStrings } from "@/lib/tools/random";

export function RandomDrawTool() {
  const [rawNames, setRawNames] = useState(
    "小明\n小红\n小刚\n小丽\n阿杰\n菲菲\n老周\n琳琳\n大鹏\n安安",
  );
  const [mode, setMode] = useState<"pick" | "groups">("pick");
  const [pickCount, setPickCount] = useState(1);
  const [groupCount, setGroupCount] = useState(2);
  const [resultLines, setResultLines] = useState<string[]>([]);

  function run() {
    const names = rawNames
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) {
      setResultLines(["请先输入名单（每行一个名字）。"]);
      return;
    }
    const shuffled = shuffleStrings(names);
    if (mode === "pick") {
      const n = Math.min(names.length, Math.max(1, pickCount));
      const chosen = shuffled.slice(0, n);
      setResultLines([`中签名单（${n} 人）：`, ...chosen.map((name, i) => `${i + 1}. ${name}`)]);
    } else {
      const g = Math.min(names.length, Math.max(1, groupCount));
      const groups: string[][] = Array.from({ length: g }, () => []);
      shuffled.forEach((name, i) => groups[i % g].push(name));
      setResultLines(
        groups.map((members, i) => `第 ${i + 1} 组（${members.length} 人）：${members.join("、")}`),
      );
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToolSelect
          value={mode}
          onChange={setMode}
          options={[
            { value: "pick", label: "随机抽签" },
            { value: "groups", label: "随机分组" },
          ]}
        />
        {mode === "pick" ? (
          <label className="text-13 text-ink-secondary">
            抽取人数{" "}
            <input
              type="number"
              min={1}
              value={pickCount}
              onChange={(e) => setPickCount(Number(e.target.value))}
              className="h-8 w-16 rounded-sm border border-line bg-surface px-2 text-ink"
            />
          </label>
        ) : (
          <label className="text-13 text-ink-secondary">
            分成组数{" "}
            <input
              type="number"
              min={1}
              value={groupCount}
              onChange={(e) => setGroupCount(Number(e.target.value))}
              className="h-8 w-16 rounded-sm border border-line bg-surface px-2 text-ink"
            />
          </label>
        )}
        <Button size="sm" onClick={run}>
          {mode === "pick" ? "开始抽签" : "开始分组"}
        </Button>
        <CopyButton text={resultLines.join("\n")} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={rawNames}
          onChange={(e) => setRawNames(e.target.value)}
          rows={12}
          placeholder="每行输入一个名字…"
          aria-label="名单输入"
        />
        <div className="min-h-[240px] space-y-1.5 rounded-md border border-line bg-surface p-3">
          {resultLines.length === 0 ? (
            <p className="text-13 text-ink-muted">
              点击上方「{mode === "pick" ? "开始抽签" : "开始分组"}」按钮查看结果（Fisher–Yates
              加密随机洗牌）。
            </p>
          ) : (
            resultLines.map((line, i) => (
              <p key={i} className="text-13 leading-6 text-ink">
                {line}
              </p>
            ))
          )}
        </div>
      </div>
      <p className="text-12 text-ink-muted">
        随机索引来自 crypto.getRandomValues 拒绝采样，结果不可预测。
      </p>
    </div>
  );
}
