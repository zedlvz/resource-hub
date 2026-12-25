"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, ToolSelect } from "@/components/tools/ToolPrimitives";
import { csvToJson, jsonToCsv } from "@/lib/tools/csv";

const SAMPLE_JSON = JSON.stringify(
  [
    { name: "Ollama", type: "本地推理", stars: 120 },
    { name: '带,逗号"引号"', type: "测试\n换行", stars: 45 },
  ],
  null,
  2,
);
const SAMPLE_CSV = 'name,category,price\r\n"Alpha, Pro",tool,"1,200"\r\nBeta,skill,88';

export function JsonCsvTool() {
  const [mode, setMode] = useState<"j2c" | "c2j">("j2c");
  const [input, setInput] = useState(SAMPLE_JSON);
  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: "", error: "" };
    try {
      return { output: mode === "j2c" ? jsonToCsv(input) : csvToJson(input), error: "" };
    } catch (err) {
      return {
        output: "",
        error: err instanceof Error ? err.message : "转换失败，请检查输入格式。",
      };
    }
  }, [input, mode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolSelect
          value={mode}
          onChange={(v) => {
            setMode(v);
            setInput(v === "j2c" ? SAMPLE_JSON : SAMPLE_CSV);
          }}
          options={[
            { value: "j2c", label: "JSON → CSV" },
            { value: "c2j", label: "CSV → JSON" },
          ]}
        />
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setInput(mode === "j2c" ? SAMPLE_JSON : SAMPLE_CSV)}
        >
          示例
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton text={output} label="复制结果" className="ml-auto" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-13 text-ink-secondary">
            输入（{mode === "j2c" ? "JSON 对象或对象数组" : "带表头的 CSV 文本"}）
          </p>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            className="font-mono text-13"
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-13 text-ink-secondary">
            输出（{mode === "j2c" ? "RFC 4180 CSV" : "JSON 数组"}）
          </p>
          <Textarea
            readOnly
            value={output}
            rows={12}
            className="font-mono text-13"
            placeholder={error || "转换结果…"}
          />
          {error ? (
            <p role="alert" className="text-12 text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <p className="text-12 text-ink-muted">
        CSV → JSON 时纯数字字段会自动转为数值；嵌套对象导出 CSV 时会序列化为 JSON 字符串。
      </p>
    </div>
  );
}
