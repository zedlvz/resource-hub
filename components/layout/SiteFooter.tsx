import Link from "next/link";

const LEGAL_LINKS = [
  { href: "/terms", label: "用户协议" },
  { href: "/privacy", label: "隐私政策" },
  { href: "/copyright", label: "版权投诉" },
];

/** 页脚只保留「仅在页脚出现一次」的协议入口与版权信息，不重复顶栏/侧栏导航入口。 */
export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#07090d]/85 pb-10 pt-14 text-white sm:pt-16">
      <div className="overflow-hidden px-4 sm:px-8">
        <p
          aria-label="RESOURCE"
          className="select-none text-center font-black leading-[0.86] tracking-[-0.055em] text-white"
          style={{ fontSize: "clamp(3.2rem, 17.6vw, 19rem)" }}
        >
          RESOURCE
        </p>
      </div>

      <div className="mx-auto mt-10 flex max-w-[1360px] flex-col items-start justify-between gap-5 px-6 text-xs sm:px-8 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <p className="font-bold tracking-tight text-white">©2026 Resource Hub, inc.</p>
          <p className="text-[11px] text-white/40">外部链接由第三方提供，访问风险请自行判断</p>
        </div>
        <nav aria-label="协议与政策" className="flex flex-wrap gap-x-6 text-xs text-white/55">
          {LEGAL_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
