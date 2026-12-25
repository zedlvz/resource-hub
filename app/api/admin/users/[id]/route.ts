import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { adminUserUpdateSchema, uuidSchema } from "@/lib/admin-validation";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return apiError("VALIDATION", "用户 ID 不合法", 400, "id");

  const parsed = adminUserUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, status: true },
  });
  if (!target) return apiError("NOT_FOUND", "用户不存在", 404);

  if (id === user.id) {
    if ((parsed.data.role && parsed.data.role !== "admin") || parsed.data.status === "banned") {
      return apiError("FORBIDDEN", "不能降级或封禁当前管理员账号", 403);
    }
  }
  if (target.role === "admin" && parsed.data.role && parsed.data.role !== "admin") {
    const adminCount = await prisma.user.count({ where: { role: "admin" } });
    if (adminCount <= 1) return apiError("CONFLICT", "不能降级最后一个管理员", 409);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
    select: { id: true, email: true, nickname: true, role: true, status: true },
  });

  if (parsed.data.role && parsed.data.role !== target.role) {
    await writeAuditLog({
      actorId: user.id,
      action: "edit",
      targetType: "user",
      targetId: id,
      detail: { field: "role", from: target.role, to: parsed.data.role },
    });
  }
  if (parsed.data.status && parsed.data.status !== target.status) {
    await writeAuditLog({
      actorId: user.id,
      action: parsed.data.status === "banned" ? "ban" : "unban",
      targetType: "user",
      targetId: id,
      detail: { from: target.status, to: parsed.data.status },
    });
  }

  return NextResponse.json({ user: updated });
}
