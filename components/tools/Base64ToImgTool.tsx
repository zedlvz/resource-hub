"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { downloadBlob } from "@/lib/tools/image-tools";

export function Base64ToImgTool() {
  const [input, setInput] = useState("");
  const [downloaded, setDownloaded] = useState(false);

  const { src, mime, error } = useMemo(() => {
    const raw = input.trim();
    if (!raw) return { src: "", mime: "", error: "" };
    const match = raw.match(/^data:(image\/[a-z0-9.+-]+);base64,(.*)$/is);
    const mimeType = match ? match[1] : "image/png";
    const b64 = (match ? match[2] : raw).replace(/\s+/g, "");
    try {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: mimeType });
      return { src: URL.createObjectURL(blob), mime: mimeType, error: "" };
    } catch {
      return {
        src: "",
        mime: "",
        error: "Base64 字符串无效，请检查是否包含非 Base64 字符或被截断。",
      };
    }
  }, [input]);

  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src);
    };
  }, [src]);

  async function handleDownload() {
    if (!src) return;
    const blob = await fetch(src).then((r) => r.blob());
    const ext = mime.split("/")[1]?.replace("jpeg", "jpg") || "png";
    downloadBlob(blob, `decoded-image.${ext}`);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 1500);
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={7}
        className="font-mono text-12"
        placeholder="粘贴带 data:image/... 前缀的 Data URL 或纯 Base64 字符串…"
        aria-label="Base64 图片输入"
      />
      {error ? <p className="text-13 text-danger">{error}</p> : null}
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={() => void handleDownload()} disabled={!src}>
          {downloaded ? "已开始下载" : "下载还原后的图片"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInput("")}>
          清空
        </Button>
      </div>
      {src ? (
        <div className="rounded-md border border-line bg-surface p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Base64 还原预览"
            className="max-h-72 rounded-sm object-contain"
            onError={() => {}}
          />
          <p className="mt-2 text-12 text-ink-muted">
            识别格式：{mime}（若预览空白说明数据并非有效图片文件）
          </p>
        </div>
      ) : null}
    </div>
  );
}
