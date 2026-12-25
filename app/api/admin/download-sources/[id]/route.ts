import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { encryptSecret } from "@/lib/downloads/secret";
import {
  adminDownloadSourceUpdateSchema,
  parseOdeParams,
  validateSourcePolicy,
} from "@/lib/downloads/source-policy";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

function toAdminSourceView(
  source: { extractPassword: string | null; fileSizeBytes: bigint | null } & Record<
    string,
    unknown
  >,
) {
  const { extractPassword, fileSizeBytes, ...rest } = source;
  return {
    ...rest,
    fileSizeBytes: fileSizeBytes === null ? null : Number(fileSizeBytes),
    hasExtractPassword: Boolean(extractPassword),
  };
}

export async function PUT(request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  const existing = await prisma.downloadSource.findUnique({ where: { id } });
  if (!existing) return apiError("NOT_FOUND", "下载源不存在", 404);

  const parsed = adminDownloadSourceUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const patch = parsed.data;

  const odeParams =
    patch.odeParams !== undefined ? patch.odeParams : parseOdeParams(existing.odeParams);
  const shareUrl = patch.shareUrl !== undefined ? patch.shareUrl : existing.shareUrl;
  const panType = patch.panType !== undefined ? patch.panType : existing.panType;
  const manualOnlyInput = patch.manualOnly !== undefined ? patch.manualOnly : existing.manualOnly;

  const policy = validateSourcePolicy({
    provider: patch.provider ?? existing.provider,
    panType,
    manualOnly: manualOnlyInput,
    shareUrl,
    odeParams,
  });
  if (!policy.ok) return apiError("VALIDATION", policy.message, 400, "panType");

  let extractCipher = existing.extractPassword;
  if (patch.extractPassword !== undefined) {
    extractCipher =
      patch.extractPassword && patch.extractPassword.trim()
        ? encryptSecret(patch.extractPassword)
        : null;
  }

  const data: Prisma.DownloadSourceUpdateInput = {
    manualOnly: policy.manualOnly,
    panType: policy.panType,
  };
  if (patch.resourceId !== undefined) data.resourceId = patch.resourceId;
  if (patch.provider !== undefined) data.provider = patch.provider;
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.odeParams !== undefined) {
    data.odeParams = patch.odeParams ? (patch.odeParams as Prisma.InputJsonValue) : Prisma.DbNull;
  }
  if (patch.shareUrl !== undefined || patch.odeParams !== undefined) {
    data.shareUrl = shareUrl ?? odeParams?.shareUrl ?? null;
  }
  if (patch.shareCode !== undefined || patch.odeParams !== undefined) {
    data.shareCode =
      (patch.shareCode !== undefined ? patch.shareCode : existing.shareCode) ??
      odeParams?.shareCode ??
      null;
  }
  data.extractPassword = extractCipher;
  if (patch.fileSizeBytes !== undefined) {
    data.fileSizeBytes = patch.fileSizeBytes !== null ? BigInt(patch.fileSizeBytes) : null;
  }
  if (patch.autoExtract !== undefined) data.autoExtract = patch.autoExtract;
  if (patch.autoClean !== undefined) data.autoClean = patch.autoClean;
  if (patch.isGreenSoftware !== undefined) data.isGreenSoftware = patch.isGreenSoftware;
  if (patch.priority !== undefined) data.priority = patch.priority;
  if (patch.enabled !== undefined) data.enabled = patch.enabled;

  await prisma.downloadSource.updateMany({ where: { id: existing.id }, data });
  const updated = await prisma.downloadSource.findUnique({ where: { id: existing.id } });
  if (!updated) return apiError("NOT_FOUND", "下载源不存在", 404);

  return NextResponse.json({ source: toAdminSourceView(updated) });
}

export async function DELETE(request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  const existing = await prisma.downloadSource.findUnique({ where: { id } });
  if (!existing) return apiError("NOT_FOUND", "下载源不存在", 404);

  // 默认软删除（禁用 enabled=false），避免误删；?hard=true 可物理删除（历史任务 onDelete SetNull）
  const hardDelete = new URL(request.url).searchParams.get("hard") === "true";
  if (hardDelete) {
    await prisma.downloadSource.delete({ where: { id: existing.id } });
  } else {
    await prisma.downloadSource.updateMany({
      where: { id: existing.id },
      data: { enabled: false },
    });
  }

  return NextResponse.json({ ok: true, disabled: !hardDelete, deleted: hardDelete });
}
