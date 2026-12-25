import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";

export type AuditTargetType = "resource" | "user" | "report";

export type AuditAction =
  | "approve"
  | "reject"
  | "remove"
  | "restore"
  | "delete"
  | "edit"
  | "ban"
  | "unban"
  | "feature"
  | "pin"
  | "report_handle";

export type AuditInput = {
  actorId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  detail?: Prisma.InputJsonValue;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      detail: input.detail ?? undefined,
    },
    select: { id: true },
  });
}
