import Link from "next/link";
import { SiteLogo } from "@/components/brand/SiteLogo";
import { LogoutButton } from "@/components/LogoutButton";
import { SiteMenu } from "@/components/layout/SiteMenu";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/api";

export async function SiteHeader() {
  const user = await requireUser();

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
