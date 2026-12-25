"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { SiteLogo } from "@/components/brand/SiteLogo";
import { LogoutButton } from "@/components/LogoutButton";
import { SiteMenu } from "@/components/layout/SiteMenu";
import { Button } from "@/components/ui/button";

type SiteHeaderUser = {
  role?: string | null;
} | null;

export type HeaderNavData = {
  categories: { id: string; name: string; slug: string }[];
  picks: { id: string; name: string; tagline: string; cover: string | null }[];
};

type MenuKey = "works" | "categories" | "tools";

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
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // 路由切换后自动收起下拉面板
  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => setOpenMenu(null), 160);
  }, [cancelClose]);

  if (isHome) {
    const panelOpen = openMenu !== null;

    return (
      <div
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        className="fixed inset-x-0 top-0 z-50"
      >
        <header
          className={`transition-colors duration-300 ${
            panelOpen
              ? "bg-[#080b10]/95 backdrop-blur-xl"
              : scrolled
                ? "bg-black/80 backdrop-blur-md"
                : "bg-transparent"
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

            <nav aria-label="首页分区导航" className="hidden items-center gap-9 md:flex">
              {(
                [
                  { key: "works" as const, label: "Works" },
                  { key: "categories" as const, label: "Categories" },
                  { key: "tools" as const, label: "Tools" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-expanded={openMenu === item.key}
                  onMouseEnter={() => {
                    cancelClose();
                    setOpenMenu(item.key);
                  }}
                  onFocus={() => setOpenMenu(item.key)}
                  onClick={() => setOpenMenu(openMenu === item.key ? null : item.key)}
                  className={`py-5 text-xs tracking-wide transition-colors ${
                    openMenu === item.key ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <a
                href="#vision"
                onMouseEnter={() => {
                  cancelClose();
                  scheduleClose();
                }}
                className="py-5 text-xs tracking-wide text-white/80 transition-colors hover:text-white"
              >
                Vision
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <Link
                href="/submit"
                className="hidden rounded-full border border-white/45 bg-black/25 px-4 py-1.5 text-xs text-white transition-colors hover:border-white hover:bg-white hover:text-black lg:inline-flex"
              >
                提交资源
              </Link>
              {user ? (
                <>
                  <Link
                    href={user.role === "admin" ? "/admin" : "/me"}
                    className="hidden text-xs text-white/85 hover:text-white lg:inline"
                  >
                    {user.role === "admin" ? "后台" : "用户中心"}
                  </Link>
                  <span className="hidden lg:inline-flex [&_button]:text-white/80 [&_button:hover]:text-white">
                    <LogoutButton />
                  </span>
                </>
              ) : (
                <Link
                  href="/login"
                  className="hidden text-xs text-white/85 hover:text-white lg:inline"
                >
                  登录
                </Link>
              )}
              <SiteMenu signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
            </div>
          </div>
        </header>

        {/* 苹果官网式悬停展开面板（高度与透明度缓动，移出延迟关闭，Esc 可关） */}
        <div
          className={`hidden overflow-hidden border-t border-white/[0.07] bg-[#080b10]/95 backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.28,0.11,0.32,1)] md:block ${
            panelOpen
              ? "max-h-[440px] opacity-100 shadow-[0_40px_80px_rgba(0,0,0,0.6)]"
              : "pointer-events-none max-h-0 opacity-0"
          }`}
          aria-hidden={!panelOpen}
        >
          <div className="mx-auto max-w-[1160px] px-8 pb-12 pt-9">
            {openMenu === "works" ? (
              <div className="grid grid-cols-12 gap-12">
                <div className="col-span-4">
                  <p className="text-[11px] tracking-wider text-white/45">探索精选</p>
                  <ul className="mt-4 space-y-3.5">
                    <li>
                      <a
                        href="#works"
                        onClick={() => setOpenMenu(null)}
                        className="text-2xl font-semibold tracking-tight text-white/90 transition-colors hover:text-white"
                      >
                        本周收录刊
                      </a>
                    </li>
                    <li>
                      <Link
                        href="/resources?sort=rating"
                        className="text-2xl font-semibold tracking-tight text-white/90 transition-colors hover:text-white"
                      >
                        高分精选
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/resources?sort=latest"
                        className="text-2xl font-semibold tracking-tight text-white/90 transition-colors hover:text-white"
                      >
                        最新收录
                      </Link>
                    </li>
                    <li>
                      <a
                        href="#index"
                        onClick={() => setOpenMenu(null)}
                        className="text-2xl font-semibold tracking-tight text-white/90 transition-colors hover:text-white"
                      >
                        10 日热榜
                      </a>
                    </li>
                  </ul>
                </div>
                <div className="col-span-8">
                  <p className="text-[11px] tracking-wider text-white/45">代表工具</p>
                  <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-5">
                    {navData.picks.slice(0, 4).map((p) => (
                      <Link
                        key={p.id}
                        href={`/resources/${p.id}`}
                        className="group flex items-center gap-3.5"
                      >
                        <span className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-white/10 bg-[#11161e]">
                          {p.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.cover} alt="" className="h-full w-full object-cover" />
                          ) : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-white group-hover:text-[#8fb0ff]">
                            {p.name}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-white/50">
                            {p.tagline}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {openMenu === "categories" ? (
              <div className="grid grid-cols-12 gap-12">
                <div className="col-span-5">
                  <p className="text-[11px] tracking-wider text-white/45">按分类浏览</p>
                  <ul className="mt-4 space-y-3.5">
                    {navData.categories.slice(0, 5).map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/resources?category=${encodeURIComponent(c.slug)}`}
                          className="text-2xl font-semibold tracking-tight text-white/90 transition-colors hover:text-white"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-7">
                  <p className="text-[11px] tracking-wider text-white/45">全部目录</p>
                  <ul className="mt-4 grid grid-cols-2 gap-x-10 gap-y-3">
                    {navData.categories.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/resources?category=${encodeURIComponent(c.slug)}`}
                          className="text-sm text-white/70 transition-colors hover:text-white"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                    <li>
                      <Link
                        href="/resources"
                        className="text-sm font-medium text-[#8fb0ff] hover:text-white"
                      >
                        查看全部资源 →
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            ) : null}

            {openMenu === "tools" ? (
              <div className="grid grid-cols-12 gap-12">
                <div className="col-span-5">
                  <p className="text-[11px] tracking-wider text-white/45">工具与创作</p>
                  <ul className="mt-4 space-y-3.5">
                    <li>
                      <Link
                        href="/tools"
                        className="text-2xl font-semibold tracking-tight text-white/90 hover:text-white"
                      >
                        在线工具
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/resources"
                        className="text-2xl font-semibold tracking-tight text-white/90 hover:text-white"
                      >
                        资源库检索
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/submit"
                        className="text-2xl font-semibold tracking-tight text-white/90 hover:text-white"
                      >
                        提交新资源
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="col-span-7">
                  <p className="text-[11px] tracking-wider text-white/45">常用入口</p>
                  <ul className="mt-4 space-y-3 text-sm">
                    <li>
                      <Link href="/history" className="text-white/70 hover:text-white">
                        浏览历史
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={user ? "/me" : "/login"}
                        className="text-white/70 hover:text-white"
                      >
                        {user ? "用户中心" : "登录 / 注册"}
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="资源收录站 首页"
          className="flex h-10 shrink-0 items-center text-ink transition-colors duration-120 ease-out hover:text-primary"
        >
          <SiteLogo className="h-8 w-auto" />
        </Link>

        <nav aria-label="主导航" className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="sm" className="hidden h-10 px-3 lg:inline-flex">
            <Link href="/resources">资源列表</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="hidden h-10 px-3 lg:inline-flex">
            <Link href="/tools">在线工具</Link>
          </Button>
          <Button asChild variant="outline" size="md" className="hidden h-10 px-3 lg:inline-flex">
            <Link href="/history">浏览历史</Link>
          </Button>
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-10 px-3 lg:inline-flex">
                <Link href="/me">用户中心</Link>
              </Button>
              {user.role === "admin" && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="hidden h-10 px-3 lg:inline-flex"
                >
                  <Link href="/admin">后台</Link>
                </Button>
              )}
              <span className="hidden lg:inline-flex">
                <LogoutButton />
              </span>
            </>
          ) : (
            <Button asChild size="md" className="hidden h-10 px-4 lg:inline-flex">
              <Link href="/login">登录</Link>
            </Button>
          )}
          <SiteMenu signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
        </nav>
      </div>
    </header>
  );
}
