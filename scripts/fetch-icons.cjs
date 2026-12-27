/* 离线真图标抓取脚本（2026-12 重写）：为全部已发布资源抓真实 256×256 webp 图标。
 * 用法：node scripts/fetch-icons.cjs [--force] [--only=<关键字>] [--limit=N]
 * 来源优先级：
 *   1) iconUrl（仅当原图 >=64px 或 svg 时直接采用）
 *   2) officialUrl 首页 HTML 的 apple-touch-icon / rel=icon（svg 或最大 png）/ og:image / /favicon.ico
 *   3) GitHub 仓库 → 仓库 owner 头像（avatars.githubusercontent.com/<owner>?s=256）；失败再解析 README 首图
 *   4) Simple Icons（cdn.jsdelivr.net/npm/simple-icons@latest/icons/<slug>.svg，按标题/别名严格匹配）
 *   5) 本地已下载的官方 Logo（lib/product-media.ts 映射，真实 Logo 文件）
 *   6) initials-fallback：单字母圆角玻璃底（不绘制假徽章/渐变双环）
 * 输出：public/icons-cache/<id>.webp + public/icons-cache/icon-manifest.json（逐条记录来源）。
 */
const fs = require("fs");
const path = require("path");
const ROOT = "C:/Users/LVZ/WorkBuddy/2026-12-24-17-45-27";
const sharp = require(path.join(ROOT, "node_modules/sharp"));
const { PrismaClient } = require(path.join(ROOT, "node_modules/@prisma/client"));
const OUT = path.join(ROOT, "public/icons-cache");
const CACHE = path.join(ROOT, ".cache");
const FORCE = process.argv.includes("--force");
const ONLY_ARG = process.argv.find((a) => a.startsWith("--only="));
const ONLY = ONLY_ARG ? ONLY_ARG.slice(7) : null;
const RESIMPLE = process.argv.includes("--resimple");
const LIMIT_ARG = process.argv.find((a) => a.startsWith("--limit="));
const LIMIT = LIMIT_ARG ? Number(LIMIT_ARG.slice(8)) : 0;
const SIZE = 256;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
async function fetchBuf(url, timeout = 7000, retries = 1) {
  let last = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeout),
        headers: { "User-Agent": UA, Accept: "*/*" },
      });
      if (!res.ok) {
        last = new Error("HTTP " + res.status);
        if (res.status === 404 || res.status === 410) break;
      } else {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 0)
          return { buf, contentType: res.headers.get("content-type") || "", url: res.url || url };
        last = new Error("empty body");
      }
    } catch (e) {
      last = e;
    }
    if (attempt < retries) await sleep(180 + attempt * 250);
  }
  throw last || new Error("fetch failed");
}

function bilibiliIconUrl(u) {
  return /bilibili\.com|b23\.tv|hdslb\.com/i.test(String(u || ""));
}

function attrsOf(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? "";
  return out;
}

function parseIconCandidates(html, baseUrl) {
  const cands = [];
  const linkRe = /<link\b[^>]*>/gi;
  let m;
  while ((m = linkRe.exec(html))) {
    const a = attrsOf(m[0]);
    const rel = (a.rel || "").toLowerCase();
    if (!rel || !a.href) continue;
    if (/apple-touch-icon|apple-touch-icon-precomposed/.test(rel)) {
      const sz = Number((a.sizes || "").split("x")[0]) || 180;
      cands.push({ href: a.href, score: 120 + Math.min(50, sz / 6), kind: "apple-touch-icon" });
    } else if (/\bicon\b/.test(rel) || rel === "shortcut icon" || rel === "alternate icon") {
      const isSvg = /svg/.test(a.type || "") || /\.svg(\?|$)/i.test(a.href);
      const sz = Number((a.sizes || "").split("x")[0]) || 0;
      if (isSvg) cands.push({ href: a.href, score: 112, kind: "icon-svg" });
      else cands.push({ href: a.href, score: 60 + Math.min(45, sz / 4), kind: "icon-png" });
    }
  }
  // v4.3 防复发：社交分享横幅 og:image/twitter:image 一律不作为软件图标候选
  cands.sort((a, b) => b.score - a.score);
  const out = [];
  const seen = new Set();
  for (const c of cands) {
    const href = c.href.trim();
    if (!href || href.startsWith("data:")) {
      if (href.startsWith("data:image/")) out.push({ ...c, url: href });
      continue;
    }
    try {
      const abs = new URL(href, baseUrl).toString();
      if (seen.has(abs)) continue;
      seen.add(abs);
      out.push({ ...c, url: abs });
    } catch {
      /* ignore */
    }
  }
  return out;
}

