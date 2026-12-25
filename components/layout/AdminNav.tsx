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
                  "inline-flex h-10 shrink-0 items-center rounded-sm border-l-2 px-2.5 text-13 transition-colors duration-120 ease-out sm:h-8",
                  active
                    ? "border-primary bg-primary-tint font-medium text-primary-hover"
                    : "border-transparent text-ink-secondary hover:border-line-strong hover:bg-subtle hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <aside aria-label="后台导航" className="hidden w-sidebar shrink-0 lg:block">
        <div className="sticky top-[68px] rounded-md border border-line bg-surface p-2">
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
                    "border-l-2 px-2.5 py-1.5 text-13 transition-[color,background-color,border-color,transform] duration-120 ease-out",
                    active
                      ? "border-primary bg-primary-tint font-medium text-primary-hover"
                      : "border-transparent text-ink-secondary hover:border-line-strong hover:bg-subtle hover:text-ink motion-safe:hover:translate-x-0.5",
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
