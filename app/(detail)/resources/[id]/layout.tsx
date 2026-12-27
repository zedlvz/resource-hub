import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type Props = {
  children: ReactNode;
  params: Promise<{ id: string }>;
};

/**
 * 详情权限前置守卫：位于 (content)/loading.tsx 与 app/resources/loading.tsx 的
 * Suspense 边界之外，确保未公开资源在响应头冲刷前抛出 notFound()，返回真实 HTTP 404。
 * 此处只做轻量只读检查，浏览计数与详情查询仍由 page.tsx 的 getResourceDetail 完成。
 */
export default async function ResourceDetailLayout({ children, params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const row = await prisma.resource.findUnique({
    where: { id },
    select: { status: true, submitterId: true },
  });
  if (!row) notFound();

  if (row.status !== "approved") {
    const user = await requireUser();
    const allowed = user && (user.role === "admin" || user.id === row.submitterId);
    if (!allowed) notFound();
  }

  return children;
}
