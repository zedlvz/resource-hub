import { z } from "zod";

const MAX_URL_LENGTH = 500;

export const PLATFORMS = ["Windows", "macOS", "Linux", "Web", "iOS", "Android"] as const;

export const RESOURCE_TYPES = [
  "software",
  "plugin",
  "ai_tool",
  "doubao_plugin",
  "doubao_skill",
  "mcp",
  "opensource",
  "script",
  "tutorial",
  "other",
] as const;

const SUSPICIOUS_KEYWORDS = [
  "破解",
  "盗版",
  "keygen",
  "warez",
  "crack",
  "木马",
  "恶意程序",
  "绕过付费",
  "赌博",
  "色情",
];

function isBlockedHost(host: string): boolean {
  const value = host
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();
  if (
    value === "localhost" ||
    value === "127.0.0.1" ||
    value === "0.0.0.0" ||
    value === "::1" ||
    value.startsWith("::ffff:")
  ) {
    return true;
  }
  if (/\.(local|internal|localhost|home\.arpa|lan)$/.test(value)) return true;

  const ipv4 = value.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = ipv4.slice(1).map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }

  if (value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80")) return true;
  return false;
}

export function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return false;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.username || url.password) return false;
  if (!url.hostname || url.hostname.includes("..")) return false;
  return !isBlockedHost(url.hostname);
}

export function normalizeUrl(raw: string): string | null {
  if (!isSafeUrl(raw)) return null;
  const url = new URL(raw.trim());
  url.hostname = url.hostname.toLowerCase();
  if (
    (url.protocol === "https:" && url.port === "443") ||
    (url.protocol === "http:" && url.port === "80")
  ) {
    url.port = "";
  }
  return url.toString();
}

export function urlDuplicateKey(raw: string): string | null {
  const normalized = normalizeUrl(raw);
  if (!normalized) return null;
  const url = new URL(normalized);
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "").toLowerCase();
  return `${host}${path}`;
}

export function hasSuspiciousKeywords(url: string, tagline: string): boolean {
  const text = `${url} ${tagline}`.toLowerCase();
  return SUSPICIOUS_KEYWORDS.some((keyword) => text.includes(keyword));
}

const requiredLink = z
  .string()
  .trim()
  .min(1, "必填链接")
  .max(MAX_URL_LENGTH)
  .refine(isSafeUrl, "仅允许 https/http 公网链接，禁止内网与危险协议")
  .transform((value) => normalizeUrl(value) as string);

const optionalLink = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .optional()
  .nullable()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || isSafeUrl(value), {
    message: "仅允许 https/http 公网链接，禁止内网与危险协议",
  })
  .transform((value) => (value ? normalizeUrl(value) : null));

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("邮箱格式不正确").max(190),
  nickname: z.string().trim().min(1, "昵称不能为空").max(60),
  password: z.string().min(8, "密码至少 8 位").max(128),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "请输入账号")
    .max(190)
    .refine(
      (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\d{6,20}$/.test(value),
      "账号格式不正确",
    ),
  password: z.string().min(1, "密码不能为空").max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1).max(255),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("邮箱格式不正确").max(190),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1).max(255),
  password: z.string().min(8, "密码至少 8 位").max(128),
});

export const resourceCreateSchema = z.object({
  name: z.string().trim().min(1, "资源名称不能为空").max(120),
  tagline: z.string().trim().min(1, "一句话简介不能为空").max(200),
  description: z.string().trim().min(1, "详细介绍不能为空").max(10000),
  categoryId: z.string().uuid("分类 ID 不合法"),
  resourceType: z.enum(RESOURCE_TYPES),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "至少选择一个平台").max(PLATFORMS.length),
  licenseType: z.string().trim().max(40).optional().nullable(),
  isOpenSource: z.boolean().default(false),
  version: z.string().trim().max(40).optional().nullable(),
  officialUrl: requiredLink,
  githubUrl: optionalLink,
  docsUrl: optionalLink,
  downloadUrl: optionalLink,
  tutorialUrl: optionalLink,
  iconUrl: optionalLink,
  coverUrl: optionalLink,
  screenshots: z.array(requiredLink).max(8).default([]),
  tagIds: z.array(z.string().uuid("标签 ID 不合法")).max(10).default([]),
});

export const resourceUpdateSchema = resourceCreateSchema.partial();

export type ResourceCreateInput = z.infer<typeof resourceCreateSchema>;
export type ResourceUpdateInput = z.infer<typeof resourceUpdateSchema>;
