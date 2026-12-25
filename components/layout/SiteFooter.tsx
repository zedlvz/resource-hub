"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LEGAL_LINKS = [
  { href: "/terms", label: "用户协议" },
  { href: "/privacy", label: "隐私政策" },
  { href: "/copyright", label: "版权投诉" },
];

export function SiteFooter() {
  const pathname = usePathname();

  if (pathname === "/") {
    return (
      <footer className="border-t border-white/10 bg-black pb-10 pt-16 text-white sm:pt-24">
        <div className="overflow-hidden px-4 sm:px-8">
          <p
            aria-label="RESOURCE"
            className="select-none text-center font-black leading-[0.86] tracking-[-0.055em] text-white"
            style={{ fontSize: "clamp(3.2rem, 17.6vw, 19rem)" }}
          >
            RESOURCE
          </p>
        </div>

        <div className="mt-16 flex flex-col gap-10 px-6 sm:px-10 lg:flex-row lg:items-end lg:justify-between">
          <nav aria-label="页脚导航" className="flex flex-wrap gap-x-14 gap-y-8 text-xs">
            <ul className="space-y-2.5">
              <li>
                <Link href="/" className="text-white/85 hover:text-white">
                  Top
                </Link>
              </li>
              <li>
                <Link href="/resources?sort=latest" className="text-white/85 hover:text-white">
                  News
                </Link>
              </li>
              <li>
                <a href="#works" className="text-white/85 hover:text-white">
                  Works
                </a>
              </li>
            </ul>
            <ul className="space-y-2.5">
              <li>
                <a href="#vision" className="text-white/85 hover:text-white">
                  Vision
                </a>
              </li>
              <li>
                <a href="#index" className="text-white/85 hover:text-white">
                  Index
                </a>
              </li>
              <li>
                <Link href="/tools" className="text-white/85 hover:text-white">
                  Tools
                </Link>
              </li>
            </ul>
            <ul className="space-y-2.5 text-white/55">
              <li className="text-white/85">Links</li>
              <li>
                <Link href="/resources" className="hover:text-white">
                  资源列表
                </Link>
              </li>
              <li>
                <Link href="/submit" className="hover:text-white">
                  提交资源
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex flex-col gap-3 lg:items-end">
            <nav aria-label="协议与政策" className="flex flex-wrap gap-x-4 text-xs text-white/50">
              {LEGAL_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="hover:text-white">
                  {link.label}
                </Link>
              ))}
            </nav>
            <p className="text-sm font-bold tracking-tight text-white">©2026 Resource Hub, inc.</p>
            <p className="text-[11px] text-white/40">外部链接由第三方提供，访问风险请自行判断</p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-12 border-t border-line bg-canvas">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-5 text-12 text-ink-muted sm:px-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6 lg:px-8">
        <span>资源收录站 · 可检索的第三方资源索引</span>
        <nav aria-label="协议与政策" className="flex flex-wrap items-center gap-x-4">
          {LEGAL_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-10 items-center hover:text-ink lg:min-h-0"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <span>外部链接由第三方提供，访问风险请自行判断</span>
      </div>
    </footer>
  );
}
