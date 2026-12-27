import Link from "next/link";

import { SpatialHeroHud } from "@/components/spatial/hud/SpatialHeroHud";
import { HomeActSync } from "@/components/spatial/world/HomeActSync";
import { displayCategoryName } from "@/lib/category-display";
import { prisma } from "@/lib/db";
import { listResources, RESOURCE_CARD_SELECT } from "@/lib/resource-service";

export const dynamic = "force-dynamic";

const ACT_SIZE = 3;

export default async function HomePage() {
  const [featured, aiTools, skills, methods, categories, , categoryCounts] = await Promise.all([
    prisma.resource.findMany({
      where: { status: "approved", featured: true },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: ACT_SIZE,
      select: RESOURCE_CARD_SELECT,
    }),
    listResources({
      keyword: "",
      category: "ai-tools",
      type: "",
      platform: "",
      license: "",
      sort: "hot",
      page: 1,
      pageSize: ACT_SIZE,
    }),
    listResources({
      keyword: "",
      category: "doubao-skills",
      type: "",
      platform: "",
      license: "",
      sort: "latest",
      page: 1,
      pageSize: ACT_SIZE,
    }),
    listResources({
      keyword: "",
      category: "tutorials",
      type: "",
      platform: "",
      license: "",
      sort: "rating",
      page: 1,
      pageSize: ACT_SIZE,
    }),
    prisma.category.findMany({
      orderBy: [{ sort: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isFeatured: true },
    }),
    prisma.resource.aggregate({
      where: { status: "approved" },
      _count: { _all: true },
      _sum: { ratingCount: true, viewsCount: true },
    }),
    prisma.resource.groupBy({
      by: ["categoryId"],
      where: { status: "approved" },
      _count: { _all: true },
    }),
  ]);

  const countByCategoryId = new Map(categoryCounts.map((row) => [row.categoryId, row._count._all]));
  const acts = [
    {
      no: "02 — ARCHIVE",
      kicker: "六边形金属圆盘 / HEX DISC ARRAY",
      title: "一座会呼吸的档案圆盘",
      body: "500 余片六边形拉丝金属圆片按同心波纹起伏，鼠标靠近时隆起让出中心光核。每一下点击，都从圆盘涟漪里翻开新的档案。",
      primary: { href: "/resources", label: "ENTER ARCHIVE →" },
      items: featured,
      more: { href: "/resources?sort=rating", label: "精选资源 ↗" },
    },
    {
      no: "03 — AI & MODELS",
      kicker: "磁流液态金属 / FERROFLUID CHROME",
      title: "AI 与模型前沿",
      body: "液态金属球面朝指针隆起 12 瓣磁流尖刺，像当下模型浪潮一样不断变形。这里收录正在改变工作方式的 AI 工具。",
      primary: { href: "/resources?category=ai-tools", label: "进入 AI 工具 →" },
      items: aiTools.items,
      more: { href: "/resources?category=ai-tools", label: "全部 AI 工具 ↗" },
    },
    {
      no: "04 — SKILL & WORKFLOW",
      kicker: "极光流光丝带 / AURORA SILK RIBBONS",
      title: "SKILL 与创意工作流",
      body: "18 条极光丝带由十万余颗粒子实时编织，指针划过便被拨开成流。把零散的技巧串成工作流的，是这些被反复验证过的 SKILL。",
      primary: { href: "/resources?category=doubao-skills", label: "进入 SKILL 分类 →" },
      items: skills.items,
      more: { href: "/resources?category=doubao-skills", label: "全部 SKILL ↗" },
    },
    {
      no: "05 — METHOD",
      kicker: "悬浮玻璃晶格 / GLASS LATTICE MATRIX",
      title: "工具之外，还有方法",
      body: "125 块玻璃方块在三维晶格里起伏呼吸，靠近时轻轻弹开。比工具更耐用的，是教程、开源实践与一套可复用的方法。",
      primary: { href: "/resources", label: "进入资源画廊 →" },
      items: methods.items,
      more: { href: "/resources?category=tutorials", label: "全部教程 ↗" },
    },
  ];

  return (
    <div className="relative w-full text-white">
      <HomeActSync />
      <SpatialHeroHud />

      {acts.map((act, i) => (
        <section
          key={act.no}
          data-home-act={i + 1}
          data-active={i === 0 ? "1" : "0"}
          aria-labelledby={`home-act-title-${i + 1}`}
          className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden px-5 pb-12 pt-28 sm:px-10 sm:pb-16 lg:px-16"
        >
          <div
            data-act-body=""
            className="max-w-[min(92vw,560px)]"
            style={{
              opacity: 0,
              pointerEvents: "none",
              transform: "translateY(16px)",
              transition: "opacity .5s ease, transform .5s ease",
            }}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-white/45">
              {act.no}
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.26em] text-white/40">
              {act.kicker}
            </p>
            <h2
              id={`home-act-title-${i + 1}`}
              className="mt-3 text-[clamp(34px,5.2vw,82px)] font-light leading-[0.95] tracking-[-0.045em] text-white"
            >
              {act.title}
            </h2>
            <p className="mt-4 max-w-[460px] text-[13px] leading-[1.85] text-white/65">
              {act.body}
            </p>
            {act.items.length > 0 ? (
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-[0.06em]">
                {act.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/resources/${item.id}`}
                      className="text-white/75 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/70"
                    >
                      {item.name} ↗
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={act.primary.href}
                className="spatial-pill inline-flex min-h-11 items-center gap-2 rounded-full border border-white/35 bg-white/[0.06] px-6 font-mono text-[11px] uppercase tracking-[0.22em] text-white/90 backdrop-blur-xl transition-all duration-300 hover:border-white/75 hover:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {act.primary.label}
              </Link>
              <Link
                href={act.more.href}
                className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/55 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
              >
                {act.more.label}
              </Link>
            </div>
            {i === 3 ? (
              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">
                {categories
                  .filter((c) => (countByCategoryId.get(c.id) ?? 0) > 0)
                  .slice(0, 8)
                  .map((c) => (
                    <Link
                      key={c.id}
                      href={`/resources?category=${encodeURIComponent(c.slug)}`}
                      className="hover:text-white"
                    >
                      {displayCategoryName(c.slug, c.name)}
                      <span className="ml-1 tabular-nums text-white/30">
                        {countByCategoryId.get(c.id) ?? 0}
                      </span>
                    </Link>
                  ))}
              </div>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  );
}
