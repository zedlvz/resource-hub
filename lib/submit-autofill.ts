import { PLATFORMS, RESOURCE_TYPES } from "./validation";

export type Platform = (typeof PLATFORMS)[number];
export type ResourceTypeValue = (typeof RESOURCE_TYPES)[number];

export type AutofillMatchSource = "github" | "website" | "local";

export interface AutofillDraftPayload {
  name: string;
  tagline: string;
  description: string;
  categorySlug: string;
  resourceType: ResourceTypeValue;
  platforms: Platform[];
  licenseType: string | null;
  isOpenSource: boolean;
  version: string | null;
  officialUrl: string;
  githubUrl: string | null;
}

/** 本地文件在浏览器内解析出的提示信息（不含文件内容，可直接传给后端做公开信息检索）。 */
export interface LocalParseResult {
  cleanName: string;
  nameHint: string | null;
  taglineHint: string | null;
  versionHint: string | null;
  licenseHint: string | null;
  platformsHint: Platform[];
  categoryHint: string | null;
  typeHint: ResourceTypeValue | null;
  summaryText: string;
}

export const CATEGORY_TYPE_MAP: Record<string, ResourceTypeValue> = {
  software: "software",
  "browser-extensions": "plugin",
  "ai-tools": "ai_tool",
  "doubao-plugins": "doubao_plugin",
  "doubao-skills": "doubao_skill",
  mcp: "mcp",
  opensource: "opensource",
  scripts: "script",
  tutorials: "tutorial",
  others: "other",
};

const BANNED_RESOURCE_RE =
  /破解|盗版|keygen|warez|crack|永久激活|激活绕过|ohook|hwidgen|clash|v2ray|\bxray\b|sing-box|shadowsocks|\btrojan\b|翻墙|色情|nsfw|\bporn\b|赌博|casino/i;

const LOCAL_PATH_RE = /[A-Za-z]:\\[^\s,，。；;]+|(?:\/Users|\/home|\/root)\/[^\s,，。；;]+/g;

export function isBannedResourceText(text: string): boolean {
  return BANNED_RESOURCE_RE.test(text);
}

export function sanitizePlainText(input: string, maxLen: number): string {
  return input
    .replace(LOCAL_PATH_RE, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b(undefined|NaN)\b/g, "")
    .trim()
    .slice(0, maxLen);
}

const NOISE_WORDS = new Set([
  "setup",
  "installer",
  "install",
  "installation",
  "portable",
  "offline",
  "online",
  "full",
  "lite",
  "standard",
  "stable",
  "release",
  "latest",
  "final",
  "win",
  "win32",
  "win64",
  "windows",
  "mac",
  "macos",
  "osx",
  "darwin",
  "linux",
  "unix",
  "x64",
  "x86",
  "x86_64",
  "amd64",
  "arm64",
  "aarch64",
  "i386",
  "i686",
  "32bit",
  "64bit",
  "universal",
  "all",
  "pc",
  "desktop",
  "client",
  "main",
  "master",
  "source",
  "src",
  "chromium",
  "chrome",
  "firefox",
  "mozilla",
  "edge",
  "cn",
  "zh",
  "chs",
  "en",
  "global",
]);

const KNOWN_EXTENSIONS = [
  ".tar.gz",
  ".tar.xz",
  ".tar.bz2",
  ".zip",
  ".7z",
  ".rar",
  ".exe",
  ".msi",
  ".msix",
  ".appx",
  ".dmg",
  ".pkg",
  ".deb",
  ".rpm",
  ".appimage",
  ".apk",
  ".crx",
  ".xpi",
  ".vsix",
  ".jar",
  ".py",
  ".sh",
  ".bat",
  ".ps1",
  ".json",
  ".md",
  ".yaml",
  ".yml",
  ".toml",
];

function stripExtension(fileName: string): string {
  const lower = fileName.toLowerCase();
  for (const ext of KNOWN_EXTENSIONS) {
    if (lower.endsWith(ext) && fileName.length > ext.length) {
      return fileName.slice(0, fileName.length - ext.length);
    }
  }
  return fileName.replace(/\.[a-z0-9]{1,5}$/i, "");
}

