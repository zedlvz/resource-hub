"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";

export function UrlParserTool() {
  const [input, setInput] = useState(
    "https://example.com:8080/resources/search?tag=tool&tag=ai&q=hello%20world&page=1#top",
  );

  const { parts, error } = useMemo(() => {
    try {
      const u = new URL(input.trim());
      return {
        error: "",
        parts: {
          protocol: u.protocol,
          host: u.host,
          hostname: u.hostname,
          port:
            u.port ||
            (u.protocol === "https:" ? "443（默认）" : u.protocol === "http:" ? "80（默认）" : "—"),
          pathname: u.pathname,
          search: u.search,
          hash: u.hash,
          origin: u.origin,
          params: Array.from(u.searchParams.entries()),
        },
      };
    } catch {
      return {
        parts: null,
        error: input.trim() ? "不是有效的绝对 URL（需包含 http:// 或 https:// 等协议头）。" : "",
      };
    }
  }, [input]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="font-mono"
          placeholder="https://example.com/path?a=1#hash"
          aria-label="URL 输入"
        />
        <CopyButton text={input} label="复制链接" />
      </div>
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      {parts ? (
        <>
          <div className="grid gap-2 rounded-md border border-line bg-surface p-3 text-13 sm:grid-cols-2">
            {(
              [
                ["协议 Protocol", parts.protocol],
                ["主机 Host", parts.host],
                ["域名 Hostname", parts.hostname],
                ["端口 Port", parts.port],
                ["路径 Pathname", parts.pathname],
                ["来源 Origin", parts.origin],
                ["查询串 Search", parts.search || "（空）"],
                ["锚点 Hash", parts.hash || "（空）"],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-line/40 py-1">
                <span className="shrink-0 text-ink-muted">{k}</span>
                <code className="break-all text-right font-mono text-ink">{v}</code>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <p className="text-13 font-medium text-ink">查询参数（{parts.params.length} 个）</p>
            {parts.params.length === 0 ? (
              <p className="text-12 text-ink-muted">URL 中暂无 ?key=value 查询参数。</p>
            ) : (
              parts.params.map(([k, v], i) => (
                <div
                  key={`${k}-${i}`}
                  className="flex items-center justify-between rounded-sm border border-line bg-surface px-3 py-1.5 text-13"
                >
                  <code className="font-mono text-primary">{k}</code>
                  <code className="ml-3 break-all font-mono text-ink">{v}</code>
                </div>
              ))
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
