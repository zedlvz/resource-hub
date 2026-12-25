"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { decodeJwt } from "@/lib/tools/jwt";

const SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsIm5hbWUiOiLpmYjmsr0iLCJyb2xlIjoidXNlciIsImV4cCI6MTg5OTk5OTk5OX0.signature_placeholder";

export function JwtTool() {
  const [input, setInput] = useState(SAMPLE);
  const res = useMemo(() => decodeJwt(input), [input]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>
          示例
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
        <CopyButton
          text={res.payload ? JSON.stringify(res.payload, null, 2) : ""}
          label="复制 Payload"
          className="ml-auto"
        />
      </div>
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        className="font-mono text-13"
        placeholder="粘贴 JWT（或带 Bearer 前缀的令牌）…"
        aria-label="JWT 输入"
      />
      {res.error ? (
        <p role="alert" className="text-13 text-danger">
          {res.error}
        </p>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-13 font-medium text-ink">Header</p>
          <pre className="min-h-[120px] overflow-auto rounded-md border border-line bg-surface p-3 font-mono text-12 text-ink">
            {res.header ? JSON.stringify(res.header, null, 2) : "—"}
          </pre>
        </div>
        <div className="space-y-1.5">
          <p className="text-13 font-medium text-ink">Payload</p>
          <pre className="min-h-[120px] overflow-auto rounded-md border border-line bg-surface p-3 font-mono text-12 text-ink">
            {res.payload ? JSON.stringify(res.payload, null, 2) : "—"}
          </pre>
        </div>
      </div>
      {res.times.length > 0 ? (
        <div className="flex flex-wrap gap-3 rounded-md border border-line bg-surface p-3 text-12">
          {res.times.map((t) => (
            <span key={t.claim} className={t.expired ? "text-danger" : "text-ink-secondary"}>
              {t.label}（{t.claim}）：{t.iso}
              {t.expired ? " · 已过期" : ""}
            </span>
          ))}
        </div>
      ) : null}
      <p className="text-12 text-ink-muted">
        仅做 Base64URL 解码与本地时间展示，<strong>不验证签名真伪</strong>
        ；令牌不会发送到任何服务器。
      </p>
    </div>
  );
}
