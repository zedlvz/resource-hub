import { NextResponse } from "next/server";

import { apiError, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

const ONLINE_WINDOW_MS = 45_000;

export async function GET() {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);

  const devices = await prisma.downloadDevice.findMany({
    where: { userId: user.id, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      appVersion: true,
      lastSeenAt: true,
      createdAt: true,
    },
  });

  const now = Date.now();
  return NextResponse.json({
    items: devices.map((device) => ({
      ...device,
      online: device.lastSeenAt !== null && now - device.lastSeenAt.getTime() <= ONLINE_WINDOW_MS,
    })),
  });
}
