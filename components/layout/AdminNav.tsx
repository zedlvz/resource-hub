"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "概览" },
  { href: "/admin/resources", label: "待审与资源管理" },
  { href: "/admin/reports", label: "举报管理" },
  { href: "/admin/users", label: "用户管理" },
  { href: "/admin/logs", label: "操作日志" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <>
      <nav
        aria-label="后台导航"
        className="-mx-4 border-b border-line bg-surface px-4 py-2 sm:-mx-6 sm:px-6 lg:hidden"
      >
        <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center rounded-md border-l-2 px-2.5 text-13 transition-colors duration-200 ease-out sm:h-8",
                  active
                    ? "border-white bg-white/[0.08] font-medium text-white"
                    : "border-transparent text-ink-secondary hover:border-white/20 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <aside aria-label="后台导航" className="hidden w-sidebar shrink-0 lg:block">
        <div className="sticky top-[68px] rounded-lg border border-white/10 bg-[#0e1217] p-2">
          <div className="px-2.5 pb-1.5 pt-1 text-12 font-medium text-ink-muted">审核后台</div>
          <nav className="flex flex-col">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md border-l-2 px-2.5 py-1.5 text-13 transition-colors duration-200 ease-out",
                    active
                      ? "border-white bg-white/[0.08] font-medium text-white"
                      : "border-transparent text-ink-secondary hover:border-white/20 hover:bg-white/[0.04] hover:text-white",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
