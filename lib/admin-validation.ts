import { ReportStatus, ResourceStatus, UserRole, UserStatus } from "@prisma/client";
import { z } from "zod";

export const uuidSchema = z.string().uuid("ID 不合法");

export const queryRecordSchema = (request: Request): Record<string, string> => {
  const params = new URL(request.url).searchParams;
  const record: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    if (value.trim() !== "") record[key] = value.trim();
  }
  return record;
};

const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD");

export const adminResourceQuerySchema = z.object({
  status: z.nativeEnum(ResourceStatus).optional(),
  category: uuidSchema.optional(),
  from: dateField.optional(),
  to: dateField.optional(),
  keyword: z.string().max(120).optional(),
  ...pageFields,
});

export const rejectSchema = z.object({
  reviewNote: z.string().trim().min(1, "驳回原因必填").max(2000, "驳回原因过长"),
});

export const decisionNoteSchema = z.object({
  reviewNote: z.string().trim().max(2000, "审核备注过长").optional().nullable(),
});

export const batchActionSchema = z
  .object({
    action: z.enum(["approve", "reject", "remove"]),
    ids: z.array(uuidSchema).min(1, "至少选择一条资源").max(100, "单次最多 100 条"),
    reviewNote: z.string().trim().max(2000, "审核备注过长").optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "reject" && !value.reviewNote?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "批量驳回必须填写原因",
        path: ["reviewNote"],
      });
    }
  });

export const featureSchema = z
  .object({
    featured: z.boolean().optional(),
    pinned: z.boolean().optional(),
  })
  .refine((value) => value.featured !== undefined || value.pinned !== undefined, {
    message: "请提供 featured 或 pinned 字段",
  });

export const adminReportQuerySchema = z.object({
  status: z.nativeEnum(ReportStatus).optional(),
  keyword: z.string().max(120).optional(),
  ...pageFields,
});

export const reportHandleSchema = z.object({
  status: z.enum(["resolved", "dismissed"]),
  note: z.string().trim().max(2000, "处理备注过长").optional().nullable(),
});

export const adminUserQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  keyword: z.string().max(120).optional(),
  ...pageFields,
});

export const adminUserUpdateSchema = z
  .object({
    role: z.nativeEnum(UserRole).optional(),
    status: z.nativeEnum(UserStatus).optional(),
  })
  .refine((value) => value.role !== undefined || value.status !== undefined, {
    message: "请提供 role 或 status 字段",
  });

export const adminLogQuerySchema = z.object({
  action: z.string().max(50).optional(),
  targetType: z.enum(["resource", "user", "report"]).optional(),
  actorId: uuidSchema.optional(),
  keyword: z.string().max(120).optional(),
  ...pageFields,
});
