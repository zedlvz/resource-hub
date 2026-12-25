"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ZONES = [
  { tz: "Asia/Shanghai", label: "北京 / 上海（UTC+8）" },
  { tz: "Asia/Tokyo", label: "东京（UTC+9）" },
  { tz: "Asia/Singapore", label: "新加坡（UTC+8）" },
  { tz: "Asia/Dubai", label: "迪拜（UTC+4）" },
  { tz: "Europe/Moscow", label: "莫斯科（UTC+3）" },
  { tz: "Europe/Berlin", label: "柏林（UTC+1/+2）" },
  { tz: "Europe/London", label: "伦敦（UTC+0/+1）" },
  { tz: "America/New_York", label: "纽约（UTC-5/-4）" },
  { tz: "America/Los_Angeles", label: "洛杉矶（UTC-8/-7）" },
  { tz: "Australia/Sydney", label: "悉尼（UTC+10/+11）" },
  { tz: "UTC", label: "协调世界时 UTC" },
];

function localInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TimezoneTool() {
  const [baseTime, setBaseTime] = useState(() => localInputValue(new Date()));

  const parsed = baseTime ? new Date(baseTime) : new Date();
  const valid = !Number.isNaN(parsed.getTime());

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          基准时间（本机时区 {Intl.DateTimeFormat().resolvedOptions().timeZone}）
          <Input
            type="datetime-local"
            value={baseTime}
            onChange={(e) => setBaseTime(e.target.value)}
            className="w-auto font-mono"
          />
        </label>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setBaseTime(localInputValue(new Date()))}
        >
          当前时刻
        </Button>
      </div>
      {valid ? (
        <div className="space-y-1.5">
          {ZONES.map((z) => (
            <div
              key={z.tz}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2"
            >
              <span className="text-13 text-ink">{z.label}</span>
              <code className="font-mono text-13 text-primary">
                {new Intl.DateTimeFormat("zh-CN", {
                  timeZone: z.tz,
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  weekday: "short",
                  hour12: false,
                }).format(parsed)}
              </code>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-13 text-danger">请输入有效的日期时间。</p>
      )}
    </div>
  );
}
