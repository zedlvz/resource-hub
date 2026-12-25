"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

import PillNav, { type PillNavItem } from "@/components/layout/PillNav/PillNav";
import type { FilterValues } from "@/components/ResourceFilters";

export function ResourcesSortTabs({ values, sort }: { values: FilterValues; sort: string }) {
  const hrefFor = (targetSort: string) => {
    const params = new URLSearchParams();
    if (values.keyword.trim()) params.set("keyword", values.keyword.trim());
    if (values.category) params.set("category", values.category);
    if (values.type) params.set("type", values.type);
    if (values.platform) params.set("platform", values.platform);
    if (values.license) params.set("license", values.license);
    if (targetSort !== "latest") params.set("sort", targetSort);
    return params.size ? `/resources?${params.toString()}` : "/resources";
  };

  const items: PillNavItem[] = [
    { label: "最新", href: hrefFor("latest") },
    { label: "热门", href: hrefFor("hot") },
    { label: "高分", href: hrefFor("rating") },
  ];
  const activeItem = sort === "hot" ? items[1] : sort === "rating" ? items[2] : items[0];
  const navStyle = { "--pn-h": "40px", "--pn-inner": "32px" } as CSSProperties;

  return (
    <PillNav
      ariaLabel="资源排序"
      items={items}
      activeHref={activeItem.href}
      linkComponent={Link}
      theme="dark"
      layout="joined"
      size="sm"
      surface="solid"
      itemStyle="plain"
      indicator="dot"
      hoverEffect="glide"
      highlightColor="#e0343a"
      highlightTextColor="#ffffff"
      barColor="var(--dusk-surface)"
      textColor="var(--dusk-secondary)"
      intro={false}
      collapse="never"
      className="w-fit"
      style={navStyle}
    />
  );
}