/** 去掉安装包文件名中的架构、系统、版本号与 setup 等噪声，提取可用于检索的软件名。 */
export function extractCleanName(rawFileName: string): string {
  const rawStem = stripExtension(rawFileName.split(/[\\/]/).pop() || rawFileName).trim();
  const base = rawStem
    .replace(/[-_ ]v?\d+\.\d+(\.\d+)*([-+.][a-z0-9]+)*/gi, " ")
    .replace(/v?\d{4}\.\d{1,2}(?:\.\d+)*/gi, " ")
    .replace(/[-_ ]?(setup|installer)\d*(?=[-_ ]|$)/gi, " ")
    .trim();
  const tokens = base
    .split(/[\s_\-\[\]()（）.,]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => !NOISE_WORDS.has(t.toLowerCase()))
    .filter((t) => !/^v\d+(\.\d+)*$/i.test(t))
    .filter((t) => !/^\d+\.\d+(\.\d+)*([a-z0-9-]*)?$/i.test(t))
    .filter((t) => !/^(?=.*[a-f])[0-9a-f]{7,}$/i.test(t))
    .filter((t) => !/^(x64|x86|win|mac)\d*$/i.test(t));

  const joined = tokens
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return sanitizePlainText(joined || base, 60);
}

function inferPlatformsFromFileName(fileName: string): Platform[] {
  const lower = fileName.toLowerCase();
  const found = new Set<Platform>();
  if (/\.(exe|msi|msix|appx|bat|ps1)$/.test(lower)) found.add("Windows");
  if (/\.(dmg|pkg)$/.test(lower)) found.add("macOS");
  if (/\.(deb|rpm|appimage)$/.test(lower)) found.add("Linux");
  if (/\.apk$/.test(lower)) found.add("Android");
  if (/\bwin(dows)?(64|32)?\b/.test(lower) || /x64|win64/.test(lower)) found.add("Windows");
  if (/\bmac(os)?\b|\bosx\b|\bdarwin\b/.test(lower)) found.add("macOS");
  if (/\blinux\b/.test(lower)) found.add("Linux");
  if (/\bandroid\b/.test(lower)) found.add("Android");
  if (/\bios\b|\biphone\b/.test(lower)) found.add("iOS");
  return [...found];
}

const KEYWORD_RULES: { slug: string; re: RegExp }[] = [
  {
    slug: "mcp",
    re: /\bmcp\b|model context protocol|mcp-server|mcp server|mcp_servers/i,
  },
  {
    slug: "doubao-skills",
    re: /\bagent skills?\b|\bskill\.md\b|\bclaude skills?\b|\bskills?\b.{0,24}\bclaude\b/i,
  },
  {
    slug: "browser-extensions",
    re: /chrome extension|browser extension|firefox addon|webextension|manifest v3|\.crx\b|浏览器插件|浏览器扩展/i,
  },
  {
    slug: "ai-tools",
    re: /\bllm(s)?\b|\bgpt[-\s]?[34]|\bopenai\b|\bclaude\b|\bgemini\b|ollama|stable diffusion|comfyui|diffusion|text-to-image|\btts\b|\basr\b|whisper|大模型|人工智能|ai tool|ai assistant|\bai\b/i,
  },
  {
    slug: "doubao-plugins",
    re: /\bplugins?\b|\bextensions?\b|\bvsix\b|插件/i,
  },
  {
    slug: "software",
    re: /\bscripts?\b|\bautomation script\b|\bbash script\b|\bpowershell script\b|脚本/i,
  },
  {
    slug: "tutorials",
    re: /\btutorial(s)?\b|\bcourse\b|教程|指南/i,
  },
  {
    slug: "software",
    re: /desktop app|windows app|electron|tauri|\.exe\b|gui app|桌面软件|客户端|游戏加速|网游加速|加速器|game accelerator/i,
  },
];

export function inferCategoryFromText(
  text: string,
  fallbackSlug = "software",
): { categorySlug: string; resourceType: ResourceTypeValue } {
  for (const rule of KEYWORD_RULES) {
    if (rule.re.test(text)) {
      return { categorySlug: rule.slug, resourceType: CATEGORY_TYPE_MAP[rule.slug] };
    }
  }
  const slug = CATEGORY_TYPE_MAP[fallbackSlug] ? fallbackSlug : "software";
  return { categorySlug: slug, resourceType: CATEGORY_TYPE_MAP[slug] };
}

export function inferPlatformsFromText(text: string): Platform[] {
  const found = new Set<Platform>();
  const lower = text.toLowerCase();
  if (/windows|win32|win64/.test(lower)) found.add("Windows");
  if (/macos|mac os|\bosx\b|darwin/.test(lower)) found.add("macOS");
  if (/linux/.test(lower)) found.add("Linux");
  if (/android/.test(lower)) found.add("Android");
  if (/\bios\b|iphone|ipad/.test(lower)) found.add("iOS");
  if (/web|browser|网页|浏览器|webapp/.test(lower)) found.add("Web");
  return [...found];
}

