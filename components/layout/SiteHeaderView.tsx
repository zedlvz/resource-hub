"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { LogoutButton } from "@/components/LogoutButton";
import { SiteMenu } from "@/components/layout/SiteMenu";
import { displayCategoryName } from "@/lib/category-display";

type SiteHeaderUser = {
  role?: string | null;
} | null;

export type HeaderNavData = {
  categories: { id: string; name: string; slug: string }[];
  picks: { id: string; name: string; tagline: string; cover: string | null }[];
};

const NAV_LINK_CLS =
  "micro-press micro-press-sm rounded-md py-5 text-xs tracking-wide transition-colors";

/**
 * 全站桌面顶栏。
 * 入口唯一性原则：每个功能/页面在顶栏只出现一次，悬停面板不重复顶栏/侧栏/页脚已有入口。
 */
export function SiteHeaderView({
  user,
  navData,
}: {
  user: SiteHeaderUser;
  navData: HeaderNavData;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // 路由切换后自动收起分类面板
  useEffect(() => {
    setCatOpen(false);
  }, [pathname]);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => setCatOpen(false), 160);
  }, [cancelClose]);

  const solid = !isHome || scrolled || catOpen;

  const renderHomeHash = (hash: string, label: string) => {
    const cls = `${NAV_LINK_CLS} text-white/80 hover:text-white`;
    const close = () => setCatOpen(false);
    return isHome ? (
      <a
        href={`#${hash}`}
        onMouseEnter={() => {
          cancelClose();
          close();
        }}
        className={cls}
      >
        {label}
      </a>
    ) : (
      <Link
        href={`/#${hash}`}
        onMouseEnter={() => {
          cancelClose();
          close();
        }}
        className={cls}
      >
        {label}
      </Link>
    );
  };

  return (
    <div
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
      className="fixed inset-x-0 top-0 z-50"
    >
      <header
        className={`border-b transition-all duration-300 ${
          solid ? "border-white/[0.07] bg-[#06090e]" : "border-transparent bg-transparent"
        }`}
      >
        <div className="relative flex h-16 items-center justify-between px-6 lg:px-8">
          <Link
            href="/"
            aria-label="资源收录站 首页"
            className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-80"
          >
            <svg viewBox="0 0 32 30" className="h-5 w-6" aria-hidden="true">
              <path
                d="M16 2 L30 28 H2 Z M16 11 L22.5 24 H9.5 Z"
                fill="currentColor"
                fillRule="evenodd"
              />
            </svg>
            <span className="text-sm font-extrabold tracking-tight">RESOURCE</span>
          </Link>

          {/* 桌面主导航（md 及以上显示；与 SiteMenu 的 md:hidden 严格互斥） */}
          <nav aria-label="主导航" className="hidden items-center gap-5 md:flex lg:gap-7">
            {renderHomeHash("works", "Works")}

            <button
              type="button"
              aria-expanded={catOpen}
              onMouseEnter={() => {
                cancelClose();
                setCatOpen(true);
              }}
              onFocus={() => setCatOpen(true)}
              onClick={() => setCatOpen((v) => !v)}
              className={`${NAV_LINK_CLS} ${catOpen ? "text-white" : "text-white/80 hover:text-white"}`}
            >
              Categories
            </button>

            <Link
              href="/resources"
              className={`${NAV_LINK_CLS} ${
                pathname === "/resources"
                  ? "font-medium text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Index
            </Link>
            <Link
              href="/tools"
              className={`${NAV_LINK_CLS} ${
                pathname.startsWith("/tools")
                  ? "font-medium text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Tools
            </Link>
            <Link
              href="/me/downloads"
              className={`${NAV_LINK_CLS} ${
                pathname.startsWith("/me/downloads")
                  ? "font-medium text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              下载中心
            </Link>
            <Link
              href="/history"
              className={`${NAV_LINK_CLS} ${
                pathname === "/history"
                  ? "font-medium text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              浏览历史
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/submit"
              className="hidden rounded-md border border-white/35 px-4 py-1.5 text-xs text-white transition-colors hover:border-white hover:bg-white hover:text-black md:inline-flex"
            >
              提交资源
            </Link>
            {user ? (
              <>
                <Link
                  href="/me"
                  className="hidden text-xs text-white/85 hover:text-white md:inline"
                >
                  用户中心
                </Link>
                <span className="hidden text-white/80 md:inline-flex [&_button]:text-white/80 [&_button:hover]:text-white">
                  <LogoutButton />
                </span>
              </>
            ) : (
              <Link
                href="/login"
                className="hidden text-xs text-white/85 hover:text-white md:inline"
              >
                登录
              </Link>
            )}
            <SiteMenu signedIn={Boolean(user)} />
          </div>
        </div>
      </header>

      {/* Categories 唯一悬停面板：每个分类仅列出一次，不重复顶栏 Index/下载中心/提交等入口 */}
      <div
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("a")) setCatOpen(false);
        }}
        className={`hidden overflow-hidden border-t bg-[#080b10] transition-all duration-500 ease-[cubic-bezier(0.28,0.11,0.32,1)] md:block ${
          catOpen
            ? "max-h-[360px] border-white/[0.07] opacity-100 shadow-[0_40px_80px_rgba(0,0,0,0.6)]"
            : "pointer-events-none invisible max-h-0 border-transparent opacity-0"
        }`}
        aria-hidden={!catOpen}
      >
        <div className="mx-auto max-w-[1160px] px-8 pb-10 pt-8">
          <p className="text-[11px] tracking-wider text-white/45">按分类浏览资源库</p>
          <ul className="mt-5 grid grid-cols-3 gap-x-10 gap-y-4 xl:grid-cols-4">
            {navData.categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/resources?category=${encodeURIComponent(c.slug)}`}
                  className="text-base font-medium text-white/85 transition-colors hover:text-white"
                >
                  {displayCategoryName(c.slug, c.name)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
