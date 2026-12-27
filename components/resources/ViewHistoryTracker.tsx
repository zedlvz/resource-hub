"use client";

import { useEffect } from "react";
import { recordView } from "@/lib/view-history";

export function ViewHistoryTracker(props: {
  id: string;
  name: string;
  tagline: string;
  iconUrl: string | null;
  categoryName: string;
}) {
  const { id, name, tagline, iconUrl, categoryName } = props;
  useEffect(() => {
    recordView({ id, name, tagline, iconUrl, categoryName });
    // 本地探索足迹（纯前端，不发请求）：画廊角落 EXPLORED n / total
    try {
      const key = "rh-explored-ids";
      const raw = JSON.parse(window.localStorage.getItem(key) || "[]") as unknown;
      const ids = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
      if (!ids.includes(id)) {
        ids.push(id);
        window.localStorage.setItem(key, JSON.stringify(ids.slice(-2000)));
      }
    } catch {
      // 忽略存储异常
    }
  }, [id, name, tagline, iconUrl, categoryName]);
  return null;
}
