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
  }, [id, name, tagline, iconUrl, categoryName]);
  return null;
}
