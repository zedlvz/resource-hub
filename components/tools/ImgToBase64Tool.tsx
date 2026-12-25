"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { formatBytes, readFileAsDataUrl } from "@/lib/tools/image-tools";

export function ImgToBase64Tool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileInfo, setFileInfo] = useState("");
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("请选择图片文件（PNG / JPG / WebP / GIF / SVG 等）。");
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setDataUrl(url);
      setFileInfo(`${file.name} · ${formatBytes(file.size)} · ${file.type}`);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取失败");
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
        <Button size="sm" onClick={() => inputRef.current?.click()}>
          选择本地图片
        </Button>
        <span className="text-12 text-ink-muted">
          {fileInfo || "FileReader 本地读取，不会上传服务器。"}
        </span>
        <CopyButton text={dataUrl} label="复制 Base64 / DataURL" className="ml-auto" />
      </div>
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      {dataUrl ? (
        <div className="flex items-center gap-4 rounded-md border border-line bg-surface p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={dataUrl}
            alt="本地图片预览"
            className="max-h-32 max-w-48 rounded-sm border border-line object-contain"
          />
          <div className="text-12 text-ink-secondary">
            <p>纯 Base64 长度：{dataUrl.split(",")[1]?.length.toLocaleString()}</p>
            <Button
              size="sm"
              variant="ghost"
              className="mt-1 px-0"
              onClick={() => setDataUrl(dataUrl.split(",")[1] ?? dataUrl)}
            >
              仅显示纯 Base64（去掉前缀）
            </Button>
          </div>
        </div>
      ) : null}
      <Textarea
        readOnly
        value={dataUrl}
        rows={9}
        className="font-mono text-12"
        placeholder="转换后的 Data URL 将显示在这里…"
      />
    </div>
  );
}
