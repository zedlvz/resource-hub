import type { DownloadMode, DownloadProvider, Prisma } from "@prisma/client";

import {
  parseOdeParams,
  type OdeParamsInput,
  type SourceSnapshot,
} from "@/lib/downloads/source-policy";

export type ResolveBy = "direct" | "yunx_local" | "yunx_github";

export interface ResolvedDownload {
  downloadUrl?: string;
  headers?: Record<string, string>;
  shareUrl?: string;
  shareCode?: string | null;
  panType?: string | null;
  resolveBy: ResolveBy;
  fileName?: string | null;
  totalBytes?: number | null;
  mode: DownloadMode;
  usedFallback?: boolean;
  expiresInSec?: number;
}

export type ResolveResult =
  { ok: true; data: ResolvedDownload } | { ok: false; code: string; message: string };

export interface ProviderContext {
  taskId: string;
  provider: DownloadProvider;
  title: string;
  fileName?: string | null;
  totalBytes?: number;
  mode?: DownloadMode;
  sourceSnapshot: SourceSnapshot;
  source?: {
    shareUrl: string | null;
    shareCode: string | null;
    panType: string | null;
    odeParams?: Prisma.JsonValue | null;
  } | null;
}

export function getOdeParamsFromContext(ctx: ProviderContext): OdeParamsInput {
  const fromSource = parseOdeParams(ctx.source?.odeParams ?? null);
  const snap = ctx.sourceSnapshot;
  return {
    articleId:
      snap.odeArticleId ??
      (fromSource.articleId !== undefined ? String(fromSource.articleId) : undefined),
    path: snap.odePath ?? fromSource.path ?? undefined,
    route: snap.route === 1 || fromSource.route === 1 ? 1 : 0,
    bodyType: snap.bodyType ?? fromSource.bodyType ?? fromSource.type ?? undefined,
    filePath: snap.filePath ?? fromSource.filePath ?? undefined,
    coID: snap.coID ?? fromSource.coID ?? undefined,
    fileName: snap.fileName ?? fromSource.fileName ?? undefined,
    shareUrl: snap.odeShareUrl ?? fromSource.shareUrl ?? undefined,
    shareCode: snap.odeShareCode ?? fromSource.shareCode ?? null,
    panType: snap.odePanType ?? fromSource.panType ?? undefined,
    url: fromSource.url ?? undefined,
  };
}
