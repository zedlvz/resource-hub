"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function normalizeHex(value: string): string | null {
  const clean = value.trim().replace(/^#?/, "#");
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return null;
  if (clean.length === 4) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toLowerCase();
  }
  return clean.toLowerCase();
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function ContrastTool() {
  const [fgInput, setFgInput] = useState("#f6ecec");
  const [bgInput, setBgInput] = useState("#1f0c0f");

  const fg = normalizeHex(fgInput);
  const bg = normalizeHex(bgInput);
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;

  const checks = [
    { label: "AA 常规正文 (≥ 4.5:1)", pass: ratio !== null && ratio >= 4.5 },
    { label: "AA 大号文字 (≥ 3:1)", pass: ratio !== null && ratio >= 3 },
    { label: "AAA 常规正文 (≥ 7:1)", pass: ratio !== null && ratio >= 7 },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { label: "前景色（文字）", value: fgInput, set: setFgInput, valid: fg },
          { label: "背景色", value: bgInput, set: setBgInput, valid: bg },
        ].map((item) => (
          <div key={item.label} className="space-y-2">
            <label className="text-13 text-ink-secondary">{item.label}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={item.valid ?? "#000000"}
                onChange={(e) => item.set(e.target.value)}
                aria-label={`${item.label}选择器`}
                className="h-10 w-12 shrink-0 cursor-pointer rounded-sm border border-line bg-surface p-1"
              />
              <Input
                value={item.value}
                onChange={(e) => item.set(e.target.value)}
                aria-label={`${item.label} HEX 值`}
                className="font-mono"
              />
            </div>
          </div>
        ))}
      </div>

      {!fg || !bg ? (
        <p
          role="alert"
          className="rounded-sm border border-danger bg-danger-tint p-3 text-13 text-danger"
        >
          请输入合法的 HEX 颜色值（如 #f6ecec 或 #fff）。
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-13 text-ink-muted">WCAG 2.1 对比度</p>
              <p data-testid="contrast-ratio" className="meta text-3xl font-semibold text-ink">
                {ratio?.toFixed(2)} : 1
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFgInput(bg);
                  setBgInput(fg);
                }}
              >
                交换前后景色
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFgInput("#ffffff");
                  setBgInput("#000000");
                }}
              >
                黑白示例 (21:1)
              </Button>
            </div>
          </div>

          <div
            data-testid="contrast-preview"
            className="rounded-md border border-line p-6"
            style={{ backgroundColor: bg, color: fg }}
          >
            <p className="text-xl font-semibold">大号标题示例 Aa 24px</p>
            <p className="mt-2 text-sm">
              常规正文阅读体验预览：清晰的文字与背景对比能有效降低长时间阅读疲劳。
            </p>
          </div>

          <ul className="grid gap-2 sm:grid-cols-3">
            {checks.map((c) => (
              <li
                key={c.label}
                className="flex items-center justify-between rounded-sm border border-line bg-subtle px-3 py-2 text-13"
              >
                <span className="text-ink-secondary">{c.label}</span>
                <Badge variant={c.pass ? "success" : "secondary"}>
                  {c.pass ? "通过" : "未通过"}
                </Badge>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
