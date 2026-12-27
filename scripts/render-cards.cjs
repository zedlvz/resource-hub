/* 离线重渲染 24 张 2048×1536 高清矢量卡面（真 3D 矢量重绘，非插值放大），并用 sharp 编码为 150～450KB webp */
const http = require("http");
const fs = require("fs");
const path = require("path");
const sharp = require(
  path.join("C:/Users/LVZ/WorkBuddy/2026-12-24-17-45-27", "node_modules/sharp"),
);
const PW =
  "C:/Users/LVZ/AppData/Local/Doubao/User Data/sandbox_runtime/.cache/node/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright";
const { chromium } = require(PW);

const PROJECT = "C:/Users/LVZ/WorkBuddy/2026-12-24-17-45-27";
const ROOT = path.join(PROJECT, "scripts/card-render");
const OUT = path.join(PROJECT, "public/card-art");
const MANIFEST = path.join(OUT, "card-art-manifest.json");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".hdr": "application/octet-stream",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  try {
    const url = decodeURIComponent(req.url.split("?")[0]);
    let file;
    if (url === "/" || url === "/index.html") file = path.join(ROOT, "index.html");
    else if (url.startsWith("/three/"))
      file = path.join(PROJECT, "node_modules/three", url.slice("/three/".length));
    else if (url.startsWith("/matcaps/"))
      file = path.join(PROJECT, "public/matcaps", url.slice("/matcaps/".length));
    else if (url.startsWith("/env/"))
      file = path.join(PROJECT, "public/env", url.slice("/env/".length));
    else {
      res.writeHead(404);
      res.end();
      return;
    }
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      res.end("missing " + url);
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
  }
});

async function encodeTarget(pngBuf) {
  // 以 sharp 编码 2048×1536 webp，按质量阶梯逼近 150～450KB 区间（优先中间值）
  let best = null;
  for (const q of [90, 92, 94, 88, 86, 84, 96, 80, 76, 98, 72]) {
    const out = await sharp(pngBuf)
      .webp({ quality: q, effort: 6, smartSubsample: true })
      .toBuffer();
    if (out.length >= 150 * 1024 && out.length <= 450 * 1024) return { out, quality: q };
    if (
      !best ||
      (out.length < 150 * 1024 && out.length > best.out.length) ||
      (best.out.length > 450 * 1024 && out.length < best.out.length && out.length > 150 * 1024)
    ) {
      best = { out, quality: q };
    }
  }
  return best;
}

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const browser = await chromium.launch({
    channel: "msedge",
    headless: false,
    args: [
      "--ignore-gpu-blocklist",
      "--enable-gpu-rasterization",
      "--use-angle=d3d11",
      "--window-position=0,0",
      "--window-size=1080,860",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1040, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 300));
  });
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const gpu = await page.evaluate(() => window.__gpu);
  console.log("GPU:", gpu);
  fs.mkdirSync(OUT, { recursive: true });
  const t0 = Date.now();
  const items = [];
  for (let i = 0; i < 24; i += 1) {
    const dataUrl = await page.evaluate((idx) => window.__renderCard(idx), i);
    const png = Buffer.from(dataUrl.split(",")[1], "base64");
    const meta = await sharp(png).metadata();
    const enc = await encodeTarget(png);
    const name = `card-${String(i + 1).padStart(2, "0")}.webp`;
    fs.writeFileSync(path.join(OUT, name), enc.out);
    items.push({
      file: name,
      width: meta.width,
      height: meta.height,
      pngBytes: png.length,
      webpBytes: enc.out.length,
      quality: enc.quality,
    });
    console.log(
      name,
      `${meta.width}x${meta.height}`,
      `png=${png.length}`,
      `webp=${enc.out.length}`,
      `q=${enc.quality}`,
    );
  }
  fs.writeFileSync(
    MANIFEST,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        gpu,
        method: "three.js 矢量重渲染 2048x1536 PNG → sharp webp 自适应质量 150-450KB",
        items,
      },
      null,
      2,
    ),
  );
  console.log("rendered 24 cards in", Date.now() - t0, "ms; errors:", errors.slice(0, 5));
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
