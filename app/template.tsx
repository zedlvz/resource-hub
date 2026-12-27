"use client";

import { usePathname } from "next/navigation";

/**
 * 公开内页统一 380ms 入场淡入（起始 opacity 0.65，首帧即可读）；
 * 后台与 /403 保持完全静态，不做入场位移/透明度动画。
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const calm =
    pathname.startsWith("/admin") ||
    pathname === "/403" ||
    pathname === "/" ||
    pathname === "/resources" ||
    /^\/resources\/[^/]+$/.test(pathname);
  return <div className={calm ? undefined : "lab-page-enter"}>{children}</div>;
}
