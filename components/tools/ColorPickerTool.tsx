"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { extractDominantColors, loadImage, readFileAsDataUrl } from "@/lib/tools/image-tools";

export function ColorPickerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [dominant, setDominant] = useState<string[]>([]);
  const [picked, setPicked] = useState("");
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  function drawCanvas(img: HTMLImageElement) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maxW = 640;
    const scale = Math.min(1, maxW / img.naturalWidth);
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  async function handleFile(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = await readFileAsDataUrl(file);
    const img = await loadImage(url);
    setImageUrl(url);
    setDominant(extractDominantColors(img, 8));
    setTimeout(() => drawCanvas(img), 0);
  }

  function handlePointer(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(canvas.width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width)),
    );
    const y = Math.max(
      0,
      Math.min(
        canvas.height - 1,
        Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height),
      ),
    );
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
    const hex =
      "#" +
      [r, g, b]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    setPicked(hex);
    setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <Button size="sm" onClick={() => inputRef.current?.click()}>
          选择图片取色
        </Button>
        <span className="text-12 text-ink-muted">在图片上移动鼠标实时取色，点击锁定下方颜色。</span>
      </div>
      {!imageUrl ? (
        <div className="rounded-md border border-dashed border-line bg-surface p-8 text-center text-13 text-ink-muted">
          尚未选择图片；也可以直接用系统截图工具截一张图后从本地选择。
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_260px]">
          <div className="relative inline-block max-w-full overflow-hidden rounded-md border border-line">
            {/* 隐藏 img 仅作无障碍对照，实际渲染在 canvas */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" className="hidden" />
            <canvas
              ref={canvasRef}
              onMouseMove={handlePointer}
              onClick={handlePointer}
              className="block max-w-full cursor-crosshair"
              aria-label="取色画布"
            />
            {cursor ? (
              <span
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                style={{ left: cursor.x, top: cursor.y }}
              />
            ) : null}
          </div>
          <div className="space-y-3">
            <div className="rounded-md border border-line bg-surface p-3">
              <p className="text-12 text-ink-muted">当前像素颜色</p>
              <div className="mt-2 flex items-center gap-3">
                <div
                  className="h-12 w-12 rounded-md border border-line"
                  style={{ backgroundColor: picked || "transparent" }}
                />
                <code className="font-mono text-base text-ink">{picked || "—"}</code>
              </div>
              <CopyButton text={picked} label="复制 HEX" className="mt-2 w-full" />
            </div>
            {dominant.length > 0 ? (
              <div className="space-y-2">
                <p className="text-12 font-medium text-ink-secondary">提取的主色（点击复制）</p>
                {dominant.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={async () => {
                      setPicked(hex);
                      await navigator.clipboard.writeText(hex);
                    }}
                    className="flex w-full items-center justify-between rounded-sm border border-line bg-surface px-2.5 py-1.5 font-mono text-12 text-ink"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-4 w-4 rounded-xs border border-line"
                        style={{ backgroundColor: hex }}
                      />
                      {hex}
                    </span>
                    <span className="text-ink-muted">复制</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
