import * as THREE from "three";

import type { SpatialCardItem } from "./types";

const COUNT = 24;
const CARD_W = 2048;
const CARD_H = 1536;
const MAX_CARD_CACHE = 24;

/**
 * 卡面图库：
 * - 24 张离线 2048×1536 玻璃装置高清卡面底图（public/card-art/card-01..24.webp，anisotropy 拉满 + mipmap）
 * - 运行时按资源生成奶白磨砂玻璃卡面（1024×676 CanvasTexture：真图标 + 软件名大字 + 一句用途 + 分类标签，深墨色文字）
 */
export class CardArtLibrary {
  private textures: (THREE.Texture | null)[] = [];
  private loader = new THREE.TextureLoader();
  private disposed = false;
  private anisotropy = 8;
  private cards = new Map<
    string,
    { tex: THREE.CanvasTexture; canvas: HTMLCanvasElement; usedAt: number }
  >();
  private cacheTick = 0;
  private icons = new Map<string, HTMLImageElement | null>();
  private iconCrops = new Map<string, { sx: number; sy: number; sw: number; sh: number }>();
  private items = new Map<string, SpatialCardItem>();
  private textAudit = {
    total: 0,
    titleFits: 0,
    titleOverflow: 0,
    taglineFits: 0,
    taglineOverflow: 0,
    overflowNames: [] as string[],
  };

  constructor() {
    for (let i = 0; i < COUNT; i += 1) {
      const url = `/card-art/card-${String(i + 1).padStart(2, "0")}.webp`;
      const tex = this.loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = this.anisotropy;
      this.textures.push(tex);
    }
  }

  setAnisotropy(value: number) {
    this.anisotropy = Math.max(1, value);
    for (const tex of this.textures) if (tex) tex.anisotropy = this.anisotropy;
    for (const entry of this.cards.values()) {
      entry.tex.anisotropy = this.anisotropy;
      entry.tex.needsUpdate = true;
    }
  }

  getAnisotropy(): number {
    return this.anisotropy;
  }

  firstTexture(): THREE.Texture | null {
    return this.textures[0] ?? null;
  }

  textureFor(item: SpatialCardItem): THREE.Texture | null {
    const idx = this.hash(item.id) % COUNT;
    return this.textures[idx] ?? this.textures[0] ?? null;
  }

