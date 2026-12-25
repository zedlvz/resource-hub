"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function formatDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function TimestampTool() {
  const nowSec = Math.floor(Date.now() / 1000);
  const [tsInput, setTsInput] = useState(String(nowSec));
  const [unit, setUnit] = useState<"auto" | "s" | "ms">("auto");
  const [localInput, setLocalInput] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 19);
  });

  const trimmed = tsInput.trim();
  const isInteger = /^-?\d+$/.test(trimmed);
  let resolvedMs: number | null = null;
  let unitLabel = "";
  if (isInteger) {
    const raw = Number(trimmed);
    const isMs = unit === "ms" || (unit === "auto" && Math.abs(raw) >= 1e11);
    resolvedMs = isMs ? raw : raw * 1000;
    unitLabel = isMs ? "按毫秒解析" : "按秒解析";
  }
  const parsedDate = resolvedMs !== null ? new Date(resolvedMs) : null;
  const isValid = parsedDate && !Number.isNaN(parsedDate.getTime());

  const localDate = localInput ? new Date(localInput) : null;
  const isLocalValid = localDate && !Number.isNaN(localDate.getTime());

  return (
    <div className="space-y-6">
      <section className="space-y-3" aria-labelledby="ts-to-date">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="ts-to-date" className="text-base font-semibold text-ink">
            时间戳转日期
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as "auto" | "s" | "ms")}
              aria-label="时间戳单位"
              className="h-9 rounded-sm border border-line bg-surface px-2 text-13 text-ink"
            >
              <option value="auto">自动识别单位</option>
              <option value="s">秒 (10 位)</option>
              <option value="ms">毫秒 (13 位)</option>
            </select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
            >
              当前秒时间戳
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setTsInput(String(Date.now()))}>
              当前毫秒
            </Button>
          </div>
        </div>
        <Input
          value={tsInput}
          onChange={(e) => setTsInput(e.target.value)}
          aria-label="Unix 时间戳"
          placeholder="输入秒或毫秒时间戳"
          className="font-mono"
        />
        {!isInteger ? (
          <p role="alert" className="text-13 text-danger">
            请输入整数形式的时间戳。
          </p>
        ) : !isValid ? (
          <p role="alert" className="text-13 text-danger">
            该数值超出有效日期范围。
          </p>
        ) : (
          <dl className="grid gap-3 rounded-md border border-line bg-subtle p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-12 text-ink-muted">解析口径</dt>
              <dd className="mt-1 text-ink">{unitLabel}</dd>
            </div>
            <div>
              <dt className="text-12 text-ink-muted">本地时间</dt>
              <dd className="meta mt-1 text-ink">{formatDateTime(parsedDate)}</dd>
            </div>
            <div>
              <dt className="text-12 text-ink-muted">ISO 8601 (UTC)</dt>
              <dd className="meta mt-1 text-ink">{parsedDate.toISOString()}</dd>
            </div>
            <div>
              <dt className="text-12 text-ink-muted">UTC 字符串</dt>
              <dd className="meta mt-1 text-ink">{parsedDate.toUTCString()}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="space-y-3 border-t border-line pt-5" aria-labelledby="date-to-ts">
        <h3 id="date-to-ts" className="text-base font-semibold text-ink">
          日期转时间戳（按本地时区）
        </h3>
        <Input
          type="datetime-local"
          step="1"
          value={localInput}
          onChange={(e) => setLocalInput(e.target.value)}
          aria-label="本地日期时间"
          className="max-w-sm"
        />
        {isLocalValid ? (
          <dl className="grid gap-3 rounded-md border border-line bg-subtle p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-12 text-ink-muted">秒时间戳</dt>
              <dd className="meta mt-1 font-mono text-base font-semibold text-ink">
                {Math.floor(localDate.getTime() / 1000)}
              </dd>
            </div>
            <div>
              <dt className="text-12 text-ink-muted">毫秒时间戳</dt>
              <dd className="meta mt-1 font-mono text-base font-semibold text-ink">
                {localDate.getTime()}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-13 text-danger">请选择有效的日期与时间。</p>
        )}
      </section>
    </div>
  );
}
