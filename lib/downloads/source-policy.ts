import type { DownloadSource, Prisma } from "@prisma/client";
import { z } from "zod";

import {
  isTianyiPanType,
  isYunxSupportedPanType,
  MANUAL_PAN_HINT,
} from "@/lib/downloads/pan-types";

export const httpUrlSchema = z
  .string()
  .url()
  .max(2000)
  .refine((value) => value.startsWith("https://") || value.startsWith("http://"), {
    message: "仅支持 http/https 链接",
  });

export const odeParamsSchema = z.object({
  articleId: z.union([z.number().int().positive(), z.string().trim().min(1).max(64)]).optional(),
  path: z.string().max(500).nullable().optional(),
  route: z.union([z.literal(0), z.literal(1)]).optional(),
  bodyType: z.string().max(30).optional(),
  type: z.string().max(30).optional(),
  filePath: z.string().max(1000).optional(),
  coID: z.string().max(200).optional(),
  fileName: z.string().max(500).optional(),
  shareUrl: httpUrlSchema.optional(),
  shareCode: z.string().max(60).nullable().optional(),
  panType: z.string().max(30).optional(),
  url: httpUrlSchema.optional(),
});

export type OdeParamsInput = z.infer<typeof odeParamsSchema>;

export const adminDownloadSourceCreateSchema = z.object({
  resourceId: z.string().uuid().nullable().optional(),
  provider: z.enum(["ODE", "SHARE", "GITHUB", "DIRECT"]),
  title: z.string().trim().min(1).max(200),
  odeParams: odeParamsSchema.nullable().optional(),
  shareUrl: httpUrlSchema.nullable().optional(),
  shareCode: z.string().max(60).nullable().optional(),
  panType: z.string().trim().max(30).nullable().optional(),
  extractPassword: z.string().max(200).nullable().optional(),
  fileSizeBytes: z
    .union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)])
    .nullable()
    .optional(),
  autoExtract: z.boolean().optional(),
  autoClean: z.boolean().optional(),
  isGreenSoftware: z.boolean().optional(),
  manualOnly: z.boolean().optional(),
  priority: z.number().int().min(-100000).max(100000).optional(),
  enabled: z.boolean().optional(),
});

export const adminDownloadSourceUpdateSchema = adminDownloadSourceCreateSchema.partial();

export type AdminDownloadSourceInput = z.infer<typeof adminDownloadSourceCreateSchema>;

export type PolicyResult =
  { ok: true; manualOnly: boolean; panType: string | null } | { ok: false; message: string };

const KNOWN_EXTRA_PAN_TYPES = new Set(["tianyi", "github", "direct"]);

export function isRecognizedPanType(panType: string): boolean {
  return isYunxSupportedPanType(panType) || KNOWN_EXTRA_PAN_TYPES.has(panType);
}

/** 管理员录入/更新源的分流字段规则：tianyi 强制 manualOnly，未知 panType 明确 400。 */
export function validateSourcePolicy(input: {
  provider: "ODE" | "SHARE" | "GITHUB" | "DIRECT";
  panType?: string | null;
  manualOnly?: boolean | null;
  shareUrl?: string | null;
  odeParams?: OdeParamsInput | null;
}): PolicyResult {
  const panType = input.panType ?? null;
  if (panType !== null && panType !== "" && !isRecognizedPanType(panType)) {
    return {
      ok: false,
      message: `该网盘不在云析支持列表内（panType=${panType}）。${MANUAL_PAN_HINT}`,
    };
  }

  const manualOnly = Boolean(input.manualOnly) || isTianyiPanType(panType);
  const odeShareUrl = input.odeParams?.shareUrl ?? null;

  if (input.provider === "SHARE") {
    if (panType !== "tianyi" && !isYunxSupportedPanType(panType)) {
      return {
        ok: false,
        message: `SHARE 分享源 panType 不在云析 10 家支持列表内。${MANUAL_PAN_HINT}`,
      };
    }
    if (!input.shareUrl) {
      return { ok: false, message: "SHARE 分享源必须填写 shareUrl" };
    }
  }

  if (manualOnly && !input.shareUrl && !odeShareUrl) {
    return { ok: false, message: "manualOnly 源需填写 shareUrl，供用户复制分享链接" };
  }

  if (input.provider === "ODE" && !manualOnly) {
    const articleId = input.odeParams?.articleId;
    if (!articleId && !input.shareUrl && !odeShareUrl) {
      return {
        ok: false,
        message: "ODE 非手动源需配置 odeParams.articleId 或可用分享兜底 shareUrl",
      };
    }
  }

  if ((input.provider === "GITHUB" || input.provider === "DIRECT") && !manualOnly) {
    if (!input.shareUrl && !input.odeParams?.url) {
      return {
        ok: false,
        message: `${input.provider} 源需通过 shareUrl 或 odeParams.url 填写下载链接`,
      };
    }
  }

  return { ok: true, manualOnly, panType };
}

export type SourceSnapshot = {
  shareUrl?: string | null;
  shareCode?: string | null;
  panType?: string | null;
  odeArticleId?: string | null;
  odePath?: string | null;
  route?: number;
  title?: string;
  bodyType?: string | null;
  filePath?: string | null;
  coID?: string | null;
  fileName?: string | null;
  directUrl?: string | null;
  odeShareUrl?: string | null;
  odeShareCode?: string | null;
  odePanType?: string | null;
  autoExtract?: boolean;
  autoClean?: boolean;
  isGreenSoftware?: boolean;
};

/** 生成非敏感参数快照：绝不包含 Cookie、临时直链或解压密码。 */
export function buildSourceSnapshot(source: DownloadSource): SourceSnapshot {
  const ode = parseOdeParams(source.odeParams);
  const snapshot: SourceSnapshot = {
    shareUrl: source.shareUrl,
    shareCode: source.shareCode,
    panType: source.panType,
    odeArticleId: ode.articleId !== undefined ? String(ode.articleId) : null,
    odePath: ode.path ?? null,
    route: ode.route === 1 ? 1 : 0,
    title: source.title,
    bodyType: ode.bodyType ?? ode.type ?? null,
    filePath: ode.filePath ?? null,
    coID: ode.coID ?? null,
    fileName: ode.fileName ?? null,
    directUrl: source.shareUrl ?? ode.url ?? null,
    odeShareUrl: ode.shareUrl ?? null,
    odeShareCode: ode.shareCode ?? null,
    odePanType: ode.panType ?? null,
    autoExtract: source.autoExtract,
    autoClean: source.autoClean,
    isGreenSoftware: source.isGreenSoftware,
  };
  return JSON.parse(JSON.stringify(snapshot)) as SourceSnapshot;
}

export function readSourceSnapshot(raw: Prisma.JsonValue | null | undefined): SourceSnapshot {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as SourceSnapshot;
}

export function parseOdeParams(raw: Prisma.JsonValue | null | undefined): OdeParamsInput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const parsed = odeParamsSchema.safeParse(raw);
  return parsed.success ? parsed.data : {};
}
