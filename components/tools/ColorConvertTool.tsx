"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { buildPalette, parseColor, rgbToHex, rgbToHsl } from "@/lib/tools/color";

export function ColorConvertTool() {
  const [input, setInput] = useState("#E0343A");
  const rgb = useMemo(() => parseColor(input), [input]);
  const hex = rgb ? rgbToHex(rgb) : "";
  const hsl = rgb ? rgbToHsl(rgb) : null;
  const rgbText = rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : "";
  const hslText = hsl ? `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` : "";
  const palette = useMemo(() => (rgb ? buildPalette(rgb) : []), [rgb]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="color"
          value={hex || "#e0343a"}
          onChange={(e) => setInput(e.target.value)}
          className="h-10 w-14 cursor-pointer rounded-sm border border-line bg-surface p-1"
          aria-label="颜色选择器"
        />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-xs font-mono"
          placeholder="#E0343A 或 rgb(224, 52, 58)"
          aria-label="颜色值输入"
        />
      </div>
      {!rgb ? (
        <p className="text-13 text-danger">
          无法识别该颜色格式，请输入 HEX（如 #E0343A）或 rgb(r, g, b)。
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <div className="h-32 rounded-md border border-line" style={{ backgroundColor: hex }} />
            <div className="space-y-2">
              {(
                [
                  ["HEX", hex],
                  ["RGB", rgbText],
                  ["HSL", hslText],
                ] as const
              ).map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-sm border border-line bg-surface px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-12 font-mono text-12 text-ink-muted">{label}</span>
                    <code className="font-mono text-13 text-ink">{val}</code>
                  </div>
                  <CopyButton text={val} />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-13 font-medium text-ink">配色色板（点击复制 HEX）</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {palette.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setInput(c.hex)}
                  title="点击设为当前颜色"
                  className="overflow-hidden rounded-md border border-line bg-surface text-left"
                >
                  <div className="h-14 w-full" style={{ backgroundColor: c.hex }} />
                  <div className="p-2">
                    <p className="text-12 text-ink-secondary">{c.label}</p>
                    <p className="font-mono text-12 font-medium text-ink">{c.hex}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
