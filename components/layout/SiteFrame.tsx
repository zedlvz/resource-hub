"use client";

import { usePathname } from "next/navigation";

interface SiteFrameProps {
  header: React.ReactNode;
  index: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}

/** Admin uses AdminShell (which mounts its own theme-dusk wrapper); 403 uses a standalone dusk shell. */
export function SiteFrame({ header, index, footer, children }: SiteFrameProps) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return <>{children}</>;
  }
  if (pathname === "/403") {
    return <div className="theme-dusk min-h-screen bg-canvas text-ink">{children}</div>;
  }

  const hideIndex = pathname === "/" || pathname === "/tools" || pathname.startsWith("/tools/");

  return (
    <div className="theme-dusk relative isolate flex min-h-screen flex-col bg-canvas text-ink">
      {header}
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        {hideIndex ? null : index}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      {footer}
    </div>
  );
}
