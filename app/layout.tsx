import type { Metadata } from "next";
import { Suspense } from "react";

import { PageTransition } from "@/components/layout/PageTransition";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SpatialProvider } from "@/components/spatial/SpatialProvider";
import { requireUser } from "@/lib/api";
import "./globals.css";

export const metadata: Metadata = {
  title: "资源收录站",
  description: "resource-hub",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  return (
    <html lang="zh-CN">
      <body className="font-sans">
        <SpatialProvider>
          <SiteFrame
            header={<SiteHeader />}
            headerUser={user ? { role: user.role } : null}
            footer={<SiteFooter />}
          >
            {children}
          </SiteFrame>
          <Suspense fallback={null}>
            <PageTransition />
          </Suspense>
        </SpatialProvider>
      </body>
    </html>
  );
}
