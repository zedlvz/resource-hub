import {
  MANUAL_PAN_HINT,
  isTianyiPanType,
  isYunxSupportedPanType,
} from "@/lib/downloads/pan-types";
import { OdeApiError, odeRequest, unwrapOdeBody } from "@/lib/downloads/providers/ode-client";
import type { ProviderContext, ResolveResult } from "@/lib/downloads/providers/types";
import { getOdeParamsFromContext } from "@/lib/downloads/providers/types";

const CLIENT_VERSION = "1.7.1";
const MAX_FOLDER_DEPTH = 5;

export interface OdeFileRow {
  type: string;
  coID?: string;
  coSuffix: string;
  coName: string;
  path: string;
  isPackageInstallable?: boolean;
  coSize: number | null;
}

export interface OdeListResult {
  type: string | null;
  files: OdeFileRow[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isNonZeroErron(body: Record<string, unknown>): boolean {
  if (body.erron === undefined || body.erron === null || body.erron === "") return false;
  return Number(body.erron) !== 0;
}

function erronMessage(body: Record<string, unknown>, fallback: string): string {
  const msg = body.msg ?? body.message ?? body.erronMsg;
  return typeof msg === "string" && msg.trim() ? msg : fallback;
}

/**
 * 过滤帮下占位行与无效行，只保留真实文件行。
 * 占位特征：coSize 为 "160.92 MB" 带单位字符串、无 coSuffix/isPackageInstallable、
 * 无有效 path、或带 helpPending 标记。
 */
export function isRealOdeFileRow(row: Record<string, unknown>): boolean {
  if (row.helpPending === true || row.coID === "helpPending") return false;
  if (typeof row.path !== "string" || !row.path.trim()) return false;
  if (typeof row.coSuffix !== "string" || !row.coSuffix.trim()) return false;
  if (row.isPackageInstallable === undefined || row.isPackageInstallable === null) return false;
  const size = row.coSize;
  if (typeof size === "number" && Number.isFinite(size) && size >= 0) return true;
  return typeof size === "string" && /^\d+$/.test(size);
}

function toFileRow(row: Record<string, unknown>): OdeFileRow {
  return {
    type: typeof row.type === "string" ? row.type : "file",
    coID: typeof row.coID === "string" ? row.coID : undefined,
    coSuffix: String(row.coSuffix),
    coName: typeof row.coName === "string" && row.coName ? row.coName : "download",
    path: String(row.path),
    isPackageInstallable: Boolean(row.isPackageInstallable),
    coSize:
      typeof row.coSize === "number"
        ? row.coSize
        : typeof row.coSize === "string" && /^\d+$/.test(row.coSize)
          ? Number(row.coSize)
          : null,
  };
}

/**
 * 目录递归使用文件夹行的 coID（cloudCoId）作为 getAppDownList 的 path 参数。
 * 已实测 ODE 源码 backPath.push(cloudCoId)，传完整 path 会返回空列表。
 */
export async function listOdeSoftwareFiles(
  articleId: string | number,
  rootPath?: string | null,
): Promise<OdeListResult> {
  const visited = new Set<string>();
  const files: OdeFileRow[] = [];
  let rootType: string | null = null;

  async function walk(dirPath: string | null, depth: number): Promise<boolean> {
    const pathParam = dirPath && dirPath !== "" ? dirPath : "null";
    const visitKey = `${articleId}::${pathParam}`;
    if (visited.has(visitKey) || depth > MAX_FOLDER_DEPTH) return false;
    visited.add(visitKey);

    const query = `action=getAppDownList&id=${encodeURIComponent(String(articleId))}&path=${pathParam}&version=2&clientVersion=${CLIENT_VERSION}`;
    const rawBody = await odeRequest(query);
    const body = unwrapOdeBody(rawBody);
    if (isNonZeroErron(rawBody) || isNonZeroErron(body)) {
      throw new OdeApiError(erronMessage(body, "ODE 软件列表返回异常"));
    }

    const rawType = body.type ?? asRecord(rawBody.data)?.type ?? null;
    const currentType = typeof rawType === "string" ? rawType.toLowerCase() : null;
    if (depth === 0) rootType = currentType;
    if (currentType === "game") return false;

    const rows = Array.isArray(body.list) ? body.list : [];
    for (const item of rows) {
      const row = asRecord(item);
      if (!row) continue;
      const rowType = typeof row.type === "string" ? row.type : "";
      if (rowType === "folder") {
        // 文件夹标识用 coID（实测传完整 path 返回 0 行）
        const folderCoId = typeof row.coID === "string" && row.coID ? row.coID : null;
        if (folderCoId && depth < MAX_FOLDER_DEPTH) {
          await walk(folderCoId, depth + 1);
        }
        continue;
      }
      if (isRealOdeFileRow(row)) files.push(toFileRow(row));
    }
    return true;
  }

  await walk(rootPath ?? null, 0);
  return { type: rootType, files };
}

/**
 * getResourceDownload 取链：按 ODE 源码 path 原样拼接（不额外 encodeURIComponent）。
 * 已实测：中文文件名「标准版完整版 XnView v2.52.2.exe」与英文文件 path 原样拼接在
 * route=0（移动云 EOS S3）与 route=1（download.kelongwo.uk）均返回非空 redrUrl，
 * 对 redrUrl 请求 Range: bytes=0-1023 均返回 206 且 Content-Range 总字节与 coSize 一致。
 */
export async function fetchOdeDownloadUrl(filePath: string, route: 0 | 1): Promise<string> {
  const query = `action=getResourceDownload&path=${filePath}&route=${route}`;
  const rawBody = await odeRequest(query);
  const body = unwrapOdeBody(rawBody);
  if (isNonZeroErron(rawBody) || isNonZeroErron(body)) {
    throw new OdeApiError(erronMessage(body, "ODE 取直链失败"));
  }
  const redrUrl = body.redrUrl ?? asRecord(rawBody.data)?.redrUrl;
  if (typeof redrUrl !== "string" || !/^https?:\/\//.test(redrUrl)) {
    throw new OdeApiError("ODE 未返回有效 redrUrl");
  }
  return redrUrl;
}

export class OdeLinkProvider {
  readonly providerName = "ODE";

  async resolve(ctx: ProviderContext): Promise<ResolveResult> {
    const snap = ctx.sourceSnapshot;
    const ode = getOdeParamsFromContext(ctx);

    const shareUrl = snap.shareUrl || ctx.source?.shareUrl || ode.shareUrl || null;
    const shareCode = snap.shareCode ?? ctx.source?.shareCode ?? ode.shareCode ?? null;
    const sharePanType = snap.panType || ode.panType || ctx.source?.panType || null;

    let isGame = snap.bodyType?.toLowerCase() === "game" || ode.bodyType?.toLowerCase() === "game";
    let selectedFile: OdeFileRow | null = null;
    let listError: string | null = null;

    if (!isGame) {
      const articleId = snap.odeArticleId || ode.articleId;
      if (!articleId) {
        listError = "ODE 下载源未配置 articleId";
      } else {
        try {
          const listResult = await listOdeSoftwareFiles(articleId, ode.path);
          if (listResult.type === "game") {
            isGame = true;
          } else {
            selectedFile = this.pickFile(listResult.files, ode.filePath, ode.coID);
          }
        } catch (error) {
          listError = error instanceof Error ? error.message : "ODE 列表接口异常";
        }
      }
    }

    if (isGame) {
      return this.resolveGameShare(ctx, shareUrl, shareCode, sharePanType);
    }

    if (selectedFile) {
      try {
        const downloadUrl = await fetchOdeDownloadUrl(selectedFile.path, ode.route === 1 ? 1 : 0);
        return {
          ok: true,
          data: {
            downloadUrl,
            headers: {},
            resolveBy: "direct",
            mode: "direct",
            usedFallback: false,
            expiresInSec: 900,
            fileName: selectedFile.coName || ctx.fileName || ctx.title,
            totalBytes: selectedFile.coSize ?? ctx.totalBytes ?? null,
          },
        };
      } catch (error) {
        listError = error instanceof Error ? error.message : "ODE 取链异常";
      }
    }

    // ODE 超时/5xx/erron/取链失败时，若有云析支持的分享链接则自动降级本地云析解析
    const fallback = this.tryShareFallback(shareUrl, shareCode, sharePanType, ctx, true);
    if (fallback) return fallback;

    return {
      ok: false,
      code: "ODE_RESOLVE_FAILED",
      message: `ODE 获取直链失败（${listError ?? "无可用文件"}），且无可用分享链接兜底`,
    };
  }

  private pickFile(files: OdeFileRow[], filePath?: string, coID?: string): OdeFileRow | null {
    if (filePath) return files.find((item) => item.path === filePath) ?? null;
    if (coID) return files.find((item) => item.coID === coID) ?? null;
    return files[0] ?? null;
  }

  private resolveGameShare(
    ctx: ProviderContext,
    shareUrl: string | null,
    shareCode: string | null,
    panType: string | null,
  ): ResolveResult {
    if (!shareUrl) {
      return {
        ok: false,
        code: "GAME_SHARE_URL_REQUIRED",
        message:
          "该 ODE 游戏属于分享盘资源，请管理员在下载源中填写网盘分享链接并指定 panType；天翼盘请设为手动复制下载",
      };
    }
    if (isTianyiPanType(panType)) {
      return {
        ok: false,
        code: "GAME_TIANYI_MANUAL_ONLY",
        message:
          "该 ODE 游戏分享链接为天翼盘，天翼盘不支持自动下载，请将下载源配置为 manualOnly 供手动复制",
      };
    }
    const fallback = this.tryShareFallback(shareUrl, shareCode, panType, ctx, false);
    if (fallback) return fallback;
    return {
      ok: false,
      code: "GAME_PAN_UNSUPPORTED",
      message: `ODE 游戏分享链接 panType（${panType ?? "未配置"}）不在云析支持列表内。${MANUAL_PAN_HINT}`,
    };
  }

  private tryShareFallback(
    shareUrl: string | null,
    shareCode: string | null,
    panType: string | null,
    ctx: ProviderContext,
    markFallback: boolean,
  ): ResolveResult | null {
    if (!shareUrl || !isYunxSupportedPanType(panType)) return null;
    return {
      ok: true,
      data: {
        resolveBy: "yunx_local",
        shareUrl,
        shareCode,
        panType,
        mode: "fallback_share",
        usedFallback: markFallback,
        fileName: ctx.fileName || ctx.title,
      },
    };
  }
}

export const odeLinkProvider = new OdeLinkProvider();