function extractFrontmatter(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!text.startsWith("---")) return out;
  const end = text.indexOf("\n---", 3);
  if (end < 0 || end > 8000) return out;
  for (const line of text.slice(3, end).split(/\r?\n/)) {
    const m = line.match(/^(name|description|version|license)\s*:\s*(.+)$/i);
    if (m) out[m[1].toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

/** 在浏览器本地解析配置文件或文件名，绝不把文件内容发往服务器。 */
export function parseLocalFile(fileName: string, textSample?: string): LocalParseResult {
  const cleanNameFromFile = extractCleanName(fileName);
  const platformsFromFile = inferPlatformsFromFileName(fileName);
  let nameHint: string | null = null;
  let taglineHint: string | null = null;
  let versionHint: string | null = null;
  let licenseHint: string | null = null;
  const extraKeywords: string[] = [];

  if (textSample && textSample.length > 0) {
    try {
      if (fileName.toLowerCase().endsWith(".json")) {
        const json = JSON.parse(textSample) as Record<string, unknown>;
        const rawName = typeof json.displayName === "string" ? json.displayName : json.name;
        if (typeof rawName === "string") {
          if (rawName.startsWith("@") && rawName.includes("/")) {
            const [scope, pkg] = rawName.slice(1).split("/");
            nameHint = sanitizePlainText(pkg, 60);
            extraKeywords.push(scope);
          } else {
            nameHint = sanitizePlainText(rawName, 60);
          }
        }
        if (typeof json.description === "string") {
          taglineHint = sanitizePlainText(json.description, 200);
        }
        if (typeof json.version === "string") versionHint = sanitizePlainText(json.version, 40);
        if (typeof json.license === "string") licenseHint = sanitizePlainText(json.license, 40);
        if (Array.isArray(json.keywords)) {
          extraKeywords.push(...json.keywords.filter((k): k is string => typeof k === "string"));
        }
      }
    } catch {
      // 非完整 JSON（例如只截取前 64KB）时忽略，使用文件名提示即可
    }
    const fm = extractFrontmatter(textSample);
    if (fm.name && !nameHint) nameHint = sanitizePlainText(fm.name, 60);
    if (fm.description && !taglineHint) taglineHint = sanitizePlainText(fm.description, 200);
    if (fm.version && !versionHint) versionHint = sanitizePlainText(fm.version, 40);
    if (fm.license && !licenseHint) licenseHint = sanitizePlainText(fm.license, 40);
  }

  const baseLower = fileName.toLowerCase();
  const keywordBlob = `${fileName} ${nameHint ?? ""} ${taglineHint ?? ""} ${extraKeywords.join(" ")}`;
  let { categorySlug, resourceType } = inferCategoryFromText(keywordBlob, "software");
  if (/\.crx$/.test(baseLower) || /\.xpi$/.test(baseLower)) {
    categorySlug = "browser-extensions";
    resourceType = "plugin";
  } else if (
    /\bskill\.md$/.test(baseLower) ||
    /\bskill\.md\b/.test(textSample?.slice(0, 200) ?? "")
  ) {
    categorySlug = "doubao-skills";
    resourceType = "doubao_skill";
  }

  const cleanName = sanitizePlainText(nameHint || cleanNameFromFile, 60);
  const summaryParts = [
    `本地文件：${sanitizePlainText(fileName, 80)}`,
    `识别名称：${cleanName || "待补充"}`,
  ];

  return {
    cleanName: cleanName || "未命名资源",
    nameHint,
    taglineHint,
    versionHint,
    licenseHint,
    platformsHint: platformsFromFile,
    categoryHint: categorySlug || null,
    typeHint: (RESOURCE_TYPES as readonly string[]).includes(resourceType) ? resourceType : null,
    summaryText: summaryParts.join(" · "),
  };
}

export function buildNeutralDescription(
  name: string,
  platforms: Platform[],
  sourceNote: string,
): string {
  const safeName = sanitizePlainText(name, 60) || "该资源";
  const platformText = platforms.length > 0 ? platforms.join(" / ") : "详见官方说明";
  return [
    `资源名称：${safeName}`,
    `收录说明：${sanitizePlainText(sourceNote, 200)}`,
    `适用平台：${platformText}`,
    "功能细节、安装步骤与使用限制请以官方页面与项目文档为准，本站仅收录公开外部链接。",
  ].join("\n");
}
