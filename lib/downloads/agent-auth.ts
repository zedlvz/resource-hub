import { createHash } from "crypto";
import type { DownloadDevice } from "@prisma/client";
import type { NextResponse } from "next/server";

import { apiError } from "@/lib/api";
import { prisma } from "@/lib/db";

export function hashDeviceToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export type AgentAuthResult =
  { device: DownloadDevice; error?: never } | { device?: never; error: NextResponse };

/** 小助手守卫：Authorization: Bearer <deviceToken> -> SHA-256 hex 查库，且未吊销。 */
export async function requireAgentDevice(request: Request): Promise<AgentAuthResult> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const token = match?.[1]?.trim() ?? "";
  if (!token || token.length > 200) {
    return { error: apiError("UNAUTHORIZED", "小助手鉴权失败", 401) };
  }

  const tokenHash = hashDeviceToken(token);
  const device = await prisma.downloadDevice.findUnique({ where: { tokenHash } });
  if (!device || device.revokedAt !== null) {
    return { error: apiError("UNAUTHORIZED", "设备凭证无效或已吊销", 401) };
  }
  return { device };
}