function dataUriToBuf(uri) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(uri);
  if (!m) return null;
  if (m[2]) return Buffer.from(m[3], "base64");
  return Buffer.from(decodeURIComponent(m[3]), "utf8");
}

/* ---------------- 最小 ICO 解码（sharp 不原生支持 .ico） ---------------- */
function decodeIcoEntryToPng(entry, data) {
  // 1) 内嵌 PNG
  if (
    data.length > 8 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47
  )
    return data;
  // 2) BMP DIB（无 BITMAPFILEHEADER）
  if (data.length < 40) return null;
  const hdr = data.readUInt32LE(0);
  if (hdr < 40 || hdr > data.length) return null;
  const width = data.readInt32LE(4);
  const hRaw = data.readInt32LE(8);
  const bpp = data.readUInt16LE(14);
  const comp = data.readUInt32LE(16);
  if (width <= 0 || hRaw === 0 || comp !== 0) return null;
  if (bpp !== 32 && bpp !== 24 && bpp !== 8 && bpp !== 4) return null;
  const height = Math.abs(hRaw) / 2;
  if (width > 512 || height > 512) return null;
  const paletteCount = bpp <= 8 ? data.readUInt32LE(32) || 1 << bpp : 0;
  const palOff = hdr;
  const pixOff = hdr + paletteCount * 4;
  const stride = Math.floor((bpp * width + 31) / 32) * 4;
  const maskStride = Math.floor((width + 31) / 32) * 4;
  const maskOff = pixOff + stride * height;
  if (pixOff + stride * height > data.length) return null;
  const rgba = Buffer.alloc(width * height * 4);
  let hasAlpha = false;
  const topDown = hRaw < 0;
  for (let y = 0; y < height; y += 1) {
    const sy = topDown ? y : height - 1 - y;
    const row = pixOff + sy * stride;
    for (let x = 0; x < width; x += 1) {
      let r,
        g,
        b,
        a = 255;
      if (bpp === 32) {
        const o = row + x * 4;
        b = data[o];
        g = data[o + 1];
        r = data[o + 2];
        a = data[o + 3];
        if (a !== 0) hasAlpha = true;
      } else if (bpp === 24) {
        const o = row + x * 3;
        b = data[o];
        g = data[o + 1];
        r = data[o + 2];
      } else {
        const bits = bpp === 8 ? 8 : 4;
        const perByte = 8 / bits;
        const byte = data[row + Math.floor(x / perByte)];
        const shift = 8 - bits * ((x % perByte) + 1);
        const pi = (byte >> shift) & ((1 << bits) - 1);
        const po = palOff + pi * 4;
        b = data[po];
        g = data[po + 1];
        r = data[po + 2];
      }
      const di = (y * width + x) * 4;
      rgba[di] = r;
      rgba[di + 1] = g;
      rgba[di + 2] = b;
      rgba[di + 3] = a;
    }
  }
  if (!hasAlpha && maskOff + maskStride * height <= data.length) {
    for (let y = 0; y < height; y += 1) {
      const sy = height - 1 - y;
      const mrow = maskOff + sy * maskStride;
      for (let x = 0; x < width; x += 1) {
        const bit = (data[mrow + (x >> 3)] >> (7 - (x & 7))) & 1;
        if (bit) rgba[(y * width + x) * 4 + 3] = 0;
      }
    }
  }
  return { width, height, rgba };
}
function icoToPng(buf) {
  if (buf.length < 22 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  const n = buf.readUInt16LE(4);
  const entries = [];
  for (let i = 0; i < n; i += 1) {
    const o = 6 + i * 16;
    if (o + 16 > buf.length) break;
    const w = buf[o] || 256;
    const h = buf[o + 1] || 256;
    const bpp = buf.readUInt16LE(o + 6);
    const bytes = buf.readUInt32LE(o + 8);
    const off = buf.readUInt32LE(o + 12);
    if (off + bytes > buf.length) continue;
    entries.push({ w, h, bpp, bytes, off });
  }
  entries.sort((a, b) => b.w * b.h - a.w * a.h || b.bpp - a.bpp);
  for (const e of entries.slice(0, 4)) {
    const d = buf.subarray(e.off, e.off + e.bytes);
    if (d.length > 8 && d[0] === 0x89 && d[1] === 0x50 && d[2] === 0x4e && d[3] === 0x47)
      return { png: Buffer.from(d) };
    const dib = decodeIcoEntryToPng(e, d);
    if (dib && dib.rgba) return dib;
  }
  return null;
}
function encodeRawPng(dib) {
  return sharp(dib.rgba, { raw: { width: dib.width, height: dib.height, channels: 4 } })
    .png()
    .toBuffer();
}

async function toIconWebp(buf, { isSvgHint = false, minDim = 0 } = {}) {
  // 返回 { out: Buffer, srcW, srcH, small } 或抛错
  if (buf.length > 6 * 1024 * 1024) throw new Error("too large");
  if (buf.length < 24) throw new Error("too small bytes");
  if (
    buf.length > 22 &&
    buf.readUInt16LE(0) === 0 &&
    buf.readUInt16LE(2) === 1 &&
    buf.readUInt16LE(4) > 0 &&
    buf.readUInt16LE(4) < 64
  ) {
    const ico = icoToPng(buf);
    if (!ico) throw new Error("ico decode failed");
    buf = ico.png ? ico.png : await encodeRawPng(ico);
  }
  const head = buf.slice(0, 300).toString("utf8").trim().toLowerCase();
  if (head.startsWith("<html") || head.startsWith("<!doctype")) throw new Error("html not image");
  const isSvg = isSvgHint || /<svg[\s>]/i.test(buf.slice(0, 800).toString("utf8"));
  let meta;
  try {
    meta = await sharp(buf, {
      density: isSvg ? 480 : 72,
      animated: false,
      failOn: "none",
    }).metadata();
  } catch {
    meta = await sharp(buf, {
      density: isSvg ? 480 : 72,
      animated: false,
      failOn: "none",
      pages: 1,
    }).metadata();
  }
  if (!meta.width || !meta.height) throw new Error("no dimensions");
  if (isSvg) {
    const out = await sharp(buf, { density: 480 })
      .resize(SIZE, SIZE, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
        kernel: "lanczos3",
      })
      .webp({ quality: 90, alphaQuality: 95, effort: 5 })
      .toBuffer();
    return { out, srcW: meta.width, srcH: meta.height, small: false };
  }
  const w = meta.width;
  const h = meta.pageHeight || meta.height;
  // 透明校验：全透明图拒绝
  const stats = await sharp(buf, { density: 72, failOn: "none" }).stats();
  if (stats.isOpaque === false && stats.channels[3] && stats.channels[3].max < 8)
    throw new Error("fully transparent");
  if (w < minDim || h < minDim) {
    // 太小的源图仍转换，但标记 small 供调用方决定是否继续升级
  }
  const out = await sharp(buf, { density: 72, failOn: "none", animated: false })
    .resize(SIZE, SIZE, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: "lanczos3",
    })
    .webp({ quality: 91, alphaQuality: 95, effort: 5 })
    .toBuffer();
  return { out, srcW: w, srcH: h, small: Math.min(w, h) < 64 };
}

