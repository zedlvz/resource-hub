import Link from "next/link";

const LEGAL_LINKS = [
  { href: "/terms", label: "用户协议" },
  { href: "/privacy", label: "隐私政策" },
  { href: "/copyright", label: "版权投诉" },
];

export function SiteFooter() {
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
