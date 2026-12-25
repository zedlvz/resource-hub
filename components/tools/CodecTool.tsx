"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Mode = "base64-enc" | "base64-dec" | "url-enc" | "url-dec";

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function decodeBase64Utf8(text: string): string {
  const clean = text.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) {
    throw new Error("Base64 字符串包含非法字符或长度不正确");
  }
  const binary = atob(clean);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function convert(mode: Mode, input: string): string {
  if (!input) return "";
  switch (mode) {
    case "base64-enc":
      return encodeBase64Utf8(input);
    case "base64-dec":
      return decodeBase64Utf8(input);
    case "url-enc":
      return encodeURIComponent(input);
    case "url-dec":
      return decodeURIComponent(input);
  }
}

const MODE_LABELS: Record<Mode, string> = {
  "base64-enc": "Base64 编码",
  "base64-dec": "Base64 解码",
  "url-enc": "URL 编码",
  "url-dec": "URL 解码",
};

export function CodecTool() {
  const [mode, setMode] = useState<Mode>("base64-enc");
  const [input, setInput] = useState("你好，世界！https://example.com/?q=测试");

  let output = "";
  let error = "";
  try {
    output = convert(mode, input);
  } catch (err) {
    error = err instanceof Error ? err.message : "转换失败，请检查输入格式";
  }

  const swapToReverse = () => {
    const nextMode: Record<Mode, Mode> = {
      "base64-enc": "base64-dec",
      "base64-dec": "base64-enc",
      "url-enc": "url-dec",
      "url-dec": "url-enc",
    };
    if (!error) setInput(output);
    setMode(nextMode[mode]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(MODE_LABELS) as Mode[]).map((m) => (
          <Button
            key={m}
            size="sm"
            variant={mode === m ? "default" : "outline"}
            onClick={() => setMode(m)}
          >
            {MODE_LABELS[m]}
          </Button>
        ))}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={swapToReverse}>
            结果回填并反向转换
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!output || Boolean(error)}
            onClick={() => navigator.clipboard.writeText(output)}
          >
            复制结果
          </Button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-sm border border-danger bg-danger-tint p-3 text-13 text-danger"
        >
          转换失败：{error}
        </p>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-13 text-ink-muted">输入（UTF-8 文本）</p>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="编解码输入"
            spellCheck={false}
            className="min-h-[240px] font-mono text-13"
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-13 text-ink-muted">{MODE_LABELS[mode]}结果</p>
          <Textarea
            value={output}
            readOnly
            aria-label="编解码结果"
            spellCheck={false}
            className="min-h-[240px] font-mono text-13"
          />
        </div>
      </div>
    </div>
  );
}
