import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { toAdminSourceView } from "@/lib/downloads/admin-source-view";
import { encryptSecret } from "@/lib/downloads/secret";
import {
  adminDownloadSourceCreateSchema,
  validateSourcePolicy,
} from "@/lib/downloads/source-policy";
import { prisma } from "@/lib/db";

const listQuerySchema = z.object({
  resourceId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const rawResourceId = new URL(request.url).searchParams.get("resourceId") || undefined;
  const parsed = listQuerySchema.safeParse({ resourceId: rawResourceId });
  if (!parsed.success) {
    return apiError("VALIDATION", "resourceId 格式不正确（需 UUID）", 400, "resourceId");
  }

  const sources = await prisma.downloadSource.findMany({
    where: parsed.data.resourceId ? { resourceId: parsed.data.resourceId } : {},
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items: sources.map(toAdminSourceView) });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const parsed = adminDownloadSourceCreateSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const input = parsed.data;

  const policy = validateSourcePolicy({
    provider: input.provider,
    panType: input.panType,
    manualOnly: input.manualOnly,
    shareUrl: input.shareUrl,
    odeParams: input.odeParams,
  });
  if (!policy.ok) return apiError("VALIDATION", policy.message, 400, "panType");

  const extractCipher =
    input.extractPassword && input.extractPassword.trim()
      ? encryptSecret(input.extractPassword)
      : null;

  const source = await prisma.downloadSource.create({
    data: {
      resourceId: input.resourceId ?? null,
      provider: input.provider,
      title: input.title,
      odeParams: input.odeParams ? (input.odeParams as Prisma.InputJsonValue) : Prisma.DbNull,
      shareUrl: input.shareUrl ?? input.odeParams?.shareUrl ?? null,
      shareCode: input.shareCode ?? input.odeParams?.shareCode ?? null,
      panType: policy.panType,
      extractPassword: extractCipher,
      fileSizeBytes:
        input.fileSizeBytes !== undefined && input.fileSizeBytes !== null
          ? BigInt(input.fileSizeBytes)
          : null,
      autoExtract: input.autoExtract ?? true,
      autoClean: input.autoClean ?? true,
      isGreenSoftware: input.isGreenSoftware ?? false,
      manualOnly: policy.manualOnly,
      priority: input.priority ?? 0,
      enabled: input.enabled ?? true,
    },
  });

  return NextResponse.json({ source: toAdminSourceView(source) }, { status: 201 });
}