  private hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** 奶白高清矢量卡面纹理（2048×1536，LRU 上限 24 张防完整卡环显存膨胀；异步图标载入后自动重绘） */
  getCardTexture(item: SpatialCardItem): THREE.Texture {
    const hit = this.cards.get(item.id);
    if (hit) {
      hit.usedAt = ++this.cacheTick;
      this.items.set(item.id, item);
      return hit.tex;
    }
    if (this.cards.size >= MAX_CARD_CACHE) {
      let oldestKey: string | null = null;
      let oldest = Infinity;
      for (const [k, v] of this.cards) {
        if (v.usedAt < oldest) {
          oldest = v.usedAt;
          oldestKey = k;
        }
      }
      if (oldestKey) {
        this.cards.get(oldestKey)?.tex.dispose();
        this.cards.delete(oldestKey);
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.anisotropy;
    this.cards.set(item.id, { tex, canvas, usedAt: ++this.cacheTick });
    this.items.set(item.id, item);
    this.drawCard(item, canvas);
    // 异步载入真实图标（同源缓存），完成后重绘并标脏
    if (!this.icons.has(item.id)) {
      this.icons.set(item.id, null);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (this.disposed) return;
        this.icons.set(item.id, img);
        this.redraw(item.id);
      };
      img.onerror = () => {
        this.icons.set(item.id, null);
      };
      img.src = `/icons-cache/${item.id}.webp`;
    }
    return tex;
  }

  private redraw(id: string) {
    const entry = this.cards.get(id);
    const item = this.items.get(id);
    if (!entry || !item) return;
    this.drawCard(item, entry.canvas);
    entry.tex.needsUpdate = true;
  }

  private drawCard(item: SpatialCardItem, canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = CARD_W;
    const H = CARD_H;
    ctx.clearRect(0, 0, W, H);
    // 奶白/珍珠白磨砂玻璃底
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#fffaf3");
    grad.addColorStop(0.52, "#f5f0e8");
    grad.addColorStop(1, "#ebe4d9");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.22, H * 0.1, 20, W * 0.22, H * 0.1, W * 0.95);
    glow.addColorStop(0, "rgba(255,255,255,0.85)");
    glow.addColorStop(0.55, "rgba(255,255,255,0.12)");
    glow.addColorStop(1, "rgba(205,188,160,0.16)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    // 纯净矢量底：不叠随机颗粒噪点
    ctx.save();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(186,156,110,0.5)";
    this.roundRect(ctx, 20, 20, W - 40, H - 40, 68);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    this.roundRect(ctx, 38, 38, W - 76, H - 76, 54);
    ctx.stroke();
    ctx.restore();

    // 顶部：简洁分类小标签 + 右侧细点
    ctx.fillStyle = "#6f6658";
    ctx.font = "600 38px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif";
    ctx.textBaseline = "middle";
    const cat = item.categoryName || "资源";
    this.fitText(ctx, cat, 112, 112, 900);
    ctx.fillStyle = "rgba(20,22,26,0.25)";
    ctx.beginPath();
    ctx.arc(W - 128, 112, 10, 0, Math.PI * 2);
    ctx.fill();

    // 图标：圆角承托（等比 contain 绘制真图标缓存，与详情粒子 Logo 同源一致）
    const IX = 112;
    const IY = 210;
    const IS = 410;
    ctx.save();
    ctx.shadowColor = "rgba(60,45,20,0.16)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    this.roundRect(ctx, IX, IY, IS, IS, 88);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(186,156,110,0.32)";
    ctx.lineWidth = 3;
    this.roundRect(ctx, IX, IY, IS, IS, 88);
    ctx.stroke();
    const icon = this.icons.get(item.id);
    if (icon) {
      const crop = this.tightCrop(item.id, icon);
      const inner = IS - 104;
      const ratio = Math.min(inner / Math.max(1, crop.sw), inner / Math.max(1, crop.sh));
      const dw = crop.sw * ratio;
      const dh = crop.sh * ratio;
      ctx.drawImage(
        icon,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        IX + (IS - dw) / 2,
        IY + (IS - dh) / 2,
        dw,
        dh,
      );
    } else {
      ctx.fillStyle = "#14161a";
      ctx.font = "700 180px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((item.name.trim()[0] || "R").toUpperCase(), IX + IS / 2, IY + IS / 2 + 8);
      ctx.textAlign = "left";
    }

    // 软件名称：约 1.35× 字号（92px 起自适应，深墨色），与图标块垂直居中对齐
    ctx.fillStyle = "#121418";
    ctx.textBaseline = "top";
    const nameX = IX + IS + 76;
    const nameMaxW = W - nameX - 110;
    let fontSize = 114;
    let lines: string[] = [];
    let titleTruncated = false;
    for (; fontSize >= 64; fontSize -= 4) {
      ctx.font = `600 ${fontSize}px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif`;
      const wrapped = this.wrapText(ctx, item.name, nameMaxW, 2);
      lines = wrapped.lines;
      titleTruncated = wrapped.truncated;
      if (!titleTruncated) break;
    }
    const titleOk = !titleTruncated && lines.join("") === item.name.trim();
    const titleLineH = Math.round(fontSize * 1.16);
    const titleBlockH = Math.max(1, lines.length) * titleLineH;
    const titleY = Math.round(IY + (IS - titleBlockH) / 2) - 4;
    ctx.font = `600 ${fontSize}px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif`;
    lines.forEach((ln, i) => {
      ctx.fillText(ln, nameX, titleY + i * titleLineH);
    });

    // 简介：通栏清晰 2 行深灰舒适行距，垂直居中于图标区与底栏之间的呼吸带
    let tagSize = 74;
    let tagLines: string[] = [];
    let tagTruncated = false;
    for (; tagSize >= 48; tagSize -= 2) {
      ctx.font = `500 ${tagSize}px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif`;
      const wrapped = this.wrapText(ctx, item.tagline || "", W - 240, 2);
      tagLines = wrapped.lines;
      tagTruncated = wrapped.truncated;
      if (!tagTruncated) break;
    }
    const tagLineH = Math.round(tagSize * 1.44);
    const tagBandTop = IY + IS + 24;
    const tagBandBottom = 1208;
    const tagBlockH = Math.max(1, tagLines.length) * tagLineH;
    const tagY = Math.round((tagBandTop + tagBandBottom) / 2 - tagBlockH / 2);
    ctx.font = `500 ${tagSize}px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif`;
    ctx.fillStyle = "#161411";
    ctx.textBaseline = "top";
    tagLines.forEach((ln, i) => {
      ctx.fillText(ln, 112, tagY + i * tagLineH);
    });
    const tagOk = !tagTruncated && tagLines.join("") === (item.tagline || "").trim();
    this.recordTextAudit(item.id, item.name, titleOk, tagOk);

    // 底部：细分割线 + 左侧分类胶囊 + 右侧 ↗
    ctx.strokeStyle = "rgba(20,22,26,0.14)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(112, 1224);
    ctx.lineTo(W - 112, 1224);
    ctx.stroke();
    const pillY = 1272;
    ctx.font = "600 40px 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif";
    const pillText = item.categoryName || "资源";
    const tw = ctx.measureText(pillText).width;
    ctx.fillStyle = "rgba(20,22,26,0.07)";
    this.roundRect(ctx, 112, pillY, tw + 72, 88, 44);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,22,26,0.2)";
    ctx.lineWidth = 2;
    this.roundRect(ctx, 112, pillY, tw + 72, 88, 44);
    ctx.stroke();
    ctx.fillStyle = "#26241f";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, 148, pillY + 45);
    ctx.fillStyle = "#17191e";
    ctx.font = "500 68px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("↗", W - 112, pillY + 40);
    ctx.textAlign = "left";
  }

  private auditSeen = new Set<string>();
  /** 紧致裁掉图标四周透明留白（白底图标自动保持整幅），让不同软件图标在承托卡内视觉尺寸一致 */
  private tightCrop(id: string, icon: HTMLImageElement) {
    const cached = this.iconCrops.get(id);
    if (cached) return cached;
    const iw = icon.naturalWidth || 256;
    const ih = icon.naturalHeight || 256;
    const S = 192;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const cx = c.getContext("2d", { willReadFrequently: true });
    if (!cx) return { sx: 0, sy: 0, sw: iw, sh: ih };
    cx.drawImage(icon, 0, 0, S, S);
    const d = cx.getImageData(0, 0, S, S).data;
    let opaque = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 200) opaque += 1;
    let minX = S;
    let minY = S;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < S; y += 1) {
      for (let x = 0; x < S; x += 1) {
        if (d[(y * S + x) * 4 + 3] > 40) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const count = (maxX - minX + 1) * (maxY - minY + 1);
    let out = { sx: 0, sy: 0, sw: iw, sh: ih };
    // 满幅不透明图（如带白底方图）不做透明裁切；透明留白图按 alpha bbox 裁切
    if (maxX >= minX && opaque < S * S * 0.72 && count >= S * S * 0.015) {
      const pad = 4;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(S - bx, maxX - minX + 1 + pad * 2);
      const bh = Math.min(S - by, maxY - minY + 1 + pad * 2);
      out = { sx: (bx / S) * iw, sy: (by / S) * ih, sw: (bw / S) * iw, sh: (bh / S) * ih };
    }
    this.iconCrops.set(id, out);
    return out;
  }

  private recordTextAudit(id: string, name: string, titleOk: boolean, tagOk: boolean) {
    if (this.auditSeen.has(id)) return;
    this.auditSeen.add(id);
    this.textAudit.total += 1;
    if (titleOk) this.textAudit.titleFits += 1;
    else {
      this.textAudit.titleOverflow += 1;
      if (this.textAudit.overflowNames.length < 12) this.textAudit.overflowNames.push(name);
    }
    if (tagOk) this.textAudit.taglineFits += 1;
    else {
      this.textAudit.taglineOverflow += 1;
      if (this.textAudit.overflowNames.length < 12) {
        this.textAudit.overflowNames.push(`${name}(tagline)`);
      }
    }
    (window as unknown as { __cardTextAudit?: () => unknown }).__cardTextAudit = () => ({
      ...this.textAudit,
      allTitlesFit: this.textAudit.titleOverflow === 0,
    });
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    maxLines: number,
  ): { lines: string[]; truncated: boolean } {
    const src = text.trim();
    if (!src) return { lines: [], truncated: false };
    const lines: string[] = [];
    let cur = "";
    let truncated = false;
    const chars = Array.from(src);
    for (let i = 0; i < chars.length; i += 1) {
      const ch = chars[i];
      if (ctx.measureText(cur + ch).width > maxWidth && cur) {
        if (lines.length === maxLines - 1) {
          // 最后一行：剩余内容截断并加省略号
          let rest = cur + ch;
          for (let j = i + 1; j < chars.length; j += 1) rest += chars[j];
          let out = rest;
          while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth)
            out = out.slice(0, -1);
          lines.push(`${out}…`);
          truncated = true;
          cur = "";
          break;
        }
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return { lines: lines.slice(0, maxLines), truncated };
  }

  private fitText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
  ) {
    let t = text;
    while (t.length > 1 && ctx.measureText(t).width > maxWidth) t = t.slice(0, -1);
    ctx.fillText(t, x, y);
  }

  dispose() {
    this.disposed = true;
    for (const tex of this.textures) tex?.dispose();
    for (const entry of this.cards.values()) entry.tex.dispose();
    this.cards.clear();
    this.textures = [];
  }

  get isDisposed() {
    return this.disposed;
  }
}
