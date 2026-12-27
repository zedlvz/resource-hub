"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LogoutButton } from "@/components/LogoutButton";

type Props = { user: { role?: string | null } | null };

const NAV_LINK =
  "relative z-10 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white";

/**
 * 沉浸式三路由顶部导航：
 * - 桌面端：RESOURCE / HUB + INDEX | TOOLS | SUBMIT | MORE 玻璃胶囊
 * - 手机端（<md）：只留 INDEX + MENU（TOOLS / SUBMIT / MORE / 个人入口全部收进 MENU 抽屉），右侧留安全边距
 */
export function SpatialNav({ user }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[120] flex items-start justify-between gap-3 px-5 py-5 sm:px-8 sm:py-7">
      {/* 顶部暗场渐隐：章节文字滚到顶部 HUD 下方时先沉入暗场 */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-[#050608]/90 via-[#050608]/50 to-transparent"
      />
      <Link
        href="/"
        data-spatial-hud-interactive=""
        className="pointer-events-auto group flex shrink-0 items-center gap-2.5 rounded-full px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <span className="relative flex size-6 shrink-0 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-white/35 transition-transform duration-500 group-hover:rotate-90" />
          <span className="size-1.5 rounded-full bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
        </span>
        <span className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.28em] text-white/75 transition-colors group-hover:text-white">
          RESOURCE / HUB
        </span>
      </Link>

      <div
        className="pointer-events-auto relative flex shrink-0 items-center gap-2"
        data-spatial-hud-interactive=""
      >
        <nav
          aria-label="沉浸导航"
          className="group relative flex h-9 items-center gap-0.5 overflow-hidden rounded-full border border-white/15 bg-[#080b0d]/75 px-1.5 shadow-[0_8px_36px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          {/* 流光细线 */}
          <span
            aria-hidden="true"
            className="spatial-pill-sheen pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2"
          />
          <Link
            href="/resources"
            aria-current={pathname.startsWith("/resources") ? "page" : undefined}
            className={NAV_LINK}
          >
            INDEX
          </Link>
          <span aria-hidden="true" className="hidden h-3 w-px bg-white/15 md:block" />
          <Link href="/tools" className={`${NAV_LINK} hidden md:inline-flex`}>
            TOOLS
          </Link>
          <span aria-hidden="true" className="hidden h-3 w-px bg-white/15 md:block" />
          <Link href="/submit" className={`${NAV_LINK} hidden md:inline-flex`}>
            SUBMIT
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-label="更多入口"
            onClick={() => setOpen((v) => !v)}
            className="relative z-10 hidden rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white md:inline-flex"
          >
            MORE
          </button>
          <span aria-hidden="true" className="h-3 w-px bg-white/15 md:hidden" />
          <button
            type="button"
            aria-expanded={open}
            aria-label="打开菜单"
            onClick={() => setOpen((v) => !v)}
            className="relative z-10 inline-flex rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white md:hidden"
          >
            MENU
          </button>
        </nav>

        {open ? (
          <div className="absolute right-0 top-12 w-48 rounded-xl border border-white/15 bg-[#090d10]/90 p-2 shadow-2xl backdrop-blur-2xl">
            {[
              { href: "/tools", label: "工具集 TOOLS", mobileOnly: true },
              { href: "/submit", label: "提交资源 SUBMIT", mobileOnly: true },
              { href: "/me", label: "个人中心" },
              { href: "/history", label: "浏览历史" },
              { href: "/copyright", label: "版权与致谢" },
              ...(user?.role === "admin"
                ? [{ href: "/admin", label: "管理后台", mobileOnly: false }]
                : []),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`${item.mobileOnly ? "md:hidden" : ""} block rounded-lg px-3 py-2 font-mono text-[11px] tracking-wider text-white/75 transition-colors hover:bg-white/10 hover:text-white`}
              >
                {item.label}
              </Link>
            ))}
            <div className="my-1 h-px bg-white/10" />
            {user ? (
              <div className="[&_button]:w-full [&_button]:rounded-lg [&_button]:px-3 [&_button]:py-2 [&_button]:text-left [&_button]:font-mono [&_button]:text-[11px] [&_button]:tracking-wider [&_button]:text-white/70">
                <LogoutButton />
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 font-mono text-[11px] tracking-wider text-white/70 hover:bg-white/10 hover:text-white"
              >
                登录 / 注册
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
}
