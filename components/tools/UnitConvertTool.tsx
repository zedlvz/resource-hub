"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { ToolSelect } from "@/components/tools/ToolPrimitives";
import { UNIT_CATEGORIES, convertUnit } from "@/lib/tools/unit";

export function UnitConvertTool() {
  const [catId, setCatId] = useState("length");
  const cat = UNIT_CATEGORIES.find((c) => c.id === catId) ?? UNIT_CATEGORIES[0];
  const [fromId, setFromId] = useState("m");
  const [toId, setToId] = useState("ft");
  const [value, setValue] = useState("100");

  const activeFrom = cat.units.some((u) => u.id === fromId) ? fromId : cat.units[0].id;
  const activeTo = cat.units.some((u) => u.id === toId) ? toId : (cat.units[1] ?? cat.units[0]).id;
  const num = Number(value);
  const result =
    value.trim() === "" || Number.isNaN(num)
      ? null
      : convertUnit(cat.id, activeFrom, activeTo, num);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {UNIT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCatId(c.id);
              setFromId(c.units[0].id);
              setToId((c.units[1] ?? c.units[0]).id);
            }}
            className={
              catId === c.id
                ? "rounded-sm border border-primary bg-primary px-3 py-1 text-13 text-primary-foreground"
                : "rounded-sm border border-line bg-surface px-3 py-1 text-13 text-ink-secondary hover:text-ink"
            }
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid items-end gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-2 rounded-md border border-line bg-surface p-4">
          <ToolSelect
            label="源单位"
            value={activeFrom}
            onChange={setFromId}
            options={cat.units.map((u) => ({ value: u.id, label: u.label }))}
          />
          <Input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="font-mono text-lg"
            aria-label="换算数值"
          />
        </div>
        <span className="pb-3 text-center text-lg text-ink-muted">→</span>
        <div className="space-y-2 rounded-md border border-line bg-surface p-4">
          <ToolSelect
            label="目标单位"
            value={activeTo}
            onChange={setToId}
            options={cat.units.map((u) => ({ value: u.id, label: u.label }))}
          />
          <p className="flex h-9 items-center font-mono text-lg font-semibold text-primary">
            {result === null
              ? "—"
              : Number(result.toPrecision(10)).toLocaleString("en-US", {
                  maximumFractionDigits: 10,
                })}
          </p>
        </div>
      </div>
      <div className="rounded-md border border-line bg-surface p-3 text-13">
        <p className="mb-2 font-medium text-ink-secondary">
          1 {cat.units.find((u) => u.id === activeFrom)?.label} 等于：
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {cat.units.map((u) => {
            const v = convertUnit(cat.id, activeFrom, u.id, 1);
            return (
              <div key={u.id} className="flex justify-between font-mono text-12">
                <span className="text-ink-muted">{u.label}</span>
                <span className="text-ink">
                  {Number(v.toPrecision(8)).toLocaleString("en-US", { maximumFractionDigits: 8 })}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
