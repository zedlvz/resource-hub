"use client";

import type { ReactNode } from "react";

import { ClickSparkWrap } from "@/components/effects/MotionPrimitives";
import { ResourceFilters, type FilterValues } from "@/components/ResourceFilters";

export function ResourceFiltersMotion({
  values,
  categories,
  licenses,
}: {
  values: FilterValues;
  categories: { slug: string; name: string }[];
  licenses: string[];
}) {
  const wrapActions = (node: ReactNode) => <ClickSparkWrap>{node}</ClickSparkWrap>;
  return (
    <ResourceFilters
      values={values}
      categories={categories}
      licenses={licenses}
      hideSort
      actionWrapper={wrapActions}
    />
  );
}
