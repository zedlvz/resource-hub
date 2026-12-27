import * as THREE from "three";

/**
 * 2048 分辨率拉丝金属墙面（深灰可见，非黑底）：
 * 水平拉丝 + 斜向细划痕 + 左右两侧竖向墙板接缝 + 横向拼缝 + 四角暗角。
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  let seed = 0x9e3779b9;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 底色：深灰，有冷暖过渡与大块明暗
  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, "#252529");
  base.addColorStop(0.35, "#303034");
  base.addColorStop(0.68, "#232327");
  base.addColorStop(1, "#1c1c20");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // 大块污渍 / 反光斑
  for (let i = 0; i < 30; i += 1) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = size * (0.07 + rand() * 0.24);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const bright = rand() > 0.42;
    g.addColorStop(0, bright ? "rgba(206,202,194,0.08)" : "rgba(0,0,0,0.24)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // 清晰的水平拉丝：成簇的亮线 + 暗线，有节奏地密排
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 32000; i += 1) {
    const band = Math.floor(rand() * 14);
    const y = ((band + 0.5) / 14) * size + (rand() - 0.5) * (size / 14) * 0.92;
    const x = rand() * size;
    const len = 120 + rand() * 1400;
    const a = 0.015 + rand() * 0.075;
    const warm = rand() > 0.7;
    ctx.strokeStyle = warm
      ? `rgba(232,222,206,${a.toFixed(3)})`
      : `rgba(214,224,236,${a.toFixed(3)})`;
    ctx.lineWidth = rand() > 0.82 ? 1.8 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.4);
    ctx.stroke();
    if (x + len > size) {
      ctx.beginPath();
      ctx.moveTo(x - size, y);
      ctx.lineTo(x + len - size, y);
      ctx.stroke();
    }
  }

  // 深色水平刮纹（打破均匀）
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 2600; i += 1) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 60 + rand() * 560;
    ctx.strokeStyle = `rgba(0,0,0,${(0.06 + rand() * 0.12).toFixed(3)})`;
    ctx.lineWidth = 0.8 + rand() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.0);
    ctx.stroke();
  }

  // 斜向细划痕（金属被刮擦的质感）
  for (let i = 0; i < 70; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 160 + rand() * 620;
    const ang = -0.5 + rand() * 1.0 + (rand() > 0.5 ? 0 : Math.PI);
    ctx.strokeStyle = `rgba(210,206,200,${(0.04 + rand() * 0.06).toFixed(3)})`;
    ctx.lineWidth = 0.7 + rand() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 竖向墙板接缝：左右各一条主缝（带一侧高光），再补两条次缝
  const seam = (x: number, strength: number) => {
    const dark = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
    dark.addColorStop(0, "rgba(0,0,0,0)");
    dark.addColorStop(0.5, `rgba(0,0,0,${strength})`);
    dark.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = dark;
    ctx.fillRect(x - 6, 0, 12, size);
    ctx.fillStyle = `rgba(220,214,204,${strength * 0.45})`;
    ctx.fillRect(x + 4, 0, 1.5, size);
  };
  seam(size * 0.13, 0.75);
  seam(size * 0.87, 0.75);
  seam(size * 0.31, 0.35);
  seam(size * 0.7, 0.4);

  // 横向拼缝（上方一条，带高光边）
  const hy = size * 0.14;
  const hg = ctx.createLinearGradient(0, hy - 5, 0, hy + 5);
  hg.addColorStop(0, "rgba(0,0,0,0)");
  hg.addColorStop(0.5, "rgba(0,0,0,0.6)");
  hg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, hy - 5, size, 10);
  ctx.fillStyle = "rgba(220,214,204,0.16)";
  ctx.fillRect(0, hy + 4, size, 2);

  // 极细颗粒（低幅度）
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * 9;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  // 四周暗角（四角压暗但中心仍可见拉丝）
  const vig = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.22,
    size / 2,
    size / 2,
    size * 0.72,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 光学台面下方柔和接触阴影（AO 暗斑） */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.5,
    );
    g.addColorStop(0, "rgba(0,0,0,0.82)");
    g.addColorStop(0.45, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
