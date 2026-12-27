import { isSafeUrl, normalizeUrl } from "./validation";
import { isBannedResourceText, sanitizePlainText } from "./submit-autofill";

const UA = "ResourceHub-Submit-Autofill/1.0";
const MAX_HTML_BYTES = 200 * 1024;
const GITHUB_PART_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export interface GithubRepoInfo {
  name: string;
  htmlUrl: string;
  homepage: string | null;
  description: string | null;
  topics: string[];
  license: string | null;
  version: string | null;
  stars: number;
  archived: boolean;
}

export interface WebsiteMeta {
  url: string;
  title: string | null;
  description: string | null;
  githubUrl: string | null;
}

export function parseGithubRepoUrl(raw: string): { owner: string; repo: string } | null {
  if (!isSafeUrl(raw)) return null;
  try {
    const u = new URL(raw);
    if (u.hostname.toLowerCase() !== "github.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/, "");
    if (!GITHUB_PART_RE.test(owner) || !GITHUB_PART_RE.test(repo)) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": UA,
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

const githubJsonCache = new Map<string, { at: number; data: Record<string, unknown> }>();
const GITHUB_CACHE_TTL_MS = 20 * 60 * 1000;
let githubRateLimitedUntil = 0;

export function isGithubRateLimitedRecently(): boolean {
  return Date.now() < githubRateLimitedUntil;
}

async function fetchGithubJson(
  url: string,
  timeoutMs = 2500,
): Promise<Record<string, unknown> | null> {
  const hit = githubJsonCache.get(url);
  if (hit && Date.now() - hit.at < GITHUB_CACHE_TTL_MS) return hit.data;
  try {
    const res = await fetch(url, {
      headers: githubHeaders(),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (res.status === 403 || res.status === 429) githubRateLimitedUntil = Date.now() + 60_000;
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const obj = data as Record<string, unknown>;
      if (githubJsonCache.size > 500) githubJsonCache.clear();
      githubJsonCache.set(url, { at: Date.now(), data: obj });
      return obj;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchGithubRepo(
  owner: string,
  repo: string,
  timeoutMs = 2500,
): Promise<GithubRepoInfo | null> {
  if (!GITHUB_PART_RE.test(owner) || !GITHUB_PART_RE.test(repo)) return null;
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [detail, release] = await Promise.all([
    fetchGithubJson(base, timeoutMs),
    fetchGithubJson(`${base}/releases/latest`, timeoutMs),
  ]);
  if (!detail || typeof detail.html_url !== "string") return null;

  const fullName = typeof detail.full_name === "string" ? detail.full_name : `${owner}/${repo}`;
  const descRaw = typeof detail.description === "string" ? detail.description : "";
  const topicsRaw = Array.isArray(detail.topics)
    ? detail.topics.filter((t): t is string => typeof t === "string")
    : [];
  const blob = `${fullName} ${descRaw} ${topicsRaw.join(" ")}`;
  if (isBannedResourceText(blob)) return null;

  const homepageRaw = typeof detail.homepage === "string" ? detail.homepage.trim() : "";
  const homepage = homepageRaw && isSafeUrl(homepageRaw) ? normalizeUrl(homepageRaw) : null;
  const licenseObj = detail.license as { spdx_id?: unknown } | null | undefined;
  const spdx = licenseObj && typeof licenseObj.spdx_id === "string" ? licenseObj.spdx_id : null;
  const tagRaw = release && typeof release.tag_name === "string" ? release.tag_name : null;

  return {
    name: repo,
    htmlUrl: normalizeUrl(detail.html_url) ?? `https://github.com/${owner}/${repo}`,
    homepage,
    description: descRaw ? sanitizePlainText(descRaw, 300) : null,
    topics: topicsRaw.map((t) => sanitizePlainText(t, 40)).filter(Boolean),
    license: spdx && spdx !== "NOASSERTION" ? sanitizePlainText(spdx, 40) : null,
    version: tagRaw ? sanitizePlainText(tagRaw.replace(/^refs\/tags\//, ""), 40) : null,
    stars: typeof detail.stargazers_count === "number" ? detail.stargazers_count : 0,
    archived: detail.archived === true,
  };
}

function normName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
}

export async function searchBestGithubRepo(query: string): Promise<GithubRepoInfo | null> {
  const clean = sanitizePlainText(query, 60);
  const target = normName(clean);
  if (!target || isBannedResourceText(clean)) return null;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(`${clean} in:name`)}&sort=stars&order=desc&per_page=8`;
  const data = await fetchGithubJson(url);
  if (!data || !Array.isArray(data.items)) return null;

  // 仅接受仓库名与目标规范化后完全一致的候选，避免 xiaoyao 误配到 xiaoyaosearch 这类同前缀项目
  const candidates = data.items
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
    .filter((it) => it.archived !== true && it.fork !== true)
    .map((it) => {
      const fullName = typeof it.full_name === "string" ? it.full_name : "";
      const repoName = typeof it.name === "string" ? it.name : "";
      const desc = typeof it.description === "string" ? it.description : "";
      const stars = typeof it.stargazers_count === "number" ? it.stargazers_count : 0;
      const exact = normName(repoName) === target;
      const score = exact && !isBannedResourceText(`${repoName} ${desc}`) ? stars : -1;
      return { fullName, score };
    })
    .filter((c) => c.fullName.includes("/") && c.score >= 0)
    .sort((a, b) => b.score - a.score);

  const best = candidates[0];
  if (!best) return null;
  const [owner, repo] = best.fullName.split("/");
  return fetchGithubRepo(owner, repo);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : "";
    });
}

function attrValue(tag: string, attr: string): string | null {
  const m =
    tag.match(new RegExp(`${attr}\\s*=\\s*"([^"]*)"`, "i")) ||
    tag.match(new RegExp(`${attr}\\s*=\\s*'([^']*)'`, "i"));
  return m ? decodeEntities(m[1]) : null;
}

function findMetaContent(html: string, keys: string[]): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const name = (attrValue(tag, "name") || attrValue(tag, "property") || "").toLowerCase();
    if (keys.includes(name)) {
      const content = attrValue(tag, "content");
      if (content && content.trim()) return content.trim();
    }
  }
  return null;
}

function extractGithubLinkFromHtml(html: string): string | null {
  const matches = html.match(/https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/gi) ?? [];
  const skipOwners = new Set([
    "features",
    "topics",
    "about",
    "pricing",
    "login",
    "signup",
    "explore",
  ]);
  for (const m of matches) {
    const parsed = parseGithubRepoUrl(m);
    if (parsed && !skipOwners.has(parsed.owner.toLowerCase())) {
      return `https://github.com/${parsed.owner}/${parsed.repo}`;
    }
  }
  return null;
}

/** 仅读取公开网页的 title/meta 标签，手动逐跳校验重定向 URL，最多读取 200KB HTML；整体耗时受 timeoutMs 硬上限约束。 */
export async function fetchWebsiteMetaSafe(
  rawUrl: string,
  timeoutMs = 7000,
): Promise<{ meta: WebsiteMeta | null; error: string | null }> {
  let current = normalizeUrl(rawUrl);
  if (!current || !isSafeUrl(current)) return { meta: null, error: "链接不合法或指向内网地址" };

  const deadline = Date.now() + timeoutMs;
  try {
    for (let hop = 0; hop < 4; hop++) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 200) {
        return { meta: null, error: "网页读取超时（已限制总耗时）" };
      }
      const res: Response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.6",
        },
        signal: AbortSignal.timeout(remainingMs),
        cache: "no-store",
      });

      if (res.status >= 300 && res.status < 400) {
        const loc: string | null = res.headers.get("location");
        if (!loc) return { meta: null, error: `对方返回重定向状态 ${res.status} 但未提供目标地址` };
        current = new URL(loc, current).toString();
        if (!isSafeUrl(current)) {
          return { meta: null, error: "重定向目标指向内网或不安全地址，已中止读取" };
        }
        continue;
      }

      if (!res.ok)
        return { meta: null, error: `对方网站返回 HTTP ${res.status}（可能限制自动访问）` };
      const type = (res.headers.get("content-type") || "").toLowerCase();
      if (type && !type.includes("text/html") && !type.includes("application/xhtml")) {
        return {
          meta: null,
          error: `目标链接不是网页（Content-Type: ${type.split(";")[0]}），建议改用官网首页链接`,
        };
      }

      const reader = res.body?.getReader();
      if (!reader) return { meta: null, error: "无法读取网页内容" };
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.length;
          if (total > MAX_HTML_BYTES) {
            chunks.push(value.slice(0, value.length - (total - MAX_HTML_BYTES)));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const merged = new Uint8Array(Math.min(total, MAX_HTML_BYTES));
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }
      const html = new TextDecoder("utf-8", { fatal: false }).decode(merged);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch ? sanitizePlainText(decodeEntities(titleMatch[1]), 120) : null;
      const ogSite = findMetaContent(html, ["og:site_name"]);
      const desc =
        findMetaContent(html, ["description", "og:description", "twitter:description"]) || null;
      const githubUrl = extractGithubLinkFromHtml(html);
      return {
        meta: {
          url: current,
          title: title || ogSite || null,
          description: desc ? sanitizePlainText(desc, 200) : null,
          githubUrl,
        },
        error: null,
      };
    }
    return { meta: null, error: "网页重定向次数过多，已中止" };
  } catch {
    return { meta: null, error: "连接超时或网络不可达（可在预览中手动修改）" };
  }
}

