"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { jsonToYaml, toYaml, yamlToJson } from "@/lib/tools/yaml-lite";

const SAMPLE_YAML = `name: 资源收录站
version: 1.0.0
enabled: true
platforms:
  - Windows
  - macOS
tags: [开源, 工具]
meta:
  license: MIT
  author: "Admin"
`;

export function YamlJsonTool() {
  const [mode, setMode] = useState<"y2j" | "j2y">("y2j");
  const [input, setInput] = useState(SAMPLE_YAML);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: "", error: "" };
    try {
      return { output: mode === "y2j" ? yamlToJson(input) : jsonToYaml(input), error: "" };
    } catch (err) {
      return { output: "", error: err instanceof Error ? err.message : "转换失败" };
    }
  }, [input, mode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolSelect
          value={mode}
          onChange={(v) => {
            setMode(v);
            setInput(v === "y2j" ? SAMPLE_YAML : toYaml({ name: "demo", list: [1, 2, 3] }) + "\n");
          }}
          options={[
            { value: "y2j", label: "YAML → JSON" },
            { value: "j2y", label: "JSON → YAML" },
          ]}
        />
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setInput(mode === "y2j" ? SAMPLE_YAML : "")}
        >
          示例
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={13}
          className="font-mono text-13"
          aria-label="YAML 或 JSON 输入"
        />
        <div className="space-y-1.5">
          <Textarea
            readOnly
            value={output}
            rows={13}
            className="font-mono text-13"
            placeholder="转换结果…"
          />
          {error ? (
            <p role="alert" className="text-12 text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <p className="text-12 text-ink-muted">
        纯本地解析，覆盖常见配置语法（缩进映射/列表、行内括号、引号与 | / &gt;
        块标量）；不支持锚点（&amp; / *）、合并键（&lt;&lt;:）与自定义标签，遇到时会明确提示。
      </p>
    </div>
  );
}
