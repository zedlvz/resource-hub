"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

import PillNav, { type PillNavItem } from "@/components/layout/PillNav/PillNav";

// 下载中心、提交资源、退出登录均只在顶栏出现一次；此处仅保留用户中心子页面入口
const BASE_NAV_ITEMS: PillNavItem[] = [
  { href: "/me", label: "概览" },
  { href: "/me/submissions", label: "我的提交" },
  { href: "/me/favorites", label: "我的收藏" },
  { href: "/me/ratings", label: "我的评分" },
  { href: "/me/reports", label: "我的举报" },
];

const NAV_STYLE = { "--pn-h": "48px", "--pn-inner": "40px" } as CSSProperties;

export function MeNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const items = isAdmin
    ? [...BASE_NAV_ITEMS, { href: "/admin", label: "后台管理" }]
    : BASE_NAV_ITEMS;

  return (
    <PillNav
      ariaLabel="用户中心导航"
      items={items}
      activeHref={pathname}
      linkComponent={Link}
      theme="dark"
      layout="joined"
      size="sm"
      surface="solid"
      itemStyle="plain"
      indicator="dot"
      hoverEffect="glide"
      highlightColor="var(--accent)"
      highlightTextColor="#06080d"
      barColor="var(--surface)"
      textColor="var(--ink-secondary)"
      intro={false}
      collapse="auto"
      className="w-full sm:w-auto"
      style={NAV_STYLE}
    />
  );
}
