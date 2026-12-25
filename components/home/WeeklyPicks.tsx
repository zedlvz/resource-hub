import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { GlareWrap } from "@/components/effects/MotionPrimitives";
import type { ResourceCardData } from "@/lib/resource-service";
import { WEEKLY_PICK_IDS, WEEKLY_PICK_REVIEWS } from "@/lib/weekly-picks";

/** 本周收录刊：8 个 featured 选品 + 40–80 字短评；无图时使用本地分类示意封面并明确标注。 */
export function WeeklyPicks({ items }: { items: ResourceCardData[] }) {
  const orderMap = new Map(WEEKLY_PICK_IDS.map((id, index) => [id, index]));
  const picks = items
    .filter((item) => orderMap.has(item.id))
    .sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

  if (picks.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {picks.map((item, index) => {
        const imageSrc = item.coverUrl ?? `/media/covers/${item.category.slug}.svg`;
        const isFallbackCover = !item.coverUrl;
        return (
          <GlareWrap key={item.id}>
            <Card className="group relative h-full gap-0 overflow-hidden transition-colors duration-180 ease-out hover:border-dusk-line-strong">
              <div className="relative aspect-[16/9] w-full border-b border-dusk-line bg-dusk-bg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt={isFallbackCover ? `${item.category.name}分类示意封面` : `${item.name}封面`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 rounded-sm bg-dusk-bg/90 px-1.5 py-0.5 text-12 font-semibold text-dusk-accent-ink">
                  #{index + 1}
                </span>
                <span className="absolute bottom-2 right-2 rounded-sm bg-dusk-bg/90 px-1.5 py-0.5 text-[11px] text-dusk-muted">
                  {isFallbackCover ? "分类示意封面" : "资源封面"}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-dusk-ink group-hover:text-dusk-accent-ink">
                      {item.name}
                    </h3>
                    <Badge variant="accent">精选</Badge>
                  </div>
                  <p className="mt-0.5 text-12 text-dusk-muted">
                    {item.category.name} · {item.platforms.slice(0, 3).join(" / ") || "跨平台"}
                  </p>
                </div>

                <p className="text-13 leading-relaxed text-ink-secondary">
                  {WEEKLY_PICK_REVIEWS[item.id]}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                  {item.resourceTags.slice(0, 3).map((rt) => (
                    <Tag key={rt.tag.id} variant="neutral">
                      {rt.tag.name}
                    </Tag>
                  ))}
                </div>
              </div>

              <Link
                href={`/resources/${item.id}`}
                aria-label={`查看本周收录刊 ${item.name}`}
                className="absolute inset-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusk-accent-ink"
              />
            </Card>
          </GlareWrap>
        );
      })}
    </div>
  );
}
