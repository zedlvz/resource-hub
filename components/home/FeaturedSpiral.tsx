"use client";

import { useMemo } from "react";

import InfiniteSpiral, {
  type InfiniteSpiralItem,
} from "@/components/effects/InfiniteSpiral/InfiniteSpiral";

export interface SpiralResource {
  id: string;
  name: string;
  categorySlug: string;
}

const COVER_SLUGS = new Set([
  "software",
  "browser-extensions",
  "ai-tools",
  "doubao-plugins",
  "doubao-skills",
  "mcp",
  "opensource",
  "scripts",
  "tutorials",
  "others",
]);

/** 首页「精选资源」：3D 螺旋轮播，封面来自 public/media/covers 的本地 SVG。 */
export function FeaturedSpiral({ resources }: { resources: SpiralResource[] }) {
  const items = useMemo<InfiniteSpiralItem[]>(
    () =>
      resources.map((resource) => {
        const cover = COVER_SLUGS.has(resource.categorySlug) ? resource.categorySlug : "default";
        return {
          id: resource.id,
          src: `/media/covers/${cover}.svg`,
          alt: resource.name,
          label: resource.name,
          href: `/resources/${resource.id}`,
        };
      }),
    [resources],
  );

  return (
    <div className="h-[420px] sm:h-[440px]">
      <InfiniteSpiral
        items={items}
        animationMode="all"
        speed={0.42}
        direction="up"
        radius={250}
        cardWidth={152}
        cardHeight={152}
        verticalSpacing={84}
        perspective={1500}
        cardsPerTurn={4}
        rotation={0}
        cardTilt={0}
        cardRadius={8}
        centerScale={1.1}
        edgeFade={0.2}
        edgeBlur={1}
        maxFps={30}
        pauseOnHover
        grayscale={0}
        imageFit="cover"
        className="h-full"
      />
    </div>
  );
}
