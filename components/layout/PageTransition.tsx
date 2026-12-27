"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * 跨页顶部银白进度线：
 * - 仅对真实页面跳转链接触发；忽略非左键/修饰键、新窗口、download、外链、/api/、/admin 与纯 #hash 锚点；
 * - 路由 pathname/search 变化后收尾淡出，配合 app/template.tsx 380ms 纯透明度入场。
 */
export function PageTransition() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    const clearTimers = () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    };

    const finish = () => {
      const bar = barRef.current;
      if (!bar) return;
      clearTimers();
      bar.style.transition =
        "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out 120ms";
      bar.style.transform = "scaleX(1)";
      bar.style.opacity = "0";
      timersRef.current.push(
        setTimeout(() => {
          busyRef.current = false;
          if (bar) {
            bar.style.transition = "none";
            bar.style.transform = "scaleX(0.04)";
          }
        }, 420),
      );
    };

    const start = () => {
      const bar = barRef.current;
      if (!bar || busyRef.current) return;
      busyRef.current = true;
      clearTimers();
      bar.style.transition = "none";
      bar.style.opacity = "1";
      bar.style.transform = "scaleX(0.04)";
      void bar.offsetWidth;
      bar.style.transition =
        "transform 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out";
      bar.style.transform = "scaleX(0.78)";
      timersRef.current.push(
        setTimeout(() => {
          if (busyRef.current) finish();
        }, 8000),
      );
    };

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      start();
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (!busyRef.current) return;
    const bar = barRef.current;
    if (!bar) return;
    busyRef.current = false;
    bar.style.transition =
      "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out 100ms";
    bar.style.transform = "scaleX(1)";
    bar.style.opacity = "0";
    const t = setTimeout(() => {
      if (bar) {
        bar.style.transition = "none";
        bar.style.transform = "scaleX(0.04)";
      }
    }, 400);
    return () => clearTimeout(t);
  }, [pathname, searchParams]);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      data-page-progress=""
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left opacity-0"
      style={{
        background: "#f4f6fa",
        transform: "scaleX(0.04)",
      }}
    />
  );
}
