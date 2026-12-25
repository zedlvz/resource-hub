import { NextResponse } from "next/server";

import { apiError, readJson, requireAdmin, zodErrorResponse } from "@/lib/api";
import { decisionNoteSchema, uuidSchema } from "@/lib/admin-validation";
import { applyResourceDecision } from "@/lib/admin-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error ?? apiError("UNAUTHORIZED", "请先登录", 401);

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return apiError("VALIDATION", "资源 ID 不合法", 400, "id");

  const parsed = decisionNoteSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const result = await applyResourceDecision({
    resourceId: id,
    action: "restore",
    actorId: user.id,
    reviewNote: parsed.data.reviewNote,
  });
  if (!result.ok) return result.response;
  return NextResponse.json({ resource: result.resource });
}
