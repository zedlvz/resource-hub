"use client";

import { usePathname } from "next/navigation";

import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { SpatialNav } from "@/components/spatial/hud/SpatialNav";
import { cn } from "@/lib/utils";

interface SiteFrameProps {
  header: React.ReactNode;
  headerUser: { role?: string | null } | null;
  footer: React.ReactNode;
  children: React.ReactNode;
}

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email"];

/**
 * 公开页统一单一 JSX 树：AmbientBackground、header、main、footer 的位置与 key 恒定。
 * 沉浸式三路由改由常驻 SpatialProvider 的 WebGL 世界承载视觉，SiteFrame 只提供 DOM 叠层。
 */
export function SiteFrame({ header, headerUser, footer, children }: SiteFrameProps) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return <>{children}</>;
  }

  if (pathname === "/403") {
    return <div className="min-h-screen bg-canvas text-ink">{children}</div>;
  }

  const isHome = pathname === "/";
  const isAuth = AUTH_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
  const immersive = isHome || pathname === "/resources" || /^\/resources\/[^/]+$/.test(pathname);

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-transparent text-ink">
      <AmbientBackground key="ambient-background" lowIntensity={isAuth} />
      <div key="site-header" className="relative z-50">
        {immersive ? <SpatialNav user={headerUser} /> : header}
      </div>
      <main
        key="site-main"
        className={cn(
          "relative z-10 min-w-0 flex-1",
          immersive && "w-full",
          isAuth && "flex items-center justify-center px-4 pb-12 pt-24 sm:px-6",
          !isHome &&
            !isAuth &&
            !immersive &&
            "mx-auto w-full max-w-[1360px] px-4 pb-16 pt-24 sm:px-6 lg:px-8",
        )}
      >
        {children}
      </main>
      {immersive ? null : (
        <div key="site-footer" className="relative z-10">
          {footer}
        </div>
      )}
    </div>
  );
}
