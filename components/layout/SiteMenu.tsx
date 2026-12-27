"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { LogoutButton } from "@/components/LogoutButton";
import { cn } from "@/lib/utils";

/** 纯 CSS 缓动移动端菜单（替代原 GSAP StaggeredMenu，消除全站共享包的 GSAP 依赖）。 */
export function SiteMenu({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 仅在 < md 显示（桌面顶栏与右侧按钮全部 md 起显示），因此菜单内每项都是小屏唯一入口
  const items = [
    { label: "精选画廊", link: "/#works" },
    { label: "资源列表", link: "/resources" },
    { label: "在线工具", link: "/tools" },
    { label: "下载中心", link: "/me/downloads" },
    { label: "浏览历史", link: "/history" },
    { label: "提交资源", link: "/submit" },
    signedIn ? { label: "用户中心", link: "/me" } : { label: "登录 / 注册", link: "/login" },
  ];

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "关闭菜单" : "打开菜单"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex size-9 items-center justify-center text-white/85 transition-colors hover:text-white"
      >
        <span className="sr-only">{open ? "关闭" : "菜单"}</span>
        <span
          aria-hidden="true"
          className={cn(
            "absolute h-[1.5px] w-5 bg-current transition-transform duration-300 ease-out",
            open ? "rotate-45" : "-translate-y-1.5",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "absolute h-[1.5px] w-5 bg-current transition-transform duration-300 ease-out",
            open ? "-rotate-45" : "translate-y-1.5",
          )}
        />
      </button>

      <div
        className={cn(
          "fixed left-0 right-0 top-16 z-50 max-h-[calc(100svh-4rem)] origin-top overflow-y-auto border-b border-white/10 bg-[#06090e] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:hidden",
          open
            ? "pointer-events-auto translate-y-0 opacity-100 shadow-[0_30px_60px_rgba(0,0,0,0.65)]"
            : "pointer-events-none invisible -translate-y-2 opacity-0",
        )}
        aria-hidden={!open}
      >
        <nav aria-label="移动端主导航" className="px-6 py-5">
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.link}>
                <Link
                  href={item.link}
                  onClick={() => setOpen(false)}
                  className="block border-b border-white/[0.06] py-3.5 text-base font-medium text-white/90 transition-colors hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {signedIn ? (
            <div className="pt-4 text-white/80 [&_button]:text-white/80">
              <LogoutButton />
            </div>
          ) : null}
        </nav>
      </div>
    </div>
  );
}
