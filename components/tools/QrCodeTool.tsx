"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { generateQrMatrix } from "@/lib/qr-code";

const QUIET_ZONE = 4;

function buildPath(matrix: boolean[][]): string {
  const parts: string[] = [];
  for (let y = 0; y < matrix.length; y++) {
    const row = matrix[y];
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      let run = 0;
      while (x + run < row.length && row[x + run]) run++;
      parts.push(`M${x + QUIET_ZONE} ${y + QUIET_ZONE}h${run}v1h-${run}z`);
      x += run;
    }
  }
  return parts.join("");
}

export function QrCodeTool() {
  const [text, setText] = useState("https://github.com/ollama/ollama");
  const [fg, setFg] = useState("#000000");

  const byteLength = useMemo(() => new TextEncoder().encode(text).length, [text]);
  const qr = useMemo(() => {
    if (!text) return { matrix: null, path: "", viewSize: 0, error: "" };
    try {
      const matrix = generateQrMatrix(text);
      const viewSize = matrix.length + QUIET_ZONE * 2;
      return { matrix, path: buildPath(matrix), viewSize, error: "" };
    } catch (err) {
      return {
        matrix: null,
        path: "",
        viewSize: 0,
        error: err instanceof Error ? err.message : "生成失败",
      };
    }
  }, [text]);

  const downloadSvg = () => {
    if (!qr.path) return;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${qr.viewSize} ${qr.viewSize}" width="${qr.viewSize * 12}" height="${qr.viewSize * 12}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path d="${qr.path}" fill="${fg}"/></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qrcode.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadPng = () => {
    if (!qr.matrix) return;
    const scale = 12;
    const canvas = document.createElement("canvas");
    canvas.width = qr.viewSize * scale;
    canvas.height = qr.viewSize * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    qr.matrix.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) ctx.fillRect((x + QUIET_ZONE) * scale, (y + QUIET_ZONE) * scale, scale, scale);
      });
    });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "qrcode.png";
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <label className="text-13 text-ink-secondary" htmlFor="qr-content">
          二维码内容（支持中文等 UTF-8 文本，不嵌入 Logo）
        </label>
        <Input
          id="qr-content"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="输入链接或文字"
          className="font-mono"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-12 text-ink-muted">
          <span className={byteLength > 271 ? "text-danger" : ""}>
            {byteLength} / 271 UTF-8 字节
          </span>
          <span>纠错等级 L · 自带 4 模块静区</span>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <label htmlFor="qr-fg" className="text-13 text-ink-secondary">
            码色
          </label>
          <input
            id="qr-fg"
            type="color"
            value={fg}
            onChange={(e) => setFg(e.target.value)}
            className="h-9 w-12 cursor-pointer rounded-sm border border-line bg-surface p-1"
          />
          <span className="text-12 text-ink-muted">保持白底，确保扫码识别率</span>
        </div>
        {qr.error ? (
          <p
            role="alert"
            className="rounded-sm border border-danger bg-danger-tint p-3 text-13 text-danger"
          >
            {qr.error}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" onClick={downloadSvg} disabled={!qr.matrix}>
              下载 SVG
            </Button>
            <Button size="sm" variant="outline" onClick={downloadPng} disabled={!qr.matrix}>
              下载 PNG
            </Button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center rounded-md border border-line bg-subtle p-6">
        {qr.matrix && qr.path ? (
          <svg
            data-testid="qr-svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 ${qr.viewSize} ${qr.viewSize}`}
            role="img"
            aria-label="二维码预览"
            shapeRendering="crispEdges"
            className="aspect-square w-full max-w-[280px] rounded-sm"
          >
            <rect width="100%" height="100%" fill="#ffffff" />
            <path d={qr.path} fill={fg} />
          </svg>
        ) : (
          <p className="text-13 text-ink-muted">输入有效内容后生成二维码</p>
        )}
      </div>
    </div>
  );
}
