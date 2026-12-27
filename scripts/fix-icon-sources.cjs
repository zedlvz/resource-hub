/* v4.3 定点修复坏图标缓存（不触碰其它健康图标）：
 * 目标：① B 站封面/站点 favicon 缓存（url 含 hdslb.com 或 bilibili.com）6 条；
 *       ② source === "site-og-image" 的社交横幅缓存 21 条。
 * 顺序：1) 标题提取品牌 → 库内同名非教程真图标复制（source="matched-tool-icon"）；
 *       2) 品牌官网方形 apple-touch-icon / icon（≥128px 或 SVG，禁 B 站/og）或 Simple Icons 精确 SVG 或官方 GitHub 方形头像；
 *       3) 实在无品牌才画简洁单色玻璃首字母标（source="initials-fallback"）。
 * 用法：node scripts/fix-icon-sources.cjs
 */
const fs = require("fs");
const path = require("path");
const ROOT = "C:/Users/LVZ/WorkBuddy/2026-12-24-17-45-27";
const sharp = require(path.join(ROOT, "node_modules/sharp"));
const { PrismaClient } = require(path.join(ROOT, "node_modules/@prisma/client"));
const F = require("./fetch-icons.cjs");

const OUT = path.join(ROOT, "public/icons-cache");
const MANIFEST = path.join(OUT, "icon-manifest.json");

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[（(].*?[)）]/g, " ")
    .replace(/[^a-z0-9+#.\u4e00-\u9fa5]/g, "");

// 标题 → 有序品牌候选词（严格指向教程主题软件，不做泛化联想）
const TUTORIAL_BRANDS = [
  { test: /codex\s*cli/i, brands: ["OpenAI Codex CLI", "Codex CLI", "Codex"] },
  { test: /llama\.cpp/i, brands: ["llama.cpp", "llamacpp"] },
  { test: /cherry\s*studio/i, brands: ["Cherry Studio"] },
  { test: /hermes\s*agent/i, brands: ["hermes-agent", "Hermes Agent"] },
];

function brandCandidates(row) {
  const isTut = row.category?.slug === "tutorials";
  if (isTut) {
    for (const rule of TUTORIAL_BRANDS) {
      if (rule.test.test(row.name)) return rule.brands;
    }
    return [];
  }
  const clean = row.name.replace(/[（(].*?[)）]/g, "").trim();
  const list = [clean];
  if (/^lucide/i.test(clean)) list.push("Lucide");
  return list;
}

const BRAND_SITE_FALLBACK = {
  "llama.cpp": "https://github.com/ggml-org/llama.cpp",
};

async function isSquareEnough(buf, minDim = 128) {
  try {
    const m = await sharp(buf).metadata();
    return m.width >= minDim && m.height >= minDim;
  } catch {
    return false;
  }
}

async function tryOfficialSquare(official, brand) {
  const tries = [];
  const candidates = [];
  const effectiveOfficial =
    official && !F.bilibiliIconUrl(official) ? official : BRAND_SITE_FALLBACK[brand[0]] || "";
  if (effectiveOfficial) {
    try {
      const got = await F.fetchBuf(effectiveOfficial, 6500, 1);
      const html = got.buf.toString("utf8");
      for (const c of F.parseIconCandidates(html, got.url || effectiveOfficial)) {
        if (c.kind === "og-image" || F.bilibiliIconUrl(c.url)) continue;
        candidates.push({ ...c, source: "site-" + c.kind });
      }
    } catch (e) {
      tries.push("official-html:" + String(e.message || e).slice(0, 40));
    }
    // 常见静态约定路径兜底（仅方形 icon/apple-touch-icon，绝不取 og）
    for (const p of ["/apple-touch-icon.png", "/icon.svg", "/logo.svg"]) {
      try {
        const u = new URL(p, effectiveOfficial).toString();
        candidates.push({
          url: u,
          kind: p.endsWith("svg") ? "icon-svg" : "apple-touch-icon",
          source: "site-convention",
        });
      } catch {}
    }
  }
  // GitHub 官方 owner 256px 方形头像（真实项目/组织图形）
  const gh = F.githubRepo(effectiveOfficial);
  if (gh) {
    candidates.push({
      url: `https://avatars.githubusercontent.com/${encodeURIComponent(gh.owner)}?s=256`,
      kind: "github-avatar",
      source: "github-avatar",
    });
  }

  for (const c of candidates.slice(0, 8)) {
    try {
      const raw = c.url.startsWith("data:")
        ? Buffer.from(c.url.split(",")[1], "base64")
        : (await F.fetchBuf(c.url, 6000, 0)).buf;
      const isSvg =
        c.kind === "icon-svg" ||
        /\.svg(\?|$)/i.test(c.url) ||
        /<svg[\s>]/i.test(raw.slice(0, 300).toString("utf8"));
      const metaRaw = await sharp(raw, { density: isSvg ? 240 : 72, failOn: "none" }).metadata();
      const rw = metaRaw.width || 0;
      const rh = metaRaw.pageHeight || metaRaw.height || 1;
      if (c.kind !== "github-avatar" && (rw / rh < 0.82 || rw / rh > 1.22)) {
        tries.push(`${c.kind}-not-square(${rw}x${rh})`);
        continue;
      }
      if (!isSvg && !(await isSquareEnough(raw, 128))) {
        tries.push(`${c.kind}<128`);
        continue;
      }
      const r = await F.toIconWebp(raw, { isSvgHint: isSvg, minDim: 128 });
      if (r.small && !isSvg) {
        tries.push(`${c.kind}-small`);
        continue;
      }
      return { source: c.source, url: c.url.slice(0, 300), ...r, tries };
    } catch {
      tries.push(`${c.kind}-fail`);
    }
  }

  // Simple Icons 精确 SVG
  for (const b of brand) {
    try {
      const hit = (await F.trySimpleIconExact(b)) || (await F.trySimpleIcon(b, official));
      if (hit) {
        const r = await F.toIconWebp(hit.buf, { isSvgHint: true });
        return { source: "simple-icons-exact", url: hit.url, ...r, tries };
      }
    } catch {}
  }
  return null;
}

function prevPrevSource(oldById, id) {
  return oldById.get(id)?.prevSource || "";
}
function prevPrevUrl(oldById, id) {
  return oldById.get(id)?.prevUrl || "";
}

async function main() {
  const prisma = new PrismaClient();
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const oldById = new Map(manifest.items.map((x) => [x.id, x]));
  const rows = await prisma.resource.findMany({
    where: { status: "approved" },
    select: { id: true, name: true, officialUrl: true, category: { select: { slug: true } } },
  });
  await prisma.$disconnect();

  const badTargets = rows.filter((r) => {
    const m = oldById.get(r.id);
    if (!m) return false;
    if (m.prevSource) return m.prevSource === "site-og-image" || F.bilibiliIconUrl(m.prevUrl || "");
    return m.source === "site-og-image" || F.bilibiliIconUrl(m.url);
  });
  console.log("targets:", badTargets.length);

  // 库内健康非教程图标池（排除 og/封面/首字母兜底）
  const nonTutPool = rows
    .filter((r) => r.category?.slug !== "tutorials")
    .map((r) => ({ ...r, m: oldById.get(r.id) }))
    .filter(
      (r) =>
        r.m &&
        r.m.ok &&
        r.m.source !== "initials-fallback" &&
        r.m.source !== "site-og-image" &&
        !F.bilibiliIconUrl(r.m.url) &&
        (r.m.srcW >= 128 || /svg/.test(r.m.source)),
    )
    .map((r) => ({ ...r, n: norm(r.name) }));

  // 仅限教程条目按品牌词精确复用库内同名非教程图标，避免把无关应用图标配给别的资源
  const findLibraryMatch = (row, brands) => {
    if (row.category?.slug !== "tutorials") return null;
    for (const b of brands) {
      const nb = norm(b);
      if (nb.length < 4) continue;
      const exact = nonTutPool.find((p) => p.n === nb);
      if (exact) return exact;
    }
    return null;
  };

  const report = [];
  for (const row of badTargets) {
    const prevOrig = (() => {
      const orig = manifest.items.find((x) => x.id === row.id);
      return {
        source: prevPrevSource(oldById, row.id) || orig.source,
        url: prevPrevUrl(oldById, row.id) || orig.url || "",
        srcW: orig.srcW,
        srcH: orig.srcH,
      };
    })();
    const brands = brandCandidates(row);
    const steps = [];
    let res = null;

    // 1) 库内同名非教程缓存复制（仅教程）
    const lib = findLibraryMatch(row, brands);
    if (lib) {
      const file = path.join(OUT, `${lib.id}.webp`);
      if (fs.existsSync(file)) {
        const buf = fs.readFileSync(file);
        const meta = await sharp(buf).metadata();
        res = {
          source: "matched-tool-icon",
          url: `internal:/icons-cache/${lib.id}.webp`,
          out: buf,
          srcW: meta.width || 256,
          srcH: meta.height || 256,
          matchedName: lib.name,
          matchedId: lib.id,
        };
        steps.push(`library-match:${lib.name}`);
      }
    }

    // 2) 官网方形图标 / SI
    if (!res) {
      const got = await tryOfficialSquare(row.officialUrl, brands);
      if (got) {
        res = got;
        steps.push(`official-or-si:${got.source}`);
      } else {
        steps.push("official-or-si:miss");
      }
    }

    // 3) 干净单色首字母
    if (!res) {
      const ini = await F.initialsIcon(brands[0] || row.name);
      res = { ...ini, source: "initials-fallback", url: "" };
      steps.push("initials-fallback");
    }

    fs.writeFileSync(path.join(OUT, `${row.id}.webp`), res.out);
    const prevSource = prevOrig.source;
    const prevUrl = prevOrig.url;
    const nextItem = {
      id: row.id,
      name: row.name,
      source: res.source,
      url: res.url || "",
      bytes: res.out.length,
      srcW: res.srcW || 256,
      srcH: res.srcH || 256,
      ok: res.source !== "initials-fallback",
      ...(res.matchedId ? { matchedTool: res.matchedName, matchedId: res.matchedId } : {}),
      prevSource,
      prevUrl,
    };
    oldById.set(row.id, nextItem);
    report.push({
      id: row.id,
      name: row.name,
      prev: { source: prevSource, url: prevUrl, srcW: prevOrig.srcW, srcH: prevOrig.srcH },
      next: {
        source: nextItem.source,
        url: nextItem.url,
        srcW: nextItem.srcW,
        srcH: nextItem.srcH,
      },
      steps,
    });
    console.log(
      `${row.id.slice(-6)} ${row.name.slice(0, 28)} -> ${nextItem.source} (${nextItem.srcW}x${nextItem.srcH})`,
    );
  }

  const all = rows.map(
    (r) =>
      oldById.get(r.id) || {
        id: r.id,
        name: r.name,
        source: "missing",
        ok: false,
        url: "",
        bytes: 0,
      },
  );
  const counts = {};
  for (const it of all) counts[it.source] = (counts[it.source] || 0) + 1;
  const realCount = all.filter((x) => x.ok).length;
  const nextManifest = {
    ...manifest,
    generatedAt: new Date().toISOString(),
    realCount,
    fallbackCount: all.length - realCount,
    realPct: Number(((realCount / Math.max(1, all.length)) * 100).toFixed(2)),
    bySource: counts,
    items: all.sort((a, b) => String(a.id).localeCompare(String(b.id))),
  };
  fs.writeFileSync(MANIFEST, JSON.stringify(nextManifest, null, 2));
  const wip = path.join(ROOT, ".cache");
  fs.mkdirSync(wip, { recursive: true });
  fs.writeFileSync(path.join(wip, "icon-fix-report.json"), JSON.stringify(report, null, 2));
  console.log("summary", JSON.stringify({ bySource: counts, realCount, total: all.length }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
