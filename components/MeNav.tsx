"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

import PillNav, { type PillNavItem } from "@/components/layout/PillNav/PillNav";

const NAV_ITEMS: PillNavItem[] = [
  { href: "/me", label: "概览" },
  { href: "/me/submissions", label: "我的提交" },
  { href: "/me/favorites", label: "我的收藏" },
  { href: "/me/ratings", label: "我的评分" },
  { href: "/me/reports", label: "我的举报" },
  { href: "/me/downloads", label: "我的下载" },
  { href: "/submit", label: "提交资源" },
];

const NAV_STYLE = { "--pn-h": "48px", "--pn-inner": "40px" } as CSSProperties;

export function MeNav() {
  const pathname = usePathname();

  return (
    <PillNav
      ariaLabel="用户中心导航"
      items={NAV_ITEMS}
      activeHref={pathname}
      linkComponent={Link}
      theme="light"
      layout="joined"
      size="sm"
      surface="solid"
      itemStyle="plain"
      indicator="dot"
      hoverEffect="glide"
      highlightColor="var(--primary)"
      highlightTextColor="var(--surface)"
      barColor="var(--surface)"
      textColor="var(--ink-secondary)"
      intro={false}
      collapse="auto"
      className="w-full sm:w-auto"
      style={NAV_STYLE}
    />
  );
}
