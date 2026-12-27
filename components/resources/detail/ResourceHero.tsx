import Link from "next/link";
import { ArrowUpRight, ShieldAlert } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { ResourceIcon } from "@/components/ResourceIcon";
import { ResourceQuickActions } from "@/components/resources/detail/ResourceQuickActions";
import { displayCategoryName } from "@/lib/category-display";
import { RESOURCE_STATUS_LABELS, RESOURCE_TYPE_LABELS } from "@/lib/labels";
import type { getResourceDetail } from "@/lib/resource-service";

export type DetailResource = NonNullable<Awaited<ReturnType<typeof getResourceDetail>>>["resource"];

type Props = {
  item: DetailResource;
  heroCover: string | null;
  isLoggedIn: boolean;
  isFavorited: boolean;
};

/**
 * 详情 Hero（实色深底卡）：H1/tagline SSR 首帧立即可读；标签纯展示不拼 ?tag=；
 * 全页唯一一组资源外链按钮集中在此处，统一 target="_blank" rel="noopener noreferrer nofollow"。
 */
export function ResourceHero({ item, heroCover, isLoggedIn, isFavorited }: Props) {
  const links = [
    { label: "官网", url: item.officialUrl },
    { label: "GitHub", url: item.githubUrl },
    { label: "文档", url: item.docsUrl },
    { label: "下载页", url: item.downloadUrl },
    { label: "教程", url: item.tutorialUrl },
  ].filter((link): link is { label: string; url: string } => Boolean(link.url));

  const isApproved = item.status === "approved";

  return (
    <section
      aria-labelledby="resource-hero-title"
      data-resource-hero=""
      className="overflow-hidden rounded-lg border border-white/10 bg-surface text-ink"
    >
      {heroCover ? (
        <div className="aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroCover}
            alt={`${item.name} 产品界面`}
            className="h-full w-full object-cover object-top"
          />
        </div>
      ) : null}

      <div className="space-y-6 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <ResourceIcon
            name={item.name}
            iconUrl={item.iconUrl}
            loading="eager"
            className="size-14 shrink-0 rounded-md text-xl"
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id="resource-hero-title"
                className="break-words text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                {item.name}
              </h1>
              {item.pinned ? (
                <Badge variant="accent">置顶</Badge>
              ) : item.featured ? (
                <Badge variant="accent">精选</Badge>
              ) : null}
              {!isApproved ? (
                <Badge variant={statusVariant(item.status)} data-resource-status="">
                  {RESOURCE_STATUS_LABELS[item.status] ?? item.status}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
              {item.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <Tag asChild variant="primary" interactive className="rounded-md">
                <Link
                  href={`/resources?category=${encodeURIComponent(item.category.slug)}`}
                  prefetch={false}
                >
                  {displayCategoryName(item.category.slug, item.category.name)}
                </Link>
              </Tag>
              <Tag variant="neutral" className="rounded-md">
                {RESOURCE_TYPE_LABELS[item.resourceType] ?? item.resourceType}
              </Tag>
              {item.resourceTags.map((tag) => (
                <Tag key={tag.tag.id} variant="neutral" className="rounded-md">
                  {tag.tag.name}
                </Tag>
              ))}
            </div>
          </div>
        </div>

        {!isApproved ? (
          <Alert variant="warning" className="rounded-md" data-unapproved-notice="">
            <AlertDescription className="space-y-1 text-13">
              <p className="font-medium">
                当前为「{RESOURCE_STATUS_LABELS[item.status] ?? item.status}
                」状态，此页仅提交本人与管理员可见。
              </p>
              {item.reviewNote ? <p>审核说明：{item.reviewNote}</p> : null}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-2.5 border-t border-white/10 pt-5">
          {links.length > 0 ? (
            <div data-external-links="" className="flex flex-wrap gap-2">
              {links.map((link, index) => (
                <Button
                  key={link.label}
                  asChild
                  variant={index === 0 ? "default" : "outline"}
                  size="md"
                  className="h-10 rounded-md"
                >
                  <a href={link.url} target="_blank" rel="noopener noreferrer nofollow">
                    {link.label}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </Button>
              ))}
            </div>
          ) : null}
          <p className="flex items-center gap-1.5 text-12 text-ink-muted">
            <ShieldAlert aria-hidden="true" className="size-3.5 shrink-0" />
            外部链接由第三方提供，访问与下载风险请自行判断。
          </p>
        </div>

        <ResourceQuickActions
          resourceId={item.id}
          isLoggedIn={isLoggedIn}
          canInteract={isApproved}
          initialFavorited={isFavorited}
          initialFavoritesCount={item.favoritesCount}
        />
      </div>
    </section>
  );
}
