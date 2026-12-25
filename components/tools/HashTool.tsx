"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";

const ALGOS = ["SHA-1", "SHA-256", "SHA-512"] as const;
type Algo = (typeof ALGOS)[number];

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function HashTool() {
  const [input, setInput] = useState("Hello, ResourceHub!");
  const [hashes, setHashes] = useState<Record<Algo, string>>({
    "SHA-1": "",
    "SHA-256": "",
    "SHA-512": "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function run() {
      if (!input) {
        setHashes({ "SHA-1": "", "SHA-256": "", "SHA-512": "" });
        return;
      }
      if (!crypto.subtle) {
        setError("当前环境不支持 Web Crypto（需在 localhost 或 HTTPS 下访问）。");
        return;
      }
      try {
        const bytes = new TextEncoder().encode(input);
        const results = await Promise.all(ALGOS.map((algo) => crypto.subtle.digest(algo, bytes)));
        if (active) {
          setHashes({
            "SHA-1": toHex(results[0]),
            "SHA-256": toHex(results[1]),
            "SHA-512": toHex(results[2]),
          });
          setError("");
        }
      } catch {
        if (active) setError("计算摘要失败。");
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [input]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setInput("Hello, ResourceHub!")}>
          示例
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
      </div>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={5}
        className="font-mono text-13"
        aria-label="Hash 输入文本"
      />
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      <div className="space-y-2.5">
        {ALGOS.map((algo) => (
          <div key={algo} className="space-y-1 rounded-md border border-line bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="text-12 font-medium text-ink-secondary">{algo}</span>
              <CopyButton text={hashes[algo]} />
            </div>
            <p className="break-all font-mono text-12 text-ink">{hashes[algo] || "—"}</p>
          </div>
        ))}
      </div>
      <p className="text-12 text-ink-muted">
        基于浏览器原生 crypto.subtle.digest 计算（UTF-8 编码），全程本地完成。
      </p>
    </div>
  );
}
