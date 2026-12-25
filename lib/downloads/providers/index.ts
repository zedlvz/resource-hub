import type { ProviderContext, ResolveResult } from "@/lib/downloads/providers/types";
import { odeLinkProvider } from "@/lib/downloads/providers/ode-provider";
import { isYunxSupportedPanType } from "@/lib/downloads/pan-types";

function resolveShare(ctx: ProviderContext): ResolveResult {
  const shareUrl = ctx.sourceSnapshot.shareUrl || ctx.source?.shareUrl || null;
  const shareCode = ctx.sourceSnapshot.shareCode ?? ctx.source?.shareCode ?? null;
  const panType = ctx.sourceSnapshot.panType || ctx.source?.panType || null;
  if (!shareUrl) {
    return { ok: false, code: "SHARE_URL_MISSING", message: "分享源缺少 shareUrl" };
  }
  if (!isYunxSupportedPanType(panType)) {
    return {
      ok: false,
      code: "PAN_UNSUPPORTED",
      message: `panType（${panType ?? "空"}）不在云析支持的 10 家网盘列表内`,
    };
  }
  return {
    ok: true,
    data: {
      resolveBy: "yunx_local",
      shareUrl,
      shareCode,
      panType,
      mode: "fallback_share",
      usedFallback: false,
      fileName: ctx.fileName || ctx.title,
    },
  };
}

function resolveGithub(ctx: ProviderContext): ResolveResult {
  const url = ctx.sourceSnapshot.directUrl || ctx.sourceSnapshot.shareUrl || ctx.source?.shareUrl;
  if (!url || !/^https?:\/\//.test(url)) {
    return {
      ok: false,
      code: "GITHUB_URL_MISSING",
      message: "GitHub 源缺少有效的原始文件/Release 链接",
    };
  }
  return {
    ok: true,
    data: {
      resolveBy: "yunx_github",
      downloadUrl: url,
      mode: "direct",
      panType: "github",
      fileName: ctx.fileName || ctx.title,
    },
  };
}

function resolveDirect(ctx: ProviderContext): ResolveResult {
  const url = ctx.sourceSnapshot.directUrl || ctx.sourceSnapshot.shareUrl || ctx.source?.shareUrl;
  if (!url || !/^https?:\/\//.test(url)) {
    return { ok: false, code: "DIRECT_URL_MISSING", message: "直链源缺少有效的 HTTPS 链接" };
  }
  return {
    ok: true,
    data: {
      resolveBy: "direct",
      downloadUrl: url,
      headers: {},
      mode: "direct",
      panType: ctx.sourceSnapshot.panType || "direct",
      fileName: ctx.fileName || ctx.title,
    },
  };
}

/** 可插拔 Provider 统一入口：按 provider 分流，服务端不预解析网盘 Cookie 直链。 */
export async function resolveDownload(ctx: ProviderContext): Promise<ResolveResult> {
  switch (ctx.provider) {
    case "SHARE":
      return resolveShare(ctx);
    case "GITHUB":
      return resolveGithub(ctx);
    case "DIRECT":
      return resolveDirect(ctx);
    case "ODE":
      return odeLinkProvider.resolve(ctx);
    default:
      return { ok: false, code: "UNSUPPORTED_PROVIDER", message: "不支持的下载源类型" };
  }
}

/** 重解析：ODE 重新走 getResourceDownload 获取未过期 redrUrl，绝不复用旧直链。 */
export async function reparseDownload(ctx: ProviderContext): Promise<ResolveResult> {
  return resolveDownload(ctx);
}
