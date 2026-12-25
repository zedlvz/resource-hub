export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取文件失败。"));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片加载失败：请确认数据为有效的图片格式。"));
    img.src = src;
  });
}

export interface ImageExportResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  size: number;
}

export async function renderImageToFormat(
  source: HTMLImageElement,
  mime: "image/png" | "image/jpeg" | "image/webp",
  maxWidth?: number,
  quality = 0.85,
  whiteBackground = true,
): Promise<ImageExportResult> {
  const scale = maxWidth && maxWidth > 0 ? Math.min(1, maxWidth / source.naturalWidth) : 1;
  const width = Math.max(1, Math.round(source.naturalWidth * scale));
  const height = Math.max(1, Math.round(source.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器不支持 Canvas 2D。");
  if (mime === "image/jpeg" && whiteBackground) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(source, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, mime === "image/png" ? undefined : quality),
  );
  if (!blob) throw new Error("浏览器不支持导出该图片格式（部分旧浏览器不支持 WebP 编码）。");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("生成 Data URL 失败。"));
    reader.readAsDataURL(blob);
  });
  return { blob, dataUrl, width, height, size: blob.size };
}

export function extractDominantColors(source: HTMLImageElement, maxColors = 6): string[] {
  const size = 96;
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, size / Math.max(source.naturalWidth, source.naturalHeight));
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i] >> 4;
    const g = data[i + 1] >> 4;
    const b = data[i + 2] >> 4;
    const key = `${r}-${g}-${b}`;
    const cur = buckets.get(key);
    if (cur) {
      cur.count++;
      cur.r += data[i];
      cur.g += data[i + 1];
      cur.b += data[i + 2];
    } else {
      buckets.set(key, { count: 1, r: data[i], g: data[i + 1], b: data[i + 2] });
    }
  }
  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const picked: string[] = [];
  for (const item of sorted) {
    const hex =
      "#" +
      [
        Math.round(item.r / item.count),
        Math.round(item.g / item.count),
        Math.round(item.b / item.count),
      ]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    if (!picked.includes(hex)) picked.push(hex);
    if (picked.length >= maxColors) break;
  }
  return picked;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