const PARKED_DOMAIN_RE =
  /域名出售|域名转让|此域名|域名停放|domain (?:is )?for sale|buy this domain|this domain (?:is|may be)|parked domain|godaddy|sedo|hugedomains|afternic/i;
const SOFTWARE_SITE_RE =
  /软件|客户端|下载|加速器|游戏加速|工具|助手|输入法|播放器|浏览器|压缩|清理|桌面|software|download|\bclient\b|desktop|\bapp\b|utility|accelerator/i;

export function rootDomainLabel(hostname: string): string {
  const parts = hostname.toLowerCase().split(".").filter(Boolean);
  if (parts.length < 2) return "";
  const compound = new Set(["com.cn", "net.cn", "org.cn", "co.uk", "co.jp", "com.hk", "com.tw"]);
  const lastTwo = parts.slice(-2).join(".");
  return parts[parts.length - (compound.has(lastTwo) ? 3 : 2)] ?? "";
}

/** 本地安装包无同名 GitHub 仓库时，仅探测二级域名与名称完全一致的常见官网域名，并严格排除停放页与无关站点。 */
export async function findOfficialSiteByName(cleanName: string): Promise<WebsiteMeta | null> {
  const clean = sanitizePlainText(cleanName, 40).toLowerCase().replace(/\s+/g, "");
  if (!/^[a-z][a-z0-9-]{3,29}$/.test(clean)) return null;
  const cleanNorm = normName(clean);
  const origins = ["com", "cn", "org", "co"].flatMap((tld) => [
    `https://${clean}.${tld}`,
    `https://www.${clean}.${tld}`,
  ]);
  // 8 个域名并发探测，每个带整体 3200ms 截止时限，并发执行互不叠加耗时
  const results = await Promise.all(origins.map((u) => fetchWebsiteMetaSafe(u, 3200)));
  const seen = new Set<string>();
  const scored: { meta: WebsiteMeta; score: number; idx: number }[] = [];
  results.forEach(({ meta }, idx) => {
    if (!meta || !meta.title || seen.has(meta.url)) return;
    seen.add(meta.url);
    let host = "";
    try {
      host = new URL(meta.url).hostname;
    } catch {
      return;
    }
    if (normName(rootDomainLabel(host)) !== cleanNorm) return;
    const blob = `${meta.title} ${meta.description ?? ""}`;
    if (isBannedResourceText(blob) || PARKED_DOMAIN_RE.test(blob)) return;
    // 标题直接包含软件英文名本体的可信度最高；纯中文标题仍需软件类关键词佐证，防止撞名 SEO 站混入
    const asciiTitleMatch = cleanNorm.length >= 4 && normName(meta.title).includes(cleanNorm);
    if (!asciiTitleMatch && !SOFTWARE_SITE_RE.test(blob)) return;
    const score = (asciiTitleMatch ? 100 : 0) + (meta.githubUrl ? 15 : 0);
    scored.push({ meta, score, idx });
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored[0]?.meta ?? null;
}

function truncateUtf8Bytes(text: string, maxBytes: number): string {
  let out = "";
  let bytes = 0;
  for (const ch of text) {
    const b = Buffer.byteLength(ch, "utf8");
    if (bytes + b > maxBytes) break;
    out += ch;
    bytes += b;
  }
  return out;
}

function detectSourceLang(text: string): string {
  if (/[぀-ヿ]/.test(text)) return "ja";
  if (/[가-힯]/.test(text)) return "ko";
  if (/[Ѐ-ӿ]/.test(text)) return "ru";
  return "en";
}

/** 免费免密钥翻译（MyMemory 公共接口）：仅翻译非中文文本，超时/限额/异常一律回退原文。 */
export async function translateToChinese(text: string): Promise<string> {
  const trimmed = text.trim();
  const cjkCount = (trimmed.match(/[一-龥]/g) ?? []).length;
  if (!trimmed || cjkCount >= 4) return text;

  try {
    const q = truncateUtf8Bytes(trimmed, 450);
    const langpair = `${detectSourceLang(q)}|zh-CN`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent(langpair)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!res.ok) return text;
    const data = (await res.json()) as {
      responseStatus?: unknown;
      quotaFinished?: unknown;
      responseData?: { translatedText?: unknown };
    };
    const translatedRaw = data?.responseData?.translatedText;
    if (
      data?.responseStatus !== 200 ||
      data?.quotaFinished === true ||
      typeof translatedRaw !== "string"
    ) {
      return text;
    }
    if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translatedRaw)) return text;
    const translated = sanitizePlainText(translatedRaw, 300);
    if (translated.length < 2 || translated === trimmed) return text;
    if (!/[一-龥]/.test(translated) || isBannedResourceText(translated)) return text;
    return translated;
  } catch {
    return text;
  }
}
