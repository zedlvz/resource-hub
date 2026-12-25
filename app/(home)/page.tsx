import Link from "next/link";
import { ArrowRight } from "lucide-react";

import AnimatedContent from "@/components/effects/AnimatedContent/AnimatedContent";
import { BackgroundToggle } from "@/components/effects/BackgroundToggle";
import { CountUp } from "@/components/effects/CountUp/CountUp";
import { GlareWrap, StarCtaLink } from "@/components/effects/MotionPrimitives";
import ScrollReveal from "@/components/effects/ScrollReveal/ScrollReveal";
import { CategoryWheel } from "@/components/home/CategoryWheel";
import { HeroSearch } from "@/components/home/HeroSearch";
import { HomeBackground } from "@/components/home/HomeBackground";
import { HotTenList } from "@/components/home/HotTenList";
import { WeeklyPicks } from "@/components/home/WeeklyPicks";
import { ResourceCard } from "@/components/ResourceCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { BlurText } from "@/components/ui/text/BlurText";
import { prisma } from "@/lib/db";
import { getCategorySummaries, getHotTenResources } from "@/lib/home-service";
import { listResources, RESOURCE_CARD_SELECT } from "@/lib/resource-service";
import { WEEKLY_PICK_IDS } from "@/lib/weekly-picks";

export const dynamic = "force-dynamic";

const SECTION_SIZE = 3;

function scrollRevealProps(id: string) {
  return {
    id,
    mode: "enter" as const,
    effect: "fade" as const,
    duration: 0.24,
    enableBlur: false,
    baseOpacity: 0.2,
    stagger: 0.02,
    containerClassName: "!my-0",
    textClassName: "!text-lg !leading-snug text-dusk-ink",
  };
}

export default async function HomePage() {
  const [featured, latest, hot, categories, stats, weeklyPicks, hotTen] = await Promise.all([
    prisma.resource.findMany({
      where: { status: "approved", featured: true },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: SECTION_SIZE,
      select: RESOURCE_CARD_SELECT,
    }),
    listResources({ sort: "latest", page: 1, pageSize: SECTION_SIZE }),
    listResources({ sort: "hot", page: 1, pageSize: SECTION_SIZE }),
    prisma.category.findMany({
      orderBy: [{ sort: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isFeatured: true },
    }),
    prisma.resource.aggregate({
      where: { status: "approved" },
      _count: { _all: true },
      _sum: { ratingCount: true, viewsCount: true },
    }),
    prisma.resource.findMany({
      where: { id: { in: WEEKLY_PICK_IDS }, status: "approved" },
      select: RESOURCE_CARD_SELECT,
    }),
    getHotTenResources(),
  ]);

  const summaries = await getCategorySummaries(categories);

  const statsItems = [
    { label: "已收录资源", value: stats._count._all },
    { label: "累计评分", value: stats._sum.ratingCount ?? 0 },
    { label: "累计浏览", value: stats._sum.viewsCount ?? 0 },
  ];

  const sections = [
    {
      key: "featured",
      title: "精选资源",
      items: featured,
      href: "/resources?sort=rating",
      linkLabel: "查看高分资源",
    },
    {
      key: "latest",
      title: "最新收录",
      items: latest.items,
      href: "/resources?sort=latest",
      linkLabel: "查看最新收录",
    },
    {
      key: "hot",
      title: "热门浏览",
      items: hot.items,
      href: "/resources?sort=hot",
      linkLabel: "查看热门资源",
    },
  ];

  return (
    <div className="space-y-8">
      <HomeBackground />

      <section className="border-b border-dusk-line pb-6">
        <div className="flex justify-end">
          <BackgroundToggle />
        </div>
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <BlurText
            as="h1"
            text="在工具的边界里，寻找方法的纵深。"
            className="display text-dusk-ink"
            delay={20}
            duration={220}
          />
          <div className="mt-6 flex w-full justify-center">
            <div className="w-full max-w-xl">
              <HeroSearch className="w-full" />
            </div>
          </div>
          <dl className="mt-6 flex w-full flex-wrap items-center justify-center gap-x-8 gap-y-2 border-t border-dusk-line pt-4">
            {statsItems.map((item) => (
              <div key={item.label} className="flex items-baseline gap-2">
                <dt className="text-12 text-dusk-muted">{item.label}</dt>
                <dd className="meta text-xl font-semibold leading-none text-dusk-ink">
                  <CountUp to={item.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        {categories.length > 0 ? (
          <nav
            aria-label="资源分类快捷入口"
            className="mx-auto mt-5 flex max-w-4xl flex-wrap justify-center gap-2 border-t border-dusk-line pt-4"
          >
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/resources?category=${encodeURIComponent(category.slug)}`}
                className="inline-flex h-8 items-center rounded-full border border-dusk-line bg-dusk-surface px-3 text-12 text-dusk-ink-secondary transition-colors hover:border-dusk-line-strong hover:text-dusk-accent-ink"
              >
                {category.name}
              </Link>
            ))}
          </nav>
        ) : null}
      </section>

      <AnimatedContent trigger="scroll" duration={0.24} distance={18} blur={0} once>
        <section aria-labelledby="home-categories">
          <div className="mb-3">
            <ScrollReveal {...scrollRevealProps("home-categories")}>分类入口</ScrollReveal>
          </div>
          {categories.length === 0 ? (
            <EmptyState
              kind="empty"
              tone="dusk"
              title="暂无分类"
              description="分类创建后会显示在这里。"
              className="py-8"
            />
          ) : (
            <CategoryWheel categories={categories} summaries={summaries} />
          )}
        </section>
      </AnimatedContent>

      {weeklyPicks.length > 0 ? (
        <AnimatedContent trigger="scroll" duration={0.24} distance={18} blur={0} once>
          <section aria-labelledby="home-weekly-picks" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <ScrollReveal {...scrollRevealProps("home-weekly-picks")}>本周收录刊</ScrollReveal>
            </div>
            <WeeklyPicks items={weeklyPicks} />
          </section>
        </AnimatedContent>
      ) : null}

      {hotTen.length > 0 ? (
        <AnimatedContent trigger="scroll" duration={0.24} distance={18} blur={0} once>
          <section aria-labelledby="home-hot-ten" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <ScrollReveal {...scrollRevealProps("home-hot-ten")}>10 日热榜</ScrollReveal>
              <p className="text-12 text-dusk-muted">
                口径：近 10 日浏览优先，不足 10 条按累计热度补齐
              </p>
            </div>
            <HotTenList items={hotTen} />
          </section>
        </AnimatedContent>
      ) : null}

      <AnimatedContent trigger="scroll" duration={0.24} distance={18} blur={0} once>
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.key} aria-labelledby={`home-${section.key}`}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <ScrollReveal {...scrollRevealProps(`home-${section.key}`)}>
                    {section.title}
                  </ScrollReveal>
                </div>
                {section.key === "featured" ? (
                  <StarCtaLink href={section.href}>{section.linkLabel}</StarCtaLink>
                ) : (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-10 shrink-0 px-2 text-dusk-accent-ink hover:bg-dusk-surface hover:text-dusk-ink sm:h-8"
                  >
                    <Link href={section.href}>
                      {section.linkLabel}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
              {section.items.length === 0 ? (
                <EmptyState
                  kind="empty"
                  tone="dusk"
                  title={`暂无${section.title}`}
                  description="资源通过审核后会出现在这里。"
                  className="py-8"
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((resource) => (
                    <GlareWrap key={resource.id}>
                      <ResourceCard resource={resource} />
                    </GlareWrap>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      </AnimatedContent>
    </div>
  );
}
