"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { calculateDateDiff } from "@/lib/tools/date-math";

function localToday(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DateDiffTool() {
  const [start, setStart] = useState(localToday(0));
  const [end, setEnd] = useState(localToday(30));
  const [holidaysRaw, setHolidaysRaw] = useState("");

  const res = useMemo(() => {
    const extra = holidaysRaw.split(/[\s,，]+/).filter(Boolean);
    return calculateDateDiff(start, end, extra);
  }, [start, end, holidaysRaw]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          开始日期
          <Input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="w-auto font-mono"
          />
        </label>
        <label className="flex items-center gap-2 text-13 text-ink-secondary">
          结束日期
          <Input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="w-auto font-mono"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setStart(end);
            setEnd(start);
          }}
          className="rounded-sm border border-line bg-surface px-2.5 py-1 text-12 text-ink-secondary hover:text-ink"
        >
          交换起止
        </button>
      </div>
      <label className="block space-y-1 text-13 text-ink-secondary">
        额外排除的节假日（可选，逗号或空格分隔，格式 YYYY-MM-DD）
        <Input
          value={holidaysRaw}
          onChange={(e) => setHolidaysRaw(e.target.value)}
          placeholder="2026-10-01, 2026-10-02"
          className="max-w-lg font-mono"
        />
      </label>
      {res ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(
              [
                ["相隔自然日", `${res.days.toLocaleString()} 天`],
                ["周数表达", res.weeksText],
                ["近似月数（30.44 天）", `${res.monthsApprox} 个月`],
                ["自然月份差", `${res.calendarMonths} 个月`],
                ["工作日（含首尾日）", `${res.workdays.toLocaleString()} 天`],
                ["周末天数", `${res.weekendDays.toLocaleString()} 天`],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="rounded-md border border-line bg-surface p-4">
                <p className="text-xl font-semibold text-primary">{val}</p>
                <p className="mt-1 text-12 text-ink-secondary">{label}</p>
              </div>
            ))}
          </div>
          <p className="text-12 text-ink-muted">
            工作日计算默认排除周六与周日，法定节假日请在上框中按需填入。
          </p>
        </>
      ) : (
        <p className="text-13 text-danger">请选择有效的起止日期。</p>
      )}
    </div>
  );
}
