import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ShieldAlert } from "lucide-react";

import { ResourceActions } from "@/components/ResourceActions";
import { DownloadSourcePanel } from "@/components/downloads/DownloadSourcePanel";
import { ResourceDetailBlocks } from "@/components/resources/ResourceDetailBlocks";
import { ViewHistoryTracker } from "@/components/resources/ViewHistoryTracker";
import { ResourceIcon } from "@/components/ResourceIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { requireUser } from "@/lib/api";
import { RESOURCE_TYPE_LABELS } from "@/lib/labels";
import { getClientIp, getResourceDetail, hashIp } from "@/lib/resource-service";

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
  const screenshots = Array.isArray(item.screenshots)
    ? item.screenshots.filter((url): url is string => typeof url === "string")
    : [];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <ViewHistoryTracker
        id={item.id}
        name={item.name}
        tagline={item.tagline}
        iconUrl={item.iconUrl}
        categoryName={item.category.name}
      />
      <nav aria-label="详情导航" className="flex items-center justify-between gap-2 text-13">
        <Link
          href="/resources"
          className="inline-flex h-10 items-center gap-1 text-primary transition-colors duration-120 hover:text-primary-hover hover:underline sm:h-8"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          返回资源列表
        </Link>
        <Link
          href="/submit"
          className="inline-flex h-10 items-center text-primary transition-colors duration-120 hover:text-primary-hover hover:underline sm:h-8"
        >
          提交资源
        </Link>
      </nav>

      <Card>
        <div className="flex flex-col gap-4 p-4 sm:p-6">
          <div className="flex items-start gap-4">
            <ResourceIcon name={item.name} iconUrl={item.iconUrl} className="size-14 text-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="display min-w-0 break-words text-ink">{item.name}</h1>
                {item.pinned ? (
                  <Badge variant="accent">置顶</Badge>
                ) : item.featured ? (
                  <Badge variant="accent">精选</Badge>
                ) : null}
              </div>
              <p className="text-sm text-ink-secondary">{item.tagline}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag asChild variant="primary" interactive className="h-10 px-2.5 text-13 sm:h-6">
                  <Link href={`/resources?category=${encodeURIComponent(item.category.slug)}`}>
                    {item.category.name}
                  </Link>
                </Tag>
                <Tag variant="neutral">
                  {RESOURCE_TYPE_LABELS[item.resourceType] ?? item.resourceType}
                </Tag>
                {item.resourceTags.map((tag) => (
                  <Tag key={tag.tag.id} variant="neutral">
                    {tag.tag.name}
                  </Tag>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {links.map((link) => (
              <Button
                key={link.label}
                asChild
                variant={link.label === "官网" ? "default" : "outline"}
                size="md"
                className="h-10 sm:h-9"
              >
                <a href={link.url} target="_blank" rel="noopener noreferrer nofollow">
                  {link.label}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
            ))}
          </div>

          <Alert variant="warning" className="py-2.5">
            <AlertDescription className="flex items-center gap-2 text-13">
              <ShieldAlert aria-hidden="true" className="size-4 shrink-0" />
              外部链接由第三方提供，访问风险请自行判断
            </AlertDescription>
          </Alert>
        </div>
      </Card>

      <DownloadSourcePanel resourceId={item.id} isLoggedIn={Boolean(user)} />

      {item.coverUrl || screenshots.length > 0 ? (
        <Card>
          <div className="space-y-4 p-4 sm:p-6">
            {item.coverUrl ? (
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.coverUrl}
                  alt="资源封面"
                  loading="lazy"
                  className="max-h-72 w-full rounded-sm border border-line object-cover"
                />
              </figure>
            ) : null}
            {screenshots.length > 0 ? (
              <section className="space-y-2" aria-labelledby="resource-screenshots">
                <h2 id="resource-screenshots" className="text-lg font-semibold text-ink">
                  截图
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {screenshots.map((url, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${url}-${index}`}
                      src={url}
                      alt={`截图 ${index + 1}`}
                      loading="lazy"
                      className="w-full rounded-sm border border-line"
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </Card>
      ) : null}

      <ResourceDetailBlocks item={item} alternatives={related} />

      <ResourceActions
        resourceId={item.id}
        isLoggedIn={Boolean(user)}
        initialFavorited={isFavorited}
        initialFavoritesCount={item.favoritesCount}
        initialRatingAvg={rating}
        initialRatingCount={item.ratingCount}
        myRating={myRating}
      />
    </div>
  );
}
