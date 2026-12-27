import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { DownloadSourcePanel } from "@/components/downloads/DownloadSourcePanel";
import { ResourceCard } from "@/components/ResourceCard";
import { HashAnchorScroll } from "@/components/resources/HashAnchorScroll";
import { ResourceDetailSections } from "@/components/resources/detail/ResourceDetailSections";
import { ResourceRatingSection } from "@/components/resources/detail/ResourceRatingSection";
import { ViewHistoryTracker } from "@/components/resources/ViewHistoryTracker";
import { SpatialChapters } from "@/components/spatial/hud/SpatialChapters";
import { SpatialDetailHud } from "@/components/spatial/hud/SpatialDetailHud";
import { displayCategoryName } from "@/lib/category-display";
import { prisma } from "@/lib/db";
import { getClientIp, getResourceDetail, hashIp } from "@/lib/resource-service";
import { requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ResourceDetailPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const user = await requireUser();
  const requestHeaders = await headers();
  const detail = await getResourceDetail(id, user, hashIp(getClientIp(requestHeaders)));
  if (!detail) notFound();

  const { resource: item, related, isFavorited, myRating } = detail;
  const rating = item.ratingAvg !== null ? Number(item.ratingAvg).toFixed(2) : "暂无评分";

  const links = [
    { label: "官网", url: item.officialUrl },
    { label: "GitHub", url: item.githubUrl },
    { label: "文档", url: item.docsUrl },
    { label: "下载页", url: item.downloadUrl },
    { label: "教程", url: item.tutorialUrl },
  ].filter((link): link is { label: string; url: string } => Boolean(link.url));

  // 同分类上下条序号与软导航（只读，不改 API 契约）
  const siblings = await prisma.resource.findMany({
    where: { status: "approved", categoryId: item.categoryId },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    select: { id: true },
  });
  const foundIndex = siblings.findIndex((row) => row.id === item.id);
  const index = foundIndex >= 0 ? foundIndex : 0;
  const prevHref =
    siblings.length > 1
      ? `/resources/${siblings[(index - 1 + siblings.length) % siblings.length].id}`
      : null;
  const nextHref =
    siblings.length > 1 ? `/resources/${siblings[(index + 1) % siblings.length].id}` : null;

  return (
    <>
      <HashAnchorScroll />
      <ViewHistoryTracker
        id={item.id}
        name={item.name}
        tagline={item.tagline}
        iconUrl={item.iconUrl}
        categoryName={displayCategoryName(item.category.slug, item.category.name)}
      />

      <SpatialDetailHud
        item={{
          id: item.id,
          name: item.name,
          tagline: item.tagline,
          categorySlug: item.category.slug,
          categoryName: displayCategoryName(item.category.slug, item.category.name),
          resourceType: item.resourceType,
          version: item.version,
          status: item.status,
        }}
        links={links}
        isLoggedIn={Boolean(user)}
        isFavorited={isFavorited}
        favoritesCount={item.favoritesCount}
        index={index}
        total={Math.max(siblings.length, 1)}
        prevHref={prevHref}
        nextHref={nextHref}
        siblingKey={siblings.map((row) => row.id).join(",")}
      />

      <SpatialChapters>
        <div>
          <ResourceDetailSections
            item={item}
            downloadPanel={<DownloadSourcePanel resourceId={item.id} isLoggedIn={Boolean(user)} />}
          />

          <div data-chapter-block="" id="chapter-rating">
            <ResourceRatingSection
              resourceId={item.id}
              isLoggedIn={Boolean(user)}
              canInteract={item.status === "approved"}
              initialRatingAvg={rating}
              initialRatingCount={item.ratingCount}
              myRating={myRating}
            />
          </div>

          <section
            id="chapter-related"
            aria-labelledby="related-resources-heading"
            data-related-resources=""
            data-chapter-block=""
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-[0.24em] text-white/45">
                  NEXT — KEEP EXPLORING
                </p>
                <h2
                  id="related-resources-heading"
                  className="text-[clamp(26px,3vw,38px)] font-light leading-[1.1] tracking-[-0.025em] text-white"
                >
                  下一章 · 继续探索
                </h2>
                <p className="text-13 text-white/60">
                  同一分类「{displayCategoryName(item.category.slug, item.category.name)}
                  」下的其他已收录资源
                </p>
              </div>
              <Link
                href={`/resources?category=${encodeURIComponent(item.category.slug)}`}
                prefetch={false}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-13 font-medium text-white/75 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                查看该分类全部
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {related.length === 0 ? (
              <p className="mt-8 py-10 text-13 text-white/55">该分类下暂时没有更多已审核资源。</p>
            ) : (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {related.slice(0, 4).map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
            )}
          </section>
        </div>
      </SpatialChapters>
    </>
  );
}