/* ---------------- Simple Icons 严格匹配 ---------------- */
let siIndex = null;
async function loadSimpleIcons() {
  if (siIndex) return siIndex;
  const cacheFile = path.join(CACHE, "simple-icons.json");
  if (!fs.existsSync(cacheFile)) {
    fs.mkdirSync(CACHE, { recursive: true });
    const { buf } = await fetchBuf(
      "https://cdn.jsdelivr.net/npm/simple-icons@latest/_data/simple-icons.json",
      20000,
      2,
    );
    fs.writeFileSync(cacheFile, buf);
  }
  const data = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
  const slugOf = (t) =>
    t
      .toLowerCase()
      .replace(/\+/g, "plus")
      .replace(/\./g, "dot")
      .replace(/&/g, "and")
      .replace(/#/g, "sharp")
      .replace(/[^a-z0-9]/g, "");
  const byKey = new Map();
  for (const e of data) {
    const slug = slugOf(e.title);
    const rec = { title: e.title, slug, hex: e.hex || "000000" };
    byKey.set(slug, rec);
    for (const al of e.aliases?.aka || []) {
      const s = slugOf(al);
      if (s && !byKey.has(s)) byKey.set(s, rec);
    }
  }
  // 手工补充：已被新版 Simple Icons 移除商标图标的历史 slug → 旧版包（真实官方图形）
  siIndex = { byKey, entries: data };
  return siIndex;
}
const OLD_SI = {
  // 新版 Simple Icons 移除，用旧版真实图标（如可用）
  visualstudiocode: { versions: ["11.15.0", "10.4.0", "9.21.0"], file: "visualstudiocode.svg" },
  playwright: { versions: ["12.4.0", "11.15.0"], file: "playwright.svg" },
};
function siNorm(s) {
  return s
    .toLowerCase()
    .replace(/[（(].*?[)）]/g, " ")
    .replace(/v?\d+(\.\d+)+\b/g, " ")
    .replace(/[^a-z0-9+#. ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function siSlug(s) {
  return s
    .replace(/\+/g, "plus")
    .replace(/\./g, "dot")
    .replace(/#/g, "sharp")
    .replace(/[^a-z0-9]/g, "");
}
function recolorSimpleSvg(buf, hex) {
  // Simple Icons 源文件为单色路径（默认黑），按索引品牌色填充，还原官方品牌图形颜色
  const src = buf.toString("utf8");
  if (!/<svg/i.test(src)) return buf;
  const color = `#${String(hex || "000000")
    .replace(/[^0-9a-fA-F]/g, "")
    .padEnd(6, "0")
    .slice(0, 6)}`;
  const out = src.replace(/<svg\b([^>]*)>/i, (m, a) => {
    const cleaned = a.replace(/\sfill="[^"]*"/gi, "");
    return `<svg${cleaned} fill="${color}">`;
  });
  return Buffer.from(out, "utf8");
}
async function fetchSimpleIconHit(hit) {
  const urls = [];
  const old = OLD_SI[hit.slug];
  if (old)
    for (const v of old.versions)
      urls.push(`https://cdn.jsdelivr.net/npm/simple-icons@${v}/icons/${old.file}`);
  urls.push(`https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${hit.slug}.svg`);
  urls.push(`https://cdn.jsdelivr.net/npm/simple-icons@16.8.0/icons/${hit.slug}.svg`);
  for (const url of urls) {
    try {
      const { buf } = await fetchBuf(url, 9000, 1);
      const text = buf.toString("utf8").slice(0, 200);
      if (!/<svg/i.test(text)) continue;
      return { url, buf: recolorSimpleSvg(buf, hit.hex), title: hit.title };
    } catch {
      /* next */
    }
  }
  return null;
}
async function trySimpleIconExact(name) {
  const idx = await loadSimpleIcons();
  const n = siNorm(name);
  if (!n) return null;
  const slug = siSlug(n);
  const hit = idx.byKey.get(slug);
  if (!hit) return null;
  return fetchSimpleIconHit(hit);
}
async function trySimpleIcon(name, officialUrl) {
  const idx = await loadSimpleIcons();
  const n = siNorm(name);
  if (!n) return null;
  const tries = [];
  tries.push(siSlug(n));
  // 首词仅在恰好与品牌标题同 slug 时匹配（idx.byKey 精确键查找已保证）；不做松散任意单词 token 匹配
  if (n.split(" ")[0].length >= 4) tries.push(siSlug(n.split(" ")[0]));
  try {
    const host = new URL(officialUrl || "").hostname.replace(/^www\./, "");
    const dom = host.split(".")[0];
    // 通用社区/跳转域名（如 discord.gg / passport.weibo.com）不代表被收录软件品牌，禁止据此推导 Simple Icons
    const GENERIC = new Set([
      "discord",
      "discordapp",
      "discordapp",
      "youtube",
      "youtu",
      "github",
      "bilibili",
      "twitter",
      "weibo",
      "passport",
      "reddit",
      "telegram",
      "facebook",
      "instagram",
      "zhihu",
      "csdn",
      "weixin",
      "qq",
    ]);
    if (dom && dom.length >= 3 && !GENERIC.has(dom)) tries.push(siSlug(dom));
  } catch {
    /* ignore */
  }
  let hit = null;
  for (const t of tries) {
    if (t && idx.byKey.has(t)) {
      hit = idx.byKey.get(t);
      break;
    }
  }
  if (!hit) {
    let best = null;
    for (const e of idx.entries) {
      const tt = siNorm(e.title);
      if (tt.length < 4) continue;
      const esc = tt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (n === tt || new RegExp(`(^| )${esc}( |$)`).test(n)) {
        if (!best || tt.length > best.len) best = { e, len: tt.length };
      }
    }
    if (best)
      hit = { title: best.e.title, slug: siSlug(best.e.title), hex: best.e.hex || "000000" };
  }
  if (!hit) return null;
  return fetchSimpleIconHit(hit);
}

/* ---------------- GitHub ---------------- */
function githubRepo(url) {
  try {
    const u = new URL(url);
    if (!/(^|\.)github\.com$/i.test(u.hostname)) return null;
    const seg = u.pathname.split("/").filter(Boolean);
    if (seg.length < 2) return null;
    const bad = new Set([
      "sponsors",
      "topics",
      "marketplace",
      "features",
      "orgs",
      "login",
      "signup",
      "pricing",
      "collections",
      "trending",
      "about",
      "settings",
      "notifications",
      "explore",
    ]);
    if (bad.has(seg[0].toLowerCase())) return null;
    return { owner: seg[0], repo: seg[1].replace(/\.git$/, "") };
  } catch {
    return null;
  }
}
async function tryGithub(owner, repo) {
  // 1) owner 头像（真实官方头像；GitHub 主机不可直连，走 avatars.githubusercontent.com）
  const avatarUrl = `https://avatars.githubusercontent.com/${encodeURIComponent(owner)}?s=256`;
  try {
    const { buf } = await fetchBuf(avatarUrl, 8000, 1);
    const r = await toIconWebp(buf);
    if (!r.small) return { url: avatarUrl, ...r, via: "github-avatar" };
  } catch {
    /* next */
  }
  // 2) README 首图（raw.githubusercontent / jsDelivr 镜像）
  for (const branch of ["main", "master"]) {
    for (const base of [
      `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`,
      `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/README.md`,
    ]) {
      try {
        const { buf } = await fetchBuf(base, 6000, 0);
        const md = buf.toString("utf8").slice(0, 20000);
        const m = /<img[^>]+src=["']([^"']+)["']/i.exec(md) || /!\[[^\]]*\]\(([^)\s]+)/.exec(md);
        if (!m) continue;
        let src = m[1];
        if (src.startsWith("//")) src = "https:" + src;
        let abs;
        if (/^https?:/i.test(src)) abs = src;
        else
          abs = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${src.replace(/^\.?\//, "")}`;
        // GitHub 文件必须走 raw 或 jsDelivr，不直连 github.com
        if (/^https?:\/\/(www\.)?github\.com\//i.test(abs)) {
          abs = abs
            .replace(/^https?:\/\/(www\.)?github\.com\//i, "https://raw.githubusercontent.com/")
            .replace("/blob/", "/");
        }
        const got = await fetchBuf(abs, 7000, 0);
        const r = await toIconWebp(got.buf);
        if (!r.small) return { url: abs, ...r, via: "github-readme" };
      } catch {
        /* next */
      }
    }
  }
  return null;
}

/* ---------------- 本地官方 Logo ---------------- */
function loadLocalMedia() {
  const src = fs.readFileSync(path.join(ROOT, "lib/product-media.ts"), "utf8");
  const lines = src.split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const mp = /pattern:\s*\/(.+?)\/i,/.exec(lines[i]);
    if (!mp) continue;
    const ml = /logo:\s*"([^"]+)"/.exec(lines[i + 1] || "");
    if (ml) out.push({ pattern: new RegExp(mp[1], "i"), logo: ml[1] });
  }
  return out;
}
async function tryLocalMedia(name, table) {
  const hit = table.find((e) => e.pattern.test(name));
  if (!hit) return null;
  const file = path.join(ROOT, "public", hit.logo.replace(/^\//, ""));
  if (!fs.existsSync(file)) return null;
  try {
    const buf = fs.readFileSync(file);
    const r = await toIconWebp(buf);
    return { url: "local:" + hit.logo, ...r, via: "local-media" };
  } catch {
    return null;
  }
}

/* ---------------- 兜底：单字母圆角玻璃底 ---------------- */
async function initialsIcon(name) {
  const raw = name.replace(/[\s\-_/\\]+/g, " ").trim();
  const letter = (raw.match(/[A-Za-z0-9\u4e00-\u9fa5]/) || ["R"])[0].toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbf7ef" stop-opacity="0.96"/>
      <stop offset="1" stop-color="#e9e2d4" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="tx" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b303a"/>
      <stop offset="1" stop-color="#14161a"/>
    </linearGradient>
  </defs>
  <rect x="14" y="14" width="228" height="228" rx="54" fill="url(#bg)" stroke="#ffffff" stroke-opacity="0.9" stroke-width="3"/>
  <rect x="22" y="22" width="212" height="212" rx="46" fill="none" stroke="#c8bda8" stroke-opacity="0.5" stroke-width="1.5"/>
  <text x="128" y="134" text-anchor="middle" dominant-baseline="middle" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="118" fill="url(#tx)">${letter.replace(/[<>&]/g, "")}</text>
</svg>`;
  const out = await sharp(Buffer.from(svg), { density: 96 })
    .resize(SIZE, SIZE)
    .webp({ quality: 90, alphaQuality: 95 })
    .toBuffer();
  return { out, srcW: 256, srcH: 256, small: false, source: "initials-fallback" };
}

async function resolveIcon(row, localTable) {
  const tries = [];
  const name = row.name || "";
  const official = row.officialUrl || "";
  const gh = githubRepo(official);

  // ① iconUrl
  if (row.iconUrl) {
    try {
      const got = await fetchBuf(row.iconUrl, 7000, 1);
      const r = await toIconWebp(got.buf, { isSvgHint: /svg/.test(got.contentType) });
      if (!r.small) return { source: "icon-url", url: row.iconUrl, ...r };
      tries.push("iconUrl(small)");
    } catch {
      tries.push("iconUrl(fail)");
    }
  }

  // v4.3 防复发：B 站视频页 HTML 里的 icon 指向视频封面/站点小 favicon，不作为软件图标来源
  const isBiliHost = /bilibili\.com|b23\.tv|hdslb\.com/i.test(official);

  // ② 官网首页 HTML（github.com 页面不取，GitHub 走 ③）
  if (official && !gh && !isBiliHost) {
    try {
      const got = await fetchBuf(official, 6500, 2);
      const ct = got.contentType.toLowerCase();
      if (ct.includes("html") || ct.includes("text") || got.buf.length > 400) {
        const html = got.buf.toString("utf8");
        const cands = parseIconCandidates(html, got.url || official);
        let used = 0;
        const smallCands = [];
        const tryCand = async (c) => {
          try {
            const raw = c.url.startsWith("data:")
              ? dataUriToBuf(c.url)
              : (await fetchBuf(c.url, 6500, 1)).buf;
            if (!raw) return null;
            const r = await toIconWebp(raw, {
              isSvgHint: /svg/.test(c.url) || c.kind === "icon-svg",
            });
            if (r.small) {
              tries.push(`${c.kind}(small ${r.srcW}x${r.srcH})`);
              smallCands.push({
                source: "site-" + c.kind + "-small",
                url: c.url.slice(0, 300),
                ...r,
              });
              return null;
            }
            return { source: "site-" + c.kind, url: c.url.slice(0, 300), ...r };
          } catch {
            tries.push(`${c.kind}(fail)`);
            return null;
          }
        };
        for (const c of cands) {
          if (c.kind === "og-image" || bilibiliIconUrl(c.url)) continue;
          if (used >= 5) break;
          used += 1;
          const hitc = await tryCand(c);
          if (hitc) return hitc;
        }
        // 根 favicon.ico 优先于 og:image 社交大图
        try {
          const u = new URL("/favicon.ico", official).toString();
          const got = await fetchBuf(u, 6000, 0);
          const r = await toIconWebp(got.buf);
          if (!r.small) return { source: "site-favicon.ico", url: u, ...r };
          tries.push("favicon.ico(small)");
        } catch {
          tries.push("favicon.ico(fail)");
        }
        // 无高清图标时：仅接受官网声明的真实图标（>=24px），不再回退 og:image 社交大图
        let bestSmall = null;
        for (const sc of smallCands) {
          if (bilibiliIconUrl(sc.url)) continue;
          if (!bestSmall || Math.min(sc.srcW, sc.srcH) > Math.min(bestSmall.srcW, bestSmall.srcH))
            bestSmall = sc;
        }
        if (bestSmall && Math.min(bestSmall.srcW, bestSmall.srcH) >= 24) return bestSmall;
      }
    } catch {
      tries.push("site(fail)");
    }
  }

  // ③ GitHub：名称与 Simple Icons 标题完全一致时优先取标准品牌图形（如 uBlock Origin），否则取 owner 头像 / README 首图
  if (gh) {
    try {
      const exact = await trySimpleIconExact(name);
      if (exact) {
        const r = await toIconWebp(exact.buf, { isSvgHint: true });
        return { source: "simple-icons-exact", url: exact.url, title: exact.title, ...r };
      }
    } catch {
      tries.push("si-exact(err)");
    }
    const g = await tryGithub(gh.owner, gh.repo);
    if (g) return { source: "github-" + g.via.replace("github-", ""), url: g.url, ...g };
    tries.push("github(fail)");
  }

  // ④ Simple Icons
  try {
    const si = await trySimpleIcon(name, official);
    if (si) {
      const r = await toIconWebp(si.buf, { isSvgHint: true });
      return { source: "simple-icons", url: si.url, title: si.title, ...r };
    }
    tries.push("simple-icons(miss)");
  } catch {
    tries.push("simple-icons(err)");
  } // 官方品牌已知 Simple Icons 下架时，采用其官方 GitHub 组织/作者头像兜底（来源如实记录）
  const SI_DELISTED_GH_AVATAR = {
    "yt-dlp": "https://github.com/yt-dlp.png?size=256",
    "free-programming-books-zh_CN": "https://github.com/justjavac.png?size=256",
  };
  if (SI_DELISTED_GH_AVATAR[name]) {
    const u = SI_DELISTED_GH_AVATAR[name];
    try {
      const got = await fetchBuf(u, 9000, 2, "https://github.com/");
      const r = await toIconWebp(got.buf, { minDim: 64 });
      if (!r.small) return { source: "github-owner-avatar", url: u, ...r };
    } catch {
      /* fall through */
    }
  }

  // ⑤ 本地官方 Logo
  const lm = await tryLocalMedia(name, localTable);
  if (lm) return { source: "local-media", url: lm.url, ...lm };

  // ⑥ 兜底
  const ini = await initialsIcon(name);
  return { source: "initials-fallback", url: "", ...ini, tries };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const prisma = new PrismaClient();
  const localTable = loadLocalMedia();
  let rows;
  try {
    rows = await prisma.resource.findMany({
      where: { status: "approved" },
      select: { id: true, name: true, officialUrl: true, iconUrl: true },
      orderBy: { id: "asc" },
    });
  } finally {
    await prisma.$disconnect();
  }
  let list = rows;
  if (ONLY) {
    const k = ONLY.toLowerCase();
    list = list.filter((r) => r.name.toLowerCase().includes(k) || r.id.includes(k));
  }
  if (RESIMPLE) {
    const mf = fs.existsSync(path.join(OUT, "icon-manifest.json"))
      ? JSON.parse(fs.readFileSync(path.join(OUT, "icon-manifest.json"), "utf8"))
      : { items: [] };
    const ids = new Set(
      (mf.items || []).filter((x) => String(x.source).startsWith("simple-icons")).map((x) => x.id),
    );
    list = list.filter((r) => ids.has(r.id));
  }
  if (LIMIT) list = list.slice(0, LIMIT);

  // 读旧 manifest 复用（非 --force 时保留已完成条目）
  const manifestFile = path.join(OUT, "icon-manifest.json");
  const oldItems = new Map();
  if (fs.existsSync(manifestFile)) {
    try {
      const old = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
      for (const it of old.items || []) oldItems.set(it.id, it);
    } catch {
      /* ignore */
    }
  }

  const items = new Map(oldItems);
  const todo = [];
  for (const r of list) {
    const file = path.join(OUT, `${r.id}.webp`);
    const prev = oldItems.get(r.id);
    // 旧版 128px 或 monogram 产物在 --force 时重下；非 --force 时只要文件存在且是旧 manifest 里 real 的才跳过
    if (!FORCE && fs.existsSync(file) && prev && prev.source && prev.source !== "initials-fallback")
      continue;
    if (!FORCE && !fs.existsSync(manifestFile) && fs.existsSync(file) && !FORCE) {
      // 无 manifest 的旧缓存（旧脚本 128px/假徽章）一律重下
    }
    todo.push(r);
  }
  console.log(`total=${rows.length} selected=${list.length} todo=${todo.length} force=${FORCE}`);
  const bySource = {};
  let done = 0;
  let cursor = 0;
  const started = Date.now();
  async function worker() {
    for (;;) {
      const i = cursor;
      cursor += 1;
      if (i >= todo.length) return;
      const r = todo[i];
      let res;
      try {
        res = await resolveIcon(r, localTable);
      } catch (e) {
        try {
          res = await initialsIcon(r.name || "");
          res.source = "initials-fallback";
          res.tries = ["exception:" + String(e).slice(0, 80)];
        } catch (e2) {
          console.error("fatal for", r.id, e2);
          continue;
        }
      }
      const file = path.join(OUT, `${r.id}.webp`);
      fs.writeFileSync(file, res.out);
      const item = {
        id: r.id,
        name: r.name,
        source: res.source,
        url: res.url || "",
        bytes: res.out.length,
        srcW: res.srcW || 0,
        srcH: res.srcH || 0,
        ok: res.source !== "initials-fallback",
        tries: res.tries || undefined,
      };
      items.set(r.id, item);
      bySource[res.source] = (bySource[res.source] || 0) + 1;
      done += 1;
      if (done % 25 === 0 || done === todo.length) {
        console.log(
          `[${done}/${todo.length}] ${Math.round((Date.now() - started) / 1000)}s last=${r.name} -> ${res.source}`,
        );
      }
    }
  }
  await Promise.all(Array.from({ length: 16 }, () => worker()));

  // 汇总（按全部 approved 重新计算）
  const all = rows.map((r) => {
    const it = items.get(r.id);
    return it || { id: r.id, name: r.name, source: "missing", ok: false, url: "", bytes: 0 };
  });
  const counts = {};
  for (const it of all) counts[it.source] = (counts[it.source] || 0) + 1;
  const realCount = all.filter((x) => x.ok).length;
  const manifest = {
    generatedAt: new Date().toISOString(),
    note: "真实图标（非 initials-fallback）百分比 = realCount / total；source 字段逐条如实记录来源，tries 为失败尝试。",
    total: rows.length,
    realCount,
    fallbackCount: rows.length - realCount,
    realPct: Number(((realCount / Math.max(1, rows.length)) * 100).toFixed(2)),
    bySource: counts,
    items: all.sort((a, b) => String(a.id).localeCompare(String(b.id))),
  };
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  console.log(
    "DONE",
    JSON.stringify({
      total: manifest.total,
      realCount,
      fallbackCount: manifest.fallbackCount,
      realPct: manifest.realPct,
    }),
  );
  console.log("bySource", JSON.stringify(counts));
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = {
  fetchBuf,
  toIconWebp,
  parseIconCandidates,
  trySimpleIconExact,
  trySimpleIcon,
  githubRepo,
  tryGithub,
  initialsIcon,
  loadLocalMedia,
  bilibiliIconUrl,
};
