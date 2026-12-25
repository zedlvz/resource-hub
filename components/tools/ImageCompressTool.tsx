"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ToolSelect } from "@/components/tools/ToolPrimitives";
import {
  downloadBlob,
  formatBytes,
  loadImage,
  readFileAsDataUrl,
  renderImageToFormat,
  type ImageExportResult,
} from "@/lib/tools/image-tools";

export function ImageCompressTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [origSize, setOrigSize] = useState(0);
  const [fileName, setFileName] = useState("image");
  const [quality, setQuality] = useState(0.78);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [mime, setMime] = useState<"image/jpeg" | "image/webp">("image/jpeg");
  const [result, setResult] = useState<ImageExportResult | null>(null);
  const [error, setError] = useState("");

  async function runCompress(img: HTMLImageElement, q = quality, w = maxWidth, m = mime) {
    try {
      const res = await renderImageToFormat(img, m, w, q, true);
      setResult(res);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "压缩失败");
    }
  }

  async function handleFile(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const url = await readFileAsDataUrl(file);
      const img = await loadImage(url);
      setSource(img);
      setOrigSize(file.size);
      setFileName(file.name.replace(/\.[^.]+$/, ""));
      await runCompress(img);
    } catch (err) {
      setError(err instanceof Error ? err.message : "图片读取失败");
    }
  }

  const saved = result && origSize > 0 ? Math.round((1 - result.size / origSize) * 100) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <Button size="sm" onClick={() => inputRef.current?.click()}>
          选择图片
        </Button>
        <ToolSelect
          label="输出格式"
          value={mime}
          onChange={(v) => {
            setMime(v);
            if (source) void runCompress(source, quality, maxWidth, v);
          }}
          options={[
            { value: "image/jpeg", label: "JPEG（体积小）" },
            { value: "image/webp", label: "WebP（高压缩比）" },
          ]}
        />
        <label className="text-13 text-ink-secondary">
          质量 {Math.round(quality * 100)}%
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.02}
            value={quality}
            onChange={(e) => {
              const q = Number(e.target.value);
              setQuality(q);
              if (source) void runCompress(source, q);
            }}
            className="ml-1 align-middle accent-primary"
          />
        </label>
        <ToolSelect
          label="最大宽度"
          value={String(maxWidth)}
          onChange={(v) => {
            const w = Number(v);
            setMaxWidth(w);
            if (source) void runCompress(source, quality, w);
          }}
          options={[
            { value: "3840", label: "原尺寸（≤3840px）" },
            { value: "1920", label: "1920 px" },
            { value: "1280", label: "1280 px" },
            { value: "800", label: "800 px" },
          ]}
        />
      </div>
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      {result ? (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface p-3 text-13">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.dataUrl}
              alt="压缩后预览"
              className="max-h-60 rounded-sm object-contain"
            />
            <p className="mt-2 text-ink">压缩后：{formatBytes(result.size)}</p>
            <p className="text-12 text-ink-muted">
              原文件 {formatBytes(origSize)} · 尺寸 {result.width}×{result.height}
            </p>
            <p
              className={
                saved >= 0 ? "mt-1 font-medium text-emerald-400" : "mt-1 font-medium text-amber-300"
              }
            >
              {saved >= 0 ? `体积减少 ${saved}%` : `体积增加 ${-saved}%（原图可能已高度压缩）`}
            </p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() =>
                downloadBlob(
                  result.blob,
                  `${fileName}-compressed.${mime === "image/webp" ? "webp" : "jpg"}`,
                )
              }
            >
              下载压缩图片
            </Button>
          </div>
          <p className="text-12 text-ink-muted">
            使用浏览器 Canvas 缩放与有损重编码压缩；原图若为已压缩的
            JPG/PNG，极小尺寸或低压缩率时体积可能不降反升。
          </p>
        </div>
      ) : null}
    </div>
  );
}
