"use client";

import { LogoutButton } from "@/components/LogoutButton";
import StaggeredMenu, {
  type StaggeredMenuItem,
} from "@/components/layout/StaggeredMenu/StaggeredMenu";

/** 站点头部移动端（<lg）菜单：右上角按钮 + 交错展开面板。 */
export function SiteMenu({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean }) {
  const items: StaggeredMenuItem[] = [
    { label: "资源列表", link: "/resources" },
    { label: "在线工具", link: "/tools" },
    { label: "浏览历史", link: "/history" },
    signedIn ? { label: "用户中心", link: "/me" } : { label: "登录", link: "/login" },
    ...(signedIn ? [{ label: "我的下载", link: "/me/downloads" }] : []),
    ...(isAdmin ? [{ label: "后台管理", link: "/admin" }] : []),
  ];

  return (
    <StaggeredMenu
      className="lg:hidden"
      ariaLabel="移动端主导航"
      items={items}
      colors={["var(--border-strong)", "var(--surface)"]}
      accentColor="var(--primary)"
      footer={signedIn ? <LogoutButton /> : undefined}
    />
  );
}
