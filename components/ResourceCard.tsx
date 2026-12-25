import Link from "next/link";

import { ResourceIcon } from "@/components/ResourceIcon";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { ResourceCardData } from "@/lib/resource-service";

export function ResourceCard({ resource }: { resource: ResourceCardData }) {
  const tags = resource.resourceTags.map((item) => item.tag);
  const visibleTags = tags.slice(0, 2);
  const extraTags = tags.length - visibleTags.length;
  const hasRating = resource.ratingCount > 0 && resource.ratingAvg !== null;
  const rating = hasRating ? `${Number(resource.ratingAvg).toFixed(2)} 分` : "暂无评分";

  return (
    <Card className="group relative h-full gap-0 p-4 transition-[transform,border-color] duration-180 ease-out hover:-translate-y-0.5 hover:border-line-strong motion-reduce:hover:translate-y-0">
      <div className="flex items-start gap-3">
        <ResourceIcon name={resource.name} iconUrl={resource.iconUrl} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="min-w-0 flex-1 truncate text-base font-semibold leading-tight text-ink transition-colors duration-120 group-hover:text-primary"
              title={resource.name}
            >
              {resource.name}
            </h3>
            {resource.pinned ? (
              <Badge variant="accent">置顶</Badge>
            ) : resource.featured ? (
              <Badge variant="accent">精选</Badge>
            ) : null}
          </div>
          <p
            className="mt-1 line-clamp-2 min-h-[39px] text-13 leading-[1.5] text-ink-secondary"
            title={resource.tagline}
          >
            {resource.tagline}
          </p>
        </div>
      </div>

      <div className="mb-3 mt-3 flex flex-wrap items-center gap-1.5">
        <Tag variant="primary">{resource.category.name}</Tag>
        {visibleTags.map((tag) => (
          <Tag key={tag.id} variant="neutral">
            {tag.name}
          </Tag>
        ))}
        {extraTags > 0 && <span className="text-12 text-ink-muted">+{extraTags}</span>}
      </div>

      <div className="meta mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="whitespace-nowrap">
          {hasRating ? `${rating} · ${resource.ratingCount} 评` : rating}
        </span>
        <span className="truncate">
          {resource.favoritesCount} 收藏 · {resource.viewsCount} 浏览
        </span>
      </div>

      <Link
        href={`/resources/${resource.id}`}
        aria-label={`查看 ${resource.name} 详情`}
        className="absolute inset-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      />
    </Card>
  );
}
