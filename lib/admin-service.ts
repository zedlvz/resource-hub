import type { Prisma, ResourceStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import type { z } from "zod";

import { apiError } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import {
  adminLogQuerySchema,
  adminReportQuerySchema,
  adminResourceQuerySchema,
  adminUserQuerySchema,
} from "@/lib/admin-validation";

export type AdminResourceQuery = z.infer<typeof adminResourceQuerySchema>;

export type DecisionAction = "approve" | "reject" | "remove" | "restore";

const ALLOWED_SOURCES: Record<DecisionAction, ResourceStatus[]> = {
  approve: ["pending", "rejected", "draft"],
  reject: ["pending", "approved", "removed", "draft"],
  remove: ["approved"],
  restore: ["removed"],
};

const NEXT_STATUS: Record<DecisionAction, ResourceStatus> = {
  approve: "approved",
  reject: "rejected",
  remove: "removed",
  restore: "approved",
};

export function filterDateRange(
  from?: string,
  to?: string,
): {
  error?: string;
  range?: Prisma.DateTimeFilter;
} {
  if (from && to && from > to) return { error: "起始日期不能晚于结束日期" };
  const range: Prisma.DateTimeFilter = {};
  if (from) range.gte = new Date(`${from}T00:00:00.000Z`);
  if (to) range.lte = new Date(`${to}T23:59:59.999Z`);
  return { range };
}

export async function getAdminStats() {
  const [pendingResources, approvedResources, pendingReports, users] = await Promise.all([
    prisma.resource.count({ where: { status: "pending" } }),
    prisma.resource.count({ where: { status: "approved" } }),
    prisma.report.count({ where: { status: "open" } }),
    prisma.user.count(),
  ]);
  return { pendingResources, approvedResources, pendingReports, users };
}

export async function getAdminResources(query: AdminResourceQuery) {
  const { error, range } = filterDateRange(query.from, query.to);
  if (error) return { error: apiError("VALIDATION", error, 400) };

  const where: Prisma.ResourceWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.category ? { categoryId: query.category } : {}),
    ...(range ? { createdAt: range } : {}),
    ...(query.keyword
      ? {
          OR: [
            { name: { contains: query.keyword, mode: "insensitive" } },
            { tagline: { contains: query.keyword, mode: "insensitive" } },
            { officialUrl: { contains: query.keyword, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.resource.findMany({
      where,
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        name: true,
        tagline: true,
        officialUrl: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
        featured: true,
        pinned: true,
        reportStatus: true,
        viewsCount: true,
        favoritesCount: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true } },
        submitter: { select: { id: true, nickname: true, email: true } },
        reviewer: { select: { id: true, nickname: true } },
      },
    }),
    prisma.resource.count({ where }),
  ]);

  return { data: { items, page: query.page, pageSize: query.pageSize, total } };
}

export async function getAdminReports(query: z.infer<typeof adminReportQuerySchema>) {
  const { status, keyword, page, pageSize } = query;
  const where: Prisma.ReportWhereInput = {
    ...(status ? { status } : {}),
    ...(keyword
      ? {
          OR: [
            { detail: { contains: keyword, mode: "insensitive" } },
            { resource: { name: { contains: keyword, mode: "insensitive" } } },
            { user: { email: { contains: keyword, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        reason: true,
        detail: true,
        status: true,
        createdAt: true,
        handledAt: true,
        user: { select: { id: true, nickname: true, email: true } },
        resource: { select: { id: true, name: true, officialUrl: true, status: true } },
        handledBy: { select: { id: true, nickname: true } },
      },
    }),
    prisma.report.count({ where }),
  ]);
  return { items, page, pageSize, total };
}

export async function getAdminUsers(query: z.infer<typeof adminUserQuerySchema>) {
  const { role, status, keyword, page, pageSize } = query;
  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(keyword
      ? {
          OR: [
            { email: { contains: keyword, mode: "insensitive" } },
            { nickname: { contains: keyword, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { submittedResources: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return { items, page, pageSize, total };
}

export async function getAdminLogs(query: z.infer<typeof adminLogQuerySchema>) {
  const { action, targetType, actorId, keyword, page, pageSize } = query;
  const where: Prisma.AuditLogWhereInput = {
    ...(action ? { action } : {}),
    ...(targetType ? { targetType } : {}),
    ...(actorId ? { actorId } : {}),
    ...(keyword ? { targetId: { contains: keyword, mode: "insensitive" } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        detail: true,
        createdAt: true,
        actor: { select: { id: true, nickname: true, email: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { items, page, pageSize, total };
}

export type DecisionResult =
  | {
      ok: true;
      resource: {
        id: string;
        status: ResourceStatus;
        reviewNote: string | null;
        reviewedAt: Date | null;
      };
    }
  | { ok: false; response: NextResponse };

export async function applyResourceDecision(params: {
  resourceId: string;
  action: DecisionAction;
  actorId: string;
  reviewNote?: string | null;
}): Promise<DecisionResult> {
  const { resourceId, action, actorId, reviewNote } = params;
  const existing = await prisma.resource.findFirst({
    where: { id: resourceId, status: { not: "deleted" } },
    select: { id: true, status: true, reviewNote: true },
  });
  if (!existing) {
    return { ok: false, response: apiError("NOT_FOUND", "资源不存在", 404) };
  }
  if (!ALLOWED_SOURCES[action].includes(existing.status)) {
    return {
      ok: false,
      response: apiError("CONFLICT", `当前状态 ${existing.status} 不允许执行 ${action}`, 409),
    };
  }

  const nextStatus = NEXT_STATUS[action];
  const note = reviewNote?.trim() || null;
  const updated = await prisma.resource.update({
    where: { id: resourceId },
    data: {
      status: nextStatus,
      reviewNote: note,
      reviewedById: actorId,
      reviewedAt: new Date(),
    },
    select: { id: true, status: true, reviewNote: true, reviewedAt: true },
  });

  await writeAuditLog({
    actorId,
    action,
    targetType: "resource",
    targetId: resourceId,
    detail: {
      from: existing.status,
      to: nextStatus,
      ...(note ? { reviewNote: note } : {}),
    },
  });

  return { ok: true, resource: updated };
}
