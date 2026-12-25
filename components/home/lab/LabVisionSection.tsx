import Link from "next/link";

/**
 * VISION 段：明暗反转（浅灰白底 #E6EAEE + 白线框立体三角 + 十字网格 + 黑底白字块标语）。
 * 纯静态 SVG/CSS，无持续 GPU 动画开销。
 */
export function LabVisionSection() {
  return (
    <section
      id="vision"
      aria-label="站点愿景"
      className="relative overflow-hidden bg-[#e6eaee] py-28 text-black sm:py-36"
    >
      {/* 十字 + 网格背景 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cpath d='M48 43v10M43 48h10' stroke='%238b95a3' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: "96px 96px",
        }}
      />

      {/* 白色线框大三角 + 内三角 + 中心轴线（还原 ALCHE Vision 段线稿） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[8vw]"
      >
        <svg
          viewBox="0 0 600 560"
          className="h-[74vw] max-h-[520px] w-auto drop-shadow-[0_2px_6px_rgba(15,23,42,0.06)] lg:h-[500px]"
          fill="none"
        >
          <line x1="300" y1="10" x2="300" y2="545" stroke="#ffffff" strokeWidth="1.5" />
          <path
            d="M300 42 L574 504 L424 504 L413 484 L187 484 L176 504 L26 504 Z"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M300 236 L384 386 L216 386 Z"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* 左缘刻度 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
      >
        <span className="lab-font-mono text-[9px] tracking-[0.25em] text-black/50 [writing-mode:vertical-rl]">
          VISION
        </span>
        <span className="h-20 w-px bg-black/20" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 sm:px-14 lg:px-24">
        <p className="lab-font-mono text-[11px] tracking-[0.22em] text-black/55">02 — VISION</p>

        <h2 className="mt-8 flex flex-col items-start gap-3 text-2xl font-bold leading-tight sm:text-4xl lg:text-[42px]">
          <span className="bg-black px-3 py-1.5 text-white">不止于链接的堆叠</span>
          <span className="bg-black px-3 py-1.5 text-white">在工具的边界里</span>
          <span className="bg-black px-3 py-1.5 text-white">寻找方法的纵深</span>
        </h2>

        <p className="mt-10 max-w-md text-xs leading-relaxed text-black/55 sm:text-sm">
          Curated third-party tools and open-source resources,
          <br />
          engineered for clarity and long-term value.
        </p>

        <div className="mt-10">
          <Link
            href="/resources"
            className="inline-flex items-center gap-3 border border-black/25 bg-white/60 px-5 py-2.5 text-xs font-medium tracking-wider text-black backdrop-blur-sm transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            浏览全部收录资源 <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
