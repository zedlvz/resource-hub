import type { UserRole, UserStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION"
  | "LINK_INVALID"
  | "DUPLICATE_RESOURCE"
  | "RATE_LIMITED"
  | "INTERNAL"
  | "NOT_FOUND"
  | "CONFLICT";

export function apiError(code: ApiErrorCode, message: string, status: number, field?: string) {
  return NextResponse.json({ error: { code, message, ...(field ? { field } : {}) } }, { status });
}

export function zodErrorResponse(error: ZodError) {
  const first = error.issues[0];
  return apiError("VALIDATION", first?.message ?? "参数校验失败", 400, first?.path.join("."));
}

export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export type SessionUser = {
  id: string;
  email: string;
  nickname: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
};

export async function requireUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      nickname: true,
      role: true,
      status: true,
      emailVerified: true,
    },
  });
  if (!user || user.status !== "active") return null;
  return user;
}

export async function requireAdmin(): Promise<{
  user: SessionUser | null;
  error: ReturnType<typeof apiError> | null;
}> {
  const user = await requireUser();
  if (!user) return { user: null, error: apiError("UNAUTHORIZED", "请先登录", 401) };
  if (user.role !== "admin") {
    return { user: null, error: apiError("FORBIDDEN", "仅管理员可访问", 403) };
  }
  return { user, error: null };
}

export function parsePagination(request: Request): {
  page: number;
  pageSize: number;
  skip: number;
} {
  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20),
  );
  return { page, pageSize, skip: (page - 1) * pageSize };
}
