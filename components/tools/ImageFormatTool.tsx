"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  downloadBlob,
  formatBytes,
  loadImage,
  readFileAsDataUrl,
  renderImageToFormat,
  type ImageExportResult,
} from "@/lib/tools/image-tools";

const TARGETS = [
  { mime: "image/png", label: "PNG", ext: "png" },
  { mime: "image/jpeg", label: "JPG", ext: "jpg" },
  { mime: "image/webp", label: "WebP", ext: "webp" },
] as const;

export function ImageFormatTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [origLabel, setOrigLabel] = useState("");
  const [outputs, setOutputs] = useState<Record<string, ImageExportResult>>({});
  const [error, setError] = useState("");

  async function handleFile(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const url = await readFileAsDataUrl(file);
      const loaded = await loadImage(url);
      setImg(loaded);
      setOrigLabel(`${file.name}（${file.type} · ${formatBytes(file.size)}）`);
      const entries = await Promise.all(
        TARGETS.map(
          async (t) =>
            [t.mime, await renderImageToFormat(loaded, t.mime, undefined, 0.92)] as const,
        ),
      );
      setOutputs(Object.fromEntries(entries));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "转换失败");
    }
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
        <Button size="sm" onClick={() => void inputRef.current?.click()}>
          选择图片
        </Button>
        <span className="text-12 text-ink-muted">
          {origLabel || "选择图片后自动生成 PNG / JPG / WebP 三种格式。"}
        </span>
      </div>
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      {img ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {TARGETS.map((t) => {
            const out = outputs[t.mime];
            return (
              <div key={t.mime} className="space-y-2 rounded-md border border-line bg-surface p-3">
                <p className="font-mono text-13 font-medium text-ink">{t.label}</p>
                {out ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={out.dataUrl}
                      alt={`${t.label} 预览`}
                      className="h-28 w-full rounded-sm bg-subtle object-contain"
                    />
                    <p className="text-12 text-ink-muted">
                      {out.width}×{out.height} · {formatBytes(out.size)}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => downloadBlob(out.blob, `converted.${t.ext}`)}
                    >
                      下载 {t.label}
                    </Button>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
      <p className="text-12 text-ink-muted">JPG 不支持透明通道，透明区域会自动填充白色背景。</p>
    </div>
  );
}
